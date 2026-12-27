/**
 * AiPassphrasePrompt — THI-263 fix (Option A, lazy passphrase prompt).
 *
 * Affiché à la place de la zone conversation quand l'utilisateur a stocké
 * une clé chiffrée (mode encrypted opt-in, IndexedDB + AES-GCM/PBKDF2-210k)
 * mais n'a pas encore fourni sa passphrase pour la session courante.
 *
 * State design :
 *  - La passphrase n'est jamais persistée — uniquement state local React du
 *    parent `AiTutorPanel`, perdue au unmount du drawer.
 *  - L'`AiTutorPanel` détecte `isEncrypted(provider)` au mount/changement
 *    de provider et bascule ici si oui ET pas de passphrase saisie.
 *
 * Threat model (cf. PrivacyPolicy §ai-processing) :
 *  - Protège contre XSS (la clé ne sort jamais d'IndexedDB chiffrée)
 *  - Protège contre inspection DevTools (PBKDF2 inutilisable sans passphrase)
 *  - NE protège PAS contre extension navigateur avec permission `<all_urls>`
 *    (peut lire IndexedDB déchiffré au runtime) — vraie défense = Web Worker
 *    isolation V1.5 (THI-114 backlog).
 */
import { useId, useState, type FormEvent } from 'react';

import { validatePassphrase } from '@/lib/ai/passphrase';
import { AI_TUTOR_COPY, localizePassphraseError } from '@/app/i18n/aiTutor';
import { useLocale } from '@/app/i18n/locale';
import { CloseMachineFirst } from '../machine/CloseMachineFirst';
import { useMachineRun } from '../machine/machineRun';
import { Button } from '../ui/button';

interface Props {
  /** Called when the user submits a non-empty passphrase. */
  onSubmit: (passphrase: string) => void;
}

export function AiPassphrasePrompt({ onSubmit }: Props) {
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();
  const locale = useLocale();
  const t = AI_TUTOR_COPY[locale].passphrase;
  const { running } = useMachineRun();

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    // THI-271 — validation centralisée dans `lib/ai/passphrase` pour empêcher
    // la drift save/unlock. Mode `unlock` = raw length only, no trim
    // (leading/trailing whitespace est un caractère valide d'un secret).
    const result = validatePassphrase(passphrase, 'unlock');
    if (!result.ok) {
      setError(result.error ? localizePassphraseError(result.error, locale) : result.error);
      return;
    }
    setError(null);
    onSubmit(passphrase);
  }

  return (
    <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 py-4 text-sm text-[var(--github-text-primary)]">
      <div className="rounded border border-[var(--github-border-primary)] bg-[var(--github-bg-secondary)] p-3">
        <h3 className="text-sm font-semibold text-[var(--github-text-primary)]">
          {t.heading}
        </h3>
        <p className="mt-2 text-xs text-[var(--github-text-secondary)]">
          {t.body}
        </p>
      </div>

      {running ? <CloseMachineFirst /> : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-2">
          <label htmlFor={inputId} className="text-xs font-medium text-[var(--github-text-primary)]">
            {t.label}
          </label>
          <input
            id={inputId}
            type="password"
            // THI-263 W1 fix (prompt-guardrail-auditor 2026-05-24):
            // `one-time-code` instead of `current-password` so password managers
            // (1Password, Bitwarden, LastPass) do not auto-fill from previously
            // saved entries on shared devices (school computer lab scenario from
            // ADR-005 audience). Signals to the browser that the value is
            // ephemeral and project-specific.
            autoComplete="one-time-code"
            spellCheck={false}
            value={passphrase}
            onChange={(e) => {
              setPassphrase(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={error !== null}
            aria-describedby={error ? `${inputId}-error` : undefined}
            className="rounded border border-[var(--github-border-primary)] bg-[var(--github-bg-primary)] px-3 py-2 text-base md:text-sm text-[var(--github-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
            autoFocus
          />
          {error && (
            <p
              id={`${inputId}-error`}
              role="alert"
              className="text-xs text-[var(--github-red)]"
            >
              {error}
            </p>
          )}
          <Button
            type="submit"
            // THI-271 — disabled state mirrors `handleSubmit` validation
            // (raw length, no trim). A passphrase of `"    "` is valid here
            // only if `AiKeySetup` accepted it on save: AiKeySetup uses raw
            // `passphrase.length` against MIN_PASSPHRASE, so both sides agree.
            disabled={passphrase.length === 0}
            variant="emerald-nav"
            className="mt-1 min-h-11 self-start md:min-h-9"
          >
            {t.unlock}
          </Button>
        </form>
      )}

      <p className="text-xs text-[var(--github-text-tertiary)]">
        {t.wrong}
      </p>
    </div>
  );
}
