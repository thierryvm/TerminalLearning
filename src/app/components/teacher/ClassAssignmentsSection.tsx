/**
 * ClassAssignmentsSection — on the teacher class page: give a career path as
 * homework, then see who has done its key lessons (Espace enseignement,
 * phase 2, migration 040).
 *
 * Progress per student comes from the rows the page already loaded
 * (get_class_progress, migration 036): no extra read of anyone's progress.
 * Same honesty note as the page: a lesson counts when the student passed its
 * exercise; the server check comes with the evaluation mode (phase 3).
 */
import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { BookCheck, X } from 'lucide-react';

import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Progress } from '../ui/progress';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Textarea } from '../ui/textarea';
import { CAREER_PATHS, findCareerPath } from '@/app/data/careerPaths';
import { curriculum } from '@/app/data/curriculum';
import { useClassAssignments } from '@/lib/hooks/useClassAssignments';
import { useUserRole } from '@/lib/hooks/useUserRole';
import {
  ASSIGNMENT_NOTE_MAX,
  MAX_DUE_DAYS,
  MAX_OPEN_ASSIGNMENTS,
  classAssignmentProgress,
  dueLabel,
  formatDueDay,
  isoDay,
} from '@/lib/teacher/assignments';
import type { ClassProgressRow } from '@/lib/teacher/classProgress';

interface Props {
  classId: string;
  archived: boolean;
  rows: readonly ClassProgressRow[];
}

const fieldClass =
  'min-h-11 w-full rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg)] px-3 py-1 text-base text-[var(--github-text-primary)] [color-scheme:dark] outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] disabled:opacity-50 md:text-sm';

function lessonTitle(moduleId: string, lessonId: string): string {
  const mod = curriculum.find((m) => m.id === moduleId);
  const lesson = mod?.lessons.find((l) => l.id === lessonId);
  return lesson ? `${mod!.title} : ${lesson.title}` : `${moduleId}/${lessonId}`;
}

export function ClassAssignmentsSection({ classId, archived, rows }: Props) {
  const { loading, loadFailed, assignments, busy, error, give, close } = useClassAssignments(classId);
  // Only the class's teacher writes (migration 040): super_admin reads only.
  const { role } = useUserRole();
  const canEdit = role === 'teacher' && !archived;
  const pathId = useId();
  const dueId = useId();
  const noteId = useId();
  const noteHelpId = useId();
  const [formOpen, setFormOpen] = useState(false);
  const [slug, setSlug] = useState('');
  const [dueOn, setDueOn] = useState('');
  const [note, setNote] = useState('');
  const [confirmClose, setConfirmClose] = useState<string | null>(null);
  // Where keyboard focus goes when the button that had it disappears
  // (form closed, assignment closed).
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusHeading = () => requestAnimationFrame(() => headingRef.current?.focus());
  // Captured once per render pass of this section: labels must not drift mid-render.
  // Recomputed with each list read, so a page left open past midnight catches up.
  const today = useMemo(() => new Date(), [assignments]); // eslint-disable-line react-hooks/exhaustive-deps
  const maxDue = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + MAX_DUE_DAYS);
    return isoDay(d);
  }, [today]);

  const given = new Set(assignments.map((a) => a.pathSlug));
  const available = CAREER_PATHS.filter((p) => !given.has(p.slug));
  const full = assignments.length >= MAX_OPEN_ASSIGNMENTS;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!slug) return;
    if (await give(slug, dueOn || null, note)) {
      setFormOpen(false);
      focusHeading();
      setSlug('');
      setDueOn('');
      setNote('');
    }
  };

  if (loading) return null;

  return (
    <section aria-labelledby="assignments-heading" className="mb-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h2
          id="assignments-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-lg font-semibold text-[var(--github-text-primary)] outline-none"
        >
          Devoirs
        </h2>
        {!formOpen && canEdit && !loadFailed && !full && available.length > 0 && (
          <Button type="button" variant="emerald-soft" className="min-h-11 gap-2" onClick={() => setFormOpen(true)}>
            <BookCheck size={14} aria-hidden="true" />
            Donner un parcours
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-3 text-sm text-[var(--github-red)]">
          {error}
        </p>
      )}

      {formOpen && (
        <Card variant="tl-surface" className="px-5 py-5 gap-4 mb-4">
          <form onSubmit={submit} className="flex flex-col gap-4" aria-label="Donner un parcours à la classe">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-[var(--github-text-secondary)] max-w-2xl">
                Tes élèves verront le parcours sur leur profil, avec ses leçons clés et leur avancement. Toi, tu vois ici
                qui les a réussies.
              </p>
              <Button
                type="button"
                variant="ghost-gh"
                className="min-h-11 shrink-0"
                aria-label="Fermer le formulaire"
                onClick={() => {
                  setFormOpen(false);
                  focusHeading();
                }}
              >
                <X size={16} aria-hidden="true" />
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={pathId} className="text-sm text-[var(--github-text-primary)]">
                  Parcours
                </label>
                {/* Native <select>: Radix popovers inject inline styles our CSP blocks. */}
                <select
                  id={pathId}
                  required
                  autoFocus
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className={fieldClass}
                >
                  <option value="">Choisis un parcours</option>
                  {available.map((p) => (
                    <option key={p.slug} value={p.slug}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor={dueId} className="text-sm text-[var(--github-text-primary)]">
                  Échéance (facultative)
                </label>
                <input
                  id={dueId}
                  type="date"
                  min={isoDay(today)}
                  max={maxDue}
                  value={dueOn}
                  onChange={(e) => setDueOn(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={noteId} className="text-sm text-[var(--github-text-primary)]">
                Consigne pour la classe (facultative)
              </label>
              <Textarea
                id={noteId}
                value={note}
                maxLength={ASSIGNMENT_NOTE_MAX}
                aria-describedby={noteHelpId}
                onChange={(e) => setNote(e.target.value)}
                className="text-base md:text-sm"
              />
              <p id={noteHelpId} className="text-xs text-[var(--github-text-secondary)]">
                Visible par tes élèves. {note.length}/{ASSIGNMENT_NOTE_MAX} caractères.
              </p>
            </div>
            <div>
              <Button type="submit" variant="emerald-soft" className="min-h-11" disabled={!slug || busy === 'give'}>
                Donner ce parcours
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loadFailed ? null : assignments.length === 0 ? (
        !formOpen && (
          <Card variant="tl-surface" className="px-5 py-4 gap-1">
            <p className="text-sm text-[var(--github-text-secondary)]">
              {archived
                ? 'Aucun devoir ouvert. Rouvre la classe pour en donner un.'
                : 'Aucun devoir pour l’instant. Donne un parcours métier à ta classe : chaque élève suit ses leçons clés, et tu vois ici qui avance.'}
            </p>
          </Card>
        )
      ) : (
        <ul className="flex flex-col gap-4">
          {assignments.map((a) => {
            const path = findCareerPath(a.pathSlug);
            if (!path) return null;
            const students = classAssignmentProgress(rows, path);
            const finished = students.filter((s) => s.done === s.total).length;
            return (
              <li key={a.id}>
                <Card variant="tl-surface" className="p-0 gap-0 overflow-hidden">
                  <div className="px-5 py-4 flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-medium text-[var(--github-text-primary)] break-words">
                        <Link
                          to={`/parcours/${path.slug}`}
                          className="hover:text-emerald-400 underline underline-offset-2"
                        >
                          {path.title}
                        </Link>
                      </h3>
                      <p className="mt-1 text-xs text-[var(--github-text-secondary)]">
                        {a.dueOn ? (
                          <span title={formatDueDay(a.dueOn)}>{dueLabel(a.dueOn, today)}</span>
                        ) : (
                          'Sans échéance'
                        )}
                        {' · '}
                        {students.length === 0
                          ? 'aucun élève pour l’instant'
                          : finished === 0
                            ? 'personne n’a encore tout réussi'
                            : finished === 1
                              ? `1 élève sur ${students.length} a tout réussi`
                              : `${finished} élèves sur ${students.length} ont tout réussi`}
                      </p>
                      {a.note && (
                        <p className="mt-2 text-sm text-[var(--github-text-secondary)] whitespace-pre-line break-words">
                          {a.note}
                        </p>
                      )}
                    </div>
                    {!canEdit ? null : confirmClose === a.id ? (
                      <span className="inline-flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="destructive"
                          className="min-h-11"
                          disabled={busy === `close:${a.id}`}
                          aria-label={`Confirmer : clore le devoir ${path.title}`}
                          onClick={async () => {
                            await close(a.id);
                            setConfirmClose(null);
                            focusHeading();
                          }}
                        >
                          Confirmer : clore
                        </Button>
                        <Button
                          type="button"
                          variant="ghost-gh"
                          className="min-h-11"
                          autoFocus
                          aria-label={`Garder le devoir ${path.title} ouvert`}
                          onClick={() => setConfirmClose(null)}
                        >
                          Annuler
                        </Button>
                      </span>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost-gh"
                        className="min-h-11"
                        aria-label={`Clore le devoir ${path.title}`}
                        onClick={() => setConfirmClose(a.id)}
                      >
                        Clore
                      </Button>
                    )}
                  </div>
                  {students.length > 0 && (
                    <Table scrollLabel={`Avancement de la classe sur ${path.title}, défilable horizontalement`}>
                      <TableCaption className="sr-only">
                        Leçons clés du parcours {path.title} réussies par chaque élève, et la prochaine à faire.
                      </TableCaption>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead scope="col">Élève</TableHead>
                          <TableHead scope="col">Leçons clés réussies</TableHead>
                          <TableHead scope="col">Prochaine leçon clé</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {students.map((s) => {
                          const pct = s.total > 0 ? Math.round((s.done / s.total) * 100) : 0;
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
                                    aria-label={`${s.displayName} : ${s.done} leçons clés réussies sur ${s.total}`}
                                  />
                                  <span className="font-mono text-xs whitespace-nowrap">
                                    {s.done}/{s.total}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="text-xs min-w-48">
                                {s.next ? (
                                  lessonTitle(s.next.moduleId, s.next.lessonId)
                                ) : (
                                  <Badge variant="pill-emerald" className="px-2 py-0.5">
                                    Tout réussi
                                  </Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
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
