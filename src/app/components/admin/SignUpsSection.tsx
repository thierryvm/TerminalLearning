/** Accounts created each week, and how many came from the Instagram page (migration 065). */
import { UserPlus } from 'lucide-react';

import { useLocale } from '@/app/i18n/locale';
import { SIGN_UPS_COPY } from '@/app/i18n/signUps';
import { useSignUps } from '@/lib/hooks/useSignUps';
import { TileHeading } from '../PageHeading';
import { Card } from '../ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

export function SignUpsSection() {
  const locale = useLocale();
  const t = SIGN_UPS_COPY[locale];
  const { weeks, failed } = useSignUps();
  const day = (week: string) =>
    new Date(`${week}T12:00:00`).toLocaleDateString(locale === 'en' ? 'en-GB' : 'fr-BE', { day: 'numeric', month: 'long' });

  return (
    <Card variant="tl-surface" className="tl-accent-top mb-4 gap-4 px-5 py-5" role="region" aria-labelledby="sign-ups-heading">
      <TileHeading id="sign-ups-heading" icon={UserPlus} accent="emerald" title={t.title} intro={t.intro} className="" />
      {!weeks ? (
        <p role={failed ? 'alert' : undefined} className="text-sm text-[var(--github-text-secondary)]">{failed ? t.failed : t.loading}</p>
      ) : (
        <>
          <Table scrollLabel={t.table}>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">{t.week}</TableHead>
                <TableHead scope="col" className="text-right whitespace-normal">{t.accounts}</TableHead>
                <TableHead scope="col" className="text-right whitespace-normal">{t.fromReels}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {weeks.map(({ week, accounts, from_reels }, index) => (
                <TableRow key={week}>
                  <TableHead scope="row" className="text-sm font-normal whitespace-normal text-[var(--github-text-primary)]">
                    {t.weekOf(day(week))}
                    {index === 0 && <span className="text-[var(--github-text-secondary)]"> ({t.thisWeek})</span>}
                  </TableHead>
                  <TableCell className="text-right font-mono">{accounts}</TableCell>
                  <TableCell className="text-right whitespace-normal">
                    {from_reels === null
                      ? <span className="text-xs text-[var(--github-text-secondary)]">{t.notCounted}</span>
                      : <span className="font-mono text-emerald-400">{from_reels}</span>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="text-xs text-[var(--github-text-secondary)]">{t.note}</p>
        </>
      )}
    </Card>
  );
}
