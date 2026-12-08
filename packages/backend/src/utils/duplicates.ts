export interface DuplicateKey {
  vendor_id: string | null;
  invoice_number: string;
  total_amount: number;
  invoice_date: string | null;
}

/** The three duplicate rules from docs/execution-plan.md (Phase 4, Step 4). */
export function isLikelyDuplicate(a: DuplicateKey, b: DuplicateKey): boolean {
  const sameVendor = a.vendor_id !== null && a.vendor_id === b.vendor_id;
  const sameNumber =
    a.invoice_number.trim().toLowerCase() === b.invoice_number.trim().toLowerCase();
  const sameTotal = Number(a.total_amount) === Number(b.total_amount);
  const sameDate = a.invoice_date !== null && a.invoice_date === b.invoice_date;

  return (
    (sameVendor && sameNumber) ||
    (sameVendor && sameTotal && sameDate) ||
    (sameNumber && sameTotal)
  );
}
