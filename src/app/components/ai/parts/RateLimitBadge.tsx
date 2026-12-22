/**
 * RateLimitBadge — soft client rate counter (30 / 5 min, plan §3.5).
 *
 * The format `{remaining}/{total} restantes` is intentional after a UX
 * misreading on 4 May 2026 where `30/30` was read as "30 used / 30 max"
 * (limit reached) instead of "30 remaining / 30 total" (counter full).
 * Adding the "restantes" suffix dispels the ambiguity in French.
 *
 * The badge itself is a button: clicking it resets the counter to a fresh
 * window — a manual safety net if the user hits an edge case the refund
 * logic misses, without having to clear localStorage by hand.
 */
import { AI_TUTOR_COPY } from '@/app/i18n/aiTutor';
import { useLocale } from '@/app/i18n/locale';

interface Props {
  remaining: number;
  total?: number;
  onReset?: () => void;
}

export function RateLimitBadge({ remaining, total = 30, onReset }: Props) {
  const t = AI_TUTOR_COPY[useLocale()].badge;
  const low = remaining <= 5;
  const empty = remaining === 0;
  const colour = empty
    ? 'bg-[var(--github-red)]/15 text-[var(--github-red)] hover:bg-[var(--github-red)]/25'
    : low
      ? 'bg-yellow-500/15 text-yellow-400 hover:bg-yellow-500/25'
      : 'bg-[var(--github-bg-tertiary)] text-[var(--github-text-secondary)] hover:bg-[var(--github-bg-secondary)]';

  if (!onReset) {
    return (
      <span
        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colour}`}
        title={t.title(remaining)}
        aria-label={t.aria(remaining, total)}
      >
        {t.label(remaining, total)}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onReset}
      className="inline-flex min-h-11 items-center rounded-full text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-0 md:min-h-0"
      title={t.resetTitle}
      aria-label={t.ariaReset(remaining, total)}
    >
      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 transition ${colour}`}>
        {t.label(remaining, total)}
        <span aria-hidden="true">↻</span>
      </span>
    </button>
  );
}
