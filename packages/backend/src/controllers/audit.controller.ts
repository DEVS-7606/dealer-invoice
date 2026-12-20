import type { NextFunction, Request, Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { AuditService } from "../services/audit.service.js";

const auditService = new AuditService();

export async function getAudit(req: Request, res: Response, next: NextFunction) {
  try {
    const entityId = typeof req.query.entity_id === "string" ? req.query.entity_id : undefined;
    res.json({ data: await auditService.list((req as AuthenticatedRequest).userId, entityId) });
  } catch (e) {
    next(e);
  }
}
