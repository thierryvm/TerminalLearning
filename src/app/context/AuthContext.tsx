import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { clearAiSessionData } from '@/lib/ai/keyManager';
import { clearUserRoleCache } from '@/lib/hooks/useUserRole';
import { forgetLooks } from '../lib/terminalLook';
import { setCareerPath } from '../lib/careerPathChoice';
import { isAnotherAccount, forgetAccount } from '@/lib/auth/deviceAccount';

// Dynamic import — defers the 194 kB Supabase SDK chunk from the FCP critical
// path. The module starts loading immediately in parallel with initial render,
// but does not block React from painting the first frame.
const supabaseLoader = import('../../lib/supabase');

/**
 * Client-side teardown steps run on signOut, in order. Each step must be
 * wrapped in try/catch — failures must NOT abort the sequence (privacy mode
 * browsers can throw SecurityError on localStorage.removeItem).
 *
 * Add new cleanup steps here when new client state is introduced (the array
 * makes the teardown sequence auto-documenting and resistant to forgotten
 * additions).
 *
 *  - clearAiSessionData : THI-207 — purge plain LS keys + provider pref +
 *    model choices + consent + rate counter + tutor mode (encrypted IndexedDB
 *    preserved), then fire AI_SESSION_CLEARED_EVENT so a mounted tutor drops
 *    its in-memory conversation, consent and passphrase.
 *
 * Runs on `signOut` and on every SIGNED_OUT event (sign-out from another tab,
 * revoked or expired session).
 *  - clearUserRoleCache : F-1 rbac-flow-tester 27/05 — clear in-memory role
 *    cache to prevent cross-account leak via stale promise (THI-186 class).
 *  - clearCareerPath : 19/12/2026 — the followed career path (synced to the
 *    account's user_metadata) is removed from the device.
 *  - forgetLooks : 23/12/2026 — the terminal look kept by the learner (text they
 *    typed) does not follow the next learner on a shared computer.
 */
async function teardownClientState({ accountSwitch = false } = {}): Promise<void> {
  const steps: Array<readonly [string, () => void | Promise<void>]> = [
    ['forgetLooks', forgetLooks],
    ['clearAiSessionData', clearAiSessionData],
    ['clearUserRoleCache', clearUserRoleCache],
    // The followed career path is copied to the account while signed in:
    // clear the device copy so the next learner neither sees nor inherits it.
    // Not when an account replaces another: the sync would read the empty choice
    // as "stop following" and write it into the new account.
    ['clearCareerPath', () => { if (!accountSwitch) setCareerPath(null); }],
  ];
  for (const [name, fn] of steps) {
    try {
      await fn();
    } catch (err) {
      console.error(`[auth] teardown step "${name}" failed (non-fatal):`, err);
    }
  }
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  loading: boolean;
  /** True once the initial auth state has been fully resolved (one-way flag).
   *  Use this instead of `!loading` for redirect guards — `loading` can
   *  theoretically flap during token rotation, `initialized` never reverts. */
  initialized: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    // A link received by email signs its owner in over whoever was signed in,
    // without a SIGNED_OUT: the previous learner's data is cleared here.
    const adopt = (next: Session | null) => {
      if (next && isAnotherAccount(next.user.id)) void teardownClientState({ accountSwitch: true });
      setSession(next);
    };

    supabaseLoader.then(({ supabase }) => {
      if (cancelled) return;
      if (!supabase) { setLoading(false); return; }

      supabase.auth.getSession().then(({ data }) => {
        if (cancelled) return;
        adopt(data.session);
        setLoading(false);
      }).catch(() => {
        // getSession() can reject on a transient SDK/network error. This
        // promise is not chained to the outer .catch below (it's fired, not
        // returned), so without its own handler a rejection would surface as
        // an unhandled rejection AND leave the app stuck in `loading`. Degrade
        // to "no session" so the UI renders (THI-310).
        if (!cancelled) setLoading(false);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((event, s) => {
        adopt(s);
        // A SIGNED_OUT can reach this tab without going through `signOut`
        // below: logout from another tab, session revoked or expired. Run the
        // same teardown so the next learner on a shared school computer does
        // not inherit the previous one's AI data (plain keys, consent, model
        // choice). Idempotent, so the extra run after `signOut` is harmless.
        if (event === 'SIGNED_OUT') {
          forgetAccount();
          void teardownClientState();
        }
      });
      unsubscribe = () => subscription.unsubscribe();
    }).catch(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const signOut = useCallback(async () => {
    // Local logout FIRST so it ALWAYS completes and the UI reacts instantly,
    // independent of the SDK chunk or teardown internals. The previous order
    // awaited `supabaseLoader` before `setSession(null)`, so a rejected loader
    // threw before the local logout ran (THI-310 latent bug). `setSession(null)`
    // is ordered before teardown so the guarantee holds even if a future
    // teardown step were to throw (Sourcery bug_risk) — `teardownClientState`
    // is itself per-step try/caught today and clears THI-186-class cross-account
    // vectors (AI session data + in-memory role cache) before the next user.
    setSession(null);
    forgetAccount();
    await teardownClientState();

    // Await the revocation so the persisted session token is cleared BEFORE the
    // caller navigates — a fire-and-forget revoke let autoRefreshToken restore
    // the session on the next page (incident detail in the commit message +
    // ticket). Bounded by a timeout so a hung network never leaves signOut
    // pending. scope:'global' is required for OAuth, but the SDK then keeps the
    // session on the device when the request fails: the next page would sign the
    // learner back in, on a computer they believe they have left. `local`
    // removes it before any request.
    try {
      const { supabase } = await supabaseLoader;
      if (!supabase) return;
      const revoke = async (scope: 'global' | 'local'): Promise<boolean> => {
        try {
          const { error } = await supabase.auth.signOut({ scope });
          if (error) console.error(`[auth] signOut (${scope}) failed:`, error.message);
          return !error;
        } catch (err) {
          console.error(`[auth] signOut (${scope}) threw (non-fatal):`, err);
          return false;
        }
      };
      const tooLong = () => new Promise<false>((resolve) => setTimeout(() => resolve(false), 4000));
      if (!(await Promise.race([revoke('global'), tooLong()]))) {
        await Promise.race([revoke('local'), tooLong()]);
      }
    } catch (err) {
      console.error('[auth] signOut revocation threw (non-fatal):', err);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ session, user: session?.user ?? null, loading, initialized: !loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
