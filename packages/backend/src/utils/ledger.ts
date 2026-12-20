import type { VendorLedgerEntry } from "@invoice-management/shared";

export interface LedgerRow {
  vendor_id: string | null;
  total_amount: number | null;
  status: string;
  due_date: string | null;
}

/**
 * Owed per vendor from invoices that aren't paid. "Overdue" is status overdue OR an unpaid
 * invoice past its due date, because the stored status only flips when the scheduled job runs.
 * needs_review invoices are counted separately and kept out of the amounts: their figures aren't confirmed yet.
 * shortcut: assumes every invoice is in one currency (INR); split by currency if non-INR invoices show up.
 */
export function buildLedger(rows: LedgerRow[], today: string): VendorLedgerEntry[] {
  const byVendor = new Map<string | null, VendorLedgerEntry>();

  for (const row of rows) {
    if (row.status === "paid") continue;
    let entry = byVendor.get(row.vendor_id);
    if (!entry) {
      entry = { vendor_id: row.vendor_id, owed: 0, overdue: 0, invoice_count: 0, overdue_count: 0, review_count: 0 };
      byVendor.set(row.vendor_id, entry);
    }

    if (row.status === "needs_review") {
      entry.review_count++;
      continue;
    }

    const amount = row.total_amount ?? 0;
    entry.owed += amount;
    entry.invoice_count++;
    if (row.status === "overdue" || (row.due_date != null && row.due_date < today)) {
      entry.overdue += amount;
      entry.overdue_count++;
    }
  }

  return [...byVendor.values()].sort((a, b) => b.owed - a.owed);
}
