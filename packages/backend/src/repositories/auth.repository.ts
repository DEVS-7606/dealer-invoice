import { authClient, supabase } from "../config/supabase.js";
import { AppError, UnauthorizedError } from "../errors/AppError.js";
import { env } from "../config/env.js";

// Map Supabase auth error codes to proper HTTP status codes
function mapAuthError(message: string, code?: string): AppError {
  const msg = message.toLowerCase();
  if (
    code === "invalid_credentials" ||
    msg.includes("invalid login credentials")
  ) {
    return new UnauthorizedError("Invalid email or password");
  }
  if (code === "email_not_confirmed" || msg.includes("email not confirmed")) {
    return new AppError(
      401,
      "EMAIL_NOT_CONFIRMED",
      "Please confirm your email before logging in",
    );
  }
  if (
    msg.includes("user already registered") ||
    msg.includes("already been registered")
  ) {
    return new AppError(
      409,
      "EMAIL_IN_USE",
      "An account with this email already exists",
    );
  }
  return new AppError(400, "AUTH_ERROR", message);
}

export class AuthRepository {
  async signInWithPassword(email: string, password: string) {
    const { data, error } = await authClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      throw mapAuthError(error.message, error.code);
    }

    return data;
  }

  async signUp(
    email: string,
    password: string,
    metadata: Record<string, string>,
  ) {
    const { data, error } = await authClient.auth.signUp({
      email,
      password,
      // Supabase falls back to its Site URL if this isn't in Auth > URL Configuration > Redirect URLs
      options: { data: metadata, emailRedirectTo: `${env.frontendUrl}/login?confirmed=1` },
    });

    if (error) {
      throw mapAuthError(error.message, error.code);
    }

    return data;
  }

  async signOut(accessToken: string) {
    const { error } = await supabase.auth.admin.signOut(accessToken);

    if (error) {
      throw new AppError(500, "SIGNOUT_ERROR", error.message);
    }
  }

  async getUser(accessToken: string) {
    const { data, error } = await supabase.auth.getUser(accessToken);

    if (error) {
      throw new UnauthorizedError(error.message);
    }

    return data.user;
  }

  async getProfile(userId: string) {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    if (error && error.code !== "PGRST116") {
      throw new AppError(500, "PROFILE_FETCH_ERROR", error.message);
    }

    return data;
  }

  async updateProfile(userId: string, updates: Record<string, unknown>) {
    const { data, error } = await supabase
      .from("profiles")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", userId)
      .select("*")
      .single();

    if (error?.code === "23505") {
      throw new AppError(409, "USERNAME_TAKEN", "That username is already taken");
    }
    if (error) {
      throw new AppError(500, "PROFILE_UPDATE_ERROR", error.message);
    }

    return data;
  }

  async resendConfirmation(email: string) {
    const { error } = await authClient.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${env.frontendUrl}/login?confirmed=1` },
    });

    // Logged, not thrown: the answer mustn't reveal whether the account exists
    if (error) console.warn("[Auth] Confirmation not resent:", error.message);
  }

  async refreshSession(refreshToken: string) {
    const { data, error } = await authClient.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error || !data.session) {
      throw new UnauthorizedError("Session expired, sign in again");
    }

    return data.session;
  }

  /** One-time token for our own reset link; null when no account has this email */
  async createRecoveryToken(email: string): Promise<string | null> {
    const { data, error } = await supabase.auth.admin.generateLink({
      type: "recovery",
      email,
    });

    if (error) {
      console.warn("[Auth] No recovery link:", error.message);
      return null;
    }

    return data.properties.hashed_token;
  }

  /** Spends the token and returns whose it was */
  async verifyRecoveryToken(tokenHash: string): Promise<string> {
    const { data, error } = await authClient.auth.verifyOtp({
      type: "recovery",
      token_hash: tokenHash,
    });

    if (error || !data.user) {
      throw new AppError(
        400,
        "INVALID_RESET_LINK",
        "This reset link is invalid or has expired. Request a new one.",
      );
    }

    return data.user.id;
  }

  async updatePassword(userId: string, password: string) {
    const { error } = await supabase.auth.admin.updateUserById(userId, {
      password,
    });

    if (error) {
      throw mapAuthError(error.message, error.code);
    }
  }
}
