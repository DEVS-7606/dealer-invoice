import { InvoiceRepository } from "../repositories/invoice.repository.js";
import { AuthRepository } from "../repositories/auth.repository.js";
import { ValidationError } from "../errors/AppError.js";
import { sendEmail } from "./email.service.js";
import { isLikelyDuplicate } from "../utils/duplicates.js";
import { formatInr } from "../utils/formatters.js";
import type {
  InvoiceFilters,
  CreateInvoiceRequest,
  UpdateInvoiceRequest,
  PaginatedInvoices,
  DashboardStats,
} from "@invoice-management/shared";

const invoiceRepository = new InvoiceRepository();
const authRepository = new AuthRepository();

type InvoiceRow = Awaited<ReturnType<InvoiceRepository["findById"]>>;

export class InvoiceService {
  async getInvoices(
    userId: string,
    filters: InvoiceFilters,
  ): Promise<PaginatedInvoices> {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const { data, total } = await invoiceRepository.findAll(userId, filters);

    return {
      invoices: data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getInvoiceById(invoiceId: string, userId: string) {
    return invoiceRepository.findById(invoiceId, userId);
  }

  async createInvoice(userId: string, request: CreateInvoiceRequest) {
    const invoice = await invoiceRepository.create({ ...request, user_id: userId });
    return this.flagDuplicate(invoice);
  }

  async updateInvoice(
    invoiceId: string,
    userId: string,
    request: UpdateInvoiceRequest,
  ) {
    const updates: Record<string, unknown> = { ...request };
    if (request.items) {
      // Hand-edited items replace the table read from the PDF
      const current = await invoiceRepository.findById(invoiceId, userId);
      const extracted = { ...(current.extracted_fields ?? {}) };
      delete extracted.table;
      updates.extracted_fields = extracted;
    }
    const invoice = await invoiceRepository.update(invoiceId, userId, updates);
    return this.flagDuplicate(invoice);
  }

  /**
   * Flags (never blocks) a likely duplicate, or clears a stale flag after an edit.
   * A user's decision ("confirmed" / "ignored") is left alone.
   */
  async flagDuplicate(invoice: InvoiceRow): Promise<InvoiceRow> {
    if (["confirmed", "ignored"].includes(invoice.duplicate_status)) return invoice;

    const candidates = await invoiceRepository.findDuplicateCandidates(
      invoice.user_id,
      invoice.id,
      invoice.invoice_number,
      invoice.total_amount,
    );
    const original = candidates.find((c) => isLikelyDuplicate(invoice, c));
    const status = original ? "suspected" : "none";
    const originalId = original?.id ?? null;

    if (status === invoice.duplicate_status && originalId === invoice.duplicate_of_invoice_id) {
      return invoice;
    }
    return invoiceRepository.update(invoice.id, invoice.user_id, {
      duplicate_status: status,
      duplicate_of_invoice_id: originalId,
    });
  }

  async sendReminder(invoiceId: string, userId: string) {
    const invoice = await invoiceRepository.findById(invoiceId, userId);
    if (invoice.status === "paid") {
      throw new ValidationError("This invoice is already paid");
    }
    if (!invoice.vendor?.email) {
      throw new ValidationError("Add an email address to this vendor first");
    }

    const profile = await authRepository.getProfile(userId);
    const sender = profile?.business_name || profile?.username || "Your customer";
    const due = invoice.due_date ? ` due on ${invoice.due_date}` : "";

    const sent = await sendEmail({
      to: invoice.vendor.email,
      replyTo: profile?.email || undefined,
      subject: `Regarding invoice ${invoice.invoice_number}`,
      text:
        `Hello ${invoice.vendor.name},\n\n` +
        `This is regarding invoice ${invoice.invoice_number} for ${formatInr(invoice.total_amount)}${due}. ` +
        `Please reply to this email if anything needs our attention.\n\nRegards,\n${sender}`,
    });
    if (!sent) {
      throw new ValidationError("Email sending is not configured on this server");
    }
  }

  /** Called daily by Vercel Cron. */
  async markOverdueInvoices(): Promise<number> {
    return invoiceRepository.markOverdue(new Date().toISOString().slice(0, 10));
  }

  async deleteInvoice(invoiceId: string, userId: string) {
    return invoiceRepository.delete(invoiceId, userId);
  }

  async getDashboardStats(userId: string): Promise<DashboardStats> {
    const invoices = await invoiceRepository.findForStats(userId);

    const now = new Date();
    const startOfMonth = new Date(
      now.getFullYear(),
      now.getMonth(),
      1,
    ).toISOString();

    const stats: DashboardStats = {
      total_invoices: invoices.length,
      unpaid_amount: 0,
      overdue_amount: 0,
      paid_this_month: 0,
      unpaid_count: 0,
      overdue_count: 0,
      paid_count: 0,
    };

    for (const inv of invoices) {
      const amount = inv.total_amount || 0;

      if (inv.status === "unpaid") {
        stats.unpaid_amount += amount;
        stats.unpaid_count++;
      } else if (inv.status === "overdue") {
        stats.overdue_amount += amount;
        stats.overdue_count++;
      } else if (inv.status === "paid") {
        stats.paid_count++;
        if (inv.paid_at && inv.paid_at >= startOfMonth) {
          stats.paid_this_month += amount;
        }
      }
    }

    return stats;
  }
}
