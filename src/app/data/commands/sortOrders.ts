/**
 * The orders of GNU `sort` that need their own rules: version numbers (`-V`,
 * gnulib's filevercmp), months (`-M`) and every kind of number (`-g`).
 * Compared with coreutils 9.4 on 27 December 2026.
 */

const isDigit = (c: string | undefined) => c !== undefined && c >= '0' && c <= '9';

/** The end of the text, then `~`, then digits, letters, and the rest. */
function rank(text: string, at: number): number {
  const c = text[at];
  if (c === undefined) return -1;
  if (isDigit(c)) return 0;
  if (/[a-z]/i.test(c)) return c.charCodeAt(0);
  return c === '~' ? -2 : c.charCodeAt(0) + 256;
}

function compareRuns(a: string, b: string): number {
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    while ((i < a.length && !isDigit(a[i])) || (j < b.length && !isDigit(b[j]))) {
      const diff = rank(a, i) - rank(b, j);
      if (diff) return diff;
      i++;
      j++;
    }
    const x = /^\d*/.exec(a.slice(i))![0];
    const y = /^\d*/.exec(b.slice(j))![0];
    const [m, n] = [x.replace(/^0+/, ''), y.replace(/^0+/, '')];
    if (m.length !== n.length) return m.length - n.length;
    if (m !== n) return m < n ? -1 : 1;
    i += x.length;
    j += y.length;
  }
  return 0;
}

/** `v1.9` before `v1.10`; the extension only counts when the rest is equal. */
export function compareVersions(a: string, b: string): number {
  if (a === b) return 0;
  // Nothing first, then `.`, `..`, and the names that start with a point.
  const first = (t: string) => (t === '' ? 0 : t === '.' ? 1 : t === '..' ? 2 : t.startsWith('.') ? 3 : 4);
  if (first(a) !== first(b)) return first(a) - first(b);
  const stem = (t: string) => t.replace(/(?:\.[A-Za-z~][A-Za-z0-9~]*)+$/, '');
  return compareRuns(stem(a), stem(b)) || compareRuns(a, b);
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

/** What is not a month comes before January. */
export const monthOf = (text: string): number => MONTHS.indexOf(text.trimStart().slice(0, 3).toUpperCase()) + 1;

/** `1e3`, `-2.5`, `0x1F`, `inf`: what is not a number comes first, then `nan`. */
export function compareGeneral(a: string, b: string): number {
  const read = (text: string): number | null => {
    const hex = /^\s*([+-]?)0x([0-9a-f]+)(?:\.([0-9a-f]*))?(?:p([+-]?\d+))?/i.exec(text);
    if (hex) return (hex[1] === '-' ? -1 : 1) * (parseInt(hex[2], 16) + (hex[3] ? parseInt(hex[3], 16) / 16 ** hex[3].length : 0)) * 2 ** Number(hex[4] ?? 0);
    const m = /^\s*([+-]?(?:\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?|inf(?:inity)?|nan))/i.exec(text);
    if (!m) return null;
    if (/nan/i.test(m[1])) return NaN;
    return /inf/i.test(m[1]) ? (m[1].startsWith('-') ? -Infinity : Infinity) : Number(m[1]);
  };
  const [x, y] = [read(a), read(b)];
  if (x === null || y === null) return Number(x !== null) - Number(y !== null);
  if (Number.isNaN(x) || Number.isNaN(y)) return Number(!Number.isNaN(x)) - Number(!Number.isNaN(y));
  return x === y ? 0 : x < y ? -1 : 1;
}
