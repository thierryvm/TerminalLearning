import type { PromptPiece } from '../data/commands/promptStyle';
import { GlyphText, hasGlyph } from './PromptGlyph';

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
  // A prompt on several lines: the cursor stands after its last one.
  const cut = prompt.map((p) => p.text.includes('\n')).lastIndexOf(true);
  if (cut >= 0) {
    const at = prompt[cut].text.lastIndexOf('\n');
    const above = [...prompt.slice(0, cut), { ...prompt[cut], text: prompt[cut].text.slice(0, at) }];
    const last = [{ ...prompt[cut], text: prompt[cut].text.slice(at + 1) }, ...prompt.slice(cut + 1)];
    return (
      <>
        <Pieces pieces={above} className={`basis-full ${className}`} />
        <Pieces pieces={last} className={className} />
      </>
    );
  }
  return <Pieces pieces={prompt} className={className} />;
}

function Pieces({ pieces, className }: { pieces: PromptPiece[]; className: string }) {
  return (
    <span className={`text-[var(--github-text-primary)] max-w-full whitespace-pre-wrap break-all ${className}`} data-prompt="custom">
      {pieces.map((piece, i) => (
        <span
          key={i}
          className={[piece.bold ? 'font-bold' : '', piece.bg || hasGlyph(piece.text) ? 'inline-block max-w-full min-h-[1.4em] leading-[1.4em] align-top' : ''].join(' ').trim() || undefined}
          style={piece.color || piece.bg ? { color: piece.color, backgroundColor: piece.bg } : undefined}
        >
          <GlyphText text={piece.text} />
        </span>
      ))}
    </span>
  );
}
