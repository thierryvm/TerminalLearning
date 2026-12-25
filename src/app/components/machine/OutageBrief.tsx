/** What the learner reads beside the machine: the message, the goal, the help. */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { MachineCopy, OutageCopy } from '@/app/i18n/machine';
import type { Locale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { CommandList } from '../NextStepsCommands';
import { linkFocus } from '../nextStepsShared';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

const quiet = 'text-sm leading-relaxed text-[var(--github-text-secondary)]';
const label = 'text-sm font-semibold text-[var(--github-text-primary)]';

export function OutageBrief({ t, outage }: { t: MachineCopy; outage: OutageCopy }) {
  return (
    <Card variant="tl-surface" className="p-4 space-y-3 min-w-0">
      <div>
        <h3 className={label}>{t.ticket}</h3>
        <p className={quiet}>{outage.ticket}</p>
      </div>
      <div>
        <h3 className={label}>{t.goal}</h3>
        <p className={quiet}>{outage.goal}</p>
      </div>
      <div>
        <h3 className={label}>{t.know}</h3>
        <ul className={`${quiet} list-disc pl-5 space-y-1 break-words`}>
          {outage.know.map((fact) => <li key={fact}>{fact}</li>)}
        </ul>
      </div>
    </Card>
  );
}

/** Three hints, then the whole repair: one more step at each click. */
export function OutageHelp({ t, outage, locale }: { t: MachineCopy; outage: OutageCopy; locale: Locale }) {
  const [step, setStep] = useState(0);
  const solved = step > outage.hints.length;
  const solution = useRef<HTMLDivElement>(null);
  // The last button is gone: the focus goes to what it showed.
  useEffect(() => { if (solved) solution.current?.focus(); }, [solved]);
  return (
    <div className="space-y-3">
      <div aria-live="polite" className="space-y-3">
        {outage.hints.slice(0, step).map((hint, i) => (
          <Card key={hint} variant="tl-surface" className="p-4">
            <h3 className={label}>{t.hintLabel(i + 1)}</h3>
            <p className={quiet}>{hint}</p>
          </Card>
        ))}
        {solved && (
          <div ref={solution} tabIndex={-1} className="outline-none">
            <CommandList label={t.solution} prompt="$" items={outage.solution} />
          </div>
        )}
      </div>
      {!solved && (
        <Button variant="ghost-gh" size="tl-nav-cta" onClick={() => setStep(step + 1)}>
          {step < outage.hints.length ? t.hint(step + 1) : t.showSolution}
        </Button>
      )}
      <p className={quiet}>
        {t.review}{' '}
        {outage.lessons.map((lesson, i) => (
          <span key={lesson.to}>
            {i > 0 && ', '}
            <Link to={localizePath(lesson.to, locale)} target="_blank" className={`text-emerald-400 underline underline-offset-2 ${linkFocus}`}>{lesson.label}<span className="sr-only"> {t.newTab}</span></Link>
          </span>
        ))}
      </p>
    </div>
  );
}
