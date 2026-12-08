import assert from "node:assert/strict";
import { test } from "node:test";
import { extractFields, parseDate } from "./extraction.service.js";

test("parseDate handles Indian formats", () => {
  assert.equal(parseDate("05/03/2026"), "2026-03-05");
  assert.equal(parseDate("5-Mar-2026"), "2026-03-05");
  assert.equal(parseDate("05 March 2026"), "2026-03-05");
  assert.equal(parseDate("2026-03-05"), "2026-03-05");
  assert.equal(parseDate("31/02/2026"), undefined);
});

test("extracts fields from a Tally-style invoice", () => {
  const text = [
    "TAX INVOICE",
    "Sharma Traders",
    "GSTIN: 27ABCDE1234F1Z5",
    "Buyer GSTIN: 29PQRSX5678K1Z2",
    "Invoice No. : ST/2026/0042",
    "Invoice Date: 05-03-2026",
    "Due Date: 04/04/2026",
    "Sub Total 10,000.00",
    "CGST @9% 900.00",
    "SGST @9% 900.00",
    "Total Tax 1,800.00",
    "Grand Total ₹ 11,800.00",
  ].join("\n");

  assert.deepEqual(extractFields(text), {
    invoice_number: "ST/2026/0042",
    invoice_date: "2026-03-05",
    due_date: "2026-04-04",
    total_amount: 11800,
    gstins: ["27ABCDE1234F1Z5", "29PQRSX5678K1Z2"],
  });
});

test("handles values on the next line and plain Total", () => {
  const text = "Invoice #\nINV-881\nDate\n12.01.2026\nSubtotal 500\nTotal Tax 90\nTotal 590.00";
  const f = extractFields(text);
  assert.equal(f.invoice_number, "INV-881");
  assert.equal(f.invoice_date, "2026-01-12");
  assert.equal(f.due_date, undefined);
  assert.equal(f.total_amount, 590);
});

test("returns empty fields for unrelated text", () => {
  assert.deepEqual(extractFields("hello world"), {
    invoice_number: undefined,
    invoice_date: undefined,
    due_date: undefined,
    total_amount: undefined,
    gstins: [],
  });
});
