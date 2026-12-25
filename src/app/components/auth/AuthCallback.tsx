import { useCallback, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { endRecovery, isFailedLink, isRecovering, recoveryLanguage } from '@/lib/auth/passwordRecovery';
import { useAuth } from '../../context/AuthContext';
import { AUTH_COPY } from '../../i18n/auth';
import { LocaleProvider } from '../../i18n/locale';
import { peekReturnLanguage, rememberReturnLanguage } from '../../i18n/returnLanguage';
import { FailedLink } from './FailedLink';
import { NewPassword } from './NewPassword';
import { SignInReturn, SigningIn } from './SignInReturn';

type Outcome = 'waiting' | 'signed-in' | 'recovery' | 'failed-link';

function readOutcome(session: Session | null): Outcome {
  if (session && isRecovering(session.user.id)) return 'recovery';
  if (isFailedLink(window.location)) return 'failed-link';
  return 'signed-in';
}

/**
 * /auth/callback: where GitHub, Google and the password email send people back.
 * It has no language of its own; each screen below takes the one of the page
 * the visitor left.
 */
export function AuthCallback() {
  useNoIndex();
  const { session, initialized } = useAuth();
  const [outcome, setOutcome] = useState<Outcome>('waiting');
  const [language] = useState(recoveryLanguage);
  const [returnLanguage] = useState(peekReturnLanguage);
  // Who was signed in when the link failed, often nobody.
  const [failedAs, setFailedAs] = useState<string | null>(null);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!initialized || outcome !== 'waiting') return;
    // The SDK opens the session first and says that it comes from a password
    // email in a timer of its own, set just before: ours fires after it.
    const timer = setTimeout(() => {
      setOutcome(readOutcome(session));
      setFailedAs(session?.user.id ?? null);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialized, outcome, session]);

  const goOn = useCallback(() => {
    endRecovery();
    rememberReturnLanguage(language);
    setOutcome('signed-in');
  }, [language]);

  // Signed in after all, from the window of the failed-link page or another tab.
  useEffect(() => {
    if (outcome === 'failed-link' && userId && userId !== failedAs) goOn();
  }, [outcome, userId, failedAs, goOn]);

  if (outcome === 'waiting') return <SigningIn text={AUTH_COPY[returnLanguage].callback.signingIn} />;
  // Signed out from another tab while choosing: the link has served, start again.
  if (outcome === 'failed-link' || (outcome === 'recovery' && !session)) {
    return (
      <LocaleProvider locale={language}>
        <FailedLink />
      </LocaleProvider>
    );
  }
  if (outcome === 'recovery' && session) {
    return (
      <LocaleProvider locale={language}>
        <NewPassword user={session.user} onDone={goOn} />
      </LocaleProvider>
    );
  }
  return <SignInReturn />;
}
