/**
 * A pattern such as `(a|a)*b`, `(a|a){20}b` or `.*.*b` can take a browser minutes on a long text:
 * the worst number of steps is counted first, for the whole typed line.
 */
const MAX_WORK = 100_000_000;
let work = 0;
export const resetPatternWork = (): void => { work = 0; };

/** `open`: how many repeats without a bound; `ways`: how many ways to read the same text. */
interface Cost { open: number; ways: number }

/** The cost of a pattern whose groups are single letters from U+E000 on; null when a repeated group is ambiguous. */
function costOf(source: string, groups: Cost[], length: number): Cost | null {
  let open = 0;
  let ways = 1 + (source.match(/\|/g)?.length ?? 0);
  for (const [, atom, repeat = ''] of source.matchAll(/([^|])([*+?]|\{\d+(?:,\d*)?\})?/g)) {
    const inner = groups[atom.charCodeAt(0) - 0xe000];
    const [, least, most] = /^\{(\d+)(?:,(\d+))?\}$/.exec(repeat) ?? [];
    const times = Number(most ?? least ?? 1);
    const endless = /^(?:[*+]|\{\d+,\})/.test(repeat);
    if (inner && endless && length > 15 && (inner.open || inner.ways > 1)) return null;
    if (inner) { open += inner.open * times; ways *= inner.ways ** times; }
    if (endless) open++;
    if (repeat === '?') ways *= 2;
    if (most) ways *= Math.max(1, Number(most) - Number(least) + 1);
  }
  return { open, ways };
}

/** `[0-9]+\.`, `[^;]*;`: the repeat stops at the first letter it cannot take, there is one way to read it. */
const settled = (source: string): string => source.replace(/(\[\^?\]?(?:\\.|[^\]\\])*\]|\\[dws]|[A-Za-z0-9])[*+](?=\)*(\\[^\w]|[^\\*+?{}()[\].^$|])(?![*?{]))/g, (all, atom: string, next: string) => {
  try { return new RegExp(`^${atom}$`, 'iu').test(next[next.length - 1]) ? all : 'a'; } catch { return all; }
});

/** Whether trying this (JavaScript) pattern on a text this long stays within what the line may spend. */
export function affordsPattern(source: string, length: number): boolean {
  // `.*` at the very end takes what is left, and never comes back on it.
  const steady = settled(source.replace(/(?<!\\)\.\*\$?$/, ''));
  let s = steady.replace(/\\./g, 'a').replace(/\[\^?\]?[^\]]*\]/g, 'a').replace(/\(\?(?:<?[=!]|:)/g, '(').replace(/[\ue000-\uf8ff]/g, 'a');
  const groups: Cost[] = [];
  let ambiguous = false;
  for (let before = ''; before !== s && !ambiguous;) {
    before = s;
    s = s.replace(/\(([^()]*)\)/g, (_, inner: string) => {
      const cost = costOf(inner, groups, length);
      if (!cost || groups.length >= 6000) { ambiguous = true; return 'a'; }
      groups.push(cost);
      return String.fromCharCode(0xe000 + groups.length - 1);
    });
  }
  const whole = ambiguous ? null : costOf(s, groups, length);
  if (!whole) return false;
  work += whole.ways * (length + 1) ** (Math.max(whole.open, /[*+]/.test(source) ? 1 : 0) + (s.startsWith('^') ? 0 : 1));
  return work <= MAX_WORK;
}

/**
 * sed and awk take the longest branch of `le|les`, JavaScript the first that fits:
 * plain branches are put longest first. Null when the order cannot settle it.
 */
export function longestFirst(source: string): string | null {
  let known = true;
  const order = (inner: string): string => {
    const branches = inner.split(/(?<!\\)\|/);
    if (branches.length < 2) return inner;
    const plain = branches.every((b) => !/[*+?{}()[\].^$]/.test(b.replace(/\\[^\w]/g, 'a')));
    if (plain) return branches.sort((a, b) => b.length - a.length).join('|');
    const starts = branches.map((b) => /^[^\\*+?{}()[\].^$]/.exec(b)?.[0]);
    if (starts.some((c) => !c) || new Set(starts).size < starts.length) known = false;
    return inner;
  };
  if (!source.includes('|')) return source;
  const holes: string[] = [];
  // Classes first: a `|` between square brackets is a letter.
  const hide = (text: string) => { holes.push(text); return String.fromCharCode(0xe000 + holes.length - 1); };
  const show = (text: string): string => text.replace(/[\ue000-\uf8ff]/g, (c) => show(holes[c.charCodeAt(0) - 0xe000]));
  if (/[\ue000-\uf8ff]/.test(source) || source.length > 2000) return null;
  let s = source.replace(/\\.|\[\^?\]?(?:\\.|[^\]\\])*\]/g, (x) => (x[0] === '[' ? hide(x) : x));
  const single = (x: string) => x.replace(/[\ue000-\uf8ff]/g, '[');
  for (let before = ''; before !== s;) {
    before = s;
    s = s.replace(/(?<!\\)(\((?:\?(?:<?[=!]|:))?)((?:[^()\\]|\\.)*)\)/, (_, start: string, inner: string) => {
      // A branch that holds a class or a group is not a plain text.
      const checked = single(inner) === inner ? order(inner) : (order(single(inner)), inner);
      return hide(`${start}${checked})`);
    });
  }
  const top = single(s) === s ? order(s) : (order(single(s)), s);
  return known ? show(top) : null;
}
