import assert from "node:assert/strict";
import { test } from "node:test";
import type { Request, Response } from "express";
import { ownerOnly, ownerOrMarkPaid } from "./role.middleware.js";

// Runs a guard and reports whether it let the request through or answered 403
function run(guard: typeof ownerOnly, role: string, body: unknown = {}) {
  let status = 0;
  let passed = false;
  const res = { status: (s: number) => ((status = s), { json: () => undefined }) } as unknown as Response;
  guard({ role, body } as unknown as Request, res, () => (passed = true));
  return { passed, status };
}

test("ownerOnly: owner passes, accountant gets 403", () => {
  assert.equal(run(ownerOnly, "owner").passed, true);
  assert.deepEqual(run(ownerOnly, "accountant"), { passed: false, status: 403 });
});

test("ownerOrMarkPaid: accountant may mark paid and nothing else", () => {
  assert.equal(run(ownerOrMarkPaid, "accountant", { status: "paid", paid_at: "2026-12-20T00:00:00.000Z" }).passed, true);
  assert.deepEqual(run(ownerOrMarkPaid, "accountant", { status: "paid", total_amount: 1 }), { passed: false, status: 403 });
  assert.equal(run(ownerOrMarkPaid, "owner", { total_amount: 1 }).passed, true);
});
