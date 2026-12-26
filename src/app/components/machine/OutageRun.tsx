/** One outage in one machine. A new `key` throws the machine away and starts another. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { MACHINE_COPY } from '@/app/i18n/machine';
import { useLocale } from '@/app/i18n/locale';
import type { OutageId } from '@/lib/machine/outages';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Progress } from '../ui/progress';
import { OutageBrief, OutageHelp } from './OutageBrief';
import { MACHINE_URL, useMachine } from './useMachine';

interface OutageRunProps {
  id: OutageId;
  onRestart: () => void;
  onLeave: () => void;
}

export function OutageRun({ id, onRestart, onLeave }: OutageRunProps) {
  const locale = useLocale();
  const t = MACHINE_COPY[locale];
  const outage = t.outages[id];
  const checkButton = useRef<HTMLButtonElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  // The button that led here is gone: the reading starts again from the title.
  useEffect(() => title.current?.focus(), []);
  const { frame, status, failure, percent, check } = useMachine(id, useCallback(() => checkButton.current?.focus(), []));
  const [checking, setChecking] = useState(false);
  const verdict = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<{ fixed: boolean; text: string } | null>(null);

  const verify = async () => {
    if (checking) return;
    setChecking(true);
    setResult(null);
    const answer = await check();
    setChecking(false);
    if (answer === 'ok') return setResult({ fixed: true, text: outage.after });
    const reason = Object.entries(outage.reasons).find(([word]) => word === answer)?.[1];
    setResult({ fixed: false, text: answer === null ? t.silent : reason ?? t.unknown });
  };
  useEffect(() => { if (result) verdict.current?.scrollIntoView?.({ block: 'nearest' }); }, [result]);
  // The machine and its repairs are lost: asked once, unless there is nothing to lose.
  const drop = (then: () => void) => {
    if (status !== 'ready' || result?.fixed || window.confirm(t.confirm)) then();
  };

  return (
    <section aria-labelledby="outage-title">
      <h2 ref={title} tabIndex={-1} id="outage-title" className="mb-4 outline-none text-xl font-semibold text-[var(--github-text-primary)]">{outage.name}</h2>
      {/* Announced once per step; the percentage stays silent. */}
      <p className="sr-only" role="status">{status === 'ready' ? t.ready : status === 'failed' ? '' : t.preparing}</p>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 lg:hidden"><OutageBrief t={t} outage={outage} /></div>
        <div className="min-w-0 space-y-3">
          <div className="tl-app-terminal relative h-[60svh] overflow-hidden rounded-lg border bg-[var(--github-bg)] focus-within:ring-2 focus-within:ring-emerald-500/60">
            {status !== 'failed' && (
              <iframe
                ref={frame}
                src={MACHINE_URL}
                title={t.frame}
                aria-describedby="machine-leave"
                sandbox="allow-scripts"
                tabIndex={status === 'ready' ? 0 : -1}
                className="size-full"
              />
            )}
            {status !== 'ready' && (
              // Covered, not hidden: browsers slow down a hidden frame, and the machine with it.
              <div className="absolute inset-0 bg-[var(--github-bg)] flex flex-col items-center justify-center gap-4 p-6 text-center text-sm text-[var(--github-text-primary)]">
                {status === 'failed' ? (
                  <>
                    <p className="max-w-md" role="alert">{t.failed[failure]}</p>
                    <Button variant="emerald-soft" size="tl-nav-cta" onClick={onRestart}>{t.retry}</Button>
                  </>
                ) : (
                  <>
                    <p>{status === 'loading' ? t.loading(percent) : t.preparing}</p>
                    {status === 'loading' && <Progress variant="tl" value={percent} aria-hidden="true" className="max-w-xs" />}
                  </>
                )}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button ref={checkButton} variant="emerald-nav" size="tl-nav-cta" onClick={() => void verify()} disabled={status !== 'ready'} aria-disabled={checking}>
              {checking ? t.checking : t.check}
            </Button>
            <Button variant="ghost-gh" size="tl-nav-cta" onClick={() => drop(onRestart)}>
              <RotateCcw size={14} aria-hidden="true" />
              {t.again}
            </Button>
            <Button variant="ghost-gh" size="tl-nav-cta" onClick={() => drop(onLeave)}>{t.another}</Button>
          </div>
          <p id="machine-leave" className="text-xs text-[var(--github-text-secondary)]">{t.leave}</p>
          <div ref={verdict} aria-live="polite">
            {result && (
              <Card variant="tl-surface" className={`p-4 ${result.fixed ? 'border-emerald-500/40' : 'border-amber-500/40'}`}>
                {result.fixed && (
                  <>
                    <p className="flex items-center gap-2 font-semibold text-emerald-400"><CheckCircle2 size={18} aria-hidden="true" />{t.fixed}</p>
                    <p className="mt-2 text-sm font-semibold text-[var(--github-text-primary)]">{t.after}</p>
                  </>
                )}
                <p className="text-sm leading-relaxed text-[var(--github-text-primary)]">{result.text}</p>
              </Card>
            )}
          </div>
        </div>
        <div className="min-w-0 space-y-4">
          <div className="hidden lg:block"><OutageBrief t={t} outage={outage} /></div>
          <OutageHelp t={t} outage={outage} locale={locale} />
        </div>
      </div>
    </section>
  );
}
