import { apiClient } from "@/services/api-client";
import type { InviteResult, TeamOverview } from "@/types";

export const teamApi = {
  getTeam: () => apiClient.get<TeamOverview>("/team"),
  invite: (email: string) => apiClient.post<InviteResult>("/team/invites", { email }),
  revokeInvite: (id: string) => apiClient.delete(`/team/invites/${id}`),
  removeMember: (userId: string) => apiClient.delete(`/team/members/${userId}`),
  accept: (token: string) => apiClient.post<{ owner_id: string }>("/team/accept", { token }),
};
