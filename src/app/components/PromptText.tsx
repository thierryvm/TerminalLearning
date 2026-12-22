import type { PromptPiece } from '../data/commands/promptStyle';

/** What stands before the cursor: the system's own prompt, or the coloured pieces of the one the learner wrote. */
export type Prompt = string | PromptPiece[];

interface PromptTextProps {
  prompt: Prompt;
  /** Colour of the system's own prompt. A custom one brings its colours, like in a real terminal. */
  systemColor: string;
  className?: string;
}

/** A custom prompt keeps its own spaces (and wraps: it can be long); the system one never shrinks. */
export function PromptText({ prompt, systemColor, className = '' }: PromptTextProps) {
  if (typeof prompt === 'string') return <span className={`${systemColor} shrink-0 mr-1 ${className}`}>{prompt}</span>;
  return (
    <span className={`text-[var(--github-text-primary)] max-w-full whitespace-pre-wrap break-all ${className}`} data-prompt="custom">
      {prompt.map((piece, i) => (
        <span key={i} className={piece.bold ? 'font-bold' : undefined} style={piece.color ? { color: piece.color } : undefined}>{piece.text}</span>
      ))}
    </span>
  );
}
