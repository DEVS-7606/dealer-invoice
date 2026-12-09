import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

const supabaseUrl = env.supabaseUrl || 'https://placeholder.supabase.co';
const supabaseKey = env.supabaseServiceRoleKey || 'placeholder-key';

const stateless = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};

// Service-role client for all data/storage access. Must never hold a user session.
export const supabase = createClient(supabaseUrl, supabaseKey, stateless);

// Separate client for password sign-in/sign-up: supabase-js keeps the signed-in
// session in memory on the client that signed in, and every later query on that
// client would then run as that user (row-level security instead of service role).
export const authClient = createClient(supabaseUrl, supabaseKey, stateless);

export const isSupabaseConfigured =
  env.supabaseUrl !== '' &&
  env.supabaseServiceRoleKey !== '' &&
  env.supabaseUrl !== 'https://placeholder.supabase.co';
