import assert from "node:assert/strict";
import { test } from "node:test";
import { isLikelyDuplicate, type DuplicateKey } from "./duplicates.js";

const base: DuplicateKey = {
  vendor_id: "v1",
  invoice_number: "INV-1",
  total_amount: 1000,
  invoice_date: "2026-03-01",
};

test("rule 1: same vendor + same number (case-insensitive)", () => {
  assert.ok(isLikelyDuplicate(base, { ...base, invoice_number: "inv-1 ", total_amount: 5 }));
});

test("rule 2: same vendor + total + date", () => {
  assert.ok(isLikelyDuplicate(base, { ...base, invoice_number: "OTHER" }));
});

test("rule 3: same number + total, any vendor", () => {
  assert.ok(isLikelyDuplicate(base, { ...base, vendor_id: null, invoice_date: null }));
});

test("no vendor never matches on vendor rules", () => {
  const a = { ...base, vendor_id: null };
  assert.equal(isLikelyDuplicate(a, { ...a, invoice_number: "OTHER" }), false);
});

test("different bills don't match", () => {
  assert.equal(isLikelyDuplicate(base, { ...base, invoice_number: "INV-2", total_amount: 999 }), false);
});
