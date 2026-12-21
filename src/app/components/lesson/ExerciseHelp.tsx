/**
 * The help under an exercise: a hint, open to anyone at any time, and the
 * answer once enough tries have failed (data/exerciseHelp.ts).
 */
import { useId, useState } from 'react';
import { KeyRound, Lightbulb } from 'lucide-react';
import { Button } from '../ui/button';
import { HELP_AFTER } from '../../data/exerciseHelp';
import { renderInlineMarkdown } from '@/lib/renderInlineMarkdown';
import { APP_COPY } from '../../i18n/app';
import { useLocale } from '../../i18n/locale';

interface Props {
  hint: string;
  /** The command the theory teaches for this step. */
  answer: string | undefined;
  /** Enough tries failed: the answer can be opened. */
  unlocked: boolean;
}

export function ExerciseHelp({ hint, answer, unlocked }: Props) {
  const t = APP_COPY[useLocale()].lesson;
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const id = useId();
  return (
    <div className="mt-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button
          type="button"
          variant="nav-link"
          size="tl-nav-inline-xs"
          onClick={() => setShowHint((v) => !v)}
          aria-expanded={showHint}
          aria-controls={`${id}-hint`}
          className="-ml-2"
        >
          <Lightbulb className="size-3" aria-hidden="true" />
          {showHint ? t.hideHint : t.showHint}
        </Button>
        {answer && (unlocked ? (
          <Button
            type="button"
            variant="nav-link"
            size="tl-nav-inline-xs"
            onClick={() => setShowAnswer((v) => !v)}
            aria-expanded={showAnswer}
            aria-controls={`${id}-answer`}
          >
            <KeyRound className="size-3" aria-hidden="true" />
            {showAnswer ? t.hideAnswer : t.showAnswer}
          </Button>
        ) : (
          <span className="text-xs text-[var(--github-text-secondary)]">{t.answerLocked(HELP_AFTER.answer)}</span>
        ))}
      </div>
      {showHint && (
        <p
          id={`${id}-hint`}
          role="region"
          aria-label={t.hint}
          className="mt-2 text-amber-400 text-xs bg-amber-500/5 border border-amber-500/20 rounded px-3 py-2"
        >
          <span aria-hidden="true">💡 </span>{renderInlineMarkdown(hint)}
        </p>
      )}
      {unlocked && showAnswer && (
        <div
          id={`${id}-answer`}
          role="region"
          aria-label={t.answer}
          className="mt-2 text-xs border border-[var(--github-border-primary)] rounded px-3 py-2 space-y-1.5"
        >
          <code className="block font-mono text-emerald-400 break-words whitespace-pre-wrap">{answer}</code>
          <p className="text-[var(--github-text-secondary)]">{t.answerNote}</p>
        </div>
      )}
    </div>
  );
}
