import { AuthRepository } from "../repositories/auth.repository.js";
import { buildForwardingEmail } from "../utils/formatters.js";
import { UnauthorizedError } from "../errors/AppError.js";
import type { User } from "@invoice-management/shared";

const authRepository = new AuthRepository();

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

    return { user, token: data.session.access_token };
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

    return { user, token: data.session?.access_token || "" };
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
