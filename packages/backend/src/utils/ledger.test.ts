import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLedger, type LedgerRow } from "./ledger.js";

const row = (o: Partial<LedgerRow>): LedgerRow => ({
  vendor_id: "v1",
  total_amount: 100,
  status: "unpaid",
  due_date: "2026-12-31",
  ...o,
});

test("paid invoices are not owed", () => {
  assert.deepEqual(buildLedger([row({ status: "paid" })], "2026-12-20"), []);
});

test("sums owed per vendor, biggest first", () => {
  const out = buildLedger(
    [row({ vendor_id: "a", total_amount: 100 }), row({ vendor_id: "b", total_amount: 500 }), row({ vendor_id: "a", total_amount: 50 })],
    "2026-12-20",
  );
  assert.deepEqual(out.map((e) => [e.vendor_id, e.owed, e.invoice_count]), [["b", 500, 1], ["a", 150, 2]]);
});

test("overdue is the stored status or an unpaid invoice past due", () => {
  const [e] = buildLedger(
    [
      row({ status: "overdue", due_date: null, total_amount: 10 }),
      row({ due_date: "2026-12-19", total_amount: 20 }),
      row({ due_date: "2026-12-20", total_amount: 40 }), // due today is not late yet
    ],
    "2026-12-20",
  );
  assert.equal(e.owed, 70);
  assert.equal(e.overdue, 30);
  assert.equal(e.overdue_count, 2);
});

test("needs_review is counted but not added to amounts", () => {
  const [e] = buildLedger([row({ status: "needs_review", total_amount: 999 }), row({ total_amount: 1 })], "2026-12-20");
  assert.equal(e.owed, 1);
  assert.equal(e.review_count, 1);
});

test("invoices without a vendor get their own entry; null amounts count as 0", () => {
  const [e] = buildLedger([row({ vendor_id: null, total_amount: null })], "2026-12-20");
  assert.equal(e.vendor_id, null);
  assert.equal(e.owed, 0);
  assert.equal(e.invoice_count, 1);
});
