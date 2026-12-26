/**
 * What /app/machine shows: a real Debian with one outage to repair (pilot for the system
 * administrators, docs/strategy/2026-12-25-machine-linux.md). It gives no
 * certificate: the check runs in the learner's own machine.
 *
 * The layout keeps it while the learner reads another page of the application.
 * Out of sight, never moved nor removed: a browser reloads a frame that moves.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Server } from 'lucide-react';
import { MACHINE_COPY } from '@/app/i18n/machine';
import { useLocale } from '@/app/i18n/locale';
import { useEnvironment } from '@/app/context/EnvironmentContext';
import { localizePath } from '@/app/i18n/paths';
import { MACHINE_READY, ON_PREVIEW } from '@/lib/machine/ready';
import { OUTAGE_IDS, type OutageId } from '@/lib/machine/outages';
import { linkFocus } from '../nextStepsShared';
import { PageHeading } from '../PageHeading';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { OutageRun } from './OutageRun';

/** State, player and the files read during a start and a repair (measured, see the strategy note). */
const DOWNLOAD_MB = 30;

export function MachineHost({ visible, onRun }: { visible: boolean; onRun: (running: boolean) => void }) {
  const locale = useLocale();
  const t = MACHINE_COPY[locale];
  const [run, setRun] = useState<{ id: OutageId; n: number } | null>(null);
  const { lendEnvironment } = useEnvironment();
  const running = run !== null;
  useEffect(() => { onRun(running); }, [running, onRun]);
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
            visible={visible}
            onRestart={() => setRun({ id: run.id, n: run.n + 1 })}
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
            <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {OUTAGE_IDS.map((id) => (
                <li key={id}>
                  <Card variant="tl-surface" className="flex h-full flex-col gap-2 p-4">
                    <h3 className="font-semibold text-[var(--github-text-primary)]">{t.outages[id].name}</h3>
                    <p className="text-sm text-[var(--github-text-secondary)]">{t.outages[id].skill}</p>
                    <p className="flex-1 text-sm text-[var(--github-text-secondary)]">
                      {t.read}{locale === 'fr' ? ' :' : ':'}{' '}
                      {t.outages[id].lessons.map((lesson, i) => (
                        <span key={lesson.to}>
                          {i > 0 && ', '}
                          <Link to={localizePath(lesson.to, locale)} onClick={() => lendEnvironment('linux')} className={`text-emerald-400 underline underline-offset-2 ${linkFocus}`}>{lesson.label}</Link>
                        </span>
                      ))}
                    </p>
                    <Button variant="emerald-soft" size="tl-nav-cta" className="mt-2 self-start" aria-label={`${t.start} (${t.outages[id].name})`} onClick={() => setRun({ id, n: 0 })}>
                      {t.start}
                    </Button>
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
