import { useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { findCareerPath } from '../data/careerPaths';
import { tookOver } from '@/lib/auth/deviceAccount';
import { setCareerPath, useCareerPath } from './careerPathChoice';

/**
 * Key of the followed career path in the account's `user_metadata`.
 *
 * The choice used to live on the device only: a learner who picked a path on
 * one browser saw "Choose a path" on another one, signed in to the same
 * account (report from Thierry, 19 December 2026). When signed in, the choice
 * is now copied to the account so every device shows it.
 *
 * `user_metadata` is writable by its owner only (updateUser acts on the
 * caller's own JWT), and the value is only ever read back through
 * findCareerPath, so a tampered value counts as no path.
 */
export const CAREER_PATH_METADATA_KEY = 'career_path';

/** The account's path slug, or null when absent, unknown or tampered. */
export function accountCareerPath(metadata: Record<string, unknown> | undefined): string | null {
  const value = metadata?.[CAREER_PATH_METADATA_KEY];
  return typeof value === 'string' && findCareerPath(value) ? value : null;
}

/** True when the account now holds `slug`. */
async function saveToAccount(slug: string | null): Promise<boolean> {
  try {
    const { supabase } = await import('../../lib/supabase');
    if (!supabase) return false;
    const { error } = await supabase.auth.updateUser({ data: { [CAREER_PATH_METADATA_KEY]: slug } });
    if (error) console.warn('[career-path] account sync failed:', error.message);
    return !error;
  } catch {
    return false; // offline or SDK not loaded: the device keeps the choice
  }
}

/**
 * Keeps the device choice and the account choice in step.
 *
 * - First time a signed-in user is seen on this device: the account's path
 *   wins when it has one (it is the latest choice made while signed in);
 *   otherwise the device's path is copied to the account.
 * - Afterwards, a change on the device (follow, stop following) is saved to
 *   the account, and a change of the account made on another device (seen at
 *   the next token refresh) is adopted here, never written back over.
 *
 * Signing out clears the device choice (teardownClientState): the next learner
 * on a shared computer must not inherit it, nor copy it into their account.
 * The account keeps it and brings it back at the next sign-in.
 */
export function useCareerPathAccountSync(): void {
  const { user } = useAuth();
  const local = useCareerPath()?.slug ?? null;
  const seenUser = useRef<string | null>(null);
  /** The value the account is known to hold (read from it, or last written). */
  const synced = useRef<string | null>(null);
  const userId = user?.id ?? null;
  const remote = user ? accountCareerPath(user.user_metadata) : null;

  useEffect(() => {
    /**
     * Save `local`, counting it as synced only while the write is pending or
     * once it succeeded. A failed write gives back the previous value, so the
     * account's unchanged value is not mistaken later for a change made on
     * another device (which would wipe the new choice), and the next change
     * retries.
     */
    const save = () => {
      const before = synced.current;
      synced.current = local;
      void saveToAccount(local).then((ok) => {
        if (!ok && synced.current === local) synced.current = before;
      });
    };
    if (!userId) {
      seenUser.current = null;
      return;
    }
    if (seenUser.current !== userId) {
      seenUser.current = userId;
      synced.current = remote;
      if (remote) {
        if (remote !== local) setCareerPath(remote);
      } else if (local) {
        // The previous person's choice is neither theirs nor their account's.
        if (tookOver(userId)) setCareerPath(null);
        else save();
      }
      return;
    }
    if (remote !== synced.current) {
      // Changed on another device: adopt it.
      synced.current = remote;
      if (remote !== local) setCareerPath(remote);
      return;
    }
    if (local !== synced.current) save();
  }, [userId, local, remote]);
}

/** Mount point for the sync, inside AuthProvider. Renders nothing. */
export function CareerPathAccountSync(): null {
  useCareerPathAccountSync();
  return null;
}
