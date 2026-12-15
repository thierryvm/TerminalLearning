/**
 * ClassStartGuide — shown on a class page while nobody has joined yet.
 *
 * An empty class used to show a lone « Personne n'a encore rejoint » card,
 * and teachers could not tell what the page would become (feedback 15/12).
 * The guide gives the four steps (invite, assign, follow, assess — the last
 * one marked as coming), then a clearly labelled table of made-up students
 * showing what the tracking looks like. Nothing here reads data: it is copy
 * only, so it never leaks another class's students.
 */
import { useEffect, useState } from 'react';
import { ArrowDown, Check, Copy } from 'lucide-react';

import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Progress } from '../ui/progress';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { curriculum } from '@/app/data/curriculum';
import { useLocale } from '@/app/i18n/locale';
import { TEACHER_GUIDE_COPY } from '@/app/i18n/teacherGuide';

const TOTAL_LESSONS = curriculum.reduce((n, m) => n + m.lessons.length, 0);

/** Sections of the class page each step leads to (ids set on their <h2>). */
const STEP_TARGETS = [null, 'assignments-heading', 'students-heading'] as const;

/** Scroll to a section heading and move focus there (headings carry tabIndex -1). */
function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView?.({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  el.focus({ preventScroll: true });
}

interface ClassStartGuideProps {
  archived: boolean;
  invitationCode: string;
}

export function ClassStartGuide({ archived, invitationCode }: ClassStartGuideProps) {
  const t = TEACHER_GUIDE_COPY[useLocale()];
  const lastStep = t.steps.length - 1;
  const [copy, setCopy] = useState<'idle' | 'done' | 'failed'>('idle');

  useEffect(() => {
    if (copy !== 'done') return;
    const timer = setTimeout(() => setCopy('idle'), 2000);
    return () => clearTimeout(timer);
  }, [copy]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/app/join?code=${invitationCode}`);
      setCopy('done');
    } catch {
      setCopy('failed');
    }
  };

  return (
    <>
      <section aria-labelledby="class-guide-heading" className="mb-6">
        <h2 id="class-guide-heading" className="text-lg font-semibold text-[var(--github-text-primary)]">
          {t.guideHeading}
        </h2>
        <p className="mt-1 mb-3 text-sm text-[var(--github-text-secondary)]">{archived ? t.guideIntroArchived : t.guideIntro}</p>
        <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {t.steps.map((step, i) => {
            const soon = i === lastStep;
            // A closed class cannot be joined: the invitation step is moot.
            const muted = archived && i === 0;
            return (
              <li key={step.title}>
                <Card
                  variant="tl-surface"
                  className={`h-full px-4 py-4 gap-2 ${soon ? 'border-dashed' : ''} ${muted ? 'opacity-60' : ''}`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/10 font-mono text-xs text-emerald-400"
                    >
                      {i + 1}
                    </span>
                    <h3 className="text-sm font-medium text-[var(--github-text-primary)]">{step.title}</h3>
                    {soon && (
                      <Badge variant="pill-amber" className="ml-auto px-2 py-0.5">
                        {t.soon}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--github-text-secondary)]">{step.text}</p>
                  {i === 0 && !archived && (
                    <div className="mt-auto pt-1">
                      <Button type="button" variant="emerald-soft" className="min-h-11 gap-2" onClick={() => void copyLink()}>
                        {copy === 'done' ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                        {copy === 'done' ? t.linkCopied : t.stepActions[0]}
                      </Button>
                      <span role="status" className="sr-only">
                        {copy === 'done' ? t.linkCopiedStatus : ''}
                      </span>
                      {copy === 'failed' && (
                        <p role="alert" className="mt-2 text-xs text-[var(--github-red)]">
                          {t.copyFailed}
                        </p>
                      )}
                    </div>
                  )}
                  {(i === 1 || i === 2) && (
                    <div className="mt-auto pt-1">
                      <Button type="button" variant="ghost-gh" className="min-h-11 gap-2" onClick={() => {
                          const target = STEP_TARGETS[i];
                          if (target) goTo(target);
                        }}>
                        <ArrowDown size={14} aria-hidden="true" />
                        {t.stepActions[i]}
                      </Button>
                    </div>
                  )}
                </Card>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="class-example-heading" className="mb-8">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <h2 id="class-example-heading" className="text-lg font-semibold text-[var(--github-text-primary)]">
            {t.exampleHeading}
          </h2>
          <Badge variant="pill-muted" className="px-2 py-0.5">
            {t.exampleBadge}
          </Badge>
        </div>
        <p className="mb-3 text-sm text-[var(--github-text-secondary)]">{t.exampleIntro}</p>
        <Card variant="tl-surface" className="p-0 gap-0 overflow-hidden border-dashed">
          <Table scrollLabel={t.exampleScroll}>
            <TableCaption className="sr-only">{t.exampleCaption}</TableCaption>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead scope="col">{t.colStudent}</TableHead>
                <TableHead scope="col">{t.colLessons}</TableHead>
                <TableHead scope="col">{t.colActivity}</TableHead>
                <TableHead scope="col">{t.colNext}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {t.exampleRows.map((row) => (
                <TableRow key={row.name}>
                  <TableHead scope="row" className="text-sm font-medium text-[var(--github-text-secondary)]">
                    {row.name}
                  </TableHead>
                  <TableCell className="min-w-40">
                    <div className="flex items-center gap-2">
                      <Progress
                        variant="tl"
                        value={Math.round((row.done / TOTAL_LESSONS) * 100)}
                        className="w-24"
                        aria-hidden="true"
                      />
                      <span className="font-mono text-xs whitespace-nowrap">
                        {row.done}/{TOTAL_LESSONS}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap">
                    {row.activity}
                    {row.stalled && (
                      <Badge variant="pill-amber" className="ml-2 px-2 py-0.5">
                        {t.stalled}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs min-w-48 text-[var(--github-text-secondary)]">{row.next}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>
    </>
  );
}
