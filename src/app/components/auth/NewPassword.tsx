import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../../../lib/supabase';
import { authMessage, passwordProblem } from '../../../lib/auth/authMessages';
import { endRecovery, hasPassword, recoveryTimeLeft } from '../../../lib/auth/passwordRecovery';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { AuthPage } from './AuthPage';
import { FIELD_CLASS, SUBMIT_CLASS, TEXT_LINK_CLASS } from './fieldStyles';

interface NewPasswordProps {
  user: User;
  /** An account just created, whose first password may not be the visitor's. */
  isNew?: boolean;
  /** The visitor is signed in and goes on to the application. */
  onDone: () => void;
  onSignOut: () => void;
  /** Left open too long, perhaps on a computer someone else now uses. */
  onExpired: () => void;
}

/** A password to choose after a link received by email: the visitor is signed in. */
export function NewPassword({ user, isNew = false, onDone, onSignOut, onExpired }: NewPasswordProps) {
  const { reset, newAccount, errors } = AUTH_COPY[useLocale()];
  const t = isNew ? { ...reset, ...newAccount } : reset;
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<'no' | 'here' | 'everywhere'>('no');
  const field = useRef<HTMLInputElement>(null);
  const waiting = saved === 'no' && !saving;

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(onExpired, Math.max(0, recoveryTimeLeft(user.id) ?? 0));
    return () => clearTimeout(timer);
  }, [waiting, user.id, onExpired]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || saving) return;
    const problem = passwordProblem(password, errors, true);
    const refuse = (message: string) => {
      setError(message);
      setSaving(false);
      field.current?.focus();
    };
    if (problem) {
      refuse(problem);
      return;
    }
    // Timers stop while a computer sleeps.
    if ((recoveryTimeLeft(user.id) ?? 0) <= 0) {
      onExpired();
      return;
    }
    setError(null);
    setSaving(true);
    // The service changes the account signed in at this instant, which another
    // tab may have replaced without this page having heard of it yet.
    const { data } = await supabase.auth.getSession();
    if (data.session?.user.id !== user.id || !hasPassword(data.session.user)) {
      refuse(errors.sessionOver);
      return;
    }
    const { error: failure } = await supabase.auth.updateUser({ password });
    // Typing the password of a new account proves that the visitor is the one who created it.
    if (failure && !(isNew && failure.code === 'same_password')) {
      refuse(authMessage(failure, errors));
      return;
    }
    endRecovery();
    setPassword('');
    // Whoever knew the old password may still be signed in somewhere.
    const { error: stillOpen } = await supabase.auth.signOut({ scope: 'others' });
    setSaved(stillOpen ? 'here' : 'everywhere');
  };

  const goOn = (
    <Button type="button" variant="emerald" size="tl-install-cta" className={SUBMIT_CLASS} onClick={onDone}>
      {t.continue}
    </Button>
  );

  if (saved !== 'no') {
    return (
      <AuthPage title={t.savedTitle}>
        <div className="mb-5 space-y-2 text-sm text-[var(--github-text-secondary)]">
          <p>{t.saved}</p>
          {saved === 'everywhere' && !isNew && <p>{t.savedElsewhere}</p>}
        </div>
        {goOn}
      </AuthPage>
    );
  }

  if (!hasPassword(user)) {
    return (
      <AuthPage title={t.noPasswordTitle}>
        <p className="mb-5 text-sm text-[var(--github-text-secondary)]">{t.noPassword}</p>
        {goOn}
      </AuthPage>
    );
  }

  return (
    <AuthPage title={t.chooseTitle}>
      <form onSubmit={save} noValidate className="space-y-4">
        <p className="text-sm text-[var(--github-text-secondary)]">
          {t.chooseFor} <strong className="text-[var(--github-text-primary)] break-all">{user.email}</strong>
        </p>
        {isNew && <p className="text-sm text-[var(--github-text-primary)]">{newAccount.why}</p>}
        {/* Lets a password manager file the new password under the right account. */}
        <input type="email" name="username" autoComplete="username" value={user.email ?? ''} readOnly hidden />
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="new-password" className="text-sm text-[var(--github-text-primary)]">
              {t.newPassword}
            </label>
            <Button
              type="button"
              variant="link"
              size="link-inline"
              onClick={() => setVisible((v) => !v)}
              aria-controls="new-password"
              className={`min-h-11 min-w-11 px-1 text-xs font-mono ${TEXT_LINK_CLASS}`}
            >
              {visible ? t.hide : t.show}
            </Button>
          </div>
          <Input
            ref={field}
            id="new-password"
            type={visible ? 'text' : 'password'}
            name="password"
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-describedby={error ? 'new-password-rule new-password-error' : 'new-password-rule'}
            aria-invalid={error ? true : undefined}
            className={FIELD_CLASS}
            required
          />
          <p id="new-password-rule" className="text-xs text-[var(--github-text-secondary)]">
            {t.rule}
          </p>
        </div>
        {error && (
          <p id="new-password-error" role="alert" className="text-[var(--github-red)] text-xs font-mono">
            {error}
          </p>
        )}
        <Button type="submit" variant="emerald" size="tl-install-cta" disabled={saving} className={SUBMIT_CLASS}>
          {saving ? '...' : t.save}
        </Button>
        <Button
          type="button"
          variant="link"
          size="link-inline"
          onClick={onSignOut}
          className={`min-h-11 w-full text-xs font-mono ${TEXT_LINK_CLASS}`}
        >
          {t.signOut}
        </Button>
      </form>
    </AuthPage>
  );
}
