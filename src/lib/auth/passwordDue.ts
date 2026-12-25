import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../app/types/database';

/**
 * The account a link received by email has opened in this tab, whose password is
 * still to be typed. Kept for the tab, so that reloading the page asks again:
 * until then, a password given by someone else would still work.
 */
const KEY = 'auth_password_due';

export function setPasswordDue(userId: string | null): void {
  try {
    if (userId) window.sessionStorage.setItem(KEY, userId);
    else window.sessionStorage.removeItem(KEY);
  } catch {
    // Storage refused: only a reload is not covered.
  }
}

export function isPasswordDue(userId: string): boolean {
  try {
    return window.sessionStorage.getItem(KEY) === userId;
  } catch {
    return false;
  }
}

/**
 * Supabase's own recovery link opens the account by itself, before React. Our
 * emails do not hold it, but the service goes back to it when its templates are
 * reset. The SDK repeats the event to the other tabs, which must not change page.
 */
export function watchPasswordRecovery(client: SupabaseClient<Database>): void {
  client.auth.onAuthStateChange((event, session) => {
    if (event === 'PASSWORD_RECOVERY' && session && window.location.pathname === '/auth/callback') setPasswordDue(session.user.id);
  });
}
