/**
 * AgeGateStep — THI-340. The screen shown before an account can be created.
 *
 * Two states, one component:
 *   • the question — a neutral date of birth, no hint about the threshold
 *   • the refusal  — shown when the answer is under 13, framed around what the
 *     visitor CAN still do rather than what they cannot
 *
 * Neutrality is the point (see src/lib/auth/ageGate.ts): a checkbox reading
 * "I am 13 or older" teaches which answer unlocks the form. A date does not.
 *
 * The date never leaves the browser — it is evaluated here and dropped. Only a
 * yes/no crosses into the rest of the flow.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { evaluateBirthDate, markAgeBlocked, markAgeVerified } from '@/lib/auth/ageGate';
import { FIELD_CLASS } from './fieldStyles';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';

interface AgeGateStepProps {
  /** Called once the visitor is cleared to create an account. */
  onVerified: () => void;
  /** Closes the surrounding modal (used by the "keep learning" exit). */
  onDismiss: () => void;
  /**
   * ISO date at which a previously blocked visitor becomes eligible. When set,
   * the refusal is rendered straight away and the question is skipped — a
   * blocked visitor does not get to answer again in the same breath.
   */
  blockedUntil?: string | null;
}

/**
 * Three boxes to type in, not the native date field: its calendar opens on the
 * current month, decades away from a birth date.
 */
const PARTS = [
  { name: 'day', digits: 2, width: 'w-16' },
  { name: 'month', digits: 2, width: 'w-16' },
  { name: 'year', digits: 4, width: 'w-24' },
] as const;

type Birth = Record<(typeof PARTS)[number]['name'], string>;

/** Where to put the cursor back: the first box that cannot be right, else the day. */
function boxToFix({ day, month, year }: Birth): string {
  const within = (value: string, max: number) => Number(value) >= 1 && Number(value) <= max;
  if (!within(day, 31)) return 'age-gate-day';
  if (!within(month, 12)) return 'age-gate-month';
  return year.length === 4 && Number(year) <= new Date().getFullYear() ? 'age-gate-day' : 'age-gate-year';
}

export function AgeGateStep({ onVerified, onDismiss, blockedUntil = null }: AgeGateStepProps) {
  const navigate = useNavigate();
  const locale = useLocale();
  const t = AUTH_COPY[locale].ageGate;
  const [birth, setBirth] = useState<Birth>({ day: '', month: '', year: '' });
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<boolean>(blockedUntil !== null);

  // The whole view swaps from the question to the refusal: without a focus
  // move, a screen reader user gets no signal that anything changed
  // (ui-auditor H1). Only on that transition — a visitor who opens the modal
  // already blocked keeps the dialog's default focus.
  const refusalRef = useRef<HTMLParagraphElement>(null);
  const announceRefusal = useRef(false);
  useEffect(() => {
    if (blocked && announceRefusal.current) {
      announceRefusal.current = false;
      refusalRef.current?.focus();
    }
  }, [blocked]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const verdict = evaluateBirthDate(
      `${birth.year}-${birth.month.padStart(2, '0')}-${birth.day.padStart(2, '0')}`,
      new Date(),
    );

    if (verdict.allowed) {
      markAgeVerified();
      onVerified();
      return;
    }

    // No eligibility date means the entry itself was unusable (malformed,
    // impossible day, or in the future) — ask again rather than refuse, and
    // persist nothing.
    if (!verdict.eligibleAt) {
      setError(t.invalidDate);
      document.getElementById(boxToFix(birth))?.focus();
      return;
    }

    markAgeBlocked(verdict.eligibleAt);
    announceRefusal.current = true;
    setBlocked(true);
  };

  const keepLearning = () => {
    onDismiss();
    navigate(localizePath('/app', locale));
  };

  if (blocked) {
    return (
      <div className="space-y-4">
        <p
          ref={refusalRef}
          tabIndex={-1}
          className="text-sm text-[var(--github-text-primary)] focus:outline-none"
        >
          {t.canLearn}
        </p>
        <p className="text-sm text-[var(--github-text-secondary)]">
          {t.whyNot}
        </p>
        <p className="text-sm text-[var(--github-text-secondary)]">
          {t.nothingLostBefore}<strong className="text-[var(--github-text-primary)]">{t.nothingLostStrong}</strong>{t.nothingLostAfter}
        </p>
        <Button
          type="button"
          variant="emerald"
          size="tl-install-cta"
          onClick={keepLearning}
          className="font-mono focus-visible:ring-emerald-500/60 focus-visible:ring-2 focus-visible:ring-offset-0"
        >
          {t.continueWithout}
        </Button>
        <p className="text-center text-xs text-[var(--github-text-secondary)] font-mono">
          <a
            href={localizePath('/privacy', locale)}
            className="text-emerald-400 hover:text-emerald-300 focus-visible:underline transition-colors"
          >
            {t.whyLimit}
          </a>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <fieldset className="space-y-2" aria-describedby="age-gate-help">
        <legend className="mb-2 text-sm text-[var(--github-text-primary)]">{t.birthDate}</legend>
        <div className="flex gap-2 sm:gap-3">
          {PARTS.map(({ name, digits, width }) => (
            <div key={name} className="space-y-1">
              <label htmlFor={`age-gate-${name}`} className="block text-xs text-[var(--github-text-secondary)]">
                {t[name]}
              </label>
              <Input
                id={`age-gate-${name}`}
                type="text"
                inputMode="numeric"
                maxLength={digits}
                // A shared family device must not offer the date back to the next
                // visitor (security-auditor L6).
                autoComplete="off"
                placeholder={t.example[name]}
                value={birth[name]}
                onChange={(e) => {
                  const typed = e.target.value.replace(/\D/g, '');
                  setBirth((current) => ({ ...current, [name]: typed }));
                  // Cleared, so that the same refusal is announced again.
                  setError(null);
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'age-gate-error' : undefined}
                className={`${FIELD_CLASS} ${width}`}
                required
              />
            </div>
          ))}
        </div>
        <p id="age-gate-help" className="text-xs text-[var(--github-text-secondary)]">
          {t.help}
        </p>
      </fieldset>

      {error && (
        <p id="age-gate-error" role="alert" className="text-[var(--github-red)] text-xs font-mono">
          {error}
        </p>
      )}

      <Button
        type="submit"
        variant="emerald"
        size="tl-install-cta"
        className="font-mono focus-visible:ring-emerald-500/60 focus-visible:ring-2 focus-visible:ring-offset-0"
      >
        {t.next}
      </Button>
    </form>
  );
}
