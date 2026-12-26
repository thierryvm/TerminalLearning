import type { ReactNode } from 'react';

export interface Marked { from: number; to: number; id: number; current: boolean }

/** The text without its backquotes, and where the code and the links are in it. */
function read(text: string, coded: boolean): { shown: string; spans: Array<{ from: number; to: number; kind: 'code' | 'link' }> } {
  const spans: Array<{ from: number; to: number; kind: 'code' | 'link' }> = [];
  let shown = '';
  for (const [i, piece] of (coded ? text.split(/`([^`]+)`/) : [text]).entries()) {
    if (i % 2) spans.push({ from: shown.length, to: shown.length + piece.length, kind: 'code' });
    else for (const m of piece.matchAll(/https:\/\/\S+/g)) spans.push({ from: shown.length + m.index, to: shown.length + m.index + m[0].length, kind: 'link' });
    shown += piece;
  }
  return { shown, spans };
}

/** A text of a manual: code, links to the official pages, and what the search found. */
export function ManualText({ text, marks = [], coded = true }: { text: string; marks?: readonly Marked[]; coded?: boolean }) {
  const { shown, spans } = read(text, coded);
  const draw = (from: number, to: number): ReactNode[] => {
    const cuts = [...new Set([from, to, ...marks.flatMap((m) => [m.from, m.to])])].filter((n) => n >= from && n <= to).sort((a, b) => a - b);
    return cuts.slice(1).map((end, i) => {
      const mark = marks.find((m) => m.from <= cuts[i] && m.to >= end);
      const said = shown.slice(cuts[i], end);
      return mark
        ? <mark key={cuts[i]} data-match={mark.id} className={mark.current ? 'bg-[#ffbd2e] text-[var(--github-bg)]' : 'bg-[var(--github-text-primary)] text-[var(--github-bg)]'}>{said}</mark>
        : <span key={cuts[i]}>{said}</span>;
    });
  };
  const parts: ReactNode[] = [];
  let at = 0;
  for (const s of spans) {
    if (s.from > at) parts.push(...draw(at, s.from));
    const inside = draw(s.from, s.to);
    parts.push(s.kind === 'code'
      ? <code key={`c${s.from}`} className="text-[#58a6ff]">{inside}</code>
      : <a key={`a${s.from}`} href={shown.slice(s.from, s.to)} target="_blank" rel="noopener noreferrer" className="break-all text-[#58a6ff] underline">{inside}</a>);
    at = s.to;
  }
  if (at < shown.length) parts.push(...draw(at, shown.length));
  return <>{parts}</>;
}
