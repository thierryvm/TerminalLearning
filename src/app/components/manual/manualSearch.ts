import type { Block } from '../../data/manual/types';

/** Where a word is: in the option of a row (`term`) or in its words (`text`). */
export interface Match { block: number; field: 'term' | 'text'; from: number; to: number }

/** Small letters, without accents, one character for one: positions stay those of the text. */
const plain = (text: string): string => [...text].map((c) => (c.length > 1 ? c : c.normalize('NFD')[0].toLowerCase().slice(0, 1))).join('');

export const withoutQuotes = (text: string): string => text.replace(/`([^`]+)`/g, '$1');

/** A text of one letter repeated would hold the page. */
const MAX_MATCHES = 5000;

/** `exact`: capital letters and accents count, as in `less` without -i. */
export function findMatches(blocks: readonly Block[], wanted: string, exact = false): Match[] {
  const read = exact ? (text: string) => text : plain;
  const word = read(wanted);
  if (!word.trim()) return [];
  const found: Match[] = [];
  const look = (block: number, field: Match['field'], text: string) => {
    const inside = read(text);
    for (let at = inside.indexOf(word); at >= 0 && found.length < MAX_MATCHES; at = inside.indexOf(word, at + word.length)) found.push({ block, field, from: at, to: at + word.length });
  };
  blocks.forEach((b, i) => {
    if (b.kind === 'row') look(i, 'term', b.term);
    look(i, 'text', b.kind === 'code' || b.kind === 'head' || b.kind === 'line' ? b.text : withoutQuotes(b.text));
  });
  return found;
}

/** `:help dd` goes to the order itself before any sentence that mentions it. */
export function bestMatch(blocks: readonly Block[], matches: readonly Match[], wanted: string): number {
  const exact = matches.findIndex((m) => {
    const b = blocks[m.block];
    return m.field === 'term' && b.kind === 'row' && b.term.split(/,\s*|\s+/).includes(wanted);
  });
  const term = matches.findIndex((m) => m.field === 'term');
  return exact >= 0 ? exact : term >= 0 ? term : 0;
}
