import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { APP_COPY } from '../../i18n/app';
import { useLocale } from '../../i18n/locale';

/**
 * « Recommencer à zéro »: every lesson to do again, nothing locked again.
 * Asked twice before acting, in place: the progress shown cannot be brought back.
 */
export function RestartCard({ totalCompleted, onRestart }: { totalCompleted: number; onRestart: () => void }) {
  const t = APP_COPY[useLocale()].dashboard.restart;
  const [step, setStep] = useState<'idle' | 'confirm' | 'done'>('idle');
  const cancel = useRef<HTMLButtonElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const message = useRef<HTMLParagraphElement>(null);

  // The clicked button leaves the page at each step: the focus follows.
  const move = useRef(false);
  const go = (next: typeof step) => {
    move.current = true;
    setStep(next);
  };
  useEffect(() => {
    if (!move.current) return;
    move.current = false;
    ({ idle: start, confirm: cancel, done: message })[step].current?.focus();
  }, [step]);

  if (totalCompleted === 0) {
    if (step !== 'done') return null;
    return (
      <p ref={message} role="status" tabIndex={-1} className="mt-8 text-sm text-emerald-400 focus:outline-none">
        {t.done}
      </p>
    );
  }

  const confirming = step === 'confirm';
  return (
    <Card
      variant="tl-surface"
      role="group"
      aria-labelledby="tl-restart-title"
      className={`mt-8 p-4 flex flex-col sm:flex-row sm:items-center gap-3 ${confirming ? 'border-amber-500/40' : ''}`}
    >
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <RotateCcw
          size={18}
          className={`shrink-0 mt-0.5 ${confirming ? 'text-amber-400' : 'text-[var(--github-text-secondary)]'}`}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p id="tl-restart-title" className="text-sm text-[var(--github-text-primary)]">
            {confirming ? t.confirmTitle(totalCompleted) : t.title}
          </p>
          <p className="text-xs text-[var(--github-text-secondary)] mt-0.5">{confirming ? t.confirmDetail : t.detail}</p>
        </div>
      </div>
      {confirming ? (
        <div className="flex flex-wrap gap-2 shrink-0">
          <Button ref={cancel} type="button" variant="ghost-gh-neutral" size="tl-nav-cta" onClick={() => go('idle')}>
            {t.cancel}
          </Button>
          <Button
            type="button"
            variant="emerald-soft"
            size="tl-nav-cta"
            onClick={() => {
              onRestart();
              go('done');
            }}
          >
            {t.confirm}
          </Button>
        </div>
      ) : (
        <Button
          ref={start}
          type="button"
          variant="ghost-gh-neutral"
          size="tl-nav-cta"
          className="shrink-0 self-start sm:self-auto"
          onClick={() => go('confirm')}
        >
          {t.action}
        </Button>
      )}
    </Card>
  );
}
