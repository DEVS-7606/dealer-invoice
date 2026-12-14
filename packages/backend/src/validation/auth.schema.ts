import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const signupSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  business_name: z.string().optional(),
  username: z
    .string()
    .min(2, "Username must be at least 2 characters")
    .optional(),
});

export const updateProfileSchema = z
  .object({
    username: z.string().trim().min(2, "Username must be at least 2 characters"),
    business_name: z.string().trim(),
    phone_e164: z
      .string()
      .regex(/^\+[1-9]\d{6,14}$/, "Phone must be in international format, e.g. +919876543210")
      .nullable(),
    timezone: z.string().nullable(),
  })
  .partial()
  .strict();

export const refreshSchema = z.object({
  refresh_token: z.string().min(1, "Refresh token is required"),
});

/** Forgot password and resend confirmation */
export const emailSchema = z.object({
  email: z.string().email("Invalid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  new_password: z.string().min(8, "Password must be at least 8 characters"),
});

export const changePasswordSchema = z.object({
  current_password: z.string().min(1, "Current password is required"),
  new_password: z.string().min(8, "Password must be at least 8 characters"),
});
