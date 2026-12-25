/** Above the terminal of a lesson: its help, its look and « Réinitialiser ». */
import type { ReactNode } from 'react';
import { RotateCcw, Terminal } from 'lucide-react';
import { Button } from '../ui/button';
import { APP_COPY } from '../../i18n/app';
import { useLocale } from '../../i18n/locale';
import { HelpButtons, HelpPanels, useHelpPanels, type HelpContent } from './ExerciseHelp';

/** `help`: null once the exercise is done, or without one. `children`: the look switch, when there is one. */
export function TerminalHead({ help, onReset, children }: { help: HelpContent | null; onReset: () => void; children?: ReactNode }) {
  const t = APP_COPY[useLocale()].lesson;
  const panels = useHelpPanels(help);
  return (
    <div className="tl-lesson-terminal-head mb-3 shrink-0">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* The buttons leave no room for the title on a phone: the region keeps its name. */}
          <span className={`flex items-center gap-2 text-sm text-[var(--github-text-secondary)] ${help || children ? 'max-sm:hidden' : ''}`}>
            <Terminal size={14} className="text-emerald-400" aria-hidden="true" />
            {t.interactiveTerminal}
          </span>
          {help && <HelpButtons help={help} panels={panels} short />}
        </div>
        <div className="flex items-center gap-1 ml-auto -mr-2">
          {children}
          <Button type="button" variant="nav-link" size="tl-nav-inline-xs" onClick={onReset} aria-label={t.resetAria} className="gap-1.5">
            <RotateCcw className="size-3" aria-hidden="true" />
            <span>{t.reset}</span>
          </Button>
        </div>
      </div>
      {/* A long answer scrolls here rather than push the terminal off a small screen. */}
      {help && <div className="tl-lesson-help max-h-[35vh] overflow-y-auto"><HelpPanels help={help} panels={panels} short /></div>}
    </div>
  );
}
