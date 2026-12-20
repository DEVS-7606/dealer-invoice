import type { NextFunction, Request, Response } from "express";
import { isMarkPaidOnly } from "../utils/business.js";
import type { AuthenticatedRequest } from "./auth.middleware.js";

const forbidden = (res: Response) =>
  res.status(403).json({ error: "FORBIDDEN", message: "Your role doesn't allow this" });

export function ownerOnly(req: Request, res: Response, next: NextFunction): void {
  if ((req as AuthenticatedRequest).role === "owner") return next();
  forbidden(res);
}

/** For PATCH on invoices: owners edit freely, accountants may only mark paid */
export function ownerOrMarkPaid(req: Request, res: Response, next: NextFunction): void {
  if ((req as AuthenticatedRequest).role === "owner" || isMarkPaidOnly(req.body)) return next();
  forbidden(res);
}
