import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../app/types/database';
import { watchPasswordRecovery } from './auth/passwordRecovery';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * PKCE: a link received by email signs in only the browser that asked for it.
 * Without it, a person who confirms an account that someone else created with
 * their address would be signed in to that account, next to its author.
 *
 * `?code=` is also the class code of /app/join: that page is never a sign-in
 * return, whatever an unfinished sign-in left in storage.
 */
const auth = {
  flowType: 'pkce',
  detectSessionInUrl: typeof window === 'undefined' || !/\/app\/join\/?$/.test(window.location.pathname),
} as const;

/**
 * Supabase client — null when env vars are not configured.
 * App falls back to localStorage-only mode in that case.
 */
export const supabase: SupabaseClient<Database> | null =
  url && key ? createClient<Database>(url, key, { auth }) : null;

if (supabase) watchPasswordRecovery(supabase);
