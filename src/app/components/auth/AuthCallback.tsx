import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import type { Session } from '@supabase/supabase-js';
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { forgetAgeAnswer } from '@/lib/auth/ageGate';
import { endRecovery, failedLink, type LinkFailure, recoveryLanguage, recoveryTimeLeft, takeRecoveryDestination, takeSignUp } from '@/lib/auth/passwordRecovery';
import { useAuth } from '../../context/AuthContext';
import { AUTH_COPY } from '../../i18n/auth';
import { LocaleProvider } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { peekReturnLanguage } from '../../i18n/returnLanguage';
import { FailedLink } from './FailedLink';
import { NewPassword } from './NewPassword';
import { SignInReturn, SigningIn } from './SignInReturn';

interface Arrival {
  outcome: 'waiting' | 'signed-in' | 'signed-in-by-link' | 'recovery' | 'failed-link';
  /** The account signed in at that moment. Another one never takes its place on the page. */
  as: string | null;
  /** Said by the `failed-link` screen. */
  why?: LinkFailure;
}

function readArrival(session: Session | null): Arrival {
  const as = session?.user.id ?? null;
  if (as && recoveryTimeLeft(as) !== null) return { outcome: 'recovery', as };
  const why = failedLink(window.location);
  if (why) return { outcome: 'failed-link', as, why };
  if (!as || !takeSignUp()) return { outcome: 'signed-in', as };
  takeRecoveryDestination();
  return { outcome: 'signed-in-by-link', as };
}

/**
 * /auth/callback: where GitHub, Google and our emails (new account, new
 * password) send people back.
 * It has no language of its own; each screen below takes the one of the page
 * the visitor left.
 */
export function AuthCallback() {
  useNoIndex();
  const navigate = useNavigate();
  const { session, initialized, signOut } = useAuth();
  const [{ outcome, as, why = 'over' }, setArrival] = useState<Arrival>({ outcome: 'waiting', as: null });
  const [language] = useState(recoveryLanguage);
  const [returnLanguage] = useState(peekReturnLanguage);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!initialized || outcome !== 'waiting') return;
    // The SDK opens the session first and says that it comes from a password
    // email in a timer of its own, set just before: ours fires after it.
    const timer = setTimeout(() => {
      const arrival = readArrival(session);
      if (arrival.outcome === 'recovery') forgetAgeAnswer();
      setArrival(arrival);
      // A code that could not be used here still works in the browser that asked
      // for it: it must not stay on screen.
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialized, outcome, session]);

  const expire = useCallback(() => {
    endRecovery();
    void signOut({ here: true });
  }, [signOut]);

  // Signed out, or replaced by someone else from another tab: the password being
  // chosen here belonged to the first account, and the link has served.
  if (outcome === 'recovery' && userId !== as) setArrival({ outcome: 'failed-link', as: null, why: 'over' });
  // The account that was signed in has left: whoever comes next counts, even the same person.
  if (outcome === 'failed-link' && !userId && as) setArrival({ outcome: 'failed-link', as: null, why });
  // Signed in after all, from this page or another tab.
  if (outcome === 'failed-link' && userId && userId !== as) setArrival({ outcome: 'signed-in-by-link', as: userId });

  switch (outcome) {
    case 'waiting':
      return <SigningIn text={AUTH_COPY[returnLanguage].callback.signingIn} />;
    case 'failed-link':
      return (
        <LocaleProvider locale={language}>
          <FailedLink why={why} />
        </LocaleProvider>
      );
    case 'recovery':
      if (!session) return null;
      return (
        <LocaleProvider locale={language}>
          <NewPassword
            user={session.user}
            onDone={() => {
              takeRecoveryDestination();
              setArrival({ outcome: 'signed-in-by-link', as });
            }}
            onExpired={expire}
            onSignOut={() => {
              endRecovery();
              navigate(localizePath('/', language), { replace: true });
              void signOut();
            }}
          />
        </LocaleProvider>
      );
    default:
      return <SignInReturn linkLanguage={outcome === 'signed-in-by-link' ? language : undefined} />;
  }
}
