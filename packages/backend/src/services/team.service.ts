import { createHash, randomBytes } from "crypto";
import { env } from "../config/env.js";
import { AppError, ValidationError } from "../errors/AppError.js";
import { AuthRepository } from "../repositories/auth.repository.js";
import { TeamRepository } from "../repositories/team.repository.js";
import { writeAudit } from "./audit.service.js";
import { sendEmail } from "./email.service.js";

const teamRepository = new TeamRepository();
const authRepository = new AuthRepository();

const INVITE_DAYS = 7;
const MAX_PENDING_INVITES = 20; // keeps a stolen session from turning invites into a mail cannon

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export class TeamService {
  async getTeam(ownerId: string) {
    const [members, invites] = await Promise.all([
      teamRepository.listMembers(ownerId),
      teamRepository.listPendingInvites(ownerId),
    ]);
    const profiles = await teamRepository.profilesByIds(members.map((m) => m.member_user_id));
    return {
      members: members.map((m) => {
        const p = profiles.find((x) => x.id === m.member_user_id);
        return { user_id: m.member_user_id, email: p?.email ?? "", username: p?.username ?? "", role: m.role, joined_at: m.created_at };
      }),
      invites,
    };
  }

  /** Businesses this person was invited into. A failure (e.g. the SQL not run yet) must not break sign-in. */
  async getBusinesses(memberId: string) {
    try {
      const memberships = await teamRepository.listMembershipsFor(memberId);
      const profiles = await teamRepository.profilesByIds(memberships.map((m) => m.owner_id));
      return memberships.map((m) => ({
        owner_id: m.owner_id,
        business_name: profiles.find((p) => p.id === m.owner_id)?.business_name || "Business",
        role: m.role,
      }));
    } catch (err) {
      console.error("[Team] Could not load businesses:", err);
      return [];
    }
  }

  async invite(ownerId: string, rawEmail: string) {
    const email = rawEmail.trim().toLowerCase();
    const owner = await authRepository.getProfile(ownerId);
    if (owner?.email?.toLowerCase() === email) throw new ValidationError("That's your own email");

    const pending = await teamRepository.listPendingInvites(ownerId);
    if (pending.filter((i) => i.email !== email).length >= MAX_PENDING_INVITES) {
      throw new ValidationError("Too many pending invites. Cancel some first.");
    }

    const token = randomBytes(32).toString("base64url");
    await teamRepository.replaceInvite({
      owner_id: ownerId,
      email,
      token_hash: hashToken(token),
      expires_at: new Date(Date.now() + INVITE_DAYS * 86_400_000).toISOString(),
    });

    const link = `${env.frontendUrl}/accept-invite?token=${token}`;
    const business = owner?.business_name || "a business";
    const emailSent = await sendEmail({
      to: email,
      subject: `${business} invited you to Dealers Invoice`,
      text: `${business} invited you to view their invoices and mark them paid as an accountant.\n\nAccept the invite (sign in or create an account with this email address):\n${link}\n\nThe link works for ${INVITE_DAYS} days.`,
    }).catch((err: Error) => {
      console.error("[Team] Invite email failed:", err.message);
      return false;
    });

    // The link goes back to the owner too: the token only works for the invited email, and it is the fallback when mail fails
    return { email, link, email_sent: emailSent };
  }

  async revokeInvite(ownerId: string, inviteId: string) {
    await teamRepository.deleteInvite(ownerId, inviteId);
  }

  async removeMember(ownerId: string, memberId: string) {
    await teamRepository.removeMember(ownerId, memberId);
  }

  async acceptInvite(actorId: string, actorEmail: string, token: string) {
    const invalid = new AppError(400, "INVITE_INVALID", "This invite link is invalid or has expired");
    const invite = await teamRepository.findInviteByHash(hashToken(token));
    if (!invite || invite.accepted_at || new Date(invite.expires_at) < new Date()) throw invalid;
    if (invite.email !== actorEmail.trim().toLowerCase()) {
      throw new AppError(403, "INVITE_EMAIL_MISMATCH", "This invite was sent to a different email address. Sign in with the email it was sent to.");
    }
    if (invite.owner_id === actorId) throw new ValidationError("You can't join your own business");

    // Redeem first so racing requests can't both use one link; only the winner adds the member
    if (!(await teamRepository.markAccepted(invite.id))) throw invalid;
    await teamRepository.addMember(invite.owner_id, actorId);
    await writeAudit({ owner_id: invite.owner_id, actor_id: actorId, action: "team.member_joined", entity: "team", entity_id: actorId, label: actorEmail.trim().toLowerCase() });
    return { owner_id: invite.owner_id };
  }
}
