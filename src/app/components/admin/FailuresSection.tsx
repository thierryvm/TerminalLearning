/**
 * What broke for the visitors (Python, the Linux machine), in plain words, with
 * an export for Claude. The words are in i18n/failures.ts, the data comes from
 * migration 063.
 */
import { useState } from 'react';
import { Copy, Download, Wrench } from 'lucide-react';

import { curriculumOutline as curriculum } from '@/app/data/curriculumOutline';
import { lessonTitle } from '@/app/i18n/curriculum';
import { FAILURES_COPY, type FailuresCopy } from '@/app/i18n/failures';
import { useLocale, type Locale } from '@/app/i18n/locale';
import { exportFailures, groupFailures, isFull, knownPlaces, UNKNOWN_PLACE, type FailureGroup, type FailureRow } from '@/lib/failures/journal';
import { useFailures } from '@/lib/hooks/useFailures';
import { TileHeading } from '../PageHeading';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

const SHOWN = 3;

function placeName(place: string, t: FailuresCopy, locale: Locale): string {
  const [first, second] = place.split('/');
  if (place === UNKNOWN_PLACE) return t.unknownPage;
  if (first === 'machine') return t.machinePage;
  if (first === 'epreuve') return `${t.exam} ${second}`;
  const lesson = curriculum.find((m) => m.id === first)?.lessons.find((l) => l.id === second);
  return lesson ? lessonTitle(first, lesson, locale) : place;
}

const shortList = (names: string[], t: FailuresCopy) =>
  names.slice(0, SHOWN).join(' · ') + (names.length > SHOWN ? ` ${t.more(names.length - SHOWN)}` : '');

function Failure({ group }: { group: FailureGroup }) {
  const locale = useLocale();
  const t = FAILURES_COPY[locale];
  const words = t.kinds[group.id] ?? t.unknown(`${group.system}, ${group.kind}`);
  const last = new Date(`${group.lastDay}T12:00:00`).toLocaleDateString(locale === 'en' ? 'en-GB' : 'fr-BE', { dateStyle: 'long' });
  return (
    <li className="border-t border-[var(--github-border-primary)] py-4 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <h3 className="text-base font-semibold text-[var(--github-text-primary)]">{words.title}</h3>
        <span className={`text-xs font-medium ${words.mild ? 'text-[var(--github-text-secondary)]' : 'text-amber-400'}`}>{words.mild ? t.mild : t.serious}</span>
      </div>
      <p className="mt-1 text-sm text-[var(--github-text-primary)]">{t.times(group.times)}, {t.last(last)}</p>
      <p className="mt-1 text-sm text-[var(--github-text-secondary)]">{words.meaning}</p>
      <p className="mt-2 text-sm break-words text-[var(--github-text-secondary)]">{t.where} {shortList(group.places.map((p) => placeName(p, t, locale)), t)}</p>
      <p className="text-sm break-words text-[var(--github-text-secondary)]">{t.devices} {shortList(group.devices, t)}</p>
    </li>
  );
}

function ExportButtons({ rows }: { rows: FailureRow[] }) {
  const t = FAILURES_COPY[useLocale()];
  const [copy, setCopy] = useState<'idle' | 'done' | 'failed'>('idle');

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(exportFailures(rows, new Date()));
      setCopy('done');
    } catch {
      setCopy('failed');
    }
  };
  const onDownload = () => {
    const now = new Date();
    const url = URL.createObjectURL(new Blob([exportFailures(rows, now)], { type: 'text/markdown' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `journal-des-pannes-${now.toISOString().slice(0, 10)}.md`;
    link.click();
    // Safari reads the file after the click.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  return (
    <div className="border-t border-[var(--github-border-primary)] pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="emerald-soft" className="min-h-11" onClick={() => void onCopy()}>
          <Copy size={14} aria-hidden="true" /> {t.copy}
        </Button>
        <Button variant="ghost-gh" className="min-h-11" onClick={onDownload}>
          <Download size={14} aria-hidden="true" /> {t.download}
        </Button>
        <span role="status" className="text-sm text-[var(--github-text-primary)]">{copy === 'done' ? t.copied : copy === 'failed' ? t.copyFailed : ''}</span>
      </div>
      <p className="mt-2 text-xs text-[var(--github-text-secondary)]">{t.exportHint}</p>
    </div>
  );
}

export function FailuresSection() {
  const t = FAILURES_COPY[useLocale()];
  const { rows, loading, failed } = useFailures();
  const groups = groupFailures(knownPlaces(rows));
  const said = loading ? t.loading : failed ? t.failed : groups.length === 0 ? t.empty : null;
  return (
    <Card variant="tl-surface" className="tl-accent-top mb-4 gap-4 px-5 py-5" role="region" aria-labelledby="failures-heading">
      <TileHeading id="failures-heading" icon={Wrench} accent="amber" title={t.title} intro={t.intro} className="" />
      {said ? (
        <p role={failed ? 'alert' : undefined} className="text-sm text-[var(--github-text-secondary)]">{said}</p>
      ) : (
        <>
          {isFull(rows) && <p className="text-sm text-amber-400">{t.full}</p>}
          <ul>{groups.map((group) => <Failure key={group.id} group={group} />)}</ul>
          <ExportButtons rows={rows} />
        </>
      )}
    </Card>
  );
}
