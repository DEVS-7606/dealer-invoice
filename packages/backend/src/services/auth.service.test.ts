import assert from "node:assert/strict";
import { test } from "node:test";
import { allowResetEmail } from "./auth.service.js";

test("reset email is throttled to one a minute per address", () => {
  const t = 1_000_000;
  assert.equal(allowResetEmail("Dealer@Example.com", t), true);
  assert.equal(allowResetEmail("dealer@example.com ", t + 59_000), false); // same address, other casing
  assert.equal(allowResetEmail("other@example.com", t + 1_000), true);
  assert.equal(allowResetEmail("dealer@example.com", t + 60_000), true);
});
