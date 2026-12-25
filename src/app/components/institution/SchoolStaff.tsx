/**
 * What a school admin runs besides the pending requests (/app/institution,
 * migration 060): the staff code, the teachers, the classes left without one.
 */
import { useState } from 'react';
import { KeyRound, School, Users } from 'lucide-react';

import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { TileHeading } from '../PageHeading';
import { useActionMessage } from './ActionMessage';
import { ConfirmInline } from './ConfirmInline';
import type { InstitutionStaff, UseInstitutionStaffResult } from '@/lib/hooks/useInstitutionStaff';
import { staffNames } from '@/lib/institution/staffNames';
import { isTestAccount } from '@/lib/testAccounts';
import { ADMIN_COPY } from '../../i18n/admin';
import { SCHOOLS_COPY } from '../../i18n/schools';
import { useLocale } from '../../i18n/locale';

interface PartProps {
  school: InstitutionStaff;
  staff: UseInstitutionStaffResult;
}

export function StaffCode({ school, staff }: PartProps) {
  const copy = SCHOOLS_COPY[useLocale()];
  const t = copy.staff;
  const [confirming, setConfirming] = useState(false);
  const { show, clear, node } = useActionMessage();
  const code = school.code ?? '';

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      show(t.copied, false, true);
    } catch {
      show(t.copyFailed, true, true);
    }
  };

  return (
    <section aria-labelledby="staff-code-heading" className="mb-8">
      <TileHeading id="staff-code-heading" icon={KeyRound} accent="violet" title={t.codeHeading} intro={t.codeIntro} className="mb-4" />
      <Card variant="tl-surface" className="gap-3 px-5 py-4">
        <div>
          <p className="text-xs text-[var(--github-text-secondary)]">{t.codeLabel}</p>
          {code ? (
            <p className="font-mono text-lg text-emerald-400 break-all select-all">{code}</p>
          ) : (
            <p className="text-sm text-amber-400">{t.codeUnread}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="emerald-soft" className="min-h-11" disabled={!code} onClick={() => void copyText(code)}>
            {t.copyCode}
          </Button>
          <Button type="button" variant="ghost-gh" className="min-h-11" disabled={!code} onClick={() => void copyText(t.message(school.name, code))}>
            {t.copyMessage}
          </Button>
          <Button
            type="button"
            id="renew-staff-code"
            variant="ghost-gh"
            className="min-h-11"
            aria-expanded={confirming}
            onClick={() => {
              clear();
              setConfirming((c) => !c);
            }}
          >
            {t.renew}
          </Button>
        </div>
        {confirming && (
          <ConfirmInline
            text={t.renewConfirm}
            yes={t.renewYes}
            no={copy.cancel}
            busy={staff.busy}
            onNo={() => {
              setConfirming(false);
              document.getElementById('renew-staff-code')?.focus();
            }}
            onYes={async () => {
              const refused = await staff.renewCode();
              setConfirming(false);
              show(refused ? copy.errors[refused] : t.renewed, Boolean(refused));
            }}
          />
        )}
        {node}
      </Card>
    </section>
  );
}

export function SchoolTeachers({ school, staff }: PartProps) {
  const locale = useLocale();
  const copy = SCHOOLS_COPY[locale];
  const t = copy.staff;
  const [confirming, setConfirming] = useState<string | null>(null);
  const { show, clear, node } = useActionMessage();
  const names = staffNames(school.teachers, copy.unnamed);
  const unclear = school.teachers.some((x) => names[x.id] !== x.name);

  return (
    <section aria-labelledby="school-teachers-heading" className="mt-8">
      <TileHeading id="school-teachers-heading" icon={Users} accent="emerald" title={t.teachersHeading} intro={t.teachersIntro} className="mb-4" />
      <Card variant="tl-surface" className="gap-2 px-5 py-4">
        {node}
        {unclear && <p className="text-sm text-[var(--github-text-secondary)]">{t.unclearNames}</p>}
        {school.teachers.length === 0 ? (
          <p className="text-sm text-[var(--github-text-secondary)]">{t.noTeacher}</p>
        ) : (
          <ul className="divide-y divide-[var(--github-border-primary)]">
            {school.teachers.map((teacher) => {
              const name = names[teacher.id];
              const test = isTestAccount(teacher.id);
              return (
                <li key={teacher.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--github-text-primary)] break-words">{name}</p>
                    <p id={`teacher-${teacher.id}-info`} className="text-xs text-[var(--github-text-secondary)]">
                      {t.openClasses(teacher.classes)}
                      {test && ` · ${ADMIN_COPY[locale].institution.testAccount}`}
                    </p>
                  </div>
                  <Button
                    type="button"
                    id={`remove-teacher-${teacher.id}`}
                    variant="ghost-gh"
                    className="min-h-11 text-[var(--github-red)] hover:text-[var(--github-red)] hover:border-[var(--github-red)]/40"
                    aria-label={t.removeLabel(name)}
                    aria-expanded={confirming === teacher.id}
                    aria-describedby={`teacher-${teacher.id}-info`}
                    disabled={test}
                    onClick={() => {
                      clear();
                      setConfirming((c) => (c === teacher.id ? null : teacher.id));
                    }}
                  >
                    {t.remove}
                  </Button>
                  {confirming === teacher.id && (
                    <ConfirmInline
                      text={t.removeConfirm(name)}
                      yes={t.removeYes}
                      no={copy.cancel}
                      busy={staff.busy}
                      onNo={() => {
                        setConfirming(null);
                        document.getElementById(`remove-teacher-${teacher.id}`)?.focus();
                      }}
                      onYes={async () => {
                        const refused = await staff.removeTeacher(teacher.id);
                        setConfirming(null);
                        show(refused ? copy.errors[refused] : t.removed(name), Boolean(refused));
                      }}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </section>
  );
}

export function ClassesWithoutTeacher({ school, staff }: PartProps) {
  const copy = SCHOOLS_COPY[useLocale()];
  const t = copy.staff;
  const [chosen, setChosen] = useState<Record<string, string>>({});
  /** Once a class was handed over, the section stays to show the result. */
  const [used, setUsed] = useState(false);
  const { show, clear, node } = useActionMessage();
  const names = staffNames(school.teachers, copy.unnamed);
  const classes = school.classes_without_teacher;
  if (classes.length === 0 && !used) return null;

  return (
    <section aria-labelledby="school-classes-heading" className="mt-8">
      <TileHeading id="school-classes-heading" icon={School} accent="amber" title={t.classesHeading} intro={t.classesIntro} className="mb-4" />
      <Card variant="tl-surface" className="gap-2 px-5 py-4">
        {node}
        {school.teachers.length === 0 && classes.length > 0 && <p className="text-sm text-amber-400">{t.needTeacher}</p>}
        <ul className="divide-y divide-[var(--github-border-primary)]">
          {classes.map((c) => {
            const teacher = school.teachers.find((x) => x.id === chosen[c.id]);
            return (
              <li key={c.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--github-text-primary)] break-words">{c.name}</p>
                  <p className="text-xs text-[var(--github-text-secondary)]">{t.students(c.students)}</p>
                </div>
                {school.teachers.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {/* Native <select>: Radix popovers inject inline styles our CSP blocks. */}
                    <select
                      value={teacher?.id ?? ''}
                      aria-label={t.chooseTeacher(c.name)}
                      onChange={(e) => {
                        clear();
                        setChosen((now) => ({ ...now, [c.id]: e.target.value }));
                      }}
                      className="min-h-11 min-w-0 max-w-full rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg)] px-3 text-base md:text-sm text-[var(--github-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
                    >
                      <option value="">{t.choose}</option>
                      {school.teachers.map((x) => (
                        <option key={x.id} value={x.id}>{names[x.id]}</option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      variant="emerald-soft"
                      className="min-h-11"
                      aria-label={t.assignLabel(c.name)}
                      disabled={!teacher}
                      aria-disabled={staff.busy || undefined}
                      onClick={async () => {
                        if (!teacher || staff.busy) return;
                        setUsed(true);
                        const refused = await staff.assignClass(c.id, teacher.id);
                        show(
                          refused ? copy.errors[refused] : t.assigned(c.name, names[teacher.id]),
                          Boolean(refused),
                        );
                      }}
                    >
                      {t.assign}
                    </Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </Card>
    </section>
  );
}
