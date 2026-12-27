/**
 * AiKeySetup — THI-112 Phase A commit 1.
 *
 * Standalone, reusable key-entry component. Two consumers:
 *  - `AiTutorPanel` (in-panel first-time UX): replaces the previous inline
 *    `KeyEntryBlock` so panel + settings share one source of truth.
 *  - `AiSettings` (THI-112 Phase B): edit-key flow under `/app/settings`.
 *
 * V1 keeps the BYOK guarantees from THI-110 + ADR-005:
 *  - validates the prefix client-side via `detectProvider` so a wrong key
 *    is rejected before it ever leaves the form
 *  - persists via `keyManager.saveKey` — plain by default, encrypted opt-in
 *    (AES-GCM + PBKDF2 ≥ 210k iter via Web Crypto, IndexedDB-backed)
 *  - never sends the key to a Terminal Learning server (no server in V1)
 *  - links the "AI processing" privacy section so the learner can read
 *    what data flows through which provider before pasting a key
 *
 * V1 deliberately omits the live "test the key" call:
 *  - cross-provider CORS surfaces (OpenAI blocks browser fetches outright)
 *  - rate-limited probe endpoints would burn the learner's quota
 *  - structural prefix validation already catches the most common mistake
 *  - the very next message in the panel exercises the key for real
 *  Live testing is parked for THI-114 (V1.5 model picker + curated probe).
 */
import {
  useId,
  useMemo,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { Link } from 'react-router';

import {
  detectProvider,
  KeyStorageError,
  saveKey as kmSaveKey,
  type Provider,
} from '@/lib/ai/keyManager';
import {
  MIN_PASSPHRASE,
  validatePassphrase,
  validatePassphraseConfirm,
} from '@/lib/ai/passphrase';
import {
  PROVIDER_LABELS,
  PROVIDER_PREFIX_HINT,
} from '@/lib/ai/providers/meta';
import { AiKeySteps } from './AiTutorIntro';
import { AI_TUTOR_COPY, localizePassphraseError } from '../../i18n/aiTutor';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { Rich } from '../../i18n/Rich';
import { CloseMachineFirst } from '../machine/CloseMachineFirst';
import { useMachineRun } from '../machine/machineRun';
import { Button } from '../ui/button';

export interface AiKeySetupProps {
  provider: Provider;
  /** Called after the key has been saved successfully via `keyManager`. */
  onSaved: () => void;
  /** Optional: CSS class overrides for embedding contexts (panel vs settings page). */
  className?: string;
}

export function AiKeySetup({ provider, onSaved, className }: AiKeySetupProps) {
  const [value, setValue] = useState('');
  const [encryptOpt, setEncryptOpt] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [passphraseConfirm, setPassphraseConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const locale = useLocale();
  const t = AI_TUTOR_COPY[locale].keySetup;
  const { running } = useMachineRun();
  // Once the machine is closed, the keyboard goes to the field that took its place.
  const [hadMachine] = useState(running);
  const keyInputId = useId();
  const passphraseId = useId();
  const passphraseConfirmId = useId();
  const logoutNoteId = useId();

  const expectedPrefix = PROVIDER_PREFIX_HINT[provider];
  const providerHint = t.providerHelp[provider];

  // Reset transient encrypt-mode state when the user switches off the toggle so
  // a previously typed passphrase is not silently held in memory while the
  // checkbox says "plain mode". Defence-in-depth on the in-memory surface.
  const handleEncryptChange = (e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.checked;
    setEncryptOpt(next);
    if (!next) {
      setPassphrase('');
      setPassphraseConfirm('');
    }
  };

  const passphraseProblem = useMemo<string | null>(() => {
    if (!encryptOpt) return null;
    if (passphrase.length === 0) return null; // not yet typed → no error
    // THI-271 — délégation à `lib/ai/passphrase` pour cohérence save/unlock
    const main = validatePassphrase(passphrase, 'save');
    if (!main.ok) return main.error && localizePassphraseError(main.error, locale);
    const confirm = validatePassphraseConfirm(passphrase, passphraseConfirm);
    if (!confirm.ok) return confirm.error && localizePassphraseError(confirm.error, locale);
    return null;
  }, [encryptOpt, passphrase, passphraseConfirm, locale]);

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const trimmed = value.trim();
    if (trimmed.length === 0) {
      setError(t.empty);
      return;
    }
    const detected = detectProvider(trimmed);
    if (detected !== provider) {
      setError(t.mismatch(PROVIDER_LABELS[provider], expectedPrefix));
      return;
    }
    if (encryptOpt) {
      // THI-271 — validation centralisée dans `lib/ai/passphrase`
      const main = validatePassphrase(passphrase, 'save');
      if (!main.ok) {
        setError(main.error && localizePassphraseError(main.error, locale));
        return;
      }
      const confirm = validatePassphraseConfirm(passphrase, passphraseConfirm);
      if (!confirm.ok) {
        setError(confirm.error && localizePassphraseError(confirm.error, locale));
        return;
      }
    }

    setSaving(true);
    try {
      await kmSaveKey(provider, trimmed, encryptOpt ? { encrypt: true, passphrase } : {});
      // Wipe the typed secret material from React state so it does not linger
      // in memory waiting for GC. The persisted copy lives in keyManager.
      setValue('');
      setPassphrase('');
      setPassphraseConfirm('');
      onSaved();
    } catch (err) {
      if (err instanceof KeyStorageError) setError(t.storageBlocked);
      else setError(err instanceof Error ? err.message : t.saveFailed);
    } finally {
      setSaving(false);
    }
  };

  if (running) return <div className={className ?? 'p-4'}><CloseMachineFirst /></div>;

  return (
    <form
      onSubmit={onSubmit}
      className={
        className ??
        'flex flex-1 flex-col gap-3 overflow-y-auto p-4 text-sm text-[var(--github-text-primary)]'
      }
      aria-label={t.formAria(PROVIDER_LABELS[provider])}
    >
      <p className="rounded-md bg-[var(--github-bg-secondary)] p-2 text-xs text-[var(--github-text-secondary)]">
        {providerHint}
      </p>

      {provider === 'openrouter' && <AiKeySteps open />}

      <p>
        <Rich text={t.paste(PROVIDER_LABELS[provider])} />
        <code className="rounded bg-[var(--github-bg-tertiary)] px-1 py-0.5 text-xs">
          {expectedPrefix}
        </code>
      </p>

      <label htmlFor={keyInputId} className="sr-only">
        {t.keyLabel(PROVIDER_LABELS[provider])}
      </label>
      <input
        id={keyInputId}
        name="ai-tutor-api-key"
        type="password"
        autoFocus={hadMachine}
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(e: ChangeEvent<HTMLInputElement>) => setValue(e.target.value)}
        placeholder={expectedPrefix}
        className="w-full rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg-secondary)] p-2 text-base outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-0 md:text-sm"
      />

      <fieldset className="flex flex-col gap-2 rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg-secondary)] p-3">
        <label className="flex cursor-pointer items-start gap-2 text-xs text-[var(--github-text-primary)]">
          <input
            type="checkbox"
            checked={encryptOpt}
            aria-describedby={logoutNoteId}
            onChange={handleEncryptChange}
            className="mt-0.5 h-4 w-4 cursor-pointer accent-emerald-500"
          />
          <span>
            <strong>{t.encrypt}</strong>{' '}
            <span className="text-[var(--github-text-secondary)]">
              {t.encryptHint}
            </span>
          </span>
        </label>
        <p id={logoutNoteId} className="text-xs text-[var(--github-text-secondary)]">
          {t.logoutNote}
        </p>
        {encryptOpt && (
          <div className="flex flex-col gap-2 pl-6">
            <label htmlFor={passphraseId} className="text-xs text-[var(--github-text-secondary)]">
              {t.passphraseLabel(MIN_PASSPHRASE)}
            </label>
            <input
              id={passphraseId}
              type="password"
              autoComplete="new-password"
              spellCheck={false}
              value={passphrase}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setPassphrase(e.target.value)}
              className="w-full rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg-tertiary)] p-2 text-base md:text-sm outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
            />
            <label
              htmlFor={passphraseConfirmId}
              className="text-xs text-[var(--github-text-secondary)]"
            >
              {t.confirmLabel}
            </label>
            <input
              id={passphraseConfirmId}
              type="password"
              autoComplete="new-password"
              spellCheck={false}
              value={passphraseConfirm}
              onChange={(e: ChangeEvent<HTMLInputElement>) => setPassphraseConfirm(e.target.value)}
              className="w-full rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg-tertiary)] p-2 text-base md:text-sm outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
            />
            <p className="text-xs text-[var(--github-text-secondary)]">
              <Rich text={t.lostWarning} />
            </p>
            {passphraseProblem && (
              <p className="text-xs text-yellow-300" role="status">
                {passphraseProblem}
              </p>
            )}
          </div>
        )}
      </fieldset>

      {error && (
        <p className="text-xs text-[var(--github-red)]" role="alert">
          {error}
        </p>
      )}

      <Button
        type="submit"
        disabled={saving}
        variant="emerald-nav"
        className="mt-1 min-h-11 self-start md:min-h-9"
      >
        {saving ? t.saving : t.save}
      </Button>

      <p className="text-xs text-[var(--github-text-secondary)]">
        <Rich text={t.footBefore} />
        <Link
          to={`${localizePath('/privacy', locale)}#ai-processing`}
          className="text-emerald-400 underline hover:text-emerald-300"
        >
          {t.privacyLink}
        </Link>
        .
      </p>
    </form>
  );
}
