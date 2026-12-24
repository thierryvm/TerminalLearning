/** Where a movement of vim leads: `w`, `$`, `G`, `f:`… `linewise`: an operator takes whole lines. */
import type { Session } from './types';

export interface Target { row: number; col: number; linewise?: boolean; inclusive?: boolean; from?: { row: number; col: number } }

const kind = (c: string | undefined, big: boolean) => (c === undefined || /\s/.test(c) ? 0 : big || /[\p{L}\p{N}_]/u.test(c) ? 1 : 2);
export const firstWord = (line: string): number => Math.max(0, Math.min(line.search(/\S|$/), Math.max(0, line.length - 1)));

function nextWord(s: Session, row: number, col: number, big: boolean): [number, number] {
  let line = s.lines[row];
  const now = kind(line[col], big);
  let c = col;
  while (now && c < line.length && kind(line[c], big) === now) c++;
  for (let r = row; ; ) {
    while (c < line.length && !kind(line[c], big)) c++;
    if (c < line.length) return [r, c];
    if (r + 1 >= s.lines.length) return [r, line.length];
    r++; line = s.lines[r]; c = 0;
    if (line === '') return [r, 0];
  }
}

function wordEnd(s: Session, row: number, col: number, big: boolean): [number, number] {
  let r = row;
  let c = col + 1;
  while (c >= s.lines[r].length || !kind(s.lines[r][c], big)) {
    if (c < s.lines[r].length) { c++; continue; }
    if (r + 1 >= s.lines.length) return [r, Math.max(0, s.lines[r].length - 1)];
    r++; c = 0;
  }
  const now = kind(s.lines[r][c], big);
  while (kind(s.lines[r][c + 1], big) === now) c++;
  return [r, c];
}

function wordBack(s: Session, row: number, col: number, big: boolean): [number, number] {
  let r = row;
  let c = col - 1;
  while (c < 0 || !kind(s.lines[r][c], big)) {
    if (c >= 0) { c--; continue; }
    if (r === 0) return [0, 0];
    r--; c = s.lines[r].length - 1;
    if (s.lines[r] === '') return [r, 0];
  }
  const now = kind(s.lines[r][c], big);
  while (c > 0 && kind(s.lines[r][c - 1], big) === now) c--;
  return [r, c];
}

const repeat = (n: number, s: Session, step: (s: Session, r: number, c: number, big: boolean) => [number, number], big: boolean): Target => {
  let [row, col] = [s.row, s.col];
  for (let i = 0; i < Math.min(n, 5000); i++) [row, col] = step(s, row, col, big);
  return { row, col };
};

/** `count` is null when none was typed. Null: not a movement, or one that fails. */
export function motion(s: Session, key: string, arg: string | undefined, count: number | null): Target | null {
  const n = count ?? 1;
  const line = s.lines[s.row];
  const last = s.lines.length - 1;
  const down = (row: number): Target | null => (row < 0 || row > last ? null : { row, col: s.col, linewise: true });
  const lineAt = (row: number): Target => { const r = Math.max(0, Math.min(row, last)); return { row: r, col: firstWord(s.lines[r]), linewise: true }; };
  switch (key) {
    case 'h': case 'Left': case 'BS': return s.col > 0 ? { row: s.row, col: Math.max(0, s.col - n) } : null;
    case 'l': case 'Right': case ' ': return { row: s.row, col: Math.min(line.length, s.col + n) };
    case 'j': case 'Down': case '^J': case '^N': return down(s.row + n);
    case 'k': case 'Up': case '^P': return down(s.row - n);
    case 'CR': case '+': return s.row + n <= last ? lineAt(s.row + n) : null;
    case '-': return s.row - n >= 0 ? lineAt(s.row - n) : null;
    case '0': case 'Home': return { row: s.row, col: 0 };
    case '^': return { row: s.row, col: firstWord(line) };
    case '$': case 'End': { const row = Math.min(last, s.row + n - 1); return { row, col: Math.max(0, s.lines[row].length - 1), inclusive: true }; }
    case 'w': return repeat(n, s, nextWord, false);
    case 'W': return repeat(n, s, nextWord, true);
    case 'e': return { ...repeat(n, s, wordEnd, false), inclusive: true };
    case 'E': return { ...repeat(n, s, wordEnd, true), inclusive: true };
    case 'b': return repeat(n, s, wordBack, false);
    case 'B': return repeat(n, s, wordBack, true);
    case 'G': return lineAt(count === null ? last : count - 1);
    case 'gg': return lineAt(n - 1);
    case '^F': case 'PgDn': return lineAt(s.row + 12 * n);
    case '^B': case 'PgUp': return lineAt(s.row - 12 * n);
    case '^D': return lineAt(s.row + 6 * n);
    case '^U': return lineAt(s.row - 6 * n);
    case 'f': case 't': case 'F': case 'T': {
      if (arg === undefined) return null;
      const ahead = key === 'f' || key === 't';
      let col = s.col;
      for (let i = 0; i < n; i++) {
        col = ahead ? line.indexOf(arg, col + 1) : col > 0 ? line.lastIndexOf(arg, col - 1) : -1;
        if (col < 0) return null;
      }
      return { row: s.row, col: key === 't' ? col - 1 : key === 'T' ? col + 1 : col, inclusive: ahead };
    }
    default: return null;
  }
}

/** `iw`, `i"`, `a(`: the word or the quoted text around the cursor. */
export function textObject(s: Session, which: string, what: string): Target | null {
  const line = s.lines[s.row];
  const inner = which === 'i';
  const span = (from: number, to: number): Target => ({ row: s.row, col: to, from: { row: s.row, col: from } });
  if (what === 'w' || what === 'W') {
    if (!line) return null;
    const now = kind(line[s.col], what === 'W');
    let a = s.col;
    let b = s.col + 1;
    while (a > 0 && kind(line[a - 1], what === 'W') === now) a--;
    while (b < line.length && kind(line[b], what === 'W') === now) b++;
    if (!inner) while (b < line.length && line[b] === ' ') b++;
    return span(a, b);
  }
  const pairs: Record<string, string> = { '(': '()', ')': '()', b: '()', '[': '[]', ']': '[]', '{': '{}', '}': '{}', B: '{}', '<': '<>', '>': '<>' };
  if (what === '"' || what === "'" || what === '`') {
    const at = [...line].map((c, i) => (c === what ? i : -1)).filter((i) => i >= 0);
    for (let i = 0; i + 1 < at.length; i += 2) if (at[i + 1] >= s.col) return inner ? span(at[i] + 1, at[i + 1]) : span(at[i], at[i + 1] + 1);
    return null;
  }
  const pair = pairs[what];
  if (!pair) return null;
  const a = line.lastIndexOf(pair[0], s.col);
  const b = line.indexOf(pair[1], a < 0 ? s.col : Math.max(a, s.col));
  return a < 0 || b < 0 ? null : inner ? span(a + 1, b) : span(a, b + 1);
}
