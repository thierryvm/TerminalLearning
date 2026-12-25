/**
 * Naming the person who runs a school, in two steps: look the account up by its
 * address, then check the proof before giving the role. An address can be
 * confirmed on an account that someone else created (docs/lti-install.md).
 */
import { useId, useRef, useState, type FormEvent } from 'react';

import { Button } from '../ui/button';
import { Input } from '../ui/input';
import type { AdminPreview, Institution, UseInstitutionsResult } from '@/lib/hooks/useInstitutions';
import type { SchoolError } from '@/lib/institution/errors';
import { formatDay, formatMoment } from '@/lib/institution/formatDay';
import { SCHOOLS_COPY } from '../../i18n/schools';
import { useLocale } from '../../i18n/locale';

interface NameAdminFormProps {
  school: Institution;
  institutions: UseInstitutionsResult;
  onCancel: () => void;
  onDone: (name: string) => void;
}

export function NameAdminForm({ school, institutions, onCancel, onDone }: NameAdminFormProps) {
  const copy = SCHOOLS_COPY[useLocale()];
  const t = copy.admin;
  const { busy, previewAdmin, nameAdmin } = institutions;
  const id = useId();
  const foundRef = useRef<HTMLHeadingElement>(null);
  const [email, setEmail] = useState('');
  const [account, setAccount] = useState<AdminPreview | null>(null);
  const [error, setError] = useState<SchoolError | null>(null);

  const fail = (refused: SchoolError) => {
    setAccount(null);
    setError(refused);
    document.getElementById(id)?.focus();
  };

  const look = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setError(null);
    const result = await previewAdmin(school.id, email);
    if ('error' in result) return fail(result.error);
    setAccount(result.account);
    requestAnimationFrame(() => foundRef.current?.focus());
  };

  const name = account?.name ?? account?.email ?? '';
  const methods = account
    ? account.providers.map((p) => (p === 'google' || p === 'github' || p === 'email' ? t.methods[p] : p)).join(', ')
    : '';

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-md border border-[var(--github-border-secondary)] p-3">
      <form onSubmit={(e) => void look(e)} className="flex flex-col gap-1" noValidate>
        <label htmlFor={id} className="text-sm text-[var(--github-text-secondary)]">{t.emailLabel}</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id={id}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              // The account shown must be the one that gets the role.
              setAccount(null);
            }}
            autoFocus
            autoComplete="off"
            spellCheck={false}
            readOnly={busy}
            aria-required="true"
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? `${id}-hint ${id}-error` : `${id}-hint`}
            className="min-h-11 sm:max-w-md"
          />
          <Button type="submit" variant="emerald-soft" className="min-h-11 aria-disabled:opacity-50" aria-disabled={busy || undefined}>
            {t.look}
          </Button>
          <Button type="button" variant="ghost-gh" className="min-h-11" onClick={onCancel}>
            {copy.cancel}
          </Button>
        </div>
        <p id={`${id}-hint`} className="text-xs text-[var(--github-text-secondary)]">{t.emailHint}</p>
        {error && <p id={`${id}-error`} role="alert" className="text-xs text-[var(--github-red)]">{t.lookErrors[error] ?? copy.errors[error]}</p>}
      </form>

      {account && (
        <div className="flex flex-col gap-2 text-sm">
          <h4 ref={foundRef} tabIndex={-1} className="rounded font-medium text-[var(--github-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
            {t.found}
          </h4>
          {/* One line each: a name must not pass for an address. */}
          <p className="text-[var(--github-text-primary)] break-words"><bdi>{account.name ?? copy.unnamed}</bdi></p>
          <p className="text-[var(--github-text-primary)] break-all"><bdi>{account.email}</bdi></p>
          {!account.single_sign_in ? (
            <p role="alert" className="text-[var(--github-red)]">{t.mixed(methods)}</p>
          ) : (
            <>
              <p className="text-[var(--github-text-secondary)]">{t.checkIntro}</p>
              <ul className="list-disc space-y-1 pl-5 text-[var(--github-text-secondary)]">
                {t.checks(
                  formatDay(account.account_created_at, copy.dateLocale),
                  methods,
                  account.last_sign_in_at ? formatMoment(account.last_sign_in_at, copy.dateLocale) : t.never,
                ).map((check) => (
                  <li key={check}>{check}</li>
                ))}
              </ul>
              <div>
                <Button
                  type="button"
                  variant="emerald"
                  className="h-auto min-h-11 max-w-full whitespace-normal [overflow-wrap:anywhere] aria-disabled:opacity-50"
                  aria-disabled={busy || undefined}
                  onClick={async () => {
                    if (busy) return;
                    const refused = await nameAdmin(school.id, account);
                    if (refused) fail(refused);
                    else onDone(name);
                  }}
                >
                  {t.confirmName(name)}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
