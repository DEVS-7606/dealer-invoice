import type { Request } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { AuditRepository, type AuditEntry } from "../repositories/audit.repository.js";
import { TeamRepository } from "../repositories/team.repository.js";

const auditRepository = new AuditRepository();
const teamRepository = new TeamRepository();

/**
 * Records an entry. It never throws: the action already happened, and a missing table
 * (SQL not run yet) or a database blip must not turn it into a 500.
 * Callers await it, because a serverless function can freeze before a background insert finishes.
 */
export async function writeAudit(
  entry: AuditEntry,
  insert: (e: AuditEntry) => Promise<void> = (e) => auditRepository.insert(e),
): Promise<void> {
  try {
    await insert(entry);
  } catch (err) {
    console.error("[Audit] Could not record", entry.action, err instanceof Error ? err.message : err);
  }
}

/** Entry for the signed-in person acting on the business they are working in */
export function auditRequest(
  req: Request,
  action: string,
  entity: AuditEntry["entity"],
  entityId: string | null,
  label: string | null,
  changes: Record<string, unknown> = {},
) {
  const { userId, actorId } = req as AuthenticatedRequest;
  return writeAudit({ owner_id: userId, actor_id: actorId, action, entity, entity_id: entityId, label, changes });
}

/** Edit body for the log: line items collapse to a count */
export function summarizeChanges(body: Record<string, unknown>): Record<string, unknown> {
  const { items, ...rest } = body;
  return Array.isArray(items) ? { ...rest, items: `${items.length} line items` } : rest;
}

export class AuditService {
  async list(ownerId: string, entityId?: string) {
    const rows = await auditRepository.list(ownerId, entityId);
    const actorIds = [...new Set(rows.map((r) => r.actor_id).filter((id): id is string => id !== null))];
    const profiles = await teamRepository.profilesByIds(actorIds);
    return rows.map(({ actor_id, ...row }) => ({
      ...row,
      actor: actor_id === null ? "Email inbox" : profiles.find((p) => p.id === actor_id)?.email || "Removed user",
    }));
  }
}
