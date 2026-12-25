import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../app/types/database';
import { watchPasswordRecovery } from './auth/passwordRecovery';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/**
 * PKCE: the code that GitHub and Google send back opens a session only in the
 * browser that left for them. Our emails carry a token instead (emailLink.ts).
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
