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
  items: [
    { description: "Brake Pad Set", hsn: "87083000", quantity: 20, unit: "Nos", unit_price: 1250, discount: null, gst_rate: 18, amount: 25000 },
    { description: "Engine Oil", hsn: "27101980", quantity: 12, unit_price: 2100, amount: 25200 },
    { description: "Air Filter", quantity: 15, unit_price: 120, amount: 1800 },
  ],
};

test("keeps every column and verifies a consistent invoice", () => {
  const f = normalizeGeminiResult(invoice);
  assert.equal(f.verified, true);
  assert.equal(f.tax_total, 9360);
  assert.deepEqual(f.gstins, ["27ABKFS4821M1Z3"]); // uppercased; invalid buyer GSTIN dropped
  assert.deepEqual(f.items[0], {
    description: "Brake Pad Set", hsn: "87083000", unit: "Nos", quantity: 20,
    unit_price: 1250, discount: undefined, gst_rate: 18, amount: 25000,
  });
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
    items: [{ description: "Service", quantity: 1, unit_price: 1000, amount: 1180 }],
  });
  assert.equal(f.verified, true);
});
