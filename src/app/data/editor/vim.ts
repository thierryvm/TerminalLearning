/** vim 9.1 as Ubuntu starts it: the modes, the operators, `.` and the `:` line (vimEx.ts). */
import { arrow, backspace, change, deleteChar, insert, moveTo, newline } from './buffer';
import { isText } from './keys';
import type { Session, VimState } from './types';
import { lookFor, runEx, save, sizes, stepBack, stepForward, tell } from './vimEx';
import { firstWord, motion, textObject, type Target } from './vimMotions';

const vimWith = (s: Session, vim: Partial<VimState>): Session => ({ ...s, vim: { ...s.vim, ...vim } });

export function openVim(s: Session): Session {
  if (!s.name) return vimWith(s, { greeting: true });
  const { status, text, writable } = s.file;
  if (status === 'folder') return tell(s, `"${s.name}" is a directory`);
  if (status === 'refused') return tell(s, `"${s.name}" [Permission Denied]`);
  if (status === 'no-folder') return tell(s, `"${s.name}" [New DIRECTORY]`);
  if (status === 'new') return tell(s, `"${s.name}" [New]`);
  return tell(s, `"${s.name}" ${writable ? '' : '[readonly] '}${sizes(text)}`);
}

/** In normal mode the cursor stays on a character. */
const settle = (s: Session): Session => (s.vim.mode === 'normal' ? { ...s, col: Math.max(0, Math.min(s.col, s.lines[s.row].length - 1)) } : s);

export function pressVim(before: Session, key: string): Session {
  const s = before.vim.greeting ? vimWith(before, { greeting: false }) : before;
  if (s.help !== null) return inHelp(s, key);
  if (s.prompt) return settle(typeLine(s, key));
  if (key === 'F1') return { ...s, help: '' };
  switch (s.vim.mode) {
    case 'insert': case 'replace': return typing(s, key);
    default: return settle(normal(s, key));
  }
}

/** The help window: only the ways out change something here, the page moves through the text itself. */
function inHelp(s: Session, key: string): Session {
  if (s.prompt) return typeLine(s, key);
  if (key === ':') return { ...s, prompt: { id: 'line', label: ':', value: '' } };
  return s.vim.pending === 'Z' && (key === 'Z' || key === 'Q') ? vimWith({ ...s, help: null }, { pending: '' }) : vimWith(s, { pending: key === 'Z' ? key : '' });
}

function typeLine(s: Session, key: string): Session {
  const prompt = s.prompt!;
  const put = (value: string): Session => ({ ...s, prompt: { ...prompt, value } });
  const closed = { ...s, prompt: null };
  if (isText(key)) return put(prompt.value.length < 400 ? prompt.value + key : prompt.value);
  if (key === 'Esc' || key === '^C' || key === '^[') return tell(closed, '');
  if (key === 'BS' || key === '^H') return prompt.value ? put(prompt.value.slice(0, -1)) : tell(closed, '');
  if (key === '^U') return put('');
  if (key === '^W') return put(prompt.value.replace(/\S*\s*$/, ''));
  if (key !== 'CR') return s;
  if (prompt.label === ':') return runEx(closed, prompt.value);
  const backwards = prompt.label === '?';
  const word = prompt.value || s.search;
  if (!word) return tell(closed, 'E35: No previous regular expression');
  return lookFor(vimWith(closed, { backwards }), word, backwards, `${prompt.label}${word}`);
}

/** Insert and Replace modes: what is typed between the entry and Esc is one change. */
function typing(s: Session, key: string): Session {
  const typed = vimWith(s, { keys: [...s.vim.keys, key] });
  let t = typed;
  if (key === 'Esc' || key === '^C' || key === '^[') {
    if (s.vim.times > 1) t = again(vimWith(typed, { times: 1 }), s.vim.keys);
    return settle(tell(vimWith({ ...t, col: Math.max(0, t.col - 1), run: '' }, { mode: 'normal', last: typed.vim.keys, keys: [], times: 1 }), ''));
  }
  const over = s.vim.mode === 'replace' && s.col < s.lines[s.row].length;
  if (isText(key) || key === 'Tab') return insert(over ? { ...deleteChar(t, 'vim'), run: 'vim' } : t, key === 'Tab' ? '\t' : key, 'vim');
  if (key === 'CR' || key === '^J' || key === '^M') return newline(t, 'vim');
  if (key === 'BS' || key === '^H') return s.vim.mode === 'replace' ? (arrow(t, 'Left') ?? t) : backspace(t, 'vim');
  if (key === 'Del') return deleteChar(t, 'vim');
  if (key === '^W') { const kept = s.vim.anchor.row === s.row && s.col > s.vim.anchor.col ? s.vim.anchor.col : 0; const head = s.lines[s.row].slice(0, kept) + s.lines[s.row].slice(kept, s.col).replace(/\S*\s*$/, ''); const lines = s.lines.slice(); lines[s.row] = head + s.lines[s.row].slice(s.col); return change(t, lines, s.row, head.length, 'vim'); }
  return arrow(t, key) ?? t;
}

/** `3ofoo`, `5i-`: the text typed since the order, as many times as asked. */
function again(s: Session, keys: readonly string[]): Session {
  const text = keys.slice(s.vim.from);
  const own = /[oO]/.test(keys[s.vim.from - 1] ?? '');
  // The text cannot grow past what a file may hold.
  const times = Math.min(countOf(keys), Math.floor(60_000 / (text.length + 1)));
  let next = s;
  for (let i = 1; i < times; i++) {
    if (own) next = { ...change(next, [...next.lines.slice(0, next.row + 1), '', ...next.lines.slice(next.row + 1)], next.row + 1, 0, 'vim') };
    next = text.reduce(typing, next);
  }
  return next;
}
const countOf = (keys: readonly string[]): number => Number(/^\d+/.exec(keys.join(''))?.[0] ?? 1);

const OPERATORS = new Set(['d', 'c', 'y', '>', '<']);
const WANTS_CHAR = new Set(['f', 'F', 't', 'T', 'r']);

interface Order { count: number | null; op: string; key: string; arg?: string; counted: number | null }

/** Reads the keys typed so far: a full order, or null while it waits for more. */
function readOrder(keys: string[], visual: boolean): Order | null {
  let i = 0;
  const number = () => { let text = ''; while (i < keys.length && /^\d$/.test(keys[i]) && (text || keys[i] !== '0')) text += keys[i++]; return text ? Math.min(Number(text), 99_999) : null; };
  let count = number();
  let op = '';
  if (!visual && OPERATORS.has(keys[i])) {
    op = keys[i++];
    const more = number();
    if (more !== null) count = (count ?? 1) * more;
  }
  let key = keys[i++];
  if (key === undefined) return null;
  let arg: string | undefined;
  if (key === 'g' || key === 'Z') { const next = keys[i++]; if (next === undefined) return null; key += next; }
  else if (WANTS_CHAR.has(key) || ((op || visual) && (key === 'i' || key === 'a'))) { arg = keys[i++]; if (arg === undefined) return null; }
  return { count, counted: count, op, key, arg };
}

function normal(s: Session, key: string): Session {
  if (key === 'Esc' || key === '^[') return vimWith(s, { keys: [], pending: '', mode: 'normal' });
  if (key === '^C') {
    const quiet = vimWith(s, { keys: [], pending: '', mode: 'normal' });
    if (s.vim.mode !== 'normal' || s.vim.keys.length) return quiet;
    return tell(quiet, s.dirty ? 'Type  :qa!  and press <Enter> to abandon all changes and exit Vim' : 'Type  :qa  and press <Enter> to exit Vim');
  }
  const keys = [...s.vim.keys, key];
  const visual = s.vim.mode !== 'normal';
  const order = readOrder(keys, visual);
  if (!order) return vimWith(s, { keys, pending: keys.join('') });
  const ready = vimWith(s, { keys: [], pending: '' });
  const next = visual ? inVisual(ready, order) : obey(ready, order);
  if (next === ready) return ready;
  // What changed the text can be done again with `.`.
  const started = next.vim.mode === 'insert' || next.vim.mode === 'replace';
  if (started && !visual) return vimWith(next, { keys, from: keys.length, times: !order.op && /^(?:[iIaAoO]|gI)$/.test(order.key) ? order.count ?? 1 : 1 });
  const changed = next.lines !== s.lines && !['u', '^R', '.', ':'].includes(order.key);
  return changed && !visual ? readonlyWarning(s, vimWith(next, { last: keys })) : next;
}

const readonlyWarning = (before: Session, after: Session): Session =>
  !before.file.writable && before.file.status === 'file' && !before.past.length ? tell(after, 'W10: Warning: Changing a readonly file') : after;

function toInsert(s: Session, mode: 'insert' | 'replace' = 'insert'): Session {
  const next = tell(vimWith({ ...s, run: s.run === 'vim' ? 'vim' : '' }, { mode, anchor: { row: s.row, col: s.col } }), '');
  return !s.file.writable && s.file.status === 'file' && !s.past.length ? tell(next, 'W10: Warning: Changing a readonly file') : next;
}

const linesGone = (s: Session, n: number): Session => tell(s, n > 2 ? `${n} fewer lines` : '');

function obey(s: Session, o: Order): Session {
  const n = o.count ?? 1;
  const line = s.lines[s.row];
  if (o.op) return operate(s, o);
  switch (o.key) {
    case ':': return { ...s, message: '', prompt: { id: 'line', label: ':', value: o.count === null ? '' : `.,.+${n - 1}` } };
    case '/': case '?': return { ...s, message: '', prompt: { id: 'line', label: o.key, value: '' } };
    case 'n': case 'N': {
      if (!s.search) return tell(s, 'E35: No previous regular expression');
      const backwards = s.vim.backwards !== (o.key === 'N');
      return lookFor(s, s.search, backwards, `${backwards ? '?' : '/'}${s.search}`);
    }
    case '*': case '#': {
      const word = /[\w]*$/.exec(line.slice(0, s.col))![0] + /^\w*/.exec(line.slice(s.col))![0];
      return word ? lookFor(s, `\\<${word}\\>`, o.key === '#', `/\\<${word}\\>`) : tell(s, 'E348: No string under cursor');
    }
    case 'i': return toInsert(s);
    case 'I': case 'gI': return toInsert({ ...s, col: o.key === 'I' ? line.search(/\S|$/) : 0 });
    case 'a': return toInsert({ ...s, col: Math.min(line.length, s.col + 1) });
    case 'A': return toInsert({ ...s, col: line.length });
    case 'R': return toInsert(s, 'replace');
    case 'o': case 'O': {
      const at = o.key === 'o' ? s.row + 1 : s.row;
      return toInsert({ ...change(s, [...s.lines.slice(0, at), '', ...s.lines.slice(at)], at, 0), run: 'vim' });
    }
    case 'x': case 'Del': return line ? erase(s, { row: s.row, col: Math.min(line.length, s.col + n) }) : s;
    case 'X': return s.col ? erase(s, { row: s.row, col: Math.max(0, s.col - n) }) : s;
    case 's': return toInsert({ ...(line ? erase(s, { row: s.row, col: Math.min(line.length, s.col + n) }) : s), run: 'vim' });
    case 'S': return operate(s, { ...o, op: 'c', key: 'c' });
    case 'D': return operate(s, { ...o, op: 'd', key: '$' });
    case 'C': return operate(s, { ...o, op: 'c', key: '$' });
    case 'Y': return operate(s, { ...o, op: 'y', key: 'y' });
    case 'r': {
      if (o.arg === undefined || s.col + n > line.length) return s;
      if (o.arg === 'CR') return newline(deleteChar(s));
      if (!isText(o.arg)) return s;
      const lines = s.lines.slice();
      lines[s.row] = line.slice(0, s.col) + o.arg.repeat(n) + line.slice(s.col + n);
      return change(s, lines, s.row, s.col + n - 1);
    }
    case '~': {
      const c = line[s.col];
      if (!c) return s;
      const lines = s.lines.slice();
      lines[s.row] = line.slice(0, s.col) + (c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase()) + line.slice(s.col + 1);
      return change(s, lines, s.row, s.col + 1);
    }
    case 'J': {
      const last = Math.min(s.lines.length - 1, s.row + Math.max(1, n - 1));
      if (last === s.row) return s;
      let joined = line;
      let col = line.length;
      for (const next of s.lines.slice(s.row + 1, last + 1)) {
        const rest = next.trimStart();
        col = joined.length;
        joined += (rest && joined && !joined.endsWith(' ') ? ' ' : '') + rest;
      }
      return tell(change(s, [...s.lines.slice(0, s.row), joined, ...s.lines.slice(last + 1)], s.row, col), '');
    }
    case 'p': case 'P': return put(s, o.key === 'P', n);
    case 'u': return stepBack(s, Math.min(n, 200));
    case '^R': return stepForward(s);
    case '.': {
      if (!s.vim.last.length) return s;
      const { last } = s.vim;
      return vimWith(last.reduce(pressVim, s), { last });
    }
    case 'v': return vimWith(tell(s, ''), { mode: 'visual', anchor: { row: s.row, col: s.col } });
    case 'V': return vimWith(tell(s, ''), { mode: 'visual-line', anchor: { row: s.row, col: s.col } });
    case 'ZZ': return s.dirty ? save(s, '', false, true) : { ...s, done: true };
    case 'ZQ': return { ...s, done: true };
    case '^G': return tell(s, `"${s.name || '[No Name]'}" ${s.dirty ? '[Modified] ' : ''}${s.lines.length} line${s.lines.length === 1 ? '' : 's'} --${Math.floor((100 * (s.row + 1)) / s.lines.length)}%--`);
  }
  const target = motion(s, o.key, o.arg, o.counted) ?? edge(s, o.key);
  return target ? moveTo(s, target.row, target.col) : s;
}

/** `99j` with fewer lines below stops at the last one. */
const edge = (s: Session, key: string): Target | null =>
  (key === 'j' || key === 'Down' ? { row: s.lines.length - 1, col: s.col } : key === 'k' || key === 'Up' ? { row: 0, col: s.col } : null);

/** Cuts from the cursor to the target (or between two places), without the character at the end. */
function erase(s: Session, to: Target): Session {
  const [a, b] = ordered(to.from ?? { row: s.row, col: s.col }, to);
  const text = between(s, a, b);
  const joined = s.lines[a.row].slice(0, a.col) + s.lines[b.row].slice(b.col);
  return { ...change(s, [...s.lines.slice(0, a.row), joined, ...s.lines.slice(b.row + 1)], a.row, a.col), clip: { lines: text, whole: false } };
}

interface Place { row: number; col: number }
const ordered = (a: Place, b: Place): [Place, Place] => (a.row < b.row || (a.row === b.row && a.col <= b.col) ? [a, b] : [b, a]);
const between = (s: Session, a: Place, b: Place): string[] =>
  (a.row === b.row ? [s.lines[a.row].slice(a.col, b.col)] : [s.lines[a.row].slice(a.col), ...s.lines.slice(a.row + 1, b.row), s.lines[b.row].slice(0, b.col)]);

function operate(s: Session, o: Order): Session {
  const n = o.count ?? 1;
  if (o.key === o.op) {
    if (s.row + n > s.lines.length && n > 1 && s.row + 1 >= s.lines.length && o.op !== 'c') return s;
    return onLines(s, o.op, s.row, Math.min(s.lines.length - 1, s.row + n - 1));
  }
  if (o.arg !== undefined && (o.key === 'i' || o.key === 'a')) {
    const area = textObject(s, o.key, o.arg);
    return area ? onText(s, o.op, area) : s;
  }
  const line = s.lines[s.row];
  // `cw` stops at the end of the word: it leaves the space after it.
  if (o.op === 'c' && (o.key === 'w' || o.key === 'W') && /\S/.test(line[s.col] ?? '')) {
    const big = o.key === 'W';
    let col = s.col;
    const word = big ? /^\S+/ : /^(?:[\p{L}\p{N}_]+|[^\p{L}\p{N}_\s]+)/u;
    for (let i = 0; i < n; i++) col += (/^\s*/.exec(i ? line.slice(col) : '')![0].length) + (word.exec(line.slice(col).replace(/^\s*/, i ? '' : '$&'))?.[0].length ?? 0);
    return onText(s, 'c', { row: s.row, col });
  }
  const to = motion(s, o.key, o.arg, o.counted);
  if (!to) return s;
  if (to.linewise) return onLines(s, o.op, Math.min(s.row, to.row), Math.max(s.row, to.row));
  // `dw` on the last word of a line does not join the next one.
  const end = (o.key === 'w' || o.key === 'W') && to.row > s.row ? { row: s.row, col: line.length } : to;
  return onText(s, o.op, { ...end, col: end.col + (to.inclusive ? 1 : 0) });
}

function onText(s: Session, op: string, to: Target): Session {
  const [a, b] = ordered(to.from ?? { row: s.row, col: s.col }, to);
  if (op === '>' || op === '<') return onLines(s, op, a.row, b.row);
  if (op === 'y') return { ...moveTo(s, a.row, a.col), clip: { lines: between(s, a, b), whole: false } };
  const next = a.row === b.row && a.col === b.col ? { ...s, col: a.col } : erase(s, { ...b, from: a });
  return op === 'c' ? toInsert({ ...next, run: 'vim' }) : a.row === b.row ? next : linesGone(next, b.row - a.row);
}

function onLines(s: Session, op: string, from: number, to: number): Session {
  const taken = s.lines.slice(from, to + 1);
  const clip = { lines: taken, whole: true };
  if (op === 'y') return tell({ ...moveTo(s, from, s.col), clip }, taken.length > 2 ? `${taken.length} lines yanked` : s.message);
  if (op === '>' || op === '<') {
    const lines = s.lines.map((l, i) => (i < from || i > to || !l ? l : op === '>' ? `\t${l}` : l.replace(/^(?:\t| {1,8})/, '')));
    const moved = change(s, lines, from, firstWord(lines[from]));
    return taken.length > 2 ? tell(moved, `${taken.length} lines ${op}ed 1 time`) : moved;
  }
  if (op === 'c') return toInsert({ ...change({ ...s, clip }, [...s.lines.slice(0, from), '', ...s.lines.slice(to + 1)], from, 0), run: 'vim' });
  const lines = [...s.lines.slice(0, from), ...s.lines.slice(to + 1)];
  const next = change({ ...s, clip }, lines, from, 0);
  const done = { ...next, col: firstWord(next.lines[next.row]) };
  return lines.length ? linesGone(done, taken.length) : tell(done, '--No lines in buffer--');
}

function put(s: Session, above: boolean, count: number): Session {
  const { lines, whole } = s.clip;
  if (!lines.length) return tell(s, 'E353: Nothing in register "');
  // `999p` again and again: no copy is made past what the text can hold.
  const size = lines.reduce((sum, l) => sum + l.length + 1, 0);
  const n = Math.max(1, Math.min(count, Math.floor(60_000 / size)));
  if (whole) {
    const all: string[] = [];
    for (let i = 0; i < n; i++) all.push(...lines);
    const at = above ? s.row : s.row + 1;
    const next = change(s, [...s.lines.slice(0, at), ...all, ...s.lines.slice(at)], at, firstWord(all[0]));
    return tell(next, all.length > 2 ? `${all.length} more lines` : '');
  }
  const line = s.lines[s.row];
  const col = above || !line ? s.col : s.col + 1;
  const text = lines.length === 1 ? [lines[0].repeat(n)] : lines;
  const joined = (line.slice(0, col) + text.join('\n') + line.slice(col)).split('\n');
  return change(s, [...s.lines.slice(0, s.row), ...joined, ...s.lines.slice(s.row + 1)], s.row, text.length === 1 ? col + text[0].length - 1 : col);
}

function inVisual(s: Session, o: Order): Session {
  const { anchor, mode } = s.vim;
  const out = (x: Session) => (x.vim.mode === 'visual' || x.vim.mode === 'visual-line' ? vimWith(x, { mode: 'normal' }) : x);
  if (o.key === 'v' || o.key === 'V') { const wanted = o.key === 'v' ? 'visual' : 'visual-line'; return vimWith(s, { mode: mode === wanted ? 'normal' : wanted }); }
  if (o.key === 'o') return vimWith({ ...s, row: anchor.row, col: anchor.col }, { anchor: { row: s.row, col: s.col } });
  if (o.key === ':') return { ...out(s), message: '', prompt: { id: 'line', label: ':', value: `${Math.min(anchor.row, s.row) + 1},${Math.max(anchor.row, s.row) + 1}` } };
  const op = { d: 'd', x: 'd', Del: 'd', y: 'y', c: 'c', s: 'c', '>': '>', '<': '<' }[o.key];
  if (op) {
    const [a, b] = ordered(anchor, { row: s.row, col: s.col });
    if (mode === 'visual-line') return out(onLines({ ...s, row: a.row }, op, a.row, b.row));
    return out(onText(s, op, { row: b.row, col: Math.min(b.col + 1, s.lines[b.row].length), from: a }));
  }
  if (o.arg !== undefined && (o.key === 'i' || o.key === 'a')) {
    const area = textObject(s, o.key, o.arg);
    return area?.from ? vimWith({ ...s, col: Math.max(0, area.col - 1) }, { anchor: area.from }) : s;
  }
  const to = motion(s, o.key, o.arg, o.counted);
  return to ? moveTo(s, to.row, to.col) : s;
}
