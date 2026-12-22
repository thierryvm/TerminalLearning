import { useId } from 'react';
import { RotateCcw } from 'lucide-react';
import { Button } from '../ui/button';
import { APP_COPY } from '../../i18n/app';
import { useLocale } from '../../i18n/locale';
import { useRestartSteps } from './useRestartSteps';

interface ModuleRestartProps {
  /** Title of the module, in the reader's language. */
  title: string;
  completed: number;
  onRestart: () => void;
}

/** « Recommencer ce module », at the bottom of its card: its lessons to do again, nothing locked again. */
export function ModuleRestart({ title, completed, onRestart }: ModuleRestartProps) {
  const t = APP_COPY[useLocale()].dashboard.restartModule;
  const question = useId();
  const { step, go, start, cancel, message } = useRestartSteps();

  if (completed === 0 && step !== 'done') return null;

  return (
    // The whole card opens the module on click: not from here.
    <div className="mt-3 cursor-default" onClick={(e) => e.stopPropagation()}>
      {completed === 0 ? (
        <p ref={message} role="status" tabIndex={-1} className="text-xs text-emerald-400 focus:outline-none">
          {t.done}
        </p>
      ) : step === 'confirm' ? (
        <div role="group" aria-label={t.aria(title)} aria-describedby={question} className="rounded-lg border border-amber-500/40 bg-black/20 p-3">
          <div id={question} className="mb-3">
            <p className="text-sm text-[var(--github-text-primary)]">{t.confirmTitle(completed)}</p>
            <p className="text-xs text-[var(--github-text-secondary)] mt-0.5">{t.confirmDetail}</p>
          </div>
          <div className="flex flex-wrap gap-2">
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
        </div>
      ) : (
        <Button
          ref={start}
          type="button"
          variant="ghost-gh-neutral"
          size="tl-nav-cta"
          onClick={() => go('confirm')}
        >
          <RotateCcw size={14} aria-hidden="true" />
          {t.action}
          <span className="sr-only"> ({title})</span>
        </Button>
      )}
    </div>
  );
}
