import { apiClient } from "@/services/api-client";
import type { AuditItem } from "@/types";

export const auditApi = {
  list: () => apiClient.get<AuditItem[]>("/audit"),
};
