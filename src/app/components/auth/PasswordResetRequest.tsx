import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { authMessage, emailSchema } from '../../../lib/auth/authMessages';
import { rememberRecoveryLanguage } from '../../../lib/auth/passwordRecovery';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { FIELD_CLASS, SUBMIT_CLASS } from './fieldStyles';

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
  const sentTitle = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (sent) sentTitle.current?.focus();
  }, [sent]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || sending) return;
    if (!emailSchema.safeParse(email).success) {
      setError(login.invalidEmail);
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
    // This refusal comes when a link has just gone to this address, so only for
    // an account that exists: it gets the common answer too.
    if (failure && failure.code !== 'over_email_send_rate_limit') setError(authMessage(failure, errors));
    else setSent(true);
  };

  if (sent) {
    return (
      <div className="space-y-3 text-sm text-[var(--github-text-secondary)]">
        <p ref={sentTitle} tabIndex={-1} className="text-emerald-400 font-mono focus:outline-none">
          {t.sentTitle}
        </p>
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
