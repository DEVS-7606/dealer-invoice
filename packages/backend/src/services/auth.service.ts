import { AuthRepository } from "../repositories/auth.repository.js";
import { buildForwardingEmail } from "../utils/formatters.js";
import { UnauthorizedError } from "../errors/AppError.js";
import { env } from "../config/env.js";
import { sendEmail } from "./email.service.js";
import type { User } from "@invoice-management/shared";

const authRepository = new AuthRepository();

// shortcut: per-instance memory, so each Vercel instance throttles on its own; move to a table if abused
const lastAuthEmail = new Map<string, number>();

/** At most one reset or confirmation email per address per minute, so the forms can't flood an inbox */
export function allowAuthEmail(email: string, now = Date.now()): boolean {
  const key = email.trim().toLowerCase();
  if (now - (lastAuthEmail.get(key) ?? -Infinity) < 60_000) return false;
  if (lastAuthEmail.size > 10_000) lastAuthEmail.clear();
  lastAuthEmail.set(key, now);
  return true;
}

export class AuthService {
  async login(email: string, password: string) {
    const data = await authRepository.signInWithPassword(email, password);
    const profile = await authRepository.getProfile(data.user.id);

    const user: User = {
      id: data.user.id,
      username: profile?.username || data.user.email?.split("@")[0] || "",
      business_name: profile?.business_name || "",
      email: data.user.email || "",
      forwarding_email: buildForwardingEmail(data.user.id),
    };

    return {
      user,
      token: data.session.access_token,
      refresh_token: data.session.refresh_token,
    };
  }

  async signup(
    email: string,
    password: string,
    businessName: string,
    username: string,
  ) {
    const data = await authRepository.signUp(email, password, {
      business_name: businessName,
      username,
    });

    if (!data.user) {
      throw new Error("Failed to create user");
    }

    const user: User = {
      id: data.user.id,
      username: username || email.split("@")[0],
      business_name: businessName,
      email,
      forwarding_email: buildForwardingEmail(data.user.id),
    };

    return {
      user,
      token: data.session?.access_token || "",
      refresh_token: data.session?.refresh_token || "",
    };
  }

  async getSession(accessToken: string) {
    const supabaseUser = await authRepository.getUser(accessToken);
    const profile = await authRepository.getProfile(supabaseUser.id);

    return {
      user: this.toUser(supabaseUser.id, supabaseUser.email || "", profile),
      authenticated: true,
    };
  }

  async updateProfile(
    accessToken: string,
    updates: Partial<Pick<User, "username" | "business_name" | "phone_e164" | "timezone">>,
  ) {
    const supabaseUser = await authRepository.getUser(accessToken);
    const profile = await authRepository.updateProfile(supabaseUser.id, updates);
    return this.toUser(supabaseUser.id, supabaseUser.email || "", profile);
  }

  async changePassword(accessToken: string, currentPassword: string, newPassword: string) {
    const supabaseUser = await authRepository.getUser(accessToken);
    try {
      await authRepository.signInWithPassword(supabaseUser.email || "", currentPassword);
    } catch {
      throw new UnauthorizedError("Current password is incorrect");
    }
    await authRepository.updatePassword(supabaseUser.id, newPassword);
  }

  async refresh(refreshToken: string) {
    const session = await authRepository.refreshSession(refreshToken);
    return { token: session.access_token, refresh_token: session.refresh_token };
  }

  /** Answers the same way whether or not the account exists, so it can't be used to find accounts */
  async requestPasswordReset(email: string) {
    if (!allowAuthEmail(email)) return;
    const token = await authRepository.createRecoveryToken(email);
    if (!token) return;

    // Built from config, never from the request, so a forged Origin can't redirect the link
    const link = `${env.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
    try {
      await sendEmail({
        to: email,
        subject: "Reset your Dealers Invoice password",
        text: `Open this link to choose a new password:\n\n${link}\n\nThe link works once. If you didn't ask to reset your password, ignore this email.`,
      });
    } catch (error) {
      console.error("[Auth] Reset email failed:", error);
    }
  }

  async resendConfirmation(email: string) {
    if (!allowAuthEmail(email)) return;
    await authRepository.resendConfirmation(email);
  }

  async resetPassword(token: string, newPassword: string) {
    const userId = await authRepository.verifyRecoveryToken(token);
    await authRepository.updatePassword(userId, newPassword);
  }

  private toUser(
    id: string,
    email: string,
    profile: Record<string, string | null> | null,
  ): User {
    return {
      id,
      username: profile?.username || email.split("@")[0] || "",
      business_name: profile?.business_name || "",
      email,
      forwarding_email: buildForwardingEmail(id),
      phone_e164: profile?.phone_e164 ?? null,
      timezone: profile?.timezone ?? null,
    };
  }

  async logout(accessToken: string) {
    await authRepository.signOut(accessToken);
  }
}
