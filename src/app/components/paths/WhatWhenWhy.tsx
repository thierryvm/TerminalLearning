import { CalendarClock, ListChecks, Lightbulb } from 'lucide-react';
import { WHAT_WHEN_WHY } from '../../i18n/classGuideLink';
import type { Locale } from '../../i18n/locale';

const ICONS = { what: ListChecks, when: CalendarClock, why: Lightbulb } as const;

/** What to do, when and why, one line each. */
export function WhatWhenWhy({ what, when, why, locale }: { what: string; when: string; why: string; locale: Locale }) {
  const labels = WHAT_WHEN_WHY[locale];
  const rows = [
    { id: 'what' as const, text: what },
    { id: 'when' as const, text: when },
    { id: 'why' as const, text: why },
  ];
  return (
    <dl className="space-y-3">
      {rows.map(({ id, text }) => {
        const Icon = ICONS[id];
        return (
          <div key={id} className="sm:flex sm:gap-4">
            <dt className="flex shrink-0 items-center gap-2 self-start text-sm font-semibold leading-relaxed text-[var(--github-text-heading)] sm:w-28">
              <Icon size={14} className="shrink-0 text-emerald-400" aria-hidden="true" />
              {labels[id]}
            </dt>
            <dd className="min-w-0 text-sm leading-relaxed text-[var(--github-text-primary)]">{text}</dd>
          </div>
        );
      })}
    </dl>
  );
}
