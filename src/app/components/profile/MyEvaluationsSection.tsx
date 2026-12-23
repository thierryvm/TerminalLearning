/**
 * MyEvaluationsSection — on the profile page: the level and comment each
 * teacher gave the student (Espace enseignement, phase 3, brique 3 bis).
 *
 * Nothing is shown when there is no evaluation (most learners have no class).
 */
import { ClipboardCheck } from 'lucide-react';

import { Badge } from '../ui/badge';
import { Card } from '../ui/card';
import { TileHeading } from '../PageHeading';
import { MY_EVALUATIONS_COPY } from '@/app/i18n/evaluations';
import { useLocale } from '@/app/i18n/locale';
import { useMyEvaluations } from '@/lib/hooks/useMyEvaluations';
import { EVALUATION_BADGE } from '@/lib/teacher/evaluations';

export function MyEvaluationsSection() {
  const { loading, failed, evaluations } = useMyEvaluations();
  const locale = useLocale();
  const t = MY_EVALUATIONS_COPY[locale];
  if (loading || (!failed && evaluations.length === 0)) return null;

  return (
    <section className="mb-8" aria-labelledby="profile-evaluations-heading">
      <TileHeading id="profile-evaluations-heading" icon={ClipboardCheck} accent="violet" title={t.heading} />
      {failed ? (
        <p role="alert" className="text-sm text-[var(--github-red)]">
          {t.loadError}
        </p>
      ) : (
        <>
          <p className="mb-3 text-sm text-[var(--github-text-secondary)]">{t.intro}</p>
          <ul className="flex flex-col gap-3">
            {evaluations.map((e) => (
              <li key={e.classId}>
                <Card variant="tl-surface" className="px-5 py-4 gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="min-w-0 text-base font-medium text-[var(--github-text-primary)] break-words">{e.className}</h3>
                    <Badge variant={EVALUATION_BADGE[e.level]} className="px-2 py-0.5">
                      {t.levels[e.level]}
                    </Badge>
                  </div>
                  {e.comment && (
                    <p className="text-sm text-[var(--github-text-primary)] whitespace-pre-line break-words">{e.comment}</p>
                  )}
                  <p className="text-xs text-[var(--github-text-secondary)]">
                    {t.updated(new Date(e.updatedAt).toLocaleDateString(t.dateLocale))}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
