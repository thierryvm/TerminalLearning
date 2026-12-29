/**
 * The help of an exercise: a hint, open to anyone at any time, and the answer
 * once enough tries have failed (data/exerciseHelp.ts). Shown twice, where the
 * learner reads and where the learner types: under the instruction, and above
 * the terminal (TerminalHead). On a phone only one of the two is on screen.
 */
import { useId, useState } from 'react';
import { KeyRound, Lightbulb } from 'lucide-react';
import { Button } from '../ui/button';
import { HELP_AFTER } from '../../data/exerciseHelp';
import type { Recovery } from '../../data/exerciseRecovery';
import { renderInlineMarkdown } from '@/lib/renderInlineMarkdown';
import { APP_COPY } from '../../i18n/app';
import { useLocale } from '../../i18n/locale';

export interface HelpContent {
  /** One per step and terminal session: each step starts with its help closed. */
  stepKey: string;
  hint: string;
  /** The command the theory teaches for this step. */
  answer: string | undefined;
  /** Enough tries failed: the answer can be opened. */
  unlocked: boolean;
  /** What to do before the answer can work: the learner moved to another folder. */
  recovery: Recovery;
}

type Panel = 'hint' | 'answer';

export function useHelpPanels(help: HelpContent | null) {
  const [open, setOpen] = useState<{ stepKey: string; panels: Panel[] }>({ stepKey: '', panels: [] });
  const id = useId();
  const stepKey = help?.stepKey ?? '';
  const panels = open.stepKey === stepKey ? open.panels : [];
  const toggle = (panel: Panel) =>
    setOpen({ stepKey, panels: panels.includes(panel) ? panels.filter((p) => p !== panel) : [...panels, panel] });
  return { id, toggle, shows: (panel: Panel) => panels.includes(panel) };
}
type Panels = ReturnType<typeof useHelpPanels>;

/** `short`: above the terminal, where a phone has little room. */
export function HelpButtons({ help, panels, short = false }: { help: HelpContent; panels: Panels; short?: boolean }) {
  const t = APP_COPY[useLocale()].lesson;
  return (
    <>
      <Button
        type="button"
        variant="emerald-soft"
        size="tl-nav-inline-xs"
        onClick={() => panels.toggle('hint')}
        aria-expanded={panels.shows('hint')}
        aria-controls={panels.shows('hint') ? `${panels.id}-hint` : undefined}
        className="gap-1.5 rounded-lg"
      >
        <Lightbulb className="size-3.5" aria-hidden="true" />
        {short ? t.hintShort : panels.shows('hint') ? t.hideHint : t.showHint}
      </Button>
      {help.answer && help.unlocked && (
        <Button
          type="button"
          variant="emerald-soft"
          size="tl-nav-inline-xs"
          onClick={() => panels.toggle('answer')}
          // On a computer both copies are on screen: the visible words first, then which one it is.
          aria-label={short ? t.byTerminal(panels.shows('answer') ? t.hideAnswer : t.showAnswer) : undefined}
          aria-expanded={panels.shows('answer')}
          aria-controls={panels.shows('answer') ? `${panels.id}-answer` : undefined}
          className="gap-1.5 rounded-lg"
        >
          <KeyRound className="size-3.5" aria-hidden="true" />
          {panels.shows('answer') ? t.hideAnswer : t.showAnswer}
        </Button>
      )}
    </>
  );
}

const CODE = 'block font-mono text-emerald-400 break-words whitespace-pre-wrap';

export function HelpPanels({ help, panels, short = false }: { help: HelpContent; panels: Panels; short?: boolean }) {
  const t = APP_COPY[useLocale()].lesson;
  const { recovery } = help;
  return (
    <>
      {panels.shows('hint') && (
        <p
          id={`${panels.id}-hint`}
          role="region"
          aria-label={short ? t.byTerminal(t.hint) : t.hint}
          className="mt-2 text-amber-400 text-sm bg-amber-500/5 border border-amber-500/20 rounded px-3 py-2"
        >
          <span aria-hidden="true">💡 </span>{renderInlineMarkdown(help.hint)}
        </p>
      )}
      {help.unlocked && help.answer && panels.shows('answer') && (
        <div
          id={`${panels.id}-answer`}
          role="region"
          aria-label={short ? t.byTerminal(t.answer) : t.answer}
          className="mt-2 text-sm border border-[var(--github-border-primary)] rounded px-3 py-2 space-y-1.5"
        >
          {recovery !== null && recovery !== 'reset' && (
            <>
              <p className="text-[var(--github-text-primary)]">{t.answerGoFirst}</p>
              <code className={CODE}>{recovery.cd}</code>
              <p className="text-[var(--github-text-primary)]">{t.answerThen}</p>
            </>
          )}
          <code className={CODE}>{help.answer.replace(/^\^([A-Z])$/, 'Ctrl+$1')}</code>
          <p className="text-xs text-[var(--github-text-secondary)]">{recovery === 'reset' ? t.answerReset : t.answerNote}</p>
        </div>
      )}
    </>
  );
}

/** Under the instruction. */
export function ExerciseHelp({ help }: { help: HelpContent }) {
  const t = APP_COPY[useLocale()].lesson;
  const panels = useHelpPanels(help);
  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-2">
        <HelpButtons help={help} panels={panels} />
      </div>
      {help.answer && !help.unlocked && (
        <p className="mt-2 text-xs text-[var(--github-text-secondary)]">{renderInlineMarkdown(t.answerLocked(HELP_AFTER.answer))}</p>
      )}
      <HelpPanels help={help} panels={panels} />
    </div>
  );
}
