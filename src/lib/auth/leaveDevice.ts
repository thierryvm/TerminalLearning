import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../app/types/database';

/** Where the SDK keeps the session: `sb-<project>-auth-token`. */
const SESSION_KEY = /^sb-.+-auth-token$/;

/** The session as stored by the SDK, removed without asking it. */
function dropStoredSession(): void {
  try {
    const { localStorage } = window;
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    keys.forEach((key) => key && SESSION_KEY.test(key) && localStorage.removeItem(key));
  } catch {
    // Storage refused: the session was never written.
  }
}

async function signOutWithin(client: SupabaseClient<Database>, scope: 'global' | 'local', ms: number): Promise<boolean> {
  const attempt = async () => {
    try {
      const { error } = await client.auth.signOut({ scope });
      if (error) console.error(`[auth] signOut (${scope}) failed:`, error.message);
      return !error;
    } catch (err) {
      console.error(`[auth] signOut (${scope}) threw (non-fatal):`, err);
      return false;
    }
  };
  return Promise.race([attempt(), new Promise<false>((resolve) => setTimeout(() => resolve(false), ms))]);
}

/**
 * Signs out, and leaves no session on this device whatever the network does.
 *
 * The SDK keeps the session when a global sign-out fails, so the next page
 * would sign the learner back in on a computer they believe they have left.
 * `local` removes it first, except when the access token has expired: it then
 * tries to renew it for about 30 seconds. The stored session is removed by hand
 * in that case, and the SDK drops a renewal whose session has gone.
 */
export async function leaveDevice(client: SupabaseClient<Database>, here: boolean): Promise<void> {
  if (!here && (await signOutWithin(client, 'global', 4000))) return;
  if (await signOutWithin(client, 'local', 1000)) return;
  dropStoredSession();
}
