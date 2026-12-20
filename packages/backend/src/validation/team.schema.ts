import { z } from "zod";

export const inviteSchema = z.object({ email: z.string().email("Enter a valid email") });
export const acceptInviteSchema = z.object({ token: z.string().min(20) });
