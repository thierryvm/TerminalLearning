/** What the tutor has to say outside the conversation: an error, a leaked key, the offer of a direct answer. */
import { AI_TUTOR_COPY, localizeTutorError } from '@/app/i18n/aiTutor';
import { useLocale } from '@/app/i18n/locale';

import { Button } from '../../ui/button';

export function ErrorBanner({ code, message }: { code: string; message: string }) {
  const locale = useLocale();
  return (
    <div
      role="alert"
      className="border-b border-[var(--github-red)]/30 bg-[var(--github-red)]/10 px-3 py-2 text-xs text-[var(--github-red)]"
    >
      {localizeTutorError(code, message, locale)}{' '}
      {/* The code helps whoever is asked for support; the sentence is for the learner. */}
      <span className="font-mono opacity-80">({code})</span>
    </div>
  );
}

export function LeakWarningBanner() {
  const t = AI_TUTOR_COPY[useLocale()].panel;
  return (
    <div role="alert" className="border-b border-yellow-500/30 bg-yellow-500/10 px-3 py-2 text-xs text-yellow-300">
      {t.leak}
    </div>
  );
}

export function DirectModeOffer({ onAccept, onDismiss }: { onAccept: () => void; onDismiss: () => void }) {
  const t = AI_TUTOR_COPY[useLocale()].panel;
  return (
    <div
      role="status"
      className="flex flex-col gap-2 border-b border-[var(--github-border-primary)] bg-[var(--github-bg-secondary)] px-3 py-2 text-xs text-[var(--github-text-primary)]"
    >
      <span>{t.directOffer}</span>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="emerald-soft" size="sm" onClick={onAccept} className="min-h-11 text-xs md:min-h-8">
          {t.directYes}
        </Button>
        <Button type="button" variant="nav-link" size="sm" onClick={onDismiss} className="min-h-11 text-xs md:min-h-8">
          {t.directNo}
        </Button>
      </div>
    </div>
  );
}
