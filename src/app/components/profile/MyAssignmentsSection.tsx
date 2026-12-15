/**
 * MyAssignmentsSection — on the profile page: the career paths a student's
 * teachers gave as homework, with their own progress on each path's key
 * lessons and a link to the next one (Espace enseignement, phase 2).
 *
 * Nothing is shown when there is no assignment (most learners have no class).
 */
import { useMemo } from 'react';
import { Link } from 'react-router';
import { ArrowRight } from 'lucide-react';

import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { Progress } from '../ui/progress';
import { findCareerPath } from '@/app/data/careerPaths';
import { curriculum } from '@/app/data/curriculum';
import { useProgress } from '@/app/context/ProgressContext';
import { useMyAssignments, type MyAssignment } from '@/lib/hooks/useMyAssignments';
import { daysUntil, dueLabel, formatDueDay, myAssignmentProgress } from '@/lib/teacher/assignments';

const headingClass =
  'text-sm font-medium text-[var(--github-text-secondary)] font-mono uppercase tracking-wider mb-3';

export function MyAssignmentsSection() {
  const { loading, failed, assignments } = useMyAssignments();
  const known = assignments.filter((a) => findCareerPath(a.pathSlug));
  if (loading || (!failed && known.length === 0)) return null;
  // The list reads the progress context only when there is something to show.
  return <AssignmentList failed={failed} assignments={known} />;
}

function AssignmentList({ failed, assignments }: { failed: boolean; assignments: MyAssignment[] }) {
  const { isLessonCompleted } = useProgress();
  const today = useMemo(() => new Date(), []);

  const items = assignments.flatMap((a) => {
    const path = findCareerPath(a.pathSlug);
    return path ? [{ a, path, progress: myAssignmentProgress(path, isLessonCompleted) }] : [];
  });

  return (
    <section className="mb-8" aria-labelledby="profile-assignments-heading">
      <h2 id="profile-assignments-heading" className={headingClass}>
        Mes devoirs
      </h2>
      {failed ? (
        <p role="alert" className="text-sm text-[var(--github-red)]">
          Impossible de charger tes devoirs. Recharge la page pour réessayer.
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
                    <p className="text-xs text-[var(--github-text-secondary)]">{a.className}</p>
                    <h3 className="text-base font-medium text-[var(--github-text-primary)] break-words">
                      <Link to={`/parcours/${path.slug}`} className="hover:text-emerald-400 underline underline-offset-2">
                        {path.title}
                      </Link>
                    </h3>
                    <p className="mt-1 text-xs text-[var(--github-text-secondary)]">
                      {a.dueOn ? <span title={formatDueDay(a.dueOn)}>{dueLabel(a.dueOn, today)}</span> : 'Sans échéance'}
                      {overdue && progress.next && (
                        <Badge variant="pill-amber" className="ml-2 px-2 py-0.5">
                          En retard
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
                      aria-label={`${progress.done} leçons clés réussies sur ${progress.total}`}
                    />
                    <span className="font-mono text-xs whitespace-nowrap">
                      {progress.done}/{progress.total} leçons clés
                    </span>
                  </div>
                  {next && mod && lesson ? (
                    <Link
                      to={`/app/learn/${next.moduleId}/${next.lessonId}`}
                      className="inline-flex items-center gap-1.5 min-h-11 text-sm text-emerald-400 hover:underline underline-offset-2"
                    >
                      Prochaine leçon : {mod.title}, {lesson.title}
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                  ) : (
                    <p className="text-sm text-emerald-400">Tu as réussi toutes les leçons clés de ce parcours.</p>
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
