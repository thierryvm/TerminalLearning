/**
 * The two headings shared by the pages of the app (profile, settings, classes,
 * administration): the way back, an icon on its lit tile, then the title. One
 * place, so a new page starts with the same look as the others.
 */
import type { CSSProperties, ReactNode, Ref } from 'react';
import type { LucideIcon } from 'lucide-react';

import { BackLink } from './BackLink';

/** Accent colours of the app tiles; without one, a tile takes the chosen system's colour. */
export const ACCENT = {
  emerald: '#10b981',
  sky: '#38bdf8',
  amber: '#f59e0b',
  violet: '#a78bfa',
  neutral: '#8b949e',
} as const;

export type Accent = keyof typeof ACCENT;

export function accentStyle(accent?: Accent): CSSProperties | undefined {
  return accent ? ({ '--tl-accent': ACCENT[accent] } as CSSProperties) : undefined;
}

interface PageHeadingProps {
  icon: LucideIcon;
  title: string;
  intro?: ReactNode;
  /** Beside the title: a badge. */
  badge?: ReactNode;
  /** At the end of the row: the main action of the page. */
  action?: ReactNode;
}

export function PageHeading({ icon: Icon, title, intro, badge, action }: PageHeadingProps) {
  return (
    <>
      <BackLink look="page" />
      <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3 sm:gap-4">
          <span className="tl-icon-tile size-11 rounded-xl" aria-hidden="true">
            <Icon size={22} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="tl-display tl-display-lit text-2xl sm:text-3xl font-semibold">{title}</h1>
              {badge}
            </div>
            {intro && <p className="mt-1 text-sm text-[var(--github-text-secondary)]">{intro}</p>}
          </div>
        </div>
        {action}
      </header>
    </>
  );
}

interface TileHeadingProps {
  id: string;
  icon: LucideIcon;
  title: string;
  accent?: Accent;
  intro?: ReactNode;
  /** After the title: a count, a badge. */
  aside?: ReactNode;
  className?: string;
  ref?: Ref<HTMLHeadingElement>;
  tabIndex?: number;
}

/** The heading of a section or of a card (h2). */
export function TileHeading({ id, icon: Icon, title, accent, intro, aside, className = 'mb-3', ref, tabIndex }: TileHeadingProps) {
  return (
    <div className={`flex ${intro ? 'items-start' : 'items-center'} gap-3 ${className}`}>
      <span className="tl-icon-tile" style={accentStyle(accent)} aria-hidden="true">
        <Icon size={18} />
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2">
          <h2 id={id} ref={ref} tabIndex={tabIndex} className="text-lg font-semibold rounded text-[var(--github-text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
            {title}
          </h2>
          {aside}
        </div>
        {intro && <p className="text-sm text-[var(--github-text-secondary)]">{intro}</p>}
      </div>
    </div>
  );
}
