/**
 * The « Écoles » section of the admin panel: create a school, name or revoke
 * the people who run it, delete an empty one (migration 060). The database
 * checks the role again on every action and writes it to the audit log.
 */
import { useState, type FormEvent } from 'react';
import { Building2 } from 'lucide-react';

import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { TileHeading, accentStyle } from '../PageHeading';
import { useActionMessage } from '../institution/ActionMessage';
import { SchoolRow } from './SchoolRow';
import type { UseInstitutionsResult } from '@/lib/hooks/useInstitutions';
import type { SchoolError } from '@/lib/institution/errors';
import { SCHOOLS_COPY } from '../../i18n/schools';
import { useLocale } from '../../i18n/locale';

/** One section per page: a fixed id. */
const nameId = 'school-name';

export function InstitutionsSection({ institutions }: { institutions: UseInstitutionsResult }) {
  const copy = SCHOOLS_COPY[useLocale()];
  const t = copy.admin;
  const { loading, failed, schools, busy, create } = institutions;
  const [name, setName] = useState('');
  const [error, setError] = useState<SchoolError | null>(null);
  const { show, clear, node } = useActionMessage();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    clear();
    const refused = await create(name);
    setError(refused);
    if (refused) {
      document.getElementById(nameId)?.focus();
      return;
    }
    show(t.created(name.trim()));
    setName('');
  };

  return (
    <section aria-labelledby="schools-heading" className="mb-10">
      <TileHeading id="schools-heading" icon={Building2} accent="violet" title={t.heading} intro={t.intro} className="mb-4" />
      <Card variant="tl-surface" className="tl-accent-top gap-5 px-4 py-5 sm:px-5" style={accentStyle('violet')}>
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-1" noValidate>
          <label htmlFor={nameId} className="text-sm text-[var(--github-text-secondary)]">
            {t.createLabel}
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id={nameId}
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={120}
              autoComplete="off"
              readOnly={busy}
              aria-required="true"
              aria-invalid={Boolean(error) || undefined}
              aria-describedby={error ? `${nameId}-hint ${nameId}-error` : `${nameId}-hint`}
              className="min-h-11 sm:max-w-md"
            />
            <Button type="submit" variant="emerald" className="min-h-11 aria-disabled:opacity-50" aria-disabled={busy || undefined}>
              {t.create}
            </Button>
          </div>
          <p id={`${nameId}-hint`} className="text-xs text-[var(--github-text-secondary)]">{t.createHint}</p>
          {error && (
            <p id={`${nameId}-error`} role="alert" className="text-xs text-[var(--github-red)]">{copy.errors[error]}</p>
          )}
        </form>

        {node}

        {failed && <p role="alert" className="text-sm text-[var(--github-red)]">{t.readFailed}</p>}
        {loading ? (
          <p className="text-sm text-[var(--github-text-secondary)]">{t.loading}</p>
        ) : schools.length === 0 ? (
          !failed && <p className="text-sm text-[var(--github-text-secondary)]">{t.empty}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {schools.map((school) => (
              <SchoolRow key={school.id} school={school} institutions={institutions} onStart={clear} onResult={show} />
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}
