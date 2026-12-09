import { env } from "../config/env.js";

interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
}

/**
 * Sends plain-text email through Resend's REST API (outgoing only; incoming
 * email still arrives via SendGrid Inbound Parse).
 * Returns false (without throwing) when Resend isn't configured, so
 * local dev and email-less deployments keep working.
 */
export async function sendEmail(message: EmailMessage): Promise<boolean> {
  if (!env.resendApiKey) {
    console.warn("[Email] RESEND_API_KEY not set, skipping:", message.subject);
    return false;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: `Dealers Invoice <${env.emailFrom}>`,
      to: [message.to],
      ...(message.replyTo && { reply_to: message.replyTo }),
      subject: message.subject,
      text: message.text,
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend error ${response.status}: ${await response.text()}`);
  }
  return true;
}
