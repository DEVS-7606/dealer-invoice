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
    subtotal: 10000,
    cgst_amount: 900,
    sgst_amount: 900,
    igst_amount: undefined,
    tax_total: 1800,
    items: [],
    gstins: ["27ABCDE1234F1Z5", "29PQRSX5678K1Z2"],
  });
});

test("reads an IGST breakdown with round-off", () => {
  const text = "Taxable Value 25,000.00\nIGST (18%) 4,500.00\nRound Off 0.40\nGrand Total 29,500.40";
  const f = extractFields(text);
  assert.equal(f.subtotal, 25000);
  assert.equal(f.igst_amount, 4500);
  assert.equal(f.cgst_amount, undefined);
  assert.equal(f.tax_total, 4500);
});

test("drops a breakdown that doesn't add up to the total", () => {
  const f = extractFields("Sub Total 1,000.00\nCGST @ 9% 90.00\nGrand Total 5,000.00");
  assert.equal(f.total_amount, 5000);
  assert.equal(f.subtotal, undefined);
  assert.equal(f.cgst_amount, undefined);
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
    items: [],
    gstins: [],
  });
});

test("extracts product rows and skips lines that don't add up", () => {
  const text = [
    "# Description HSN Qty Rate Amount",
    "1 Brake Pad Set (Front) 87083000 20 1,250.00 25,000.00",
    "2. Engine Oil 5W-30, 4 Litre 27101980 12 Nos 2,100.00 25,200.00",
    "Air Filter 3 120.50 361.50",
    "Sub Total 52,000.00",
    "Bank A/c 5020 1,000.00 9,999.00",
  ].join("\n");

  assert.deepEqual(extractFields(text).items, [
    { description: "Brake Pad Set (Front)", hsn: "87083000", quantity: 20, unit_price: 1250, amount: 25000 },
    { description: "Engine Oil 5W-30, 4 Litre", hsn: "27101980", quantity: 12, unit_price: 2100, amount: 25200 },
    { description: "Air Filter", hsn: undefined, quantity: 3, unit_price: 120.5, amount: 361.5 },
  ]);
});
