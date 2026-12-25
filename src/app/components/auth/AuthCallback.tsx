import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import type { Session, User } from '@supabase/supabase-js';
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { forgetAgeAnswer } from '@/lib/auth/ageGate';
import { type EmailLink, pendingEmailLink } from '@/lib/auth/emailLink';
import { emailLanguage, isFailedLink, takeEmailDestination } from '@/lib/auth/emailReturn';
import { isPasswordDue } from '@/lib/auth/passwordDue';
import { useAuth } from '../../context/AuthContext';
import { AUTH_COPY } from '../../i18n/auth';
import { LocaleProvider } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { peekReturnLanguage } from '../../i18n/returnLanguage';
import { FailedLink } from './FailedLink';
import { NewPassword } from './NewPassword';
import { SignInReturn, SigningIn } from './SignInReturn';

type Arrival =
  | { outcome: 'waiting' | 'signed-in' | 'signed-in-by-link' }
  /** `opened`: the link has served, the password has not been typed. */
  | { outcome: 'email-link'; link: EmailLink | null; opened: User | null }
  /** `as`: the account signed in at that moment. */
  | { outcome: 'failed-link'; as: string | null };

function readArrival(session: Session | null): Arrival {
  const link = pendingEmailLink();
  if (link) return { outcome: 'email-link', link, opened: null };
  if (session && isPasswordDue(session.user.id)) return { outcome: 'email-link', link: null, opened: session.user };
  return isFailedLink(window.location) ? { outcome: 'failed-link', as: session?.user.id ?? null } : { outcome: 'signed-in' };
}

/**
 * /auth/callback: where GitHub, Google and our emails (new account, forgotten
 * password) send people back. It has no language of its own; each screen below
 * takes the one of the page the visitor left.
 */
export function AuthCallback() {
  useNoIndex();
  const navigate = useNavigate();
  const { session, initialized, signOut } = useAuth();
  const [arrival, setArrival] = useState<Arrival>({ outcome: 'waiting' });
  const [language] = useState(emailLanguage);
  const [returnLanguage] = useState(peekReturnLanguage);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!initialized || arrival.outcome !== 'waiting') return;
    // The SDK says that a session comes from its own recovery link in a timer set
    // just before: ours fires after it.
    const timer = setTimeout(() => {
      setArrival(readArrival(session));
      // A code that could not be used must not stay on screen.
      window.history.replaceState(window.history.state, '', window.location.pathname);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialized, arrival, session]);

  if (arrival.outcome === 'failed-link') {
    // The account that was signed in has left: whoever comes next counts, even the same person.
    if (!userId && arrival.as) setArrival({ outcome: 'failed-link', as: null });
    // Signed in after all, from this page or another tab.
    if (userId && userId !== arrival.as) setArrival({ outcome: 'signed-in-by-link' });
  }

  switch (arrival.outcome) {
    case 'waiting':
      return <SigningIn text={AUTH_COPY[returnLanguage].callback.signingIn} />;
    case 'email-link':
      return (
        <LocaleProvider locale={language}>
          <NewPassword
            link={arrival.link}
            opened={arrival.opened}
            signedInAs={session?.user.email}
            onDone={() => {
              // An age given in this tab may be someone else's.
              forgetAgeAnswer();
              takeEmailDestination();
              setArrival({ outcome: 'signed-in-by-link' });
            }}
            onRefused={(as) => setArrival({ outcome: 'failed-link', as })}
            onLeave={() => {
              navigate(localizePath('/', language), { replace: true });
              void signOut();
            }}
          />
        </LocaleProvider>
      );
    case 'failed-link':
      return (
        <LocaleProvider locale={language}>
          <FailedLink signedInAs={session?.user.email} onContinue={() => setArrival({ outcome: 'signed-in-by-link' })} />
        </LocaleProvider>
      );
    default:
      return <SignInReturn linkLanguage={arrival.outcome === 'signed-in-by-link' ? language : undefined} />;
  }
}
