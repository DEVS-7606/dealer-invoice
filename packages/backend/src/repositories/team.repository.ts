import { supabase } from "../config/supabase.js";

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};

export class TeamRepository {
  async isMember(ownerId: string, memberId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("memberships")
      .select("id")
      .eq("owner_id", ownerId)
      .eq("member_user_id", memberId)
      .maybeSingle();
    fail(error);
    return data !== null;
  }

  async listMembers(ownerId: string) {
    const { data, error } = await supabase
      .from("memberships")
      .select("member_user_id, role, created_at")
      .eq("owner_id", ownerId)
      .order("created_at");
    fail(error);
    return data || [];
  }

  /** Businesses a person has been invited into */
  async listMembershipsFor(memberId: string) {
    const { data, error } = await supabase
      .from("memberships")
      .select("owner_id, role")
      .eq("member_user_id", memberId);
    fail(error);
    return data || [];
  }

  async profilesByIds(ids: string[]) {
    if (ids.length === 0) return [];
    const { data, error } = await supabase.from("profiles").select("id, email, username, business_name").in("id", ids);
    fail(error);
    return data || [];
  }

  async addMember(ownerId: string, memberId: string) {
    const { error } = await supabase
      .from("memberships")
      .upsert({ owner_id: ownerId, member_user_id: memberId, role: "accountant" }, { onConflict: "owner_id,member_user_id", ignoreDuplicates: true });
    fail(error);
  }

  async removeMember(ownerId: string, memberId: string) {
    const { error } = await supabase.from("memberships").delete().eq("owner_id", ownerId).eq("member_user_id", memberId);
    fail(error);
  }

  async listPendingInvites(ownerId: string) {
    const { data, error } = await supabase
      .from("team_invites")
      .select("id, email, role, expires_at, created_at")
      .eq("owner_id", ownerId)
      .is("accepted_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });
    fail(error);
    return data || [];
  }

  async replaceInvite(invite: { owner_id: string; email: string; token_hash: string; expires_at: string }) {
    // One pending invite per email: a re-invite replaces the old link
    const { error: delError } = await supabase
      .from("team_invites")
      .delete()
      .eq("owner_id", invite.owner_id)
      .eq("email", invite.email)
      .is("accepted_at", null);
    fail(delError);
    const { error } = await supabase.from("team_invites").insert(invite);
    fail(error);
  }

  async deleteInvite(ownerId: string, inviteId: string) {
    const { error } = await supabase.from("team_invites").delete().eq("owner_id", ownerId).eq("id", inviteId).is("accepted_at", null);
    fail(error);
  }

  async findInviteByHash(tokenHash: string) {
    const { data, error } = await supabase
      .from("team_invites")
      .select("id, owner_id, email, expires_at, accepted_at")
      .eq("token_hash", tokenHash)
      .maybeSingle();
    fail(error);
    return data;
  }

  /** True only for the call that flips it, so a link can't be redeemed twice by racing requests */
  async markAccepted(inviteId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("team_invites")
      .update({ accepted_at: new Date().toISOString() })
      .eq("id", inviteId)
      .is("accepted_at", null)
      .select("id");
    fail(error);
    return (data?.length ?? 0) > 0;
  }
}
