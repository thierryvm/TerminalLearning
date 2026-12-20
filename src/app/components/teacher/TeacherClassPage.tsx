/**
 * TeacherClassPage — `/app/teacher/classes/:classId` (Espace enseignement, phase 1).
 *
 * What a teacher needs first: who is in the class, how far each student got,
 * who has stalled, and a CSV to keep or hand in. Data comes from the
 * `get_class_progress` RPC (migration 036), which re-checks on the server
 * that the caller owns the class (or administers its institution).
 *
 * Shown per student: display name, lessons completed / total, modules
 * completed, last completion date, next lesson. Never an email.
 *
 * What a "completed lesson" means is stated on the page: the student passed
 * the lesson's exercise in the simulated terminal. It is formative tracking,
 * declared by the student's browser — not yet a proof for a grade (phase 3).
 */
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams } from 'react-router';
import { ArrowLeft, Download, Info, RefreshCw, ShieldCheck, UserMinus, Users } from 'lucide-react';

import { RequireRole } from '../auth/RequireRole';
import { ClassAssignmentsSection } from './ClassAssignmentsSection';
import { ClassManagementPanel } from './ClassManagementPanel';
import { ClassStartGuide } from './ClassStartGuide';
import { StudentEvaluationCell } from './StudentEvaluationCell';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Progress } from '../ui/progress';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { useLocale, type Locale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { TEACHER_COPY, curriculumFor, type TeacherCopy } from '@/app/i18n/teacher';
import { TEACHER_GUIDE_COPY } from '@/app/i18n/teacherGuide';
import { useClassManagement } from '@/lib/hooks/useClassManagement';
import { useClassEvaluations } from '@/lib/hooks/useClassEvaluations';
import { useClassProgress } from '@/lib/hooks/useClassProgress';
import {
  INACTIVITY_DAYS,
  classProgressToCsv,
  csvFileName,
  isInactive,
  summarizeClassProgress,
  type StudentProgress,
} from '@/lib/teacher/classProgress';

export function TeacherClassPage() {
  return (
    <RequireRole allowed={['teacher', 'super_admin']}>
      <TeacherClassContent />
    </RequireRole>
  );
}

function formatDay(iso: string, locale: Locale): string {
  try {
    return new Date(iso).toLocaleDateString(TEACHER_COPY[locale].dateLocale, { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

function activityLabel(s: StudentProgress, t: TeacherCopy['classPage']): string {
  if (s.daysSinceActivity === null || !s.lastActivity) return t.noActivity;
  if (s.daysSinceActivity === 0) return t.today;
  if (s.daysSinceActivity === 1) return t.yesterday;
  return t.daysAgo(s.daysSinceActivity);
}

function downloadCsv(content: string, fileName: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function TeacherClassContent() {
  useNoIndex();
  const { classId } = useParams();
  const { status, classInfo, rows, refresh } = useClassProgress(classId);
  const manage = useClassManagement(classId);
  const evaluations = useClassEvaluations(classId);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const locale = useLocale();
  const guide = TEACHER_GUIDE_COPY[locale];
  const t = TEACHER_COPY[locale].classPage;
  const evalCopy = TEACHER_COPY[locale].evaluation;

  // `now` is captured with the data: the "days since" column must not drift
  // between renders of the same fetch.
  const summary = useMemo(() => summarizeClassProgress(rows, curriculumFor(locale), new Date()), [rows, locale]);
  const inactiveCount = summary.students.filter(isInactive).length;

  return (
    <main className="flex-1 px-4 sm:px-6 py-8 max-w-6xl mx-auto w-full min-w-0">
      <Helmet>
        <title>{t.metaTitle(classInfo ? classInfo.name : null)}</title>
      </Helmet>

      <Button asChild variant="nav-link" className="mb-4 -ml-2 min-h-11 gap-2">
        <Link to={localizePath('/app/teacher', locale)}>
          <ArrowLeft size={16} aria-hidden="true" />
          {t.back}
        </Link>
      </Button>

      {status === 'loading' && (
        <p className="text-sm text-[var(--github-text-secondary)] font-mono py-8 text-center" aria-busy="true">
          {t.loading}
        </p>
      )}

      {status === 'not-found' && (
        <Card variant="tl-surface" className="px-6 py-8 gap-2 text-center items-center">
          <h1 className="text-lg font-semibold text-[var(--github-text-primary)]">{t.notFoundHeading}</h1>
          <p className="text-sm text-[var(--github-text-secondary)] max-w-md">
            {t.notFoundText}
          </p>
        </Card>
      )}

      {status === 'error' && (
        <Card variant="tl-surface" className="px-6 py-8 gap-3 text-center items-center">
          <h1 className="text-lg font-semibold text-[var(--github-text-primary)]">{t.errorHeading}</h1>
          <p className="text-sm text-[var(--github-text-secondary)]">{t.errorText}</p>
          <Button type="button" variant="ghost-gh" className="min-h-11 gap-2" onClick={() => void refresh()}>
            <RefreshCw size={14} aria-hidden="true" />
            {t.retry}
          </Button>
        </Card>
      )}

      {status === 'ready' && classInfo && (
        <>
          <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="tl-display tl-display-lit text-2xl sm:text-3xl font-semibold break-words">{classInfo.name}</h1>
              {classInfo.archived_at && (
                <Badge variant="pill-amber" className="mt-2 px-2 py-0.5">
                  {t.closedBadge}
                </Badge>
              )}
              <p className="mt-1 text-sm text-[var(--github-text-secondary)] inline-flex items-center gap-1.5">
                <Users size={14} aria-hidden="true" />
                {t.studentCount(summary.students.length)}
                {summary.students.length > 0 && inactiveCount > 0 && (
                  <span>
                    {' '}· {t.inactive(inactiveCount, INACTIVITY_DAYS)}
                  </span>
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="ghost-gh" className="min-h-11 gap-2" onClick={() => void refresh()}>
                <RefreshCw size={14} aria-hidden="true" />
                {t.refresh}
              </Button>
              <Button
                type="button"
                variant="emerald-soft"
                className="min-h-11 gap-2"
                disabled={summary.students.length === 0}
                onClick={() => {
                  const labels = TEACHER_COPY[locale].csv;
                  downloadCsv(classProgressToCsv(summary, labels), csvFileName(classInfo.name, new Date(), labels));
                }}
              >
                <Download size={14} aria-hidden="true" />
                {t.exportCsv}
              </Button>
            </div>
          </header>

          {summary.students.length === 0 && <ClassStartGuide archived={Boolean(classInfo.archived_at)} invitationCode={classInfo.invitation_code} />}

          <ClassManagementPanel
            name={classInfo.name}
            invitationCode={classInfo.invitation_code}
            archived={Boolean(classInfo.archived_at)}
            manage={manage}
            onChanged={() => void refresh()}
          />

          <Card variant="tl-surface" className="px-4 py-3 gap-1 mb-6 flex-row items-start">
            <Info size={16} className="text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-[var(--github-text-secondary)] leading-relaxed">
              {t.info}
            </p>
          </Card>

          <ClassAssignmentsSection classId={classInfo.id} archived={Boolean(classInfo.archived_at)} rows={rows} />

          {summary.students.length === 0 ? (
            <section aria-labelledby="students-heading" className="mb-8">
              <h2 id="students-heading" tabIndex={-1} className="text-lg font-semibold text-[var(--github-text-primary)] mb-3 outline-none scroll-mt-4">
                {guide.studentsHeading}
              </h2>
              <Card variant="tl-surface" className="px-6 py-6 gap-2 text-center items-center">
                <p className="text-sm text-[var(--github-text-secondary)] max-w-md">
                  {classInfo.archived_at
                    ? t.nobodyClosed
                    : t.nobodyOpen}
                </p>
              </Card>
            </section>
          ) : (
            <>
              <section aria-labelledby="students-heading" className="mb-8">
                <h2 id="students-heading" tabIndex={-1} className="text-lg font-semibold text-[var(--github-text-primary)] mb-3 outline-none scroll-mt-4">
                  {guide.studentsHeading}
                </h2>
                {evaluations.loadFailed && (
                  <p role="alert" className="mb-3 text-sm text-[var(--github-red)]">
                    {evalCopy.loadFailed}
                  </p>
                )}
                <Card variant="tl-surface" className="p-0 gap-0 overflow-hidden">
                  <Table scrollLabel={t.studentsScroll}>
                    <TableCaption className="sr-only">
                      {t.studentsCaption}
                    </TableCaption>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead scope="col">{t.colStudent}</TableHead>
                        <TableHead scope="col">{t.colLessons}</TableHead>
                        <TableHead scope="col">{t.colModules}</TableHead>
                        <TableHead scope="col">{t.colActivity}</TableHead>
                        <TableHead scope="col">{t.colNext}</TableHead>
                        <TableHead scope="col">{evalCopy.column}</TableHead>
                        <TableHead scope="col">
                          <span className="sr-only">{t.colActions}</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {summary.students.map((s) => {
                        const pct = s.totalLessons > 0 ? Math.round((s.completedLessons / s.totalLessons) * 100) : 0;
                        return (
                          <TableRow key={s.studentId}>
                            <TableHead scope="row" className="text-sm text-[var(--github-text-primary)] font-medium">
                              <span className="block max-w-48 truncate" title={s.displayName}>
                                {s.displayName}
                              </span>
                            </TableHead>
                            <TableCell className="min-w-40">
                              <div className="flex items-center gap-2">
                                <Progress
                                  variant="tl"
                                  value={pct}
                                  className="w-24"
                                  aria-label={t.lessonsAria(s.completedLessons, s.totalLessons)}
                                />
                                <span className="font-mono text-xs whitespace-nowrap">
                                  {s.completedLessons}/{s.totalLessons}
                                </span>
                              </div>
                              {s.completedLessons > 0 && (
                                <span
                                  className={`mt-1 inline-flex items-center gap-1 text-xs ${s.verifiedLessons > 0 ? 'text-emerald-400' : 'text-[var(--github-text-secondary)]'}`}
                                >
                                  {s.verifiedLessons > 0 && <ShieldCheck size={12} aria-hidden="true" />}
                                  {t.verified(s.verifiedLessons)}
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {s.completedModules}/{summary.modules.length}
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              <span title={s.lastActivity ? formatDay(s.lastActivity, locale) : undefined}>{activityLabel(s, t)}</span>
                              {isInactive(s) && (
                                <Badge variant="pill-amber" className="ml-2 px-2 py-0.5">
                                  {t.stalled}
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-xs min-w-48">
                              {s.nextLesson ? (
                                <Link
                                  to={localizePath(`/app/learn/${s.nextLesson.moduleId}/${s.nextLesson.lessonId}`, locale)}
                                  className="inline-block py-2 text-[var(--github-text-secondary)] hover:text-emerald-400 underline underline-offset-2"
                                >
                                  {s.nextLesson.moduleTitle}{t.titleSeparator}{s.nextLesson.lessonTitle}
                                </Link>
                              ) : (
                                <span className="text-emerald-400">{t.allDone}</span>
                              )}
                            </TableCell>
                            <TableCell className="align-top">
                              <StudentEvaluationCell
                                studentName={s.displayName}
                                evaluation={evaluations.evaluations[s.studentId]}
                                archived={Boolean(classInfo.archived_at)}
                                ready={evaluations.loaded}
                                busy={evaluations.busy === s.studentId}
                                copy={evalCopy}
                                dateLocale={TEACHER_COPY[locale].dateLocale}
                                onSave={(level, comment) => evaluations.save(s.studentId, level, comment)}
                                onClear={() => evaluations.clear(s.studentId)}
                              />
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              {confirmRemove === s.studentId ? (
                                <span className="inline-flex gap-2">
                                  <Button
                                    type="button"
                                    variant="destructive"
                                    className="min-h-11"
                                    disabled={manage.busy === `remove:${s.studentId}`}
                                    aria-label={t.confirmRemoveAria(s.displayName)}
                                    onClick={async () => {
                                      const ok = await manage.removeStudent(s.studentId);
                                      setConfirmRemove(null);
                                      if (ok) void refresh();
                                    }}
                                  >
                                    {t.confirmRemove}
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost-gh"
                                    className="min-h-11"
                                    autoFocus
                                    aria-label={t.cancelRemoveAria(s.displayName)}
                                    onClick={() => setConfirmRemove(null)}
                                  >
                                    {t.cancel}
                                  </Button>
                                </span>
                              ) : (
                                <Button
                                  type="button"
                                  variant="ghost-gh"
                                  className="min-h-11 gap-2"
                                  aria-label={t.removeAria(s.displayName)}
                                  onClick={() => setConfirmRemove(s.studentId)}
                                >
                                  <UserMinus size={14} aria-hidden="true" />
                                  {t.remove}
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </Card>
              </section>

              <section aria-labelledby="modules-heading">
                <h2 id="modules-heading" className="text-lg font-semibold text-[var(--github-text-primary)] mb-3">
                  {t.modulesHeading}
                </h2>
                <Card variant="tl-surface" className="p-0 gap-0 overflow-hidden">
                  <Table scrollLabel={t.modulesScroll}>
                    <TableCaption className="sr-only">
                      {t.modulesCaption}
                    </TableCaption>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead scope="col">{t.colModule}</TableHead>
                        <TableHead scope="col">{t.colLessonCount}</TableHead>
                        <TableHead scope="col">{t.colCompletedBy}</TableHead>
                        <TableHead scope="col">{t.colInProgress}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {summary.modules.map((m) => (
                        <TableRow key={m.moduleId}>
                          <TableHead scope="row" className="text-sm text-[var(--github-text-primary)] font-normal whitespace-normal">
                            {m.moduleTitle}
                          </TableHead>
                          <TableCell className="font-mono text-xs">{m.lessonCount}</TableCell>
                          <TableCell className="font-mono text-xs">
                            {m.studentsCompleted}/{summary.students.length}
                          </TableCell>
                          <TableCell className="font-mono text-xs">{m.studentsInProgress}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </Card>
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}
