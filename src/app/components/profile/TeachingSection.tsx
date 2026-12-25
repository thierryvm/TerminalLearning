/**
 * TeachingSection — on the profile page: the classes a person joined (with a
 * way to leave one) and the "Je suis enseignant" request (Espace
 * enseignement, phase 1b, migration 038).
 */
import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { GraduationCap, LogOut, School } from 'lucide-react';

import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { TileHeading } from '../PageHeading';
import { useActionMessage } from '../institution/ActionMessage';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { ACCOUNT_COPY, localizeAccountError } from '@/app/i18n/account';
import { CLASS_GUIDE_LINK, CLASS_GUIDE_PATH } from '@/app/i18n/classGuideLink';
import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import {
  NAME_MAX,
  TEACHER_NOTE_MAX,
  TEACHER_NOTE_MIN,
  useMyClassesAndRequest,
} from '@/lib/hooks/useMyClassesAndRequest';

function formatDay(iso: string, dateLocale: string): string {
  try {
    return new Date(iso).toLocaleDateString(dateLocale, { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

export function TeachingSection() {
  const {
    loading, loadFailed, classes, request, busy, error: rawError, accountName, requestTeacher, joinSchool, cancelRequest, leaveClass,
  } = useMyClassesAndRequest();
  const locale = useLocale();
  const { dateLocale, teaching: t } = ACCOUNT_COPY[locale];
  const error = rawError ? localizeAccountError(rawError, locale) : rawError;
  const noteId = useId();
  const noteHelpId = useId();
  const codeId = useId();
  const nameId = useId();
  const [formOpen, setFormOpen] = useState(false);
  const [note, setNote] = useState('');
  const [code, setCode] = useState('');
  /** What the person typed; the name of the account until then. */
  const [typedName, setTypedName] = useState<string | null>(null);
  const name = typedName ?? accountName;
  const { show, clear, node: done } = useActionMessage();
  const [confirmLeave, setConfirmLeave] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  if (loading) return null;
  if (loadFailed) {
    return (
      <p role="alert" className="mb-8 text-sm text-[var(--github-red)]">
        {error}
      </p>
    );
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    clear();
    if (await requestTeacher(name, note, code)) {
      show(t.requestSent);
      setFormOpen(false);
      setNote('');
      setCode('');
    }
  };

  const submitCode = async (e: FormEvent) => {
    e.preventDefault();
    clear();
    if (await joinSchool(name, code)) {
      setCode('');
      show(t.schoolJoined);
    }
  };

  const nameField = (
    <div>
      <label htmlFor={nameId} className="block text-sm text-[var(--github-text-primary)] mb-1">
        {t.nameLabel}
      </label>
      <Input
        id={nameId}
        value={name}
        onChange={(e) => setTypedName(e.target.value)}
        autoFocus={formOpen}
        required
        maxLength={NAME_MAX}
        autoComplete="name"
        aria-describedby={`${nameId}-help`}
        className="min-h-11 sm:max-w-xs"
      />
      <p id={`${nameId}-help`} className="mt-1 text-xs text-[var(--github-text-secondary)]">
        {t.nameHelp}
      </p>
    </div>
  );

  const codeField = (label: string, help: string, required: boolean) => (
    <div>
      <label htmlFor={codeId} className="block text-sm text-[var(--github-text-primary)] mb-1">
        {label}
      </label>
      <Input
        id={codeId}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        required={required}
        maxLength={40}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-describedby={`${codeId}-help`}
        className="min-h-11 font-mono sm:max-w-xs"
      />
      <p id={`${codeId}-help`} className="mt-1 text-xs text-[var(--github-text-secondary)]">
        {help}
      </p>
    </div>
  );
  // A teacher or a waiting request that no school runs yet.
  const canJoinSchool = !request.school && (request.role === 'teacher' || request.role === 'pending_teacher');

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 text-sm text-[var(--github-red)]">
          {error}
        </p>
      )}
      <section className="mb-8" aria-labelledby="profile-classes-heading">
        <TileHeading id="profile-classes-heading" icon={School} accent="sky" title={t.myClasses} />
        <Card variant="tl-surface" className="px-5 py-4 gap-3">
          {classes.length === 0 ? (
            <p className="text-sm text-[var(--github-text-secondary)]">
              {t.noClassBefore}
              <Link to={localizePath('/app/join', locale)} className="text-emerald-400 underline underline-offset-2">
                {t.joinLink}
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y divide-[var(--github-border-primary)]">
              {classes.map((c) => (
                <li key={c.classId} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm text-[var(--github-text-primary)] font-medium break-words">{c.name}</p>
                    <p className="text-xs text-[var(--github-text-secondary)]">
                      {t.joinedOn(formatDay(c.enrolledAt, dateLocale))}
                      {c.archived && (
                        <Badge variant="pill-muted" className="ml-2 px-2 py-0.5">
                          {t.closed}
                        </Badge>
                      )}
                    </p>
                  </div>
                  {confirmLeave === c.classId ? (
                    <span className="inline-flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="destructive"
                        className="min-h-11"
                        disabled={busy}
                        aria-label={t.confirmLeaveAria(c.name)}
                        onClick={async () => {
                          await leaveClass(c.classId);
                          setConfirmLeave(null);
                        }}
                      >
                        {t.confirmLeave}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost-gh"
                        className="min-h-11"
                        autoFocus
                        aria-label={t.stayAria(c.name)}
                        onClick={() => setConfirmLeave(null)}
                      >
                        {t.cancel}
                      </Button>
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost-gh"
                      className="min-h-11 gap-2"
                      aria-label={t.leaveAria(c.name)}
                      onClick={() => setConfirmLeave(c.classId)}
                    >
                      <LogOut size={14} aria-hidden="true" />
                      {t.leave}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {classes.length > 0 && (
            <p className="text-xs text-[var(--github-text-secondary)]">
              {t.leaveNote}
            </p>
          )}
        </Card>
      </section>

      <section className="mb-8" aria-labelledby="profile-teacher-heading">
        <TileHeading id="profile-teacher-heading" icon={GraduationCap} accent="emerald" title={t.teacherSpace} />
        <Card variant="tl-surface" className="px-5 py-4 gap-3">
          {done}
          {(request.role === 'teacher' || request.role === 'super_admin') && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[var(--github-text-secondary)]">{t.hasAccess}</p>
              <Button asChild variant="emerald-soft" className="min-h-11 gap-2">
                <Link to={localizePath('/app/teacher', locale)}>
                  <School size={14} aria-hidden="true" />
                  {t.myTeacherClasses}
                </Link>
              </Button>
            </div>
          )}

          {request.role === 'institution_admin' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[var(--github-text-secondary)]">{t.runsInstitution}</p>
              <Button asChild variant="emerald-soft" className="min-h-11 gap-2">
                <Link to={localizePath('/app/institution', locale)}>
                  <School size={14} aria-hidden="true" />
                  {t.institutionSpace}
                </Link>
              </Button>
            </div>
          )}

          {request.role === 'pending_teacher' && (
            <>
              <p className="text-sm text-[var(--github-text-primary)]">
                {t.pending(request.requestedAt ? formatDay(request.requestedAt, dateLocale) : null)}
                {request.school && ` ${t.pendingAt(request.school)}`}
              </p>
              {request.note && (
                <p className="text-xs text-[var(--github-text-secondary)] break-words">{t.yourNote(request.note)}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {confirmCancel ? (
                  <>
                    <Button
                      type="button"
                      variant="destructive"
                      className="min-h-11"
                      disabled={busy}
                      onClick={async () => {
                        await cancelRequest();
                        setConfirmCancel(false);
                      }}
                    >
                      {t.confirmWithdraw}
                    </Button>
                    <Button type="button" variant="ghost-gh" className="min-h-11" autoFocus onClick={() => setConfirmCancel(false)}>
                      {t.cancel}
                    </Button>
                  </>
                ) : (
                  <Button type="button" variant="ghost-gh" className="min-h-11" onClick={() => setConfirmCancel(true)}>
                    {t.withdraw}
                  </Button>
                )}
              </div>
            </>
          )}

          {request.role === 'teacher' && request.school && (
            <p className="text-sm text-[var(--github-text-primary)] break-words">{t.school(request.school)}</p>
          )}

          {canJoinSchool && (
            <form onSubmit={submitCode} className="flex flex-col gap-3 border-t border-[var(--github-border-primary)] pt-3">
              {nameField}
              {codeField(t.joinSchoolLabel, t.joinSchoolHelp, true)}
              <div>
                <Button type="submit" variant="ghost-gh" className="min-h-11" disabled={busy}>
                  {t.joinSchool}
                </Button>
              </div>
            </form>
          )}

          {request.role === 'student' && !formOpen && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[var(--github-text-secondary)] max-w-md">
                {t.pitch}
              </p>
              <Button type="button" variant="emerald-soft" className="min-h-11 gap-2" onClick={() => setFormOpen(true)}>
                <GraduationCap size={14} aria-hidden="true" />
                {t.iAmTeacher}
              </Button>
            </div>
          )}

          {request.role === 'student' && formOpen && (
            <form onSubmit={submit} className="flex flex-col gap-3">
              {nameField}
              <div>
                <label htmlFor={noteId} className="block text-sm text-[var(--github-text-primary)] mb-1">
                  {t.noteLabel}
                </label>
                <Textarea
                  id={noteId}
                  value={note}
                  aria-describedby={noteHelpId}
                  placeholder={t.notePlaceholder}
                  onChange={(e) => setNote(e.target.value)}
                />
                <p id={noteHelpId} className="mt-1 text-xs text-[var(--github-text-secondary)]">
                  {t.noteHelp(TEACHER_NOTE_MIN, TEACHER_NOTE_MAX, Array.from(note.trim()).length)}
                </p>
              </div>
              {codeField(t.codeLabel, t.codeHelp, false)}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="emerald-soft" className="min-h-11" disabled={busy}>
                  {t.send}
                </Button>
                <Button type="button" variant="ghost-gh" className="min-h-11" onClick={() => setFormOpen(false)}>
                  {t.cancel}
                </Button>
              </div>
            </form>
          )}

          <Link
            to={localizePath(CLASS_GUIDE_PATH, locale)}
            className="inline-flex items-center self-start min-h-11 text-sm text-emerald-400 hover:text-emerald-300 underline underline-offset-2"
          >
            {CLASS_GUIDE_LINK[locale]}
          </Link>
        </Card>
      </section>
    </>
  );
}
