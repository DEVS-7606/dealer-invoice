import assert from "node:assert/strict";
import { test } from "node:test";
import { allowAuthEmail } from "./auth.service.js";

test("auth emails are throttled to one a minute per address", () => {
  const t = 1_000_000;
  assert.equal(allowAuthEmail("Dealer@Example.com", t), true);
  assert.equal(allowAuthEmail("dealer@example.com ", t + 59_000), false); // same address, other casing
  assert.equal(allowAuthEmail("other@example.com", t + 1_000), true);
  assert.equal(allowAuthEmail("dealer@example.com", t + 60_000), true);
});
