import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '../../../lib/supabase';
import { authMessage, passwordProblem } from '../../../lib/auth/authMessages';
import { dropEmailLink, type EmailLink } from '../../../lib/auth/emailLink';
import { hasPassword } from '../../../lib/auth/emailReturn';
import { setPasswordDue } from '../../../lib/auth/passwordDue';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { AuthPage } from './AuthPage';
import { FIELD_CLASS, SUBMIT_CLASS, TEXT_LINK_CLASS } from './fieldStyles';
import { SuggestedPassword } from './SuggestedPassword';

/** Past this, a page left open gives up: someone else may be using the computer. */
const PAGE_MS = 15 * 60 * 1000;

interface NewPasswordProps {
  /** Null once it has served, when the page is reloaded. */
  link: EmailLink | null;
  opened: User | null;
  /** Address of the account already open in this browser, whoever it belongs to. */
  signedInAs?: string;
  /** The visitor is signed in and goes on to the application. */
  onDone: () => void;
  /** The link no longer works. `as`: the account signed in here at that moment. */
  onRefused: (as: string | null) => void;
  /** Signs out and leaves the page. */
  onLeave: () => void;
}

/** The account signed in at this instant, even from another tab that this page has not heard of. */
async function whoIsHere(): Promise<string | null> {
  const { data } = (await supabase?.auth.getSession()) ?? {};
  return data?.session?.user.id ?? null;
}

/**
 * The page our emails open. The password comes first, and the link is used only
 * once it is typed: someone may have created this account with an address that
 * is not theirs. The database erases the password given then as soon as the
 * address is confirmed (migration 064), so everybody types one here, even in the
 * browser where the account was created: computers are shared.
 */
export function NewPassword({ link, opened, signedInAs, onDone, onRefused, onLeave }: NewPasswordProps) {
  const { password: t, errors } = AUTH_COPY[useLocale()];
  const kind = link?.kind ?? 'recovery';
  const words = t[kind];
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  /** The account, once the link has opened it. */
  const [user, setUser] = useState<User | null>(opened);
  const [saved, setSaved] = useState<'no' | 'here' | 'everywhere' | 'none'>('no');
  const field = useRef<HTMLInputElement>(null);
  const [until] = useState(() => Date.now() + PAGE_MS);

  const refuse = (message: string) => {
    setError(message);
    setSaving(false);
    field.current?.focus();
  };

  const fillPassword = (suggested: string) => {
    setPassword(suggested);
    setError(null);
  };

  const giveUp = () => {
    dropEmailLink();
    if (user) onLeave();
    else void whoIsHere().then(onRefused);
  };
  const latestGiveUp = useRef(giveUp);
  useEffect(() => {
    latestGiveUp.current = giveUp;
  });
  const waiting = saved === 'no' && !saving;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => latestGiveUp.current(), Math.max(0, until - Date.now()));
    return () => clearTimeout(timer);
  }, [waiting, until]);

  /** Uses the link, the first time only: a refused password does not need it again. */
  const openAccount = async (client: NonNullable<typeof supabase>): Promise<User | null> => {
    if (user || !link) return user;
    const { data, error: failure } = await client.auth.verifyOtp({
      type: kind === 'signup' ? 'email' : 'recovery',
      token_hash: link.token,
    });
    if (data.user && data.session) {
      dropEmailLink();
      setPasswordDue(data.user.id);
      setUser(data.user);
      return data.user;
    }
    if (failure?.code === 'otp_expired') {
      dropEmailLink();
      onRefused(await whoIsHere());
    } else {
      // No network, or too many requests: the link still works.
      refuse(failure ? authMessage(failure, errors) : errors.generic);
    }
    return null;
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || saving) return;
    const problem = passwordProblem(password, errors, true, user?.email);
    if (problem) {
      refuse(problem);
      return;
    }
    // Timers stop while a computer sleeps.
    if (Date.now() >= until) {
      giveUp();
      return;
    }
    setError(null);
    setSaving(true);
    const account = await openAccount(supabase);
    if (!account) return;
    // The service changes the password of whoever is signed in at this instant.
    const here = await whoIsHere();
    if (here !== account.id) {
      onRefused(here);
      return;
    }
    // The address is only known now: the password must not be made of it.
    const tooClose = passwordProblem(password, errors, true, account.email);
    if (tooClose && hasPassword(account)) {
      refuse(tooClose);
      return;
    }
    if (!hasPassword(account)) {
      setPasswordDue(null);
      setPassword('');
      setSaving(false);
      setSaved('none');
      return;
    }
    const { error: failure } = await supabase.auth.updateUser({ password });
    // Typing the password it already has is fine too: the visitor knows it.
    if (failure && failure.code !== 'same_password') {
      const message = authMessage(failure, errors);
      if (message === errors.sessionOver) onRefused(account.id);
      else refuse(message);
      return;
    }
    setPasswordDue(null);
    setPassword('');
    // Whoever knew the old password may still be signed in somewhere.
    const { error: stillOpen } = await supabase.auth.signOut({ scope: 'others' });
    setSaving(false);
    setSaved(stillOpen ? 'here' : 'everywhere');
  };

  // Not while saving: the answer, arriving after, would open the account again.
  const leave = (
    <Button type="button" variant="link" size="link-inline" disabled={saving} onClick={onLeave} className={`mt-2 min-h-11 w-full text-xs font-mono ${TEXT_LINK_CLASS}`}>
      {t.notMine}
    </Button>
  );

  if (user && saved !== 'no') {
    return (
      <AuthPage title={saved === 'none' ? t.noneTitle : words.savedTitle}>
        <div className="mb-5 space-y-2 text-sm text-[var(--github-text-secondary)]">
          <p>
            {t.account} <strong className="text-[var(--github-text-primary)] break-all">{user.email}</strong>
          </p>
          <p>{saved === 'none' ? t.none : words.saved}</p>
          {saved === 'everywhere' && kind === 'recovery' && <p>{t.savedElsewhere}</p>}
        </div>
        <Button type="button" variant="emerald" size="tl-install-cta" className={SUBMIT_CLASS} onClick={onDone}>
          {t.continue}
        </Button>
        {leave}
      </AuthPage>
    );
  }

  return (
    <AuthPage title={words.title}>
      <form onSubmit={(e) => void save(e)} noValidate className="space-y-4">
        <p className="text-sm text-[var(--github-text-primary)]">{words.intro}</p>
        {user && (
          <p className="text-sm text-[var(--github-text-secondary)]">
            {t.account} <strong className="text-[var(--github-text-primary)] break-all">{user.email}</strong>
          </p>
        )}
        {signedInAs && !user && (
          <p className="text-sm text-[var(--github-text-secondary)] break-words">{t.replaces(signedInAs)}</p>
        )}
        {/* Lets a password manager file the password under the right account, known once the link has served. */}
        <input type="email" name="username" autoComplete="username" value={user?.email ?? ''} readOnly hidden />
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="new-password" className="text-sm text-[var(--github-text-primary)]">
              {words.label}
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
            autoComplete={kind === 'signup' ? 'current-password' : 'new-password'}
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
          <SuggestedPassword value={password} onSuggest={fillPassword} disabled={saving} />
        </div>
        {error && (
          <p id="new-password-error" role="alert" className="text-[var(--github-red)] text-xs font-mono">
            {error}
          </p>
        )}
        <Button type="submit" variant="emerald" size="tl-install-cta" disabled={saving} className={SUBMIT_CLASS}>
          {saving ? '...' : words.button}
        </Button>
        {user ? leave : <p className="text-sm text-[var(--github-text-secondary)]">{words.notYou}</p>}
      </form>
    </AuthPage>
  );
}
