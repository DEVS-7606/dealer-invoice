import { env } from "../config/env.js";

interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

/**
 * Sends plain-text email through SendGrid's v3 REST API.
 * Returns false (without throwing) when SendGrid isn't configured, so
 * local dev and email-less deployments keep working.
 */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  if (!env.sendgridApiKey) {
    console.warn("[Email] SENDGRID_API_KEY not set, skipping:", message.subject);
    return false;
  }

  const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.sendgridApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: message.to }] }],
      from: { email: env.emailFrom, name: "Dealers Invoice" },
      ...(message.replyTo && { reply_to: { email: message.replyTo } }),
      subject: message.subject,
      content: [{ type: "text/plain", value: message.text }],
    }),
  });

  if (!response.ok) {
    throw new Error(`SendGrid error ${response.status}: ${await response.text()}`);
  }
  return true;
}
