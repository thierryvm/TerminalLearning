/** The text being edited: every change gives a new session, and can be undone. */
import type { Session, Snapshot } from './types';

/** Past this, a pasted text is refused: the lesson files hold a few lines. */
const MAX_TEXT = 60_000;
const MAX_UNDO = 200;

/** nano shows an empty line after the last one, where the cursor can go. */
const hasExtraLine = (s: Session) => s.kind === 'nano' || s.kind === 'pico';

export function linesOf(kind: Session['kind'], text: string): string[] {
  if (text === '') return [''];
  return kind === 'nano' || kind === 'pico' ? [...text.split('\n'), ''] : text.split('\n');
}

/** The text to write: the simulator stores it without its final newline. */
export function textOf(s: Session): string {
  const { lines } = s;
  return (hasExtraLine(s) && lines.length > 1 && lines[lines.length - 1] === '' ? lines.slice(0, -1) : lines).join('\n');
}

const snapshot = (s: Session): Snapshot => ({ lines: s.lines, row: s.row, col: s.col, dirty: s.dirty });

/** The text is on the disk now: going back in time leaves it again. */
export const written = (s: Session): Session => {
  const far = (all: Snapshot[]) => all.map((p) => ({ ...p, dirty: true }));
  return { ...s, saved: textOf(s), dirty: false, past: far(s.past), future: far(s.future), run: '' };
};

/** Lines in the file, as the editor counts them when it reads or writes. */
export const lineCount = (text: string): number => (text === '' ? 0 : text.split('\n').length);

export const clampCol = (s: Session, row: number, col: number): number => Math.max(0, Math.min(col, s.lines[row].length));

export function moveTo(s: Session, row: number, col: number): Session {
  const r = Math.max(0, Math.min(row, s.lines.length - 1));
  return { ...s, row: r, col: clampCol(s, r, col), run: '' };
}

/** Replaces the text; `run` joins the change to the one before when it has the same name. */
export function change(s: Session, lines: string[], row: number, col: number, run = ''): Session {
  const next = lines.length ? lines : [''];
  if (next.length > s.lines.length && next.reduce((n, l) => n + l.length + 1, 0) > MAX_TEXT) return s;
  const joined = run !== '' && run === s.run;
  const past = joined ? s.past : [...s.past.slice(-MAX_UNDO), snapshot(s)];
  const r = Math.max(0, Math.min(row, next.length - 1));
  return { ...s, lines: next, row: r, col: Math.max(0, Math.min(col, next[r].length)), dirty: true, past, future: [], run };
}

export function insert(s: Session, text: string, run = 'type'): Session {
  const line = s.lines[s.row];
  if (line.length > MAX_TEXT) return s;
  const lines = s.lines.slice();
  lines[s.row] = line.slice(0, s.col) + text + line.slice(s.col);
  return change(s, lines, s.row, s.col + text.length, run);
}

export function newline(s: Session, run = ''): Session {
  const line = s.lines[s.row];
  return change(s, [...s.lines.slice(0, s.row), line.slice(0, s.col), line.slice(s.col), ...s.lines.slice(s.row + 1)], s.row + 1, 0, run);
}

const isPair = (text: string, at: number) => /^[\uD800-\uDBFF][\uDC00-\uDFFF]$/.test(text.slice(at, at + 2));

export function backspace(s: Session, run = 'erase'): Session {
  const line = s.lines[s.row];
  if (s.col > 0) {
    const from = s.col - (isPair(line, s.col - 2) ? 2 : 1);
    const lines = s.lines.slice();
    lines[s.row] = line.slice(0, from) + line.slice(s.col);
    return change(s, lines, s.row, from, run);
  }
  if (s.row === 0) return s;
  const before = s.lines[s.row - 1];
  return change(s, [...s.lines.slice(0, s.row - 1), before + line, ...s.lines.slice(s.row + 1)], s.row - 1, before.length, run);
}

export function deleteChar(s: Session, run = 'delete'): Session {
  const line = s.lines[s.row];
  const lines = s.lines.slice();
  if (s.col < line.length) lines[s.row] = line.slice(0, s.col) + line.slice(s.col + (isPair(line, s.col) ? 2 : 1));
  else if (s.row + 1 < s.lines.length) lines.splice(s.row, 2, line + s.lines[s.row + 1]);
  else return s;
  return change(s, lines, s.row, s.col, run);
}

/** The keys every editor reads the same way. Null for any other. */
export function arrow(s: Session, key: string, page = 12): Session | null {
  const line = s.lines[s.row];
  switch (key) {
    case 'Left': return s.col > 0 ? moveTo(s, s.row, s.col - (isPair(line, s.col - 2) ? 2 : 1)) : s.row > 0 ? moveTo(s, s.row - 1, Infinity) : s;
    case 'Right': return s.col < line.length ? moveTo(s, s.row, s.col + (isPair(line, s.col) ? 2 : 1)) : s.row + 1 < s.lines.length ? moveTo(s, s.row + 1, 0) : s;
    case 'Up': return s.row > 0 ? moveTo(s, s.row - 1, s.col) : s;
    case 'Down': return s.row + 1 < s.lines.length ? moveTo(s, s.row + 1, s.col) : s;
    case 'Home': return moveTo(s, s.row, 0);
    case 'End': return moveTo(s, s.row, Infinity);
    case 'PgUp': return moveTo(s, s.row - page, s.col);
    case 'PgDn': return moveTo(s, s.row + page, s.col);
    default: return null;
  }
}

export function undo(s: Session): Session | null {
  const last = s.past[s.past.length - 1];
  if (!last) return null;
  return { ...s, ...last, past: s.past.slice(0, -1), future: [...s.future, snapshot(s)], run: '' };
}

export function redo(s: Session): Session | null {
  const next = s.future[s.future.length - 1];
  if (!next) return null;
  return { ...s, ...next, future: s.future.slice(0, -1), past: [...s.past, snapshot(s)], run: '' };
}

/** Next place of `needle` after the cursor, going round the end. Case does not count, as in nano and Edit. */
export function findText(s: Session, needle: string): { row: number; col: number; wrapped: boolean } | null {
  const wanted = needle.toLowerCase();
  if (!wanted) return null;
  for (let i = 0; i <= s.lines.length; i++) {
    const row = (s.row + i) % s.lines.length;
    const from = i === 0 ? s.col + 1 : 0;
    const col = s.lines[row].toLowerCase().indexOf(wanted, from);
    if (col >= 0 && (i < s.lines.length || col <= s.col)) return { row, col, wrapped: row < s.row || (row === s.row && col <= s.col) };
  }
  return null;
}
