import assert from "node:assert/strict";
import { test } from "node:test";
import { isAuthorizedWebhook } from "../routes/webhook.routes.js";
import { parseGmailForwardingConfirmation } from "./webhook.service.js";

const basic = (creds: string) => `Basic ${Buffer.from(creds).toString("base64")}`;

test("webhook accepts only the configured Basic credentials", () => {
  assert.equal(isAuthorizedWebhook(basic("sendgrid:s3cret"), "sendgrid:s3cret"), true);
  assert.equal(isAuthorizedWebhook(basic("sendgrid:wrong"), "sendgrid:s3cret"), false);
  assert.equal(isAuthorizedWebhook(undefined, "sendgrid:s3cret"), false);
});

test("webhook without configured credentials is closed in production only", () => {
  const vercel = process.env.VERCEL;
  try {
    process.env.VERCEL = "1";
    assert.equal(isAuthorizedWebhook(undefined, ""), false);
    delete process.env.VERCEL;
    assert.equal(isAuthorizedWebhook(undefined, ""), true);
  } finally {
    if (vercel === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = vercel;
  }
});

test("passes on Gmail's code and Google link only", () => {
  const body = `Confirmation code: 482913757

To allow invoices-1a2b3c4d@dealerinvoice.co.in to automatically receive messages, please click the link below to confirm the request:

https://mail-settings.google.com/mail/vf-%5BANGjdJ9abc%5D-xyz

If you click the link and it appears to be broken, see https://evil.example/phish`;
  assert.deepEqual(parseGmailForwardingConfirmation(body), {
    code: "482913757",
    link: "https://mail-settings.google.com/mail/vf-%5BANGjdJ9abc%5D-xyz",
  });
});

test("reads the link out of HTML-only mail and ignores unrelated mail", () => {
  assert.deepEqual(
    parseGmailForwardingConfirmation('<a href="https://mail.google.com/mail/vf-abc">confirm</a>'),
    { code: undefined, link: "https://mail.google.com/mail/vf-abc" },
  );
  assert.equal(parseGmailForwardingConfirmation("Please pay https://evil.example now"), null);
});
