import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../context/AuthContext';
import { consumeReturnTo } from '@/lib/auth/returnToStorage';
import { defaultRouteForRole } from '@/lib/auth/defaultRouteForRole';
import { isAgeVerified } from '@/lib/auth/ageGate';
import { stampAgeConfirmation } from '@/lib/auth/stampAgeConfirmation';
import { countProviderSignUp } from '@/lib/signUpSource';
import { withoutReelMark } from '../../data/reelTips';
import type { UserRole } from '../../types/database';
import { AUTH_COPY } from '../../i18n/auth';
import type { Locale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { consumeReturnLanguage, peekReturnLanguage } from '../../i18n/returnLanguage';

/** The one line shown while the session and the destination are being worked out. */
export function SigningIn({ text }: { text: string }) {
  return (
    <div className="min-h-dvh bg-[var(--github-bg)] flex items-center justify-center">
      <span className="text-emerald-400 font-mono text-sm animate-pulse">{text}</span>
    </div>
  );
}

/**
 * Sends a visitor who has just signed in where they were going (AuthCallback
 * shows it). Waits for AuthContext to resolve the session (via
 * onAuthStateChange) then redirects. Avoids a duplicate getSession() call
 * that would race with AuthContext's own getSession() and trigger navigator.locks contention.
 *
 * Uses `initialized` (one-way flag) rather than `!loading` so that a transient
 * null session during token rotation cannot trigger a premature redirect to "/".
 * `redirected` ref guarantees at most one navigation even if `initialized` or
 * `session` change again after the first redirect fires.
 *
 * Post-login redirect precedence (THI-235 Sprint 2.A étape 2.bis + 2.ter) :
 *   1. consumeReturnTo() returns a valid path → respect user explicit intent
 *      (came from a gated route fallback "Se connecter" click).
 *      validateReturnTo() guarantees `/app/*` allowlist — open-redirect safe.
 *   2. Otherwise, look up role via `get_my_role()` RPC and apply
 *      `defaultRouteForRole(role)` (THI-235 étape 2.ter adaptive routing) :
 *      super_admin → /app/admin, teacher → /app/teacher, others → /app.
 *   3. RPC failure or no session → safe fallback `/app` (student-style).
 *   4. On failed login (no session at all), send back to landing.
 *
 * Language: /auth/callback has no language of its own. The visitor comes back
 * in the language of the page they signed in from (i18n/returnLanguage.ts);
 * every destination above is first chosen and validated in French, then
 * `localizePath` gives its English twin when one exists, the same page otherwise.
 *
 * Also stamps the age confirmation for the OAuth path (THI-340) — see the
 * inline note below for why email signup does not go through here.
 *
 * `linkLanguage` is given when the visitor comes from an email link. It opened
 * in a tab of its own, so nothing kept in this tab is theirs: the language comes
 * from the link, and an age answer given here by someone else is not stamped.
 */
export function SignInReturn({ linkLanguage }: { linkLanguage?: Locale }) {
  const navigate = useNavigate();
  const { session, initialized } = useAuth();
  const redirected = useRef(false);
  // The page itself has no language: its one line of text follows the one being returned to.
  const [waitingLocale] = useState(() => linkLanguage ?? peekReturnLanguage());
  const signingIn = AUTH_COPY[waitingLocale].callback.signingIn;
  // Track unmount to avoid `navigate()` calls after the component is gone
  // (security-auditor L1 cleanup — async RPC may resolve after a fast
  // user navigation; React 18 tolerates but emits a dev warning).
  const isMounted = useRef(true);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!initialized || redirected.current) return;
    redirected.current = true;

    // Read once, like the returnTo below, whatever the outcome.
    const fromPage = consumeReturnLanguage();
    const language = linkLanguage ?? fromPage;

    if (!session) {
      // No sign-in (given up on the provider's page, for instance) — back to landing
      navigate(localizePath('/', language), { replace: true });
      return;
    }

    // Read the one-shot returnTo synchronously, exactly as before, so nothing
    // else can consume it while the async work below is in flight.
    const stored = consumeReturnTo();
    // An email link is counted when the form is sent.
    if (!linkLanguage) countProviderSignUp(session.user, stored);

    // Async block : we cannot await directly inside useEffect, so wrap
    // in an IIFE. The redirected.current guard above already protects
    // against double-fires; isMounted.current guards against post-unmount navigate.
    void (async () => {
      const safeNavigate = (target: string) => {
        if (!isMounted.current) return;
        navigate(localizePath(target, language), { replace: true });
      };
      try {
        const { supabase } = await import('@/lib/supabase');

        // THI-340 — OAuth half of the age gate. signInWithOAuth carries no user
        // metadata, so unlike email signup the declaration cannot ride along to
        // handle_new_user(); the profile row is stamped here instead. The gate
        // ran in THIS tab just before the redirect, so its sessionStorage flag
        // is still there. Awaited but never fatal: a failed stamp leaves
        // age_confirmed_at NULL, which the schema treats as a valid state.
        //
        // It runs BEFORE any redirect branch. It used to sit after the returnTo
        // early-return, so every login that came back through a gated route —
        // a student opening a teacher's invite link, `/app/join?code=…` — was
        // left unstamped (security-auditor M1, 23 September 2026).
        if (supabase && !linkLanguage && isAgeVerified() && session.user?.id) {
          await stampAgeConfirmation(supabase, session.user.id);
        }

        // 1. Explicit returnTo (user came from a gated route) takes priority.
        if (stored !== null) {
          safeNavigate(withoutReelMark(stored));
          return;
        }

        // 2. No explicit returnTo → adaptive route per role.
        if (!supabase) {
          safeNavigate('/app');
          return;
        }

        const { data, error } = await supabase.rpc('get_my_role');
        if (error) {
          // RPC failed (RLS recursion, network, etc.) — safe fallback.
          // Don't expose the technical error to the user; AuthContext logs
          // RPC failures separately in useUserRole.
          safeNavigate('/app');
          return;
        }
        safeNavigate(defaultRouteForRole(data as UserRole | null));
      } catch {
        // Keep the user's explicit destination if we had one — a failure in
        // the stamp or the role lookup must not cost them their invite link.
        safeNavigate(stored ?? '/app');
      }
    })();
  }, [initialized, session, navigate, linkLanguage]);

  return (
    <SigningIn text={signingIn} />
  );
}
