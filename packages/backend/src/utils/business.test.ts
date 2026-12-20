import assert from "node:assert/strict";
import { test } from "node:test";
import { isMarkPaidOnly, resolveBusiness } from "./business.js";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

test("no header or own id means your own business, without a lookup", async () => {
  const never = async () => assert.fail("should not look up a membership");
  assert.deepEqual(await resolveBusiness(A, undefined, never), { ownerId: A, role: "owner" });
  assert.deepEqual(await resolveBusiness(A, A, never), { ownerId: A, role: "owner" });
});

test("another business needs a membership", async () => {
  assert.deepEqual(await resolveBusiness(A, B, async (o, m) => o === B && m === A), { ownerId: B, role: "accountant" });
  assert.equal(await resolveBusiness(A, B, async () => false), null);
});

test("a malformed id is refused without a lookup", async () => {
  assert.equal(await resolveBusiness(A, "not-a-uuid", async () => assert.fail("no lookup")), null);
});

test("accountants may only mark paid", () => {
  assert.ok(isMarkPaidOnly({ status: "paid", paid_at: "2026-12-20T00:00:00.000Z", payment_reference: "UTR1" }));
  assert.ok(isMarkPaidOnly({ status: "paid" }));
  assert.ok(!isMarkPaidOnly({ status: "unpaid" }));
  assert.ok(!isMarkPaidOnly({ status: "paid", total_amount: 1 }));
  assert.ok(!isMarkPaidOnly({ paid_at: "x" }));
  assert.ok(!isMarkPaidOnly({ duplicate_status: "ignored" }));
  assert.ok(!isMarkPaidOnly(undefined));
});
