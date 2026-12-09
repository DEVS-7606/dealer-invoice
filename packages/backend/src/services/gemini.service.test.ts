import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeGeminiResult } from "./gemini.service.js";

const invoice = {
  invoice_number: "SGA/2026/0147",
  invoice_date: "2026-12-01",
  due_date: "2026-12-31",
  vendor_name: "Shree Ganesh Auto Parts",
  vendor_gstin: "27abkfs4821m1z3",
  buyer_gstin: "not-a-gstin",
  subtotal: 52000,
  cgst_amount: 4680,
  sgst_amount: 4680,
  igst_amount: null,
  total_amount: 61360,
  columns: ["Sr", "Particulars", "HSN/SAC", "Batch", "Qty", "Rate", "Disc %", "Amount"],
  items: [
    { cells: ["1", "Brake Pad Set", "87083000", "B-77", "20 Nos", "1,250.00", "", "25,000.00"], description: "Brake Pad Set", quantity: 20, unit_price: 1250, amount: 25000 },
    { cells: ["2", "Engine Oil", "27101980", "", "12", "2,100.00", "", "25,200.00"], description: "Engine Oil", quantity: 12, unit_price: 2100, amount: 25200 },
    { cells: ["3", "Air Filter", "84213100"], description: "Air Filter", quantity: 15, unit_price: 120, amount: 1800 },
  ],
};

test("keeps the printed columns and verifies a consistent invoice", () => {
  const f = normalizeGeminiResult(invoice);
  assert.equal(f.verified, true);
  assert.equal(f.tax_total, 9360);
  assert.deepEqual(f.gstins, ["27ABKFS4821M1Z3"]); // uppercased; invalid buyer GSTIN dropped
  assert.equal(f.vendor_gstin, "27ABKFS4821M1Z3");
  assert.deepEqual(f.table?.columns, invoice.columns);
  assert.deepEqual(f.table?.rows[0], ["1", "Brake Pad Set", "87083000", "B-77", "20 Nos", "1,250.00", "", "25,000.00"]);
  // Short rows are padded so every row lines up with the headers
  assert.deepEqual(f.table?.rows[2], ["3", "Air Filter", "84213100", "", "", "", "", ""]);
  assert.deepEqual(f.items[0], { description: "Brake Pad Set", quantity: 20, unit_price: 1250, amount: 25000 });
});

test("no table without headers", () => {
  assert.equal(normalizeGeminiResult({ ...invoice, columns: [] }).table, undefined);
});

test("flags (but keeps) data that doesn't add up", () => {
  const f = normalizeGeminiResult({ ...invoice, total_amount: 70000 });
  assert.equal(f.verified, false);
  assert.equal(f.total_amount, 70000);
  assert.equal(f.items.length, 3);
});

test("flags missing total and rejects junk values", () => {
  const f = normalizeGeminiResult({ invoice_date: "31/02/2026", subtotal: -5, items: "nope" });
  assert.equal(f.verified, false);
  assert.equal(f.invoice_date, undefined);
  assert.equal(f.subtotal, undefined);
  assert.deepEqual(f.items, []);
});

test("accepts row amounts that include GST", () => {
  const f = normalizeGeminiResult({
    total_amount: 1180, subtotal: 1000, igst_amount: 180,
    columns: ["Service", "Amount"],
    items: [{ cells: ["Service", "1,180.00"], description: "Service", quantity: 1, unit_price: 1000, amount: 1180 }],
  });
  assert.equal(f.verified, true);
});

test("never takes the buyer's GSTIN as the vendor's", () => {
  const f = normalizeGeminiResult({ ...invoice, vendor_gstin: null, buyer_gstin: "27ABKFS4821M1Z3" });
  assert.equal(f.vendor_gstin, undefined);
});
