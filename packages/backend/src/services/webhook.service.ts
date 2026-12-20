import { env } from "../config/env.js";
import { supabase } from "../config/supabase.js";
import { sendEmail } from "./email.service.js";
import {
  extractFields,
  extractPdfText,
  type ExtractedFields,
} from "./extraction.service.js";
import { extractWithGemini } from "./gemini.service.js";
import { writeAudit } from "./audit.service.js";
import { InvoiceService } from "./invoice.service.js";

const invoiceService = new InvoiceService();

interface InboundEmailPayload {
  to: string;
  from: string;
  subject: string;
  text: string;
  attachmentCount: number;
  files: Express.Multer.File[];
}

interface VendorMatch {
  id: string;
  default_payment_terms_days: number | null;
}

function addDays(date: string | undefined, days: number | null | undefined) {
  if (!date || days == null) return null;
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

interface ProcessResult {
  invoiceIds: string[];
  status: "created" | "no_user" | "no_attachment" | "forwarding_confirmation";
}

interface Extracted {
  file: Express.Multer.File;
  mimeType: string;
  text: string;
  fields: ExtractedFields;
  extractor: "gemini" | "regex" | "none";
}

const GMAIL_FORWARDING_SENDER = "forwarding-noreply@google.com";
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
// shortcut: images under this size are taken to be signature logos and skipped
// unread; lower it if users report small photos being ignored.
const MIN_IMAGE_BYTES = 15 * 1024;

/** The type to read an attachment as, or null when it isn't an invoice file. */
function invoiceFileType(file: Express.Multer.File): string | null {
  if (file.mimetype === "application/pdf" || file.originalname?.toLowerCase().endsWith(".pdf")) {
    return "application/pdf";
  }
  return IMAGE_TYPES.includes(file.mimetype) && file.size >= MIN_IMAGE_BYTES
    ? file.mimetype
    : null;
}

/**
 * Gmail sends a confirmation code and link to a new forwarding address before it
 * will forward anything. Only the code and a Google link are passed on, never the
 * email's own text, so a spoofed sender can't relay arbitrary content to the user.
 */
export function parseGmailForwardingConfirmation(
  body: string,
): { code?: string; link?: string } | null {
  const code = body.match(/confirmation code:\s*(\d{6,12})/i)?.[1];
  const link = body.match(/https:\/\/mail(?:-settings)?\.google\.com\/[^\s"'<>]+/)?.[0];
  return code || link ? { code, link } : null;
}

/**
 * Gemini's reading wins unless its numbers don't add up while the PDF's text
 * layer gives a reading that does (subtotal + GST = total); then the text
 * reading is used, keeping the vendor name Gemini found.
 */
export function chooseFields(
  ai: ExtractedFields | null,
  text: string,
): Pick<Extracted, "fields" | "extractor"> {
  const regex = extractFields(text);
  if (!ai) return { fields: regex, extractor: text ? "regex" : "none" };
  if (ai.verified !== false || regex.subtotal === undefined) {
    return { fields: ai, extractor: "gemini" };
  }
  console.warn("[Webhook] Gemini reading doesn't add up; using the PDF text reading");
  return {
    fields: { ...regex, vendor_name: ai.vendor_name, vendor_gstin: ai.vendor_gstin },
    extractor: "regex",
  };
}

export class WebhookService {
  /**
   * Main entry point for processing an inbound email from SendGrid.
   *
   * Flow:
   * 1. Parse the "to" address to find which user this email belongs to
   * 2. Pass on Gmail's forwarding confirmation, if that's what this is
   * 3. Read every PDF/photo attachment and extract invoice fields
   * 4. Match (or create) the vendor and create one invoice per attachment
   *    (needs_review unless number, total and vendor were found)
   * 5. Flag duplicates and email the user a confirmation
   */
  async processInboundEmail(payload: InboundEmailPayload): Promise<ProcessResult> {
    const userId = await this.resolveUserFromEmail(payload.to);
    if (!userId) {
      console.warn("[Webhook] No user found for email:", payload.to);
      return { invoiceIds: [], status: "no_user" };
    }

    const senderEmail = this.extractEmailAddress(payload.from);
    if (senderEmail.toLowerCase() === GMAIL_FORWARDING_SENDER) {
      await this.passOnForwardingConfirmation(userId, payload.text);
      return { invoiceIds: [], status: "forwarding_confirmation" };
    }

    const files = payload.files.filter((f) => invoiceFileType(f));
    if (files.length === 0) {
      console.warn("[Webhook] No PDF or image attachments found in email");
      return { invoiceIds: [], status: "no_attachment" };
    }

    // Read all attachments at once (Gemini is the slow part), then save one by
    // one so duplicate checks and new vendors see the earlier invoices.
    const extracted = await Promise.all(files.map((file) => this.extract(file)));
    const invoiceIds: string[] = [];

    for (const item of extracted) {
      // A photo with neither number nor total is a logo or picture, not a bill
      if (item.mimeType !== "application/pdf" && !item.fields.invoice_number && !item.fields.total_amount) {
        console.log("[Webhook] Skipping image that isn't an invoice:", item.file.originalname);
        continue;
      }
      try {
        const fileUrl = await this.uploadToStorage(userId, item.file);
        const vendor = await this.matchOrCreateVendor(userId, item.fields, senderEmail);
        const created = await this.createInvoice({
          userId,
          fileUrl,
          senderEmail,
          subject: payload.subject,
          text: item.text,
          fields: item.fields,
          vendor,
          extractor: item.extractor,
        });
        const invoice = await invoiceService.flagDuplicate(created);
        invoiceIds.push(invoice.id);
        console.log("[Webhook] Invoice created:", invoice.id);
        await writeAudit({
          owner_id: userId,
          actor_id: null,
          action: "invoice.created",
          entity: "invoice",
          entity_id: invoice.id,
          label: invoice.invoice_number,
          changes: { source: "email", status: invoice.status },
        });

        // Confirmation email (never fails the webhook)
        await this.sendConfirmation(userId, invoice).catch((err: Error) =>
          console.error("[Webhook] Confirmation email failed:", err.message),
        );
      } catch (err) {
        // One bad attachment must not lose the others
        console.error("[Webhook] Attachment failed:", item.file.originalname, err);
      }
    }

    return { invoiceIds, status: invoiceIds.length ? "created" : "no_attachment" };
  }

  /** Gemini reads any layout (and scans/photos); the regex reader is the PDF fallback. */
  private async extract(file: Express.Multer.File): Promise<Extracted> {
    const mimeType = invoiceFileType(file) ?? "application/pdf";
    const text =
      mimeType === "application/pdf"
        ? await extractPdfText(file.buffer).catch((err: Error) => {
            console.warn("[Webhook] PDF text extraction failed:", err.message);
            return "";
          })
        : "";
    const aiFields = await extractWithGemini(file.buffer, mimeType).catch((err: Error) => {
      console.warn("[Webhook] Gemini extraction failed, using regex:", err.message);
      return null;
    });
    return { file, mimeType, text, ...chooseFields(aiFields, text) };
  }

  private async passOnForwardingConfirmation(userId: string, body: string) {
    const confirmation = parseGmailForwardingConfirmation(body);
    const { data: profile } = await supabase
      .from("profiles")
      .select("email")
      .eq("id", userId)
      .single();
    if (!confirmation || !profile?.email) {
      console.warn("[Webhook] Gmail confirmation could not be passed on");
      return;
    }

    await sendEmail({
      to: profile.email,
      subject: "Confirm Gmail forwarding to Dealers Invoice",
      text: [
        "Gmail needs you to confirm forwarding to your Dealers Invoice address.",
        "",
        confirmation.code && `Confirmation code: ${confirmation.code}`,
        confirmation.link && `Or open this Google link to confirm: ${confirmation.link}`,
        "",
        "If you didn't set up forwarding, ignore this email.",
      ]
        .filter((line) => line !== undefined)
        .join("\n"),
    }).catch((err: Error) =>
      console.error("[Webhook] Forwarding confirmation email failed:", err.message),
    );
  }

  /**
   * Parse the "to" field to extract the user identifier.
   *
   * The forwarding email format is: invoices-{userId8chars}@dealerinvoice.co.in
   * The "to" field from SendGrid might look like:
   *   "User Name <invoices-abc12345@dealerinvoice.co.in>"
   *   or just "invoices-abc12345@dealerinvoice.co.in"
   */
  private async resolveUserFromEmail(toField: string): Promise<string | null> {
    // Extract the email address from the "to" field
    const emailMatch = toField.match(/invoices-([a-f0-9]{8})@/i);

    if (!emailMatch) {
      console.warn("[Webhook] Could not parse user ID from:", toField);
      return null;
    }

    const userIdPrefix = emailMatch[1].toLowerCase();

    // The prefix is the uuid's first block; Postgres has no LIKE for uuid,
    // so match it as a range instead.
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("id")
      .gte("id", `${userIdPrefix}-0000-0000-0000-000000000000`)
      .lte("id", `${userIdPrefix}-ffff-ffff-ffff-ffffffffffff`);

    if (error) {
      console.error("[Webhook] Profile lookup failed:", error.message);
      return null;
    }
    if (!profiles || profiles.length === 0) {
      console.warn("[Webhook] No profile found for prefix:", userIdPrefix);
      return null;
    }

    // If multiple matches (unlikely with 8 chars), take the first
    return profiles[0].id;
  }

  /**
   * Upload a PDF file to Supabase Storage.
   * Path pattern: {user_id}/invoices/{timestamp}_{filename}
   */
  private async uploadToStorage(
    userId: string,
    file: Express.Multer.File,
  ): Promise<string> {
    const timestamp = Date.now();
    const safeName = (file.originalname || "invoice.pdf").replace(
      /[^a-zA-Z0-9._-]/g,
      "_",
    );
    const storagePath = `${userId}/invoices/${timestamp}_${safeName}`;

    const { error } = await supabase.storage
      .from("invoice-files")
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype || "application/pdf",
        upsert: false,
      });

    if (error) {
      console.error("[Webhook] Storage upload failed:", error.message);
      throw new Error(`Failed to upload file: ${error.message}`);
    }

    // Get the public URL
    const { data: urlData } = supabase.storage
      .from("invoice-files")
      .getPublicUrl(storagePath);

    return urlData.publicUrl;
  }

  /**
   * Vendor matching order (docs/data-model.md): GSTIN exact, name or alias,
   * sender email; otherwise create the vendor from the name on the invoice.
   */
  private async matchOrCreateVendor(
    userId: string,
    fields: ExtractedFields,
    senderEmail: string,
  ): Promise<VendorMatch | null> {
    const { data: vendors, error } = await supabase
      .from("vendors")
      .select("id, name, aliases, gstin, email, default_payment_terms_days")
      .eq("user_id", userId);

    if (error || !vendors) return null;

    const name = fields.vendor_name?.trim().toLowerCase();
    const byGstin = vendors.find((v) => v.gstin && fields.gstins.includes(v.gstin.toUpperCase()));
    const byName =
      name &&
      vendors.find(
        (v) =>
          v.name.trim().toLowerCase() === name ||
          (v.aliases ?? []).some((a: string) => a.trim().toLowerCase() === name),
      );
    const byEmail = vendors.find(
      (v) => v.email && v.email.toLowerCase() === senderEmail.toLowerCase(),
    );
    const match = byGstin || byName || byEmail;
    if (match || !fields.vendor_name) return match || null;

    const { data: created, error: createError } = await supabase
      .from("vendors")
      .insert({
        user_id: userId,
        name: fields.vendor_name.trim(),
        gstin: fields.vendor_gstin ?? null,
      })
      .select("id, default_payment_terms_days")
      .single();

    if (createError) {
      // Invoice still saves, just without a vendor (needs_review)
      console.error("[Webhook] Creating vendor failed:", createError.message);
      return null;
    }
    return created;
  }

  /**
   * Insert the email invoice. It is ready ("unpaid") only when the invoice
   * number, total and vendor were all found; otherwise the user reviews it.
   */
  private async createInvoice(params: {
    userId: string;
    fileUrl: string;
    senderEmail: string;
    subject: string;
    text: string;
    fields: ExtractedFields;
    vendor: VendorMatch | null;
    extractor: "gemini" | "regex" | "none";
  }) {
    const { userId, fileUrl, senderEmail, subject, text, fields, vendor, extractor } = params;
    const isComplete = Boolean(
      fields.invoice_number && fields.total_amount && vendor && fields.verified !== false,
    );

    const { data, error } = await supabase
      .from("invoices")
      .insert({
        user_id: userId,
        vendor_id: vendor?.id ?? null,
        // Temporary number when none was found; the user fixes it in review
        invoice_number:
          fields.invoice_number ?? `EMAIL-${Date.now().toString(36).toUpperCase()}`,
        invoice_date: fields.invoice_date ?? null,
        due_date:
          fields.due_date ?? addDays(fields.invoice_date, vendor?.default_payment_terms_days),
        total_amount: fields.total_amount ?? 0,
        subtotal: fields.subtotal ?? null,
        tax_total: fields.tax_total ?? null,
        cgst_amount: fields.cgst_amount ?? null,
        sgst_amount: fields.sgst_amount ?? null,
        igst_amount: fields.igst_amount ?? null,
        status: isComplete ? "unpaid" : "needs_review",
        source: "email",
        file_url: fileUrl,
        raw_ocr_text: text || null,
        extracted_fields: {
          ...fields,
          sender_email: senderEmail,
          email_subject: subject,
          extractor,
          processing_status: extractor === "none" ? "no_text" : "extracted",
        },
      })
      .select("*")
      .single();

    if (error) {
      throw new Error(`Failed to create invoice: ${error.message}`);
    }

    if (fields.items.length > 0) {
      // invoice_items has no HSN column; HSN stays in extracted_fields.items
      const { error: itemsError } = await supabase.from("invoice_items").insert(
        fields.items.map(({ description, quantity, unit_price, amount }) => ({
          invoice_id: data.id,
          description,
          quantity,
          unit_price,
          amount,
        })),
      );
      // The invoice itself is saved; missing rows can be added in Edit
      if (itemsError) console.error("[Webhook] Saving line items failed:", itemsError.message);
    }

    return data;
  }

  private async sendConfirmation(
    userId: string,
    invoice: { id: string; invoice_number: string; status: string; duplicate_status: string },
  ) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("email")
      .eq("id", userId)
      .single();
    if (!profile?.email) return;

    const link = `${env.frontendUrl}/invoices/${invoice.id}`;
    const notes = [
      invoice.status === "needs_review" &&
        "Some details could not be read automatically. Please review them.",
      invoice.duplicate_status === "suspected" &&
        "This looks like a duplicate of an invoice you already have.",
    ].filter(Boolean);

    await sendEmail({
      to: profile.email,
      subject: `Invoice ${invoice.invoice_number} added`,
      text: [`Your invoice ${invoice.invoice_number} has been added.`, ...notes, "", `View it: ${link}`].join("\n"),
    });
  }

  /**
   * Extract a plain email address from a "Name <email>" format string.
   */
  private extractEmailAddress(fromField: string): string {
    const match = fromField.match(/<([^>]+)>/);
    return match ? match[1] : fromField.trim();
  }
}
