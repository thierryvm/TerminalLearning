/**
 * AiConsentModal — THI-112 Phase A commit 2.
 *
 * Standalone consent block, extracted from the previously inline
 * `ConsentBlock` inside `AiTutorPanel`. Same UX (in-panel disclosure with
 * a checkbox + accept button), now reusable so the upcoming `AiSettings`
 * page (Phase B) can surface the same disclosure when the learner reviews
 * or revokes consent.
 *
 * Storage contract is owned by `useAiTutor.ts`:
 *  - `tutor.giveConsent()` writes a versioned `ConsentRecord` payload
 *    `{ version, acceptedAt, expiresAt }` to localStorage (M3-AI fix from
 *    the llm-security-auditor 9.0/10 re-baseline; previously a bare
 *    `'true'` literal with no timestamp, no expiry, no version)
 *  - `tutor.consentGiven` is `false` again when the record expires or its
 *    version no longer matches `CONSENT_VERSION`, so this component
 *    re-renders and the learner is prompted again
 *
 * Despite the historical name "Modal" (kept to match Linear THI-112), the
 * component is rendered inline inside the panel's flex column rather than
 * a Dialog popup — the panel's own drawer container already serves as the
 * modal surface. The standalone export lets us reuse the disclosure body
 * elsewhere (e.g. a review banner under /app/settings).
 */
import {
  useId,
  useState,
  type ChangeEvent,
} from 'react';
import { Link } from 'react-router';
import { AiKeySteps, AiTutorOptionalNote } from './AiTutorIntro';
import { AI_TUTOR_GUIDE_URL } from '../../i18n/aiTutorIntro';
import { AI_TUTOR_COPY } from '../../i18n/aiTutor';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { Rich } from '../../i18n/Rich';

export interface AiConsentModalProps {
  /** Called when the learner ticks the checkbox and confirms. */
  onAccept: () => void;
  /** Optional: CSS class overrides for embedding contexts. */
  className?: string;
  /** Optional: closes the tutor for a learner who does not want it now. */
  onDismiss?: () => void;
  /** Show how to get a key in three steps (the steps describe OpenRouter). */
  showKeySteps?: boolean;
}

export function AiConsentModal({ onAccept, className, onDismiss, showKeySteps = false }: AiConsentModalProps) {
  const [checked, setChecked] = useState(false);
  const checkboxId = useId();
  const locale = useLocale();
  const t = AI_TUTOR_COPY[locale].consent;

  const handleCheckboxChange = (e: ChangeEvent<HTMLInputElement>) => {
    setChecked(e.target.checked);
  };

  // Defence-in-depth: do not rely on the button's `disabled` attribute alone.
  // If the attribute is stripped (devtools, automation, theme override), the
  // handler must still refuse to fire unless the in-component state confirms
  // the learner has ticked the checkbox. Sourcery review on PR #228.
  const handleAccept = () => {
    if (!checked) return;
    onAccept();
  };

  return (
    <div
      role="region"
      aria-labelledby="ai-consent-title"
      className={
        className ??
        'flex flex-1 flex-col gap-3 overflow-y-auto p-4 text-sm text-[var(--github-text-primary)]'
      }
    >
      <h3 id="ai-consent-title" className="sr-only">
        {t.title}
      </h3>
      <AiTutorOptionalNote onDismiss={onDismiss} />
      {showKeySteps && <AiKeySteps />}
      <p>{t.intro}</p>
      <ul className="list-disc space-y-1 pl-5 text-[var(--github-text-secondary)]">
        {t.points.map((point) => (
          <li key={point}>
            <Rich text={point} />
          </li>
        ))}
      </ul>
      <p className="text-xs text-[var(--github-text-secondary)]">
        {t.detailsBefore}
        <Link
          to={`${localizePath('/privacy', locale)}#ai-processing`}
          className="text-[var(--github-accent)] underline hover:text-[var(--github-accent-hover)]"
        >
          {t.privacyLink}
        </Link>
        {t.detailsAfter}
        <a
          href={AI_TUTOR_GUIDE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--github-accent)] underline hover:text-[var(--github-accent-hover)]"
        >
          {t.guideLink}
        </a>
      </p>
      <label
        htmlFor={checkboxId}
        className="mt-2 flex cursor-pointer items-start gap-2 rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg-secondary)] p-3"
      >
        <input
          id={checkboxId}
          type="checkbox"
          checked={checked}
          onChange={handleCheckboxChange}
          className="mt-0.5 h-4 w-4 cursor-pointer accent-[var(--github-accent)]"
          aria-describedby="ai-consent-summary"
        />
        <span id="ai-consent-summary" className="text-[var(--github-text-primary)]">
          <Rich text={t.read} />
        </span>
      </label>
      <button
        type="button"
        onClick={handleAccept}
        disabled={!checked}
        className="mt-2 self-start rounded-md bg-[var(--github-accent)] px-4 py-2 text-sm font-medium text-white outline-none transition hover:bg-[var(--github-accent-hover)] focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {t.accept}
      </button>
      <p className="text-xs text-[var(--github-text-secondary)]">
        <Rich text={t.validityBefore} />
        <code className="rounded bg-[var(--github-bg-tertiary)] px-1 py-0.5">
          {localizePath('/app/settings', locale)}
        </code>
        <Rich text={t.validityAfter} />
      </p>
    </div>
  );
}
