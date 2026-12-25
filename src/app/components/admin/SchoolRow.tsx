/** One school of the admin panel: its numbers, the people who run it, its actions. */
import { useState } from 'react';

import { Button } from '../ui/button';
import { ConfirmInline } from '../institution/ConfirmInline';
import { NameAdminForm } from './NameAdminForm';
import type { Institution, UseInstitutionsResult } from '@/lib/hooks/useInstitutions';
import { formatDay } from '@/lib/institution/formatDay';
import { SCHOOLS_COPY } from '../../i18n/schools';
import { useLocale } from '../../i18n/locale';

const REMOVE_CLASS = 'min-h-11 aria-disabled:opacity-50 text-[var(--github-red)] hover:text-[var(--github-red)] hover:border-[var(--github-red)]/40';

interface SchoolRowProps {
  school: Institution;
  institutions: UseInstitutionsResult;
  /** An action starts: the previous message no longer applies. */
  onStart: () => void;
  onResult: (text: string, failed?: boolean) => void;
}

export function SchoolRow({ school, institutions, onStart, onResult }: SchoolRowProps) {
  const copy = SCHOOLS_COPY[useLocale()];
  const t = copy.admin;
  const { busy, revokeAdmin, remove } = institutions;
  /** What is open under the row: the form, the deletion, or the id of an admin. */
  const [open, setOpen] = useState<string | null>(null);
  const empty = school.teachers === 0 && school.pending === 0 && school.admins.length === 0;
  const controlId = (what: string) => `school-${school.id}-${what}`;

  const toggle = (what: string) => {
    if (busy) return;
    onStart();
    setOpen((now) => (now === what ? null : what));
  };
  const close = (what: string) => {
    setOpen(null);
    document.getElementById(controlId(what))?.focus();
  };

  return (
    <li className="flex min-w-0 flex-col gap-3 rounded-lg border border-[var(--github-border-secondary)] bg-[var(--github-bg)]/60 px-4 py-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h3 className="text-base font-medium text-[var(--github-text-primary)] break-words">{school.name}</h3>
          <p className="text-xs text-[var(--github-text-secondary)]">{t.counts(school.teachers, school.pending)}</p>
          {school.code && (
            <p className="text-xs text-[var(--github-text-secondary)]">
              {copy.staff.codeLabel} : <span className="font-mono text-emerald-400 select-all">{school.code}</span>
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" id={controlId('name')} variant="ghost-gh" className="min-h-11 aria-disabled:opacity-50" aria-label={t.nameAdminLabel(school.name)} aria-expanded={open === 'name'} aria-disabled={busy || undefined} onClick={() => toggle('name')}>
            {t.nameAdmin}
          </Button>
          {empty && (
            <Button type="button" id={controlId('remove')} variant="ghost-gh" className={REMOVE_CLASS} aria-label={t.removeLabel(school.name)} aria-expanded={open === 'remove'} aria-disabled={busy || undefined} onClick={() => toggle('remove')}>
              {t.remove}
            </Button>
          )}
        </div>
      </div>

      {school.admins.length === 0 ? (
        <p className="text-sm text-amber-400">{t.noAdmin}</p>
      ) : (
        <ul aria-label={t.adminsOf(school.name)} className="divide-y divide-[var(--github-border-secondary)] border-t border-[var(--github-border-secondary)]">
          {school.admins.map((admin) => {
            const name = admin.name ?? copy.unnamed;
            return (
              <li key={admin.id} className="flex flex-col gap-2 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm text-[var(--github-text-primary)] break-words">{name}</p>
                  <p className="text-xs text-[var(--github-text-secondary)] break-all">
                    {admin.email} · {t.accountCreated(formatDay(admin.account_created_at, copy.dateLocale))}
                  </p>
                </div>
                <Button type="button" id={controlId(admin.id)} variant="ghost-gh" className={`self-start sm:self-auto ${REMOVE_CLASS}`} aria-label={t.revokeLabel(name, school.name)} aria-expanded={open === admin.id} aria-disabled={busy || undefined} onClick={() => toggle(admin.id)}>
                  {t.revoke}
                </Button>
                {open === admin.id && (
                  <ConfirmInline
                    text={t.revokeConfirm(name, school.name)}
                    yes={t.revokeYes}
                    no={copy.cancel}
                    busy={busy}
                    onNo={() => close(admin.id)}
                    onYes={async () => {
                      const refused = await revokeAdmin(admin.id);
                      setOpen(null);
                      onResult(refused ? copy.errors[refused] : t.revoked(name), Boolean(refused));
                    }}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}

      {open === 'name' && (
        <NameAdminForm
          school={school}
          institutions={institutions}
          onCancel={() => close('name')}
          onDone={(name) => {
            setOpen(null);
            onResult(t.named(name, school.name));
          }}
        />
      )}
      {open === 'remove' && (
        <ConfirmInline
          text={t.removeConfirm(school.name)}
          yes={t.removeYes}
          no={copy.cancel}
          busy={busy}
          onNo={() => close('remove')}
          onYes={async () => {
            const refused = await remove(school.id);
            setOpen(null);
            onResult(refused ? copy.errors[refused] : t.removed(school.name), Boolean(refused));
          }}
        />
      )}
    </li>
  );
}
