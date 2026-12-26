/**
 * /app/machine: a real Debian with one outage to repair (pilot for the system
 * administrators, docs/strategy/2026-12-25-machine-linux.md). It gives no
 * certificate: the check runs in the learner's own machine.
 */
import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router';
import { Server } from 'lucide-react';
import { useNoIndex } from '@/app/hooks/useNoIndex';
import { MACHINE_COPY } from '@/app/i18n/machine';
import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { MACHINE_READY } from '@/lib/machine/ready';
import { OUTAGE_IDS, type OutageId } from '@/lib/machine/outages';
import { PageHeading } from '../PageHeading';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { OutageRun } from './OutageRun';

/** State, player and the files read during a start and a repair (measured, see the strategy note). */
const DOWNLOAD_MB = 30;

export function MachinePage() {
  useNoIndex();
  const locale = useLocale();
  const t = MACHINE_COPY[locale];
  const [run, setRun] = useState<{ id: OutageId; n: number } | null>(null);
  return (
    <div className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
      <Helmet><title>{t.metaTitle}</title></Helmet>
      <PageHeading icon={Server} title={t.title} intro={MACHINE_READY ? t.intro : t.closed} />
      {!MACHINE_READY ? (
        <Button asChild variant="emerald-soft" size="tl-nav-cta">
          <Link to={localizePath('/parcours/admin-systeme-devops', locale)}>{t.back}</Link>
        </Button>
      ) : run ? (
        <OutageRun
          key={`${run.id}-${run.n}`}
          id={run.id}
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
                  <p className="flex-1 text-sm text-[var(--github-text-secondary)]">{t.outages[id].skill}</p>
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
  );
}
