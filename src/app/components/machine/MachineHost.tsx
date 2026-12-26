/**
 * What /app/machine shows: a real Debian with one outage to repair (pilot for the system
 * administrators, docs/strategy/2026-12-25-machine-linux.md). It gives no
 * certificate: the check runs in the learner's own machine.
 *
 * The layout keeps it while the learner reads another page of the application.
 * Out of sight, never moved nor removed: a browser reloads a frame that moves.
 */
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { CheckCircle2, Lock, Server } from 'lucide-react';
import { MACHINE_COPY } from '@/app/i18n/machine';
import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { useProgress } from '@/app/context/ProgressContext';
import { setFreeAccess } from '@/app/lib/freeAccess';
import { OUTAGE_LESSONS } from '@/lib/machine/outageLessons';
import { MACHINE_READY, ON_PREVIEW } from '@/lib/machine/ready';
import { drawVariant, OUTAGE_IDS, type OutageId } from '@/lib/machine/outages';
import { linkFocus } from '../nextStepsShared';
import { PageHeading } from '../PageHeading';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { LessonLink } from './OutageBrief';
import { OutageRun } from './OutageRun';
import { useOutageAccess } from './useOutageAccess';

/** State, player and the files read during a start and a repair (measured, see the strategy note). */
const DOWNLOAD_MB = 30;

export function MachineHost({ visible, onRun }: { visible: boolean; onRun: (running: boolean) => void }) {
  const locale = useLocale();
  const t = MACHINE_COPY[locale];
  const [run, setRun] = useState<{ id: OutageId; n: number; variant: number } | null>(null);
  const running = run !== null;
  useEffect(() => { onRun(running); }, [running, onRun]);
  const { isLessonEarned } = useProgress();
  const { missing } = useOutageAccess();
  // A step of a path leads to one outage: its card comes into view, with the keyboard on it.
  const { hash } = useLocation();
  useEffect(() => {
    if (visible && !running && hash.startsWith('#panne-')) document.getElementById(hash.slice(1))?.focus();
  }, [visible, running, hash]);
  if (!visible && !running) return null;
  return (
    <div className={visible ? '' : 'invisible absolute inset-0 overflow-hidden'} inert={!visible}>
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6">
        <PageHeading icon={Server} title={t.title} intro={MACHINE_READY ? t.intro : t.closed} />
        {ON_PREVIEW && (
          <p className="mb-6 text-sm text-amber-400">
            {t.preview}{' '}
            <a href={`https://terminallearning.dev${localizePath('/app/machine', locale)}`} className={`underline underline-offset-2 ${linkFocus}`}>terminallearning.dev</a>
          </p>
        )}
        {!MACHINE_READY ? (
          <Button asChild variant="emerald-soft" size="tl-nav-cta">
            <Link to={localizePath('/parcours/admin-systeme-devops', locale)}>{t.back}</Link>
          </Button>
        ) : run ? (
          <OutageRun
            key={`${run.id}-${run.n}`}
            id={run.id}
            variant={run.variant}
            visible={visible}
            onRestart={() => setRun({ id: run.id, n: run.n + 1, variant: drawVariant(run.id, run.variant) })}
            onLeave={() => setRun(null)}
          />
        ) : (
          <>
            <ul className="mb-8 max-w-3xl list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-[var(--github-text-secondary)]">
              {t.facts.map((fact) => <li key={fact}>{fact}</li>)}
              <li>{t.size(DOWNLOAD_MB)}</li>
            </ul>
            <p className="mb-6 text-sm text-amber-400 lg:hidden">{t.small}</p>
            <h2 className="mb-3 text-xl font-semibold text-[var(--github-text-primary)]">{t.choose}</h2>
            {OUTAGE_IDS.some((id) => missing(id) > 0) && (
              <div className="mb-5 flex max-w-3xl flex-col items-start gap-3">
                <p className="text-sm leading-relaxed text-[var(--github-text-secondary)]">{t.free}</p>
                <Button variant="ghost-gh" size="tl-nav-cta" onClick={() => setFreeAccess(true)}>{t.hold}</Button>
              </div>
            )}
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {OUTAGE_IDS.map((id) => (
                <li key={id}>
                  <Card variant="tl-surface" className="flex h-full flex-col gap-2 p-4">
                    <h3 id={`panne-${id}`} tabIndex={-1} className={`font-semibold text-[var(--github-text-primary)] ${linkFocus}`}>{t.outages[id].name}</h3>
                    <p className="text-sm text-[var(--github-text-secondary)]">{t.outages[id].skill}</p>
                    <div className="flex-1 text-sm text-[var(--github-text-secondary)]">
                      <p>{t.read}</p>
                      <ul className="mt-1 space-y-1">
                        {t.outages[id].lessons.map((lesson, i) => {
                          const { moduleId, lessonId, addedLater } = OUTAGE_LESSONS[id][i];
                          return (
                            <li key={lesson.to} className="flex items-start gap-2">
                              {isLessonEarned(moduleId, lessonId)
                                ? <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-400" aria-label={t.done} />
                                : <span className="mt-1 size-3 shrink-0 rounded-full border border-[var(--github-text-secondary)]" aria-hidden="true" />}
                              <span>
                                <LessonLink lesson={lesson} locale={locale} />
                                {addedLater && missing(id) === 0 && !isLessonEarned(moduleId, lessonId) && ` ${t.advised}`}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                    {missing(id) > 0 ? (
                      <p className="mt-2 flex items-start gap-2 text-sm text-[var(--github-text-primary)]">
                        <Lock size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                        {t.missing(missing(id))}
                      </p>
                    ) : (
                      <Button variant="emerald-soft" size="tl-nav-cta" className="mt-2 self-start" aria-label={`${t.start} (${t.outages[id].name})`} onClick={() => setRun({ id, n: 0, variant: drawVariant(id) })}>
                        {t.start}
                      </Button>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
            <Button asChild variant="ghost-gh" size="tl-nav-cta" className="mt-8">
              <Link to={localizePath('/parcours/admin-systeme-devops', locale)}>{t.back}</Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
