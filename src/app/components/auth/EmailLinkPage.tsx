import { useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../../../lib/supabase';
import { authMessage } from '../../../lib/auth/authMessages';
import { dropEmailLink, type EmailLink } from '../../../lib/auth/emailLink';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { Button } from '../ui/button';
import { AuthPage } from './AuthPage';
import { SUBMIT_CLASS } from './fieldStyles';

interface EmailLinkPageProps {
  link: EmailLink;
  onOpened: (user: User) => void;
  onRefused: () => void;
}

/** Arrival from one of our emails. Nothing happens to the account before the button is pressed. */
export function EmailLinkPage({ link, onOpened, onRefused }: EmailLinkPageProps) {
  const { emailLink, errors } = AUTH_COPY[useLocale()];
  const { title, intro, button, notYou } = emailLink[link.kind];
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);
  const pressed = useRef(false);

  const open = async () => {
    if (!supabase || pressed.current) return;
    pressed.current = true;
    setOpening(true);
    setError(null);
    const { data, error: failure } = await supabase.auth.verifyOtp({
      type: link.kind === 'signup' ? 'email' : 'recovery',
      token_hash: link.token,
    });
    if (data.user && data.session) {
      dropEmailLink();
      onOpened(data.user);
      return;
    }
    if (failure?.code === 'otp_expired') {
      dropEmailLink();
      onRefused();
      return;
    }
    // No network, or too many requests: the link still works.
    pressed.current = false;
    setOpening(false);
    setError(failure ? authMessage(failure, errors) : errors.generic);
  };

  return (
    <AuthPage title={title}>
      <p className="mb-5 text-sm text-[var(--github-text-primary)]">{intro}</p>
      {error && (
        <p role="alert" className="mb-3 text-[var(--github-red)] text-xs font-mono">
          {error}
        </p>
      )}
      <Button type="button" variant="emerald" size="tl-install-cta" disabled={opening} className={SUBMIT_CLASS} onClick={() => void open()}>
        {opening ? '...' : button}
      </Button>
      <p className="mt-4 text-sm text-[var(--github-text-secondary)]">{notYou}</p>
    </AuthPage>
  );
}
