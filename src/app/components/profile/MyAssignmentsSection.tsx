/**
 * MyAssignmentsSection — on the dashboard and the profile page: the career paths a student's
 * teachers gave as homework, with their own progress on each path's key
 * lessons and a link to the next one (Espace enseignement, phase 2).
 *
 * Nothing is shown when there is no assignment (most learners have no class).
 */
import { useMemo } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ClipboardList } from 'lucide-react';

import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { TileHeading } from '../PageHeading';
import { Progress } from '../ui/progress';
import { findCareerPath } from '@/app/data/careerPaths';
import { ASSIGNMENTS_COPY } from '@/app/i18n/assignments';
import { localizeCareerPath } from '@/app/i18n/careerPaths';
import { lessonTitle, moduleTitle } from '@/app/i18n/curriculum';
import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { curriculumOutline as curriculum } from '@/app/data/curriculumOutline';
import { useProgress } from '@/app/context/ProgressContext';
import { useMyAssignments, type MyAssignment } from '@/lib/hooks/useMyAssignments';
import { daysUntil, dueLabel, formatDueDay, myAssignmentProgress } from '@/lib/teacher/assignments';

export function MyAssignmentsSection({ hideOnError = false }: { hideOnError?: boolean }) {
  const { loading, failed, assignments } = useMyAssignments();
  const known = assignments.filter((a) => findCareerPath(a.pathSlug));
  // On the dashboard a failed read stays silent: most learners have no class.
  if (loading || (hideOnError && failed) || (!failed && known.length === 0)) return null;
  // The list reads the progress context only when there is something to show.
  return <AssignmentList failed={failed} assignments={known} />;
}

function AssignmentList({ failed, assignments }: { failed: boolean; assignments: MyAssignment[] }) {
  // Homework done stays done after « Recommencer à zéro », as on the teacher's page.
  const { isLessonEarned } = useProgress();
  const locale = useLocale();
  const t = ASSIGNMENTS_COPY[locale];
  const today = useMemo(() => new Date(), []);

  const items = assignments.flatMap((a) => {
    const path = findCareerPath(a.pathSlug);
    return path
      ? [{ a, path: localizeCareerPath(path, locale), progress: myAssignmentProgress(path, isLessonEarned) }]
      : [];
  });

  return (
    <section className="mb-8" aria-labelledby="profile-assignments-heading">
      <TileHeading id="profile-assignments-heading" icon={ClipboardList} accent="sky" title={t.myHeading} />
      {failed ? (
        <p role="alert" className="text-sm text-[var(--github-red)]">
          {t.myLoadError}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map(({ a, path, progress }) => {
            const pct = progress.total > 0 ? Math.round((progress.done / progress.total) * 100) : 0;
            const next = progress.next;
            const mod = next ? curriculum.find((m) => m.id === next.moduleId) : undefined;
            const lesson = next ? mod?.lessons.find((l) => l.id === next.lessonId) : undefined;
            const overdue = a.dueOn !== null && daysUntil(a.dueOn, today) < 0;
            return (
              <li key={a.id}>
                <Card variant="tl-surface" className="px-5 py-4 gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[var(--github-text-secondary)] break-words">{a.className}</p>
                    <h3 className="text-base font-medium text-[var(--github-text-primary)] break-words">
                      <Link to={localizePath(`/parcours/${path.slug}`, locale)} className="hover:text-emerald-400 underline underline-offset-2">
                        {path.title}
                      </Link>
                    </h3>
                    <p className="mt-1 text-xs text-[var(--github-text-secondary)]">
                      {a.dueOn ? (
                        <span title={formatDueDay(a.dueOn, t.dateLocale)}>{dueLabel(a.dueOn, today, t)}</span>
                      ) : (
                        t.noDue
                      )}
                      {overdue && progress.next && (
                        <Badge variant="pill-amber" className="ml-2 px-2 py-0.5">
                          {t.late}
                        </Badge>
                      )}
                    </p>
                    {a.note && (
                      <p className="mt-2 text-sm text-[var(--github-text-secondary)] whitespace-pre-line break-words">
                        {a.note}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Progress
                      variant="tl"
                      value={pct}
                      className="w-32"
                      aria-label={t.myProgressAria(progress.done, progress.total)}
                    />
                    <span className="font-mono text-xs whitespace-nowrap">
                      {t.keyLessons(progress.done, progress.total)}
                    </span>
                  </div>
                  {next && mod && lesson ? (
                    <Link
                      to={localizePath(`/app/learn/${next.moduleId}/${next.lessonId}`, locale)}
                      className="inline-flex items-center gap-1.5 min-h-11 text-sm text-emerald-400 hover:underline underline-offset-2"
                    >
                      {t.nextLesson(moduleTitle(mod, locale), lessonTitle(mod.id, lesson, locale))}
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  ) : (
                    <p className="text-sm text-emerald-400">{t.myAllDone}</p>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
