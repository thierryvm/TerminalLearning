import { useId, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Check, CheckCircle2, ChevronDown, Clock, Zap } from 'lucide-react';
import type { RoadmapGroup } from '../../data/landingContent';
import { LANDING_COPY } from '../../i18n/landing';
import type { Locale } from '../../i18n/locale';
import { Button } from '../ui/button';

/** On a phone, how many items each "Available" group shows before the "show more" button. */
export const PHONE_PREVIEW_ITEMS = 3;

interface RoadmapBoardProps {
  locale: Locale;
  available: readonly RoadmapGroup[];
  inProgress: readonly RoadmapGroup[];
  planned: readonly RoadmapGroup[];
}

function CardHeader({ icon, title, tag }: { icon: ReactNode; title: string; tag?: ReactNode }) {
  return (
    // Same height with or without a tag, so the lists of two cards side by side start level.
    <div className="flex items-center gap-2 min-h-11 mb-5 pb-4 border-b border-[var(--github-border-secondary)]">
      {icon}
      <span className="text-[var(--github-text-heading)] text-sm font-semibold">{title}</span>
      {tag}
    </div>
  );
}

interface GroupListProps {
  groups: readonly RoadmapGroup[];
  bullet: ReactNode;
  /** Spreads each group over several columns, for the list that keeps growing. */
  wide?: boolean;
  /** On a phone only, hides the items past this rank. They stay in the page for search engines. */
  phoneLimit?: number;
}

function GroupList({ groups, bullet, wide = false, phoneLimit = Infinity }: GroupListProps) {
  return (
    <div className={wide ? 'space-y-6' : 'space-y-5'}>
      {groups.map((group) => (
        <div key={group.group}>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--github-text-primary)] mb-2">
            {group.group}
          </h3>
          <ul className={wide ? 'sm:columns-2 lg:columns-3 gap-x-8' : undefined}>
            {group.items.map((item, i) => (
              <li
                key={item}
                className={`flex items-start gap-2 pb-2 break-inside-avoid text-sm text-[var(--github-text-secondary)] leading-snug${i >= phoneLimit ? ' max-sm:hidden' : ''}`}
              >
                {bullet}
                {item}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * The public roadmap. "Available" only ever grows while the two others stay short, so it takes the
 * full width and spreads over columns; "In progress" and "Later" share the row below.
 */
export function RoadmapBoard({ locale, available, inProgress, planned }: RoadmapBoardProps) {
  const t = LANDING_COPY[locale].roadmap;
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const toggleRef = useRef<HTMLButtonElement>(null);
  const hiddenOnPhone = available.reduce((n, g) => n + Math.max(0, g.items.length - PHONE_PREVIEW_ITEMS), 0);

  const toggle = () => {
    flushSync(() => setExpanded(!expanded));
    // Folding removes more than a screen of items above the button: keep it, and the reader, in view.
    if (expanded) toggleRef.current?.scrollIntoView({ block: 'nearest' });
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="tl-card rounded-xl p-5 sm:p-6 md:col-span-2">
        <CardHeader
          icon={<CheckCircle2 size={16} className="text-emerald-400" aria-hidden="true" />}
          title={t.available}
          tag={<span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-mono">live</span>}
        />
        <div id={listId}>
          <GroupList
            wide
            groups={available}
            phoneLimit={expanded ? undefined : PHONE_PREVIEW_ITEMS}
            bullet={<Check size={13} className="text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />}
          />
        </div>
        {hiddenOnPhone > 0 && (
          <Button
            ref={toggleRef}
            variant="ghost-gh-neutral"
            size="footer-link"
            aria-expanded={expanded}
            aria-controls={listId}
            onClick={toggle}
            className="sm:hidden mt-3 w-full rounded-lg text-[var(--github-text-primary)] active:bg-emerald-500/10 focus-visible:ring-2 focus-visible:ring-emerald-500/60"
          >
            {expanded ? t.showLess : t.showMore(hiddenOnPhone)}
            <ChevronDown size={14} className={expanded ? 'rotate-180' : undefined} aria-hidden="true" />
          </Button>
        )}
      </div>

      <div className="tl-card rounded-xl p-5 sm:p-6">
        <CardHeader
          icon={(
            <span className="w-4 h-4 flex items-center justify-center shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400 animate-pulse" />
            </span>
          )}
          title={t.inProgress}
          tag={<span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 font-mono">beta</span>}
        />
        <GroupList groups={inProgress} bullet={<Zap size={13} className="text-blue-400 mt-0.5 shrink-0" aria-hidden="true" />} />
      </div>

      <div className="tl-card rounded-xl p-5 sm:p-6">
        <CardHeader
          icon={<Clock size={16} className="text-[var(--github-text-secondary)]" aria-hidden="true" />}
          title={t.later}
        />
        <GroupList
          groups={planned}
          bullet={<span className="w-2.5 h-2.5 rounded-full border border-[var(--github-text-tertiary)] mt-1 shrink-0" aria-hidden="true" />}
        />
      </div>
    </div>
  );
}
