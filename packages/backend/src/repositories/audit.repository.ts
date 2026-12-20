import { supabase } from "../config/supabase.js";

export interface AuditEntry {
  owner_id: string;
  /** null = no person (an invoice that arrived by email) */
  actor_id: string | null;
  action: string;
  entity: "invoice" | "vendor" | "team";
  entity_id?: string | null;
  /** Readable name (invoice number, vendor name, email) that still makes sense after a delete */
  label?: string | null;
  changes?: Record<string, unknown>;
}

export class AuditRepository {
  async insert(entry: AuditEntry) {
    const { error } = await supabase.from("audit_log").insert(entry);
    if (error) throw new Error(error.message);
  }

  async list(ownerId: string, entityId?: string, limit = 50) {
    let query = supabase
      .from("audit_log")
      .select("id, actor_id, action, entity, entity_id, label, changes, created_at")
      .eq("owner_id", ownerId);
    if (entityId) query = query.eq("entity_id", entityId);

    const { data, error } = await query.order("created_at", { ascending: false }).limit(limit);
    if (error) throw new Error(error.message);
    return data || [];
  }
}
