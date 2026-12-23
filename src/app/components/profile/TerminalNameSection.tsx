/**
 * TerminalNameSection — the nickname the simulated terminal shows instead of
 * `user` (request of @thierry, 22 December 2026). Optional: empty, the terminal
 * takes the first name of the profile. Saved in the account's user_metadata,
 * apart from the name printed on certificates.
 */
import { useId, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';

import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { useAuth } from '@/app/context/AuthContext';
import { useEnvironment } from '@/app/context/EnvironmentContext';
import { LESSON_ACCOUNT, homePrompt } from '@/app/data/commands/account';
import { ACCOUNT_COPY } from '@/app/i18n/account';
import { useLocale } from '@/app/i18n/locale';
import { TERMINAL_NAME_KEY, chosenTerminalName, defaultTerminalName, toAccountName } from '@/lib/username';

export function TerminalNameSection() {
  const { user } = useAuth();
  const { selectedEnv } = useEnvironment();
  const t = ACCOUNT_COPY[useLocale()].profile.terminalName;
  const saved = chosenTerminalName(user);
  const [value, setValue] = useState(saved);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const id = useId();

  const typed = value.trim();
  const name = toAccountName(typed);
  const unusable = typed !== '' && name === undefined;
  const shown = name ?? defaultTerminalName(user) ?? LESSON_ACCOUNT;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (unusable || status === 'saving') return;
    setStatus('saving');
    try {
      const { supabase } = await import('@/lib/supabase');
      if (!supabase) return setStatus('error');
      // Acts on the caller's own account only; the USER_UPDATED event refreshes `user`.
      const { error } = await supabase.auth.updateUser({ data: { [TERMINAL_NAME_KEY]: name ?? null } });
      if (error) return setStatus('error');
      setValue(name ?? '');
      setStatus('saved');
    } catch {
      setStatus('error');
    }
  };

  return (
    <section className="mb-8" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className="text-sm font-medium text-[var(--github-text-secondary)] font-mono uppercase tracking-wider mb-3">
        {t.heading}
      </h2>
      <Card variant="tl-surface" className="px-5 py-4 gap-3">
        <form onSubmit={save} className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-name`} className="text-sm text-[var(--github-text-primary)]">
              {t.label}
            </label>
            <Input
              id={`${id}-name`}
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                setStatus('idle');
              }}
              maxLength={30}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={defaultTerminalName(user) ?? LESSON_ACCOUNT}
              aria-describedby={`${id}-hint`}
              aria-invalid={unusable || undefined}
              className="max-w-sm min-h-11 text-base"
            />
            <p id={`${id}-hint`} className={`text-xs ${unusable ? 'text-[var(--github-red)]' : 'text-[var(--github-text-secondary)]'}`}>
              {unusable ? t.unusable : t.hint}
            </p>
          </div>
          <p className="text-xs text-[var(--github-text-secondary)]">
            {t.preview}{' '}
            <code data-testid="terminal-name-preview" className="font-mono text-sm text-[var(--github-text-primary)] break-all">
              {homePrompt(selectedEnv, shown)}
            </code>
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="submit"
              variant="emerald-soft"
              className="min-h-11 gap-2"
              disabled={unusable || status === 'saving' || typed === saved}
            >
              <Check size={14} aria-hidden="true" />
              {status === 'saving' ? t.saving : t.save}
            </Button>
            <p role="status" className="text-xs text-emerald-400">
              {status === 'saved' ? t.saved : ''}
            </p>
          </div>
          {status === 'error' && (
            <p role="alert" className="text-sm text-[var(--github-red)]">
              {t.error}
            </p>
          )}
        </form>
      </Card>
    </section>
  );
}
