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
import { Textarea } from '../ui/textarea';
import {
  TEACHER_NOTE_MAX,
  TEACHER_NOTE_MIN,
  useMyClassesAndRequest,
} from '@/lib/hooks/useMyClassesAndRequest';

const headingClass =
  'text-sm font-medium text-[var(--github-text-secondary)] font-mono uppercase tracking-wider mb-3';

function formatDay(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

export function TeachingSection() {
  const { loading, loadFailed, classes, request, busy, error, requestTeacher, cancelRequest, leaveClass } =
    useMyClassesAndRequest();
  const noteId = useId();
  const noteHelpId = useId();
  const [formOpen, setFormOpen] = useState(false);
  const [note, setNote] = useState('');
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
    if (await requestTeacher(note)) {
      setFormOpen(false);
      setNote('');
    }
  };

  return (
    <>
      {error && (
        <p role="alert" className="mb-4 text-sm text-[var(--github-red)]">
          {error}
        </p>
      )}
      <section className="mb-8" aria-labelledby="profile-classes-heading">
        <h2 id="profile-classes-heading" className={headingClass}>
          Mes classes
        </h2>
        <Card variant="tl-surface" className="px-5 py-4 gap-3">
          {classes.length === 0 ? (
            <p className="text-sm text-[var(--github-text-secondary)]">
              Tu n&apos;as rejoint aucune classe. Ton enseignant te donne un code ou un lien :{' '}
              <Link to="/app/join" className="text-emerald-400 underline underline-offset-2">
                rejoindre une classe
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
                      Rejointe le {formatDay(c.enrolledAt)}
                      {c.archived && (
                        <Badge variant="pill-muted" className="ml-2 px-2 py-0.5">
                          Fermée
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
                        aria-label={`Confirmer : quitter la classe ${c.name}`}
                        onClick={async () => {
                          await leaveClass(c.classId);
                          setConfirmLeave(null);
                        }}
                      >
                        Confirmer : quitter
                      </Button>
                      <Button
                        type="button"
                        variant="ghost-gh"
                        className="min-h-11"
                        autoFocus
                        aria-label={`Rester dans la classe ${c.name}`}
                        onClick={() => setConfirmLeave(null)}
                      >
                        Annuler
                      </Button>
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost-gh"
                      className="min-h-11 gap-2"
                      aria-label={`Quitter la classe ${c.name}`}
                      onClick={() => setConfirmLeave(c.classId)}
                    >
                      <LogOut size={14} aria-hidden="true" />
                      Quitter
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {classes.length > 0 && (
            <p className="text-xs text-[var(--github-text-secondary)]">
              Quitter une classe retire ton nom de son suivi. Ta progression à toi ne bouge pas.
            </p>
          )}
        </Card>
      </section>

      <section className="mb-8" aria-labelledby="profile-teacher-heading">
        <h2 id="profile-teacher-heading" className={headingClass}>
          Espace enseignant
        </h2>
        <Card variant="tl-surface" className="px-5 py-4 gap-3">
          {(request.role === 'teacher' || request.role === 'super_admin') && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[var(--github-text-secondary)]">Tu as accès à l&apos;espace enseignant.</p>
              <Button asChild variant="emerald-soft" className="min-h-11 gap-2">
                <Link to="/app/teacher">
                  <School size={14} aria-hidden="true" />
                  Mes classes enseignant
                </Link>
              </Button>
            </div>
          )}

          {request.role === 'institution_admin' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[var(--github-text-secondary)]">Tu administres un établissement.</p>
              <Button asChild variant="emerald-soft" className="min-h-11 gap-2">
                <Link to="/app/institution">
                  <School size={14} aria-hidden="true" />
                  Espace établissement
                </Link>
              </Button>
            </div>
          )}

          {request.role === 'pending_teacher' && (
            <>
              <p className="text-sm text-[var(--github-text-primary)]">
                Ta demande est en cours d&apos;examen
                {request.requestedAt ? ` depuis le ${formatDay(request.requestedAt)}` : ''}.
              </p>
              {request.note && (
                <p className="text-xs text-[var(--github-text-secondary)] break-words">Ta note : « {request.note} »</p>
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
                      Confirmer le retrait de la demande
                    </Button>
                    <Button type="button" variant="ghost-gh" className="min-h-11" autoFocus onClick={() => setConfirmCancel(false)}>
                      Annuler
                    </Button>
                  </>
                ) : (
                  <Button type="button" variant="ghost-gh" className="min-h-11" onClick={() => setConfirmCancel(true)}>
                    Retirer ma demande
                  </Button>
                )}
              </div>
            </>
          )}

          {request.role === 'student' && !formOpen && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[var(--github-text-secondary)] max-w-md">
                Tu enseignes ou tu formes ? Demande l&apos;accès enseignant pour créer des classes et suivre tes élèves.
              </p>
              <Button type="button" variant="emerald-soft" className="min-h-11 gap-2" onClick={() => setFormOpen(true)}>
                <GraduationCap size={14} aria-hidden="true" />
                Je suis enseignant
              </Button>
            </div>
          )}

          {request.role === 'student' && formOpen && (
            <form onSubmit={submit} className="flex flex-col gap-3">
              <div>
                <label htmlFor={noteId} className="block text-sm text-[var(--github-text-primary)] mb-1">
                  Où et quoi enseignes-tu ?
                </label>
                <Textarea
                  id={noteId}
                  value={note}
                  aria-describedby={noteHelpId}
                  placeholder="Ex. : professeure d’informatique, Athénée de Liège, 5e et 6e secondaire"
                  onChange={(e) => setNote(e.target.value)}
                  autoFocus
                />
                <p id={noteHelpId} className="mt-1 text-xs text-[var(--github-text-secondary)]">
                  {TEACHER_NOTE_MIN} à {TEACHER_NOTE_MAX} caractères ({Array.from(note.trim()).length}). Cette note et ton nom sont lus
                  par la personne qui valide les demandes (l&apos;équipe Terminal Learning, ou l&apos;administrateur de ton
                  établissement s&apos;il est inscrit). N&apos;y mets ni adresse ni numéro de téléphone.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit" variant="emerald-soft" className="min-h-11" disabled={busy}>
                  Envoyer ma demande
                </Button>
                <Button type="button" variant="ghost-gh" className="min-h-11" onClick={() => setFormOpen(false)}>
                  Annuler
                </Button>
              </div>
            </form>
          )}

        </Card>
      </section>
    </>
  );
}
