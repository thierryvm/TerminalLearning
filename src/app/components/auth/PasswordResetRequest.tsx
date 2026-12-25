import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { authMessage, emailSchema, isOffline } from '../../../lib/auth/authMessages';
import { rememberRecoveryLanguage } from '../../../lib/auth/passwordRecovery';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { FIELD_CLASS, SUBMIT_CLASS } from './fieldStyles';

/** Delay the service imposes between two links to one address. */
const PAUSE_MS = 60_000;
/** Refusals that do not depend on the account: they can be shown. */
const SAID_TO_ANYONE = new Set<string | undefined>(['over_request_rate_limit', 'validation_failed', 'email_address_invalid']);
let last: { email: string; at: number } | null = null;

/**
 * Step 1 of a forgotten password, inside the sign-in window. The answer is the
 * same whether the account exists or not, so nobody can use it to find out who
 * is registered here.
 */
export function PasswordResetRequest({ initialEmail }: { initialEmail: string }) {
  const locale = useLocale();
  const { reset: t, login, errors } = AUTH_COPY[locale];
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const answer = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (sent) answer.current?.focus();
  }, [sent]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || sending) return;
    const refuse = (message: string) => {
      setError(message);
      field.current?.focus();
    };
    if (!emailSchema.safeParse(email).success) {
      refuse(login.invalidEmail);
      return;
    }
    // Asking again too soon would be refused, and would break the link already sent.
    if (last?.email === email && Date.now() - last.at < PAUSE_MS) {
      setSent(true);
      return;
    }
    setSending(true);
    setError(null);
    rememberRecoveryLanguage(locale);
    const { error: failure } = await supabase.auth.resetPasswordForEmail(email, {
      // The return address of GitHub and Google, already allowed by the service.
      redirectTo: `${window.location.origin}/auth/callback`,
    });
    setSending(false);
    if (failure && (isOffline(failure) || SAID_TO_ANYONE.has(failure.code))) {
      refuse(authMessage(failure, errors));
      return;
    }
    // Any other refusal (link just sent, sending broken) only happens for an
    // account that exists: it gets the common answer too.
    if (failure) console.error('[auth] password email not sent:', failure.code ?? failure.status);
    last = { email, at: Date.now() };
    setSent(true);
  };

  if (sent) {
    return (
      <div ref={answer} tabIndex={-1} className="space-y-3 text-sm text-[var(--github-text-secondary)] focus:outline-none">
        <p className="text-emerald-400 font-mono">{t.sentTitle}</p>
        <p>{t.sentIfAccount}</p>
        <p className="text-[var(--github-text-primary)]">{t.sentSameBrowser}</p>
        <p>{t.sentNothing}</p>
      </div>
    );
  }

  return (
    <form onSubmit={send} noValidate className="space-y-4">
      <p className="text-sm text-[var(--github-text-secondary)]">{t.intro}</p>
      <div className="space-y-2">
        <label htmlFor="reset-email" className="block text-sm text-[var(--github-text-primary)]">
          {t.emailLabel}
        </label>
        <Input
          ref={field}
          id="reset-email"
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder={login.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-describedby={error ? 'reset-error' : undefined}
          aria-invalid={error ? true : undefined}
          className={FIELD_CLASS}
          required
        />
      </div>
      {error && (
        <p id="reset-error" role="alert" className="text-[var(--github-red)] text-xs font-mono">
          {error}
        </p>
      )}
      <Button type="submit" variant="emerald" size="tl-install-cta" disabled={sending} className={SUBMIT_CLASS}>
        {sending ? '...' : t.send}
      </Button>
    </form>
  );
}
