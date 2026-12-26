/** What the learner reads beside the machine: the message, the goal, the help. */
import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router';
import type { MachineCopy, OutageCopy } from '@/app/i18n/machine';
import type { Locale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { useEnvironment } from '@/app/context/EnvironmentContext';
import { CommandList } from '../NextStepsCommands';
import { linkFocus } from '../nextStepsShared';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

const quiet = 'text-sm leading-relaxed text-[var(--github-text-secondary)]';
const label = 'text-sm font-semibold text-[var(--github-text-primary)]';

/** The machine is a Linux: the Windows or macOS version of a lesson would teach other commands. */
export function LessonLink({ lesson, locale }: { lesson: OutageCopy['lessons'][number]; locale: Locale }) {
  const { lendEnvironment } = useEnvironment();
  // Opened in another tab, the lesson is not here: nothing to lend to this one.
  const lend = (event: MouseEvent) => { if (!(event.ctrlKey || event.metaKey || event.shiftKey)) lendEnvironment('linux'); };
  return <Link to={localizePath(lesson.to, locale)} onClick={lend} className={`text-emerald-400 underline underline-offset-2 ${linkFocus}`}>{lesson.label}</Link>;
}

/** The lessons that teach what the outage asks: named before the start, one click away during it. */
export function OutageLessons({ t, outage, locale }: { t: MachineCopy; outage: OutageCopy; locale: Locale }) {
  const { selectedEnv } = useEnvironment();
  return (
    <Card variant="tl-surface" className="p-4 space-y-2 min-w-0">
      <h3 className={label}>{t.read}</h3>
      <ul className={`${quiet} list-disc pl-5 space-y-1`}>
        {outage.lessons.map((lesson) => (
          <li key={lesson.to}>
            <LessonLink lesson={lesson} locale={locale} />
          </li>
        ))}
      </ul>
      {selectedEnv !== 'linux' && <p className={quiet}>{t.linux}</p>}
      <p className={quiet}>{t.kept}</p>
    </Card>
  );
}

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
        <h3 className={label}>{t.first}</h3>
        <p className={quiet}>{outage.first}</p>
      </div>
      <div>
        <h3 className={label}>{t.know}</h3>
        <ul className={`${quiet} list-disc pl-5 space-y-1 break-words`}>
          {outage.know.map((fact) => <li key={fact}>{fact}</li>)}
          <li>{t.home}</li>
        </ul>
      </div>
    </Card>
  );
}

/** Three hints, then the whole repair: one more step at each click. */
export function OutageHelp({ t, outage, variant }: { t: MachineCopy; outage: OutageCopy; variant: number }) {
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
            <CommandList label={t.solution} prompt="$" items={outage.solution(variant)} />
          </div>
        )}
      </div>
      {!solved && (
        <Button variant="ghost-gh" size="tl-nav-cta" onClick={() => setStep(step + 1)}>
          {step < outage.hints.length ? t.hint(step + 1) : t.showSolution}
        </Button>
      )}
    </div>
  );
}
