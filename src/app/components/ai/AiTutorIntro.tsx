/**
 * Opening words of the AI tutor for a beginner: it is optional, and getting a
 * key takes three steps. Shown above the consent points and on the key form.
 * No user or model content is rendered here, only fixed copy.
 */
import { useLocale } from '../../i18n/locale';
import { AI_TUTOR_GUIDE_URL, AI_TUTOR_INTRO_COPY } from '../../i18n/aiTutorIntro';

const LINK = 'text-[var(--github-accent)] underline hover:text-[var(--github-accent-hover)]';

/** "Optional" note, with a way out for whoever does not want it now. */
export function AiTutorOptionalNote({ onDismiss }: { onDismiss?: () => void }) {
  const copy = AI_TUTOR_INTRO_COPY[useLocale()];
  return (
    <div className="rounded-md border border-emerald-500/25 bg-emerald-500/5 p-3">
      <p className="text-[var(--github-text-primary)]">
        <strong>{copy.optionalTitle}</strong>
      </p>
      <p className="mt-1 text-xs leading-relaxed text-[var(--github-text-secondary)]">
        {copy.optionalBody}
      </p>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="mt-2 min-h-9 rounded-md border border-[var(--github-border-primary)] px-3 text-xs text-[var(--github-text-primary)] outline-none hover:bg-[var(--github-bg-secondary)] focus-visible:ring-2 focus-visible:ring-emerald-500/60"
        >
          {copy.notNow}
        </button>
      )}
    </div>
  );
}

/** The three steps to get a key, folded so they do not crowd the panel. */
export function AiKeySteps({ open = false }: { open?: boolean }) {
  const copy = AI_TUTOR_INTRO_COPY[useLocale()];
  return (
    <details
      open={open}
      className="rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg-secondary)] p-3 text-xs"
    >
      <summary className="cursor-pointer text-[var(--github-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
        {copy.stepsSummary}
      </summary>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5 leading-relaxed text-[var(--github-text-secondary)]">
        {copy.steps.map((step) => (
          <li key={step.text}>
            {step.text}
            {step.link && (
              <>
                {' '}
                <a href={step.link.href} target="_blank" rel="noopener noreferrer" className={LINK}>
                  {step.link.label}
                </a>
              </>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-2 leading-relaxed text-[var(--github-text-secondary)]">{copy.cost}</p>
      <a href={AI_TUTOR_GUIDE_URL} target="_blank" rel="noopener noreferrer" className={`mt-1 inline-block ${LINK}`}>
        {copy.guide} →
      </a>
    </details>
  );
}
