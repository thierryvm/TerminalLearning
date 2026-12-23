/**
 * A pattern such as `(a|a)*b` or `.*.*b` can take a browser minutes on a long text:
 * the worst number of steps is counted first, for the whole typed line.
 */
const MAX_WORK = 100_000_000;
let work = 0;
export const resetPatternWork = (): void => { work = 0; };

/** Whether trying this (JavaScript) pattern on a text this long stays within what the line may spend. */
export function affordsPattern(source: string, length: number): boolean {
  const s = source.replace(/\\./g, 'a').replace(/\[\^?\]?[^\]]*\]/g, 'a').replace(/\(\?[:=!]/g, '(');
  const open = s.match(/[*+]|\{\d+,\d*\}/g)?.length ?? 0;
  if (length > 15 && /[|*+?{][\s\S]*\)(?:[*+]|\{\d+,)/.test(s)) return false;
  work += (length + 1) ** (open + (s.startsWith('^') ? 0 : 1));
  return work <= MAX_WORK;
}
