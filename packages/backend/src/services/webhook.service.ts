import { env } from "../config/env.js";
import { supabase } from "../config/supabase.js";
import { sendEmail } from "./email.service.js";
import {
  extractFields,
  extractPdfText,
  type ExtractedFields,
} from "./extraction.service.js";
import { extractWithGemini } from "./gemini.service.js";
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
  invoiceId: string;
  status: "created" | "no_user" | "no_attachment";
}

export class WebhookService {
  /**
   * Main entry point for processing an inbound email from SendGrid.
   *
   * Flow:
   * 1. Parse the "to" address to find which user this email belongs to
   * 2. Upload any PDF attachments to Supabase Storage
   * 3. Read the PDF text and extract invoice fields + match the vendor
   * 4. Create the invoice (needs_review unless number, total and vendor were found)
   * 5. Flag duplicates and email the user a confirmation
   */
  async processInboundEmail(
    payload: InboundEmailPayload,
  ): Promise<ProcessResult | null> {
    // Step 1: Find the user from the "to" address
    const userId = await this.resolveUserFromEmail(payload.to);
    if (!userId) {
      console.warn("[Webhook] No user found for email:", payload.to);
      return { invoiceId: "", status: "no_user" };
    }

    // Step 2: Find PDF attachments
    const pdfFiles = payload.files.filter(
      (f) =>
        f.mimetype === "application/pdf" ||
        f.originalname?.toLowerCase().endsWith(".pdf"),
    );

    if (pdfFiles.length === 0) {
      console.warn("[Webhook] No PDF attachments found in email");
      return { invoiceId: "", status: "no_attachment" };
    }

    // Step 3: Process each PDF attachment (usually just one)
    // For v1, we process the first PDF only
    const file = pdfFiles[0];
    const fileUrl = await this.uploadToStorage(userId, file);

    // Step 4: Extract fields. Gemini reads any layout (and scans); the regex
    // reader is the fallback when Gemini is unconfigured or fails.
    const text = await extractPdfText(file.buffer).catch((err: Error) => {
      console.warn("[Webhook] PDF text extraction failed:", err.message);
      return "";
    });
    const aiFields = await extractWithGemini(file.buffer).catch((err: Error) => {
      console.warn("[Webhook] Gemini extraction failed, using regex:", err.message);
      return null;
    });
    const fields = aiFields ?? extractFields(text);
    const extractor = aiFields ? "gemini" : text ? "regex" : "none";
    const senderEmail = this.extractEmailAddress(payload.from);
    const vendor = await this.matchVendor(userId, fields.gstins, senderEmail);

    // Step 5: Create the invoice, then flag duplicates
    const created = await this.createInvoice({
      userId,
      fileUrl,
      senderEmail,
      subject: payload.subject,
      text,
      fields,
      vendor,
      extractor,
    });
    const invoice = await invoiceService.flagDuplicate(created);

    console.log("[Webhook] Invoice created:", invoice.id);

    // Step 6: Confirmation email (never fails the webhook)
    await this.sendConfirmation(userId, invoice).catch((err: Error) =>
      console.error("[Webhook] Confirmation email failed:", err.message),
    );

    return { invoiceId: invoice.id, status: "created" };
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
   * Vendor matching order (docs/data-model.md): GSTIN exact, then sender email.
   */
  private async matchVendor(
    userId: string,
    gstins: string[],
    senderEmail: string,
  ): Promise<VendorMatch | null> {
    const { data: vendors, error } = await supabase
      .from("vendors")
      .select("id, gstin, email, default_payment_terms_days")
      .eq("user_id", userId);

    if (error || !vendors) return null;

    const byGstin = vendors.find((v) => v.gstin && gstins.includes(v.gstin.toUpperCase()));
    const byEmail = vendors.find(
      (v) => v.email && v.email.toLowerCase() === senderEmail.toLowerCase(),
    );
    return byGstin ?? byEmail ?? null;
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
