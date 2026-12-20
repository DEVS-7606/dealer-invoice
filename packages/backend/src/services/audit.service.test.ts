import assert from "node:assert/strict";
import { test } from "node:test";
import { summarizeChanges, writeAudit } from "./audit.service.js";

const entry = { owner_id: "o", actor_id: "a", action: "invoice.created", entity: "invoice" as const };

test("a failing audit write is swallowed, so the real action still succeeds", async () => {
  await writeAudit(entry, async () => {
    throw new Error('relation "audit_log" does not exist');
  });
});

test("a working audit write receives the entry", async () => {
  let seen: unknown;
  await writeAudit(entry, async (e) => void (seen = e));
  assert.deepEqual(seen, entry);
});

test("line items collapse to a count in the log", () => {
  assert.deepEqual(summarizeChanges({ status: "paid", items: [{}, {}] }), { status: "paid", items: "2 line items" });
  assert.deepEqual(summarizeChanges({ status: "paid" }), { status: "paid" });
});
