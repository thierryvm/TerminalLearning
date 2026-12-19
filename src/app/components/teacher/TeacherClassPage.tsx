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
import { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link, useParams } from 'react-router';
import { ArrowLeft, Download, Info, RefreshCw, ShieldCheck, UserMinus, Users } from 'lucide-react';

import { RequireRole } from '../auth/RequireRole';
import { ClassAssignmentsSection } from './ClassAssignmentsSection';
import { ClassManagementPanel } from './ClassManagementPanel';
import { ClassStartGuide } from './ClassStartGuide';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Progress } from '../ui/progress';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { curriculum } from '@/app/data/curriculum';
import { useLocale } from '@/app/i18n/locale';
import { TEACHER_GUIDE_COPY } from '@/app/i18n/teacherGuide';
import { useClassManagement } from '@/lib/hooks/useClassManagement';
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

function formatDay(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

function activityLabel(s: StudentProgress): string {
  if (s.daysSinceActivity === null || !s.lastActivity) return 'Aucune leçon réussie';
  if (s.daysSinceActivity === 0) return "Aujourd'hui";
  if (s.daysSinceActivity === 1) return 'Hier';
  return `Il y a ${s.daysSinceActivity} jours`;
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
  const { classId } = useParams();
  const { status, classInfo, rows, refresh } = useClassProgress(classId);
  const manage = useClassManagement(classId);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const guide = TEACHER_GUIDE_COPY[useLocale()];

  // `now` is captured with the data: the "days since" column must not drift
  // between renders of the same fetch.
  const summary = useMemo(() => summarizeClassProgress(rows, curriculum, new Date()), [rows]);
  const inactiveCount = summary.students.filter(isInactive).length;

  return (
    <main className="flex-1 px-4 sm:px-6 py-8 max-w-6xl mx-auto w-full min-w-0">
      <Helmet>
        <title>{classInfo ? `${classInfo.name} — Suivi de classe` : 'Suivi de classe'} — Terminal Learning</title>
        <meta name="robots" content="noindex,nofollow" />
      </Helmet>

      <Button asChild variant="nav-link" className="mb-4 -ml-2 min-h-11 gap-2">
        <Link to="/app/teacher">
          <ArrowLeft size={16} aria-hidden="true" />
          Mes classes
        </Link>
      </Button>

      {status === 'loading' && (
        <p className="text-sm text-[var(--github-text-secondary)] font-mono py-8 text-center" aria-busy="true">
          Chargement de la classe…
        </p>
      )}

      {status === 'not-found' && (
        <Card variant="tl-surface" className="px-6 py-8 gap-2 text-center items-center">
          <h1 className="text-lg font-semibold text-[var(--github-text-primary)]">Classe introuvable</h1>
          <p className="text-sm text-[var(--github-text-secondary)] max-w-md">
            Cette classe n&apos;existe pas, ou tu n&apos;en es pas l&apos;enseignant.
          </p>
        </Card>
      )}

      {status === 'error' && (
        <Card variant="tl-surface" className="px-6 py-8 gap-3 text-center items-center">
          <h1 className="text-lg font-semibold text-[var(--github-text-primary)]">Chargement impossible</h1>
          <p className="text-sm text-[var(--github-text-secondary)]">Vérifie ta connexion, puis réessaie.</p>
          <Button type="button" variant="ghost-gh" className="min-h-11 gap-2" onClick={() => void refresh()}>
            <RefreshCw size={14} aria-hidden="true" />
            Réessayer
          </Button>
        </Card>
      )}

      {status === 'ready' && classInfo && (
        <>
          <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="text-2xl font-semibold text-[var(--github-text-primary)] break-words">{classInfo.name}</h1>
              {classInfo.archived_at && (
                <Badge variant="pill-amber" className="mt-2 px-2 py-0.5">
                  Classe fermée
                </Badge>
              )}
              <p className="mt-1 text-sm text-[var(--github-text-secondary)] inline-flex items-center gap-1.5">
                <Users size={14} aria-hidden="true" />
                {summary.students.length} élève{summary.students.length > 1 ? 's' : ''}
                {summary.students.length > 0 && inactiveCount > 0 && (
                  <span>
                    {' '}· {inactiveCount} sans activité depuis {INACTIVITY_DAYS} jours ou plus
                  </span>
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="ghost-gh" className="min-h-11 gap-2" onClick={() => void refresh()}>
                <RefreshCw size={14} aria-hidden="true" />
                Actualiser
              </Button>
              <Button
                type="button"
                variant="emerald-soft"
                className="min-h-11 gap-2"
                disabled={summary.students.length === 0}
                onClick={() => downloadCsv(classProgressToCsv(summary), csvFileName(classInfo.name, new Date()))}
              >
                <Download size={14} aria-hidden="true" />
                Exporter en CSV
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
              Une leçon est comptée quand l&apos;élève a réussi son exercice dans le terminal, connecté à son compte.
              « Vérifiée » veut dire que le serveur a rejoué ses commandes et obtenu la même réussite : la réponse n&apos;a
              pas été inventée par le navigateur. Ce n&apos;est pas la preuve qu&apos;il l&apos;a trouvée seul, car les
              solutions sont publiques. Tu ne vois que les noms et les leçons réussies, jamais les adresses e-mail.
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
                    ? 'Personne n’a encore rejoint cette classe. Rouvre la classe pour que des élèves puissent la rejoindre.'
                    : 'Personne n’a encore rejoint cette classe. Les élèves apparaîtront ici dès qu’ils auront utilisé le lien d’invitation.'}
                </p>
              </Card>
            </section>
          ) : (
            <>
              <section aria-labelledby="students-heading" className="mb-8">
                <h2 id="students-heading" tabIndex={-1} className="text-lg font-semibold text-[var(--github-text-primary)] mb-3 outline-none scroll-mt-4">
                  {guide.studentsHeading}
                </h2>
                <Card variant="tl-surface" className="p-0 gap-0 overflow-hidden">
                  <Table scrollLabel="Tableau des élèves, défilable horizontalement">
                    <TableCaption className="sr-only">
                      Progression de chaque élève : leçons réussies (dont vérifiées par le serveur), modules terminés, dernière activité et prochaine leçon.
                    </TableCaption>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead scope="col">Élève</TableHead>
                        <TableHead scope="col">Leçons réussies</TableHead>
                        <TableHead scope="col">Modules terminés</TableHead>
                        <TableHead scope="col">Dernière activité</TableHead>
                        <TableHead scope="col">Prochaine leçon</TableHead>
                        <TableHead scope="col">
                          <span className="sr-only">Actions</span>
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
                                  aria-label={`${s.completedLessons} leçons réussies sur ${s.totalLessons}`}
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
                                  dont {s.verifiedLessons} vérifiée{s.verifiedLessons > 1 ? 's' : ''} par le serveur
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {s.completedModules}/{summary.modules.length}
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              <span title={s.lastActivity ? formatDay(s.lastActivity) : undefined}>{activityLabel(s)}</span>
                              {isInactive(s) && (
                                <Badge variant="pill-amber" className="ml-2 px-2 py-0.5">
                                  À relancer
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-xs min-w-48">
                              {s.nextLesson ? (
                                <Link
                                  to={`/app/learn/${s.nextLesson.moduleId}/${s.nextLesson.lessonId}`}
                                  className="inline-block py-2 text-[var(--github-text-secondary)] hover:text-emerald-400 underline underline-offset-2"
                                >
                                  {s.nextLesson.moduleTitle} : {s.nextLesson.lessonTitle}
                                </Link>
                              ) : (
                                <span className="text-emerald-400">Tout est terminé</span>
                              )}
                            </TableCell>
                            <TableCell className="text-xs whitespace-nowrap">
                              {confirmRemove === s.studentId ? (
                                <span className="inline-flex gap-2">
                                  <Button
                                    type="button"
                                    variant="destructive"
                                    className="min-h-11"
                                    disabled={manage.busy === `remove:${s.studentId}`}
                                    aria-label={`Confirmer le retrait de ${s.displayName}`}
                                    onClick={async () => {
                                      const ok = await manage.removeStudent(s.studentId);
                                      setConfirmRemove(null);
                                      if (ok) void refresh();
                                    }}
                                  >
                                    Confirmer le retrait
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost-gh"
                                    className="min-h-11"
                                    autoFocus
                                    aria-label={`Annuler le retrait de ${s.displayName}`}
                                    onClick={() => setConfirmRemove(null)}
                                  >
                                    Annuler
                                  </Button>
                                </span>
                              ) : (
                                <Button
                                  type="button"
                                  variant="ghost-gh"
                                  className="min-h-11 gap-2"
                                  aria-label={`Retirer ${s.displayName} de la classe`}
                                  onClick={() => setConfirmRemove(s.studentId)}
                                >
                                  <UserMinus size={14} aria-hidden="true" />
                                  Retirer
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
                  Par module
                </h2>
                <Card variant="tl-surface" className="p-0 gap-0 overflow-hidden">
                  <Table scrollLabel="Tableau par module, défilable horizontalement">
                    <TableCaption className="sr-only">
                      Pour chaque module, nombre d&apos;élèves qui l&apos;ont terminé et nombre d&apos;élèves qui l&apos;ont commencé.
                    </TableCaption>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead scope="col">Module</TableHead>
                        <TableHead scope="col">Leçons</TableHead>
                        <TableHead scope="col">Terminé par</TableHead>
                        <TableHead scope="col">En cours</TableHead>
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
