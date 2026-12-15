/**
 * ClassManagementPanel — rename, close/reopen and new invitation code for one
 * class (Espace enseignement, phase 1b, migration 038).
 *
 * Actions that cannot be undone silently ask for a second click on the same
 * spot ("Confirmer …" / "Annuler"), without a modal; focus moves to
 * "Annuler". The page refreshes without unmounting (useClassProgress), so
 * focus stays in the panel after an action.
 */
import { useEffect, useId, useState, type FormEvent } from 'react';
import { Archive, ArchiveRestore, Check, Copy, KeyRound, Pencil } from 'lucide-react';

import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import { useLocale } from '@/app/i18n/locale';
import { TEACHER_GUIDE_COPY } from '@/app/i18n/teacherGuide';
import { CLASS_NAME_MAX, type UseClassManagementResult } from '@/lib/hooks/useClassManagement';

interface ClassManagementPanelProps {
  name: string;
  invitationCode: string;
  archived: boolean;
  manage: UseClassManagementResult;
  /** Called after any successful action, to reload the class. */
  onChanged: () => void;
}

export function ClassManagementPanel({ name, invitationCode, archived, manage, onChanged }: ClassManagementPanelProps) {
  const nameId = useId();
  const guide = TEACHER_GUIDE_COPY[useLocale()];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [confirm, setConfirm] = useState<'code' | 'archive' | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const after = (ok: boolean) => {
    setConfirm(null);
    if (ok) onChanged();
    return ok;
  };

  const submitRename = async (e: FormEvent) => {
    e.preventDefault();
    if (after(await manage.rename(draft))) setEditing(false);
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/app/join?code=${invitationCode}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Card variant="tl-surface" className="px-4 py-4 gap-4 mb-6">
      <div>
        <h2 className="text-base font-semibold text-[var(--github-text-primary)]">{guide.manageHeading}</h2>
        <p className="mt-1 text-xs text-[var(--github-text-secondary)]">{guide.manageIntro}</p>
      </div>

      {editing ? (
        <form onSubmit={submitRename} className="flex flex-wrap items-end gap-2">
          <div className="flex-1 min-w-48">
            <label htmlFor={nameId} className="block text-xs text-[var(--github-text-secondary)] mb-1">
              Nom de la classe
            </label>
            <Input
              id={nameId}
              value={draft}
              maxLength={CLASS_NAME_MAX}
              className="min-h-11"
              onChange={(e) => setDraft(e.target.value)}
              autoFocus
            />
          </div>
          <Button type="submit" variant="emerald-soft" className="min-h-11" disabled={manage.busy === 'rename'}>
            Enregistrer
          </Button>
          <Button
            type="button"
            variant="ghost-gh"
            className="min-h-11"
            onClick={() => {
              setEditing(false);
              setDraft(name);
              manage.clearError();
            }}
          >
            Annuler
          </Button>
        </form>
      ) : (
        <div>
          <Button
            type="button"
            variant="ghost-gh"
            className="min-h-11 gap-2"
            onClick={() => {
              setDraft(name);
              setEditing(true);
            }}
          >
            <Pencil size={14} aria-hidden="true" />
            Renommer
          </Button>
        </div>
      )}

      {!archived && (
        <div className="rounded-md border border-dashed border-[var(--github-border-primary)] px-3 py-3">
          <p className="text-xs text-[var(--github-text-secondary)] mb-1">Code d&apos;invitation</p>
          <p className="font-mono text-sm text-[var(--github-text-primary)] break-all select-all mb-3">{invitationCode}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="ghost-gh" className="min-h-11 gap-2" onClick={() => void copyLink()}>
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copied ? 'Lien copié' : 'Copier le lien d’invitation'}
            </Button>
            <span role="status" className="sr-only">
              {copied ? 'Lien d’invitation copié' : ''}
            </span>
            {confirm === 'code' ? (
              <>
                <Button
                  type="button"
                  variant="destructive"
                  className="min-h-11"
                  disabled={manage.busy === 'code'}
                  onClick={async () => after(await manage.regenerateCode())}
                >
                  Confirmer : l&apos;ancien code ne marchera plus
                </Button>
                <Button type="button" variant="ghost-gh" className="min-h-11" autoFocus onClick={() => setConfirm(null)}>
                  Annuler
                </Button>
              </>
            ) : (
              <Button type="button" variant="ghost-gh" className="min-h-11 gap-2" onClick={() => setConfirm('code')}>
                <KeyRound size={14} aria-hidden="true" />
                Nouveau code
              </Button>
            )}
          </div>
          <p className="mt-2 text-xs text-[var(--github-text-secondary)]">
            Un nouveau code est utile si l&apos;ancien a circulé hors de la classe, ou après avoir retiré un élève qui le connaît. Les élèves déjà inscrits restent, et ne voient pas le nouveau code.
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {confirm === 'archive' ? (
          <>
            <Button
              type="button"
              variant="destructive"
              className="min-h-11"
              disabled={manage.busy === 'archive'}
              onClick={async () => after(await manage.setArchived(true))}
            >
              Confirmer la fermeture
            </Button>
            <Button type="button" variant="ghost-gh" className="min-h-11" autoFocus onClick={() => setConfirm(null)}>
              Annuler
            </Button>
          </>
        ) : archived ? (
          <Button
            type="button"
            variant="emerald-soft"
            className="min-h-11 gap-2"
            disabled={manage.busy === 'archive'}
            onClick={async () => after(await manage.setArchived(false))}
          >
            <ArchiveRestore size={14} aria-hidden="true" />
            Rouvrir la classe
          </Button>
        ) : (
          <Button type="button" variant="ghost-gh" className="min-h-11 gap-2" onClick={() => setConfirm('archive')}>
            <Archive size={14} aria-hidden="true" />
            Fermer la classe
          </Button>
        )}
        <p className="text-xs text-[var(--github-text-secondary)] basis-full">
          {archived
            ? 'Classe fermée : personne ne peut plus la rejoindre. Tu gardes l’accès au suivi et à l’export.'
            : 'Fermer la classe en fin d’année : plus personne ne peut la rejoindre, le suivi reste consultable.'}
        </p>
      </div>

      {manage.error && (
        <p role="alert" className="text-sm text-[var(--github-red)]">
          {manage.error}
        </p>
      )}
    </Card>
  );
}
