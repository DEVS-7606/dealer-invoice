import {
  Router,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { timingSafeEqual } from "crypto";
import multer from "multer";
import { env } from "../config/env.js";
import { WebhookController } from "../controllers/webhook.controller.js";

const router = Router();
const webhookController = new WebhookController();

/**
 * Multer config for handling SendGrid's multipart/form-data payload.
 * SendGrid sends attachments as file fields (attachment1, attachment2, etc.)
 * We store them in memory since we immediately upload to Supabase Storage.
 */
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max per file
    files: 5, // max 5 attachments
  },
});

/**
 * SendGrid Inbound Parse sends the credentials in its destination URL
 * (https://user:password@host/api/webhook/email) as Basic auth. Without this
 * check anyone could post fake invoices into any account. Required in
 * production; skipped locally when INBOUND_WEBHOOK_AUTH is unset.
 */
export function isAuthorizedWebhook(header: string | undefined, expected: string): boolean {
  if (!expected) return process.env.VERCEL !== "1";
  const given = Buffer.from(header ?? "");
  const wanted = Buffer.from(`Basic ${Buffer.from(expected).toString("base64")}`);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}

/**
 * POST /api/webhook/email
 *
 * Called by SendGrid directly (Basic auth, see above).
 * SendGrid sends multipart/form-data with email fields + attachments.
 */
router.post(
  "/email",
  (req: Request, res: Response, next: NextFunction) => {
    // Checked before multer so unauthorized requests never buffer attachments
    if (isAuthorizedWebhook(req.headers.authorization, env.inboundWebhookAuth)) return next();
    console.warn("[Webhook] Rejected unauthorized inbound email request");
    res.status(401).json({ error: "Unauthorized" });
  },
  upload.any(),
  (req: Request, res: Response, next: NextFunction) =>
    webhookController.handleInboundEmail(req, res, next),
);

export default router;
