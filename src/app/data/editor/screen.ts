/**
 * What an editor shows in a window of `cols` × `rows` characters: rows of text,
 * the cursor, and the keys worth a button. Compared with real screens in
 * src/test/editorScreens.test.ts.
 */
import { CHOICES, MENUS } from './edit';
import { YES_NO } from './nano';
import type { Session } from './types';

/** `bar`: reversed, like a title. `faint`: vim's `~`. `choice`: the item under the cursor of a menu. */
export type RowStyle = 'text' | 'bar' | 'message' | 'faint' | 'choice';
export interface Row { text: string; style: RowStyle; /** Characters of a selection. */ marked?: [number, number]; /** Width of the line numbers. */ gutter?: number }
export interface KeyHint { key: string; shown: string; label: string }
export interface Screen {
  rows: Row[];
  /** Null while the cursor is not in the text (a menu, a yes or no). */
  cursor: { row: number; col: number } | null;
  /** First line shown: give it back at the next call. */
  top: number;
  /** The two lines of shortcuts under nano: buttons on a real screen, and here. */
  hints: KeyHint[];
}

const hint = (key: string, label: string, shown = key): KeyHint => ({ key, label, shown });
const NANO = [hint('^G', 'Help'), hint('^X', 'Exit'), hint('^O', 'Write Out'), hint('^R', 'Read File'), hint('^W', 'Where Is'), hint('^\\', 'Replace'), hint('^K', 'Cut'), hint('^U', 'Paste'), hint('^T', 'Execute'), hint('^J', 'Justify'), hint('^C', 'Location'), hint('^_', 'Go To Line', '^/')];
const PICO = [hint('^G', 'Get Help'), hint('^X', 'Exit'), hint('^O', 'WriteOut'), hint('^J', 'Justify'), hint('^R', 'Read File'), hint('^W', 'Where is'), hint('^Y', 'Prev Pg'), hint('^V', 'Next Pg'), hint('^K', 'Cut Text'), hint('^U', 'UnCut Text'), hint('^C', 'Cur Pos'), hint('^T', 'To Spell')];

/** Tabs take the place they take in a terminal. */
export const flat = (text: string): string => {
  if (!text.includes('\t')) return text;
  let out = '';
  for (const c of text) out += c === '\t' ? ' '.repeat(8 - (out.length % 8)) : c;
  return out;
};
const spot = (line: string, col: number) => flat(line.slice(0, col)).length;
const pad = (text: string, cols: number) => (text.length >= cols ? text.slice(0, cols) : text.padEnd(cols));
/** nano leaves the odd column on the right. */
const centred = (text: string, cols: number) => ' '.repeat(Math.max(0, Math.floor((cols - text.length) / 2))) + text;

export function screenOf(s: Session, cols: number, rows: number, top = 0): Screen {
  return s.kind === 'vim' ? vimScreen(s, cols, rows, top) : s.kind === 'edit' ? editScreen(s, cols, rows, top) : nanoScreen(s, cols, rows, top);
}

const keepIn = (top: number, row: number, height: number) => Math.max(0, row < top ? row : row >= top + height ? row - height + 1 : top);

function nanoScreen(s: Session, cols: number, height: number, before: number): Screen {
  const pico = s.kind === 'pico';
  const changed = s.dirty;
  const out: Row[] = [{ text: pico ? picoTitle(s, cols, changed) : nanoTitle(s, cols, changed), style: 'bar' }];
  if (pico) out.push({ text: '', style: 'text' });
  const room = Math.max(1, height - out.length - 1);
  const first = keepIn(before, s.row, room);
  const gutter = s.numbers ? String(s.lines.length).length + 2 : 0;
  const wide = cols - gutter;
  let x = 0;
  for (let i = 0; i < room; i++) {
    const line = s.lines[first + i];
    if (line === undefined) { out.push({ text: '', style: 'text' }); continue; }
    const shown = flat(line);
    let from = 0;
    if (first + i === s.row) {
      const at = spot(line, s.col);
      if (at >= wide - 1) from = at - Math.floor(wide / 2);
      x = at - from + gutter;
    }
    const cut = shown.slice(from, from + wide);
    const text = (from ? `<${cut.slice(1)}` : cut).replace(/[\s\S]$/, (c) => (shown.length > from + wide ? '>' : c));
    out.push({ text: (gutter ? `${String(first + i + 1).padStart(gutter - 1)} ` : '') + text, style: 'text', ...(gutter ? { gutter } : {}) });
  }
  const { prompt } = s;
  if (!prompt) {
    out.push({ text: s.message ? centred(s.message, cols) : '', style: 'message' });
    return { rows: out, cursor: { row: s.row - first + (pico ? 2 : 1), col: x }, top: first, hints: pico ? PICO : NANO };
  }
  const asked = YES_NO.has(prompt.id);
  const text = prompt.label + (asked ? '' : prompt.value);
  out.push({ text: pad(text, cols), style: 'bar' });
  const yes = [hint('y', 'Yes', 'Y'), hint('n', 'No', 'N'), ...(prompt.id === 'replace-one' ? [hint('a', 'All', 'A')] : []), hint('^C', 'Cancel')];
  return { rows: out, cursor: { row: out.length - 1, col: Math.min(cols - 1, text.length) }, top: first, hints: asked ? yes : [hint('CR', 'OK', 'Enter'), hint('^C', 'Cancel')] };
}

function nanoTitle(s: Session, cols: number, changed: boolean): string {
  const name = (s.name || 'New Buffer') + (changed ? ' *' : '');
  const start = '  GNU nano 7.2';
  // Centred without its star, a little to the right as on the real screen.
  const at = Math.max(start.length + 1, Math.ceil((cols + 4 - (s.name || 'New Buffer').length) / 2));
  return pad(start.padEnd(at) + name, cols);
}

function picoTitle(s: Session, cols: number, changed: boolean): string {
  const start = '  UW PICO 5.09';
  const name = s.name ? `File: ${s.name}` : 'New Buffer';
  const end = changed ? 'Modified  ' : '';
  const at = Math.max(start.length + 2, Math.floor((cols + (changed ? 4 : 12) - name.length) / 2));
  const text = start.padEnd(at) + name;
  return pad(changed ? pad(text, Math.max(text.length + 1, cols - end.length)) + end : text, cols);
}

const GREETING = ['VIM - Vi IMproved', '', 'version 9.1.16', 'by Bram Moolenaar et al.', 'Vim is open source and freely distributable', '', 'type  :q<Enter>               to exit         ', 'type  :help<Enter>  or  <F1>  for on-line help'];
const MODES: Record<string, string> = { insert: '-- INSERT --', replace: '-- REPLACE --', visual: '-- VISUAL --', 'visual-line': '-- VISUAL LINE --' };
/** The end of the last line where vim writes the place of the cursor. */
const RULER = 18;

function vimScreen(s: Session, cols: number, height: number, before: number): Screen {
  const room = Math.max(1, height - 1);
  const gutter = s.numbers ? Math.max(4, String(s.lines.length).length + 1) : 0;
  const wide = Math.max(1, cols - gutter);
  const tall = (row: number) => Math.max(1, Math.ceil(flat(s.lines[row]).length / wide));
  // Long lines go on below: count what they take between the top and the cursor.
  let first = Math.min(before, s.row);
  for (let used = 0, row = s.row; row >= first; row--) { used += tall(row); if (used > room) { first = Math.min(s.row, row + 1); break; } }
  const out: Row[] = [];
  let cursor = { row: 0, col: 0 };
  let row = first;
  for (; row < s.lines.length && out.length < room; row++) {
    const text = flat(s.lines[row]);
    if (out.length && out.length + tall(row) > room) { while (out.length < room) out.push({ text: '@', style: 'faint' }); break; }
    if (row === s.row) {
      const at = spot(s.lines[row], s.col);
      cursor = { row: out.length + Math.floor(at / wide), col: gutter + (at % wide) };
    }
    const marked = selected(s, row);
    for (let i = 0; i < tall(row) && out.length < room; i++) {
      const from = marked ? Math.max(0, marked[0] - i * wide) : 0;
      const to = marked ? Math.min(wide, marked[1] - i * wide) : 0;
      out.push({
        text: (gutter ? (i ? ' '.repeat(gutter) : `${String(row + 1).padStart(gutter - 1)} `) : '') + text.slice(i * wide, (i + 1) * wide), style: 'text',
        ...(gutter ? { gutter } : {}), ...(to > from ? { marked: [gutter + from, gutter + to] as [number, number] } : {}),
      });
    }
  }
  const all = first === 0 && row >= s.lines.length;
  while (out.length < room) out.push({ text: '~', style: 'faint' });
  if (s.vim.greeting && room > GREETING.length + 2) GREETING.forEach((text, i) => { out[2 + i] = { text: `~${centred(text, cols).slice(1)}`, style: 'faint' }; });
  if (s.prompt) {
    const text = s.prompt.label + s.prompt.value;
    out.push({ text, style: 'message' });
    return { rows: out, cursor: { row: out.length - 1, col: Math.min(cols - 1, text.length) }, top: first, hints: [] };
  }
  const place = placeOf(s);
  const share = all ? 'All' : first === 0 ? 'Top' : row >= s.lines.length ? 'Bot' : `${Math.floor((100 * first) / Math.max(1, s.lines.length - room))}%`;
  const message = s.message || MODES[s.vim.mode] || '';
  const visual = s.vim.mode === 'visual' || s.vim.mode === 'visual-line';
  const typed = visual ? String(s.vim.mode === 'visual-line' || s.vim.anchor.row !== s.row ? Math.abs(s.vim.anchor.row - s.row) + 1 : Math.abs(s.vim.anchor.col - s.col) + 1) : s.vim.keys.length && s.vim.mode === 'normal' ? s.vim.pending : '';
  out.push({ text: bottom(message, typed, `${place.padEnd(14)}${share}`, cols), style: 'message' });
  return { rows: out, cursor, top: first, hints: [] };
}

/** `3,1`; `1,2-9` after a tab: the byte, then the column on screen. */
function placeOf(s: Session): string {
  const line = s.lines[s.row];
  const empty = s.lines.length === 1 && line === '';
  const row = empty ? 0 : s.row + 1;
  if (line === '') return `${row},${s.vim.mode === 'insert' ? '1' : '0-1'}`;
  const byte = new TextEncoder().encode(line.slice(0, s.col)).length + 1;
  const col = spot(line, s.vim.mode === 'normal' && line[s.col] === '\t' ? s.col + 1 : s.col) + (s.vim.mode === 'normal' && line[s.col] === '\t' ? 0 : 1);
  return `${row},${byte === col ? byte : `${byte}-${col}`}`;
}

function bottom(message: string, typed: string, place: string, cols: number): string {
  const free = cols - RULER - 11;
  // On a phone the message takes the whole line: cutting it would hide what it says.
  if (cols < 70 && message.length > cols - RULER - 1) return message;
  if (cols < 70) return pad(message, cols - RULER) + place;
  const said = message.length > free ? `${message.slice(0, Math.floor((free - 3) / 2))}...${message.slice(message.length - Math.ceil((free - 3) / 2))}` : message;
  return pad(pad(said, free + 1) + typed, cols - RULER) + place;
}

function selected(s: Session, row: number): [number, number] | null {
  const { mode, anchor } = s.vim;
  if (mode !== 'visual' && mode !== 'visual-line') return null;
  const [a, b] = anchor.row < s.row || (anchor.row === s.row && anchor.col <= s.col) ? [anchor, s] : [s, anchor];
  if (row < a.row || row > b.row) return null;
  const line = s.lines[row];
  if (mode === 'visual-line') return [0, Math.max(1, flat(line).length)];
  return [row === a.row ? spot(line, a.col) : 0, row === b.row ? spot(line, b.col + 1) : Math.max(1, flat(line).length)];
}

function editScreen(s: Session, cols: number, height: number, before: number): Screen {
  const { prompt } = s;
  const field = prompt && ['find', 'goto', 'save-as', 'save-exit'].includes(prompt.id) ? prompt : null;
  const room = Math.max(1, height - 2 - (field ? 1 : 0));
  const first = keepIn(before, s.row, room);
  const gutter = String(s.lines.length).length + 3;
  const wide = Math.max(1, cols - gutter);
  const at = spot(s.lines[s.row], s.col);
  const left = at >= wide ? at - wide + 1 : 0;
  const out: Row[] = [{ text: pad(' File  Edit  View  Help', cols), style: 'bar' }];
  for (let i = 0; i < room; i++) {
    const line = s.lines[first + i];
    out.push(line === undefined
      ? { text: `${' '.repeat(gutter - 2)}│ `, style: 'text', gutter }
      : { text: `${String(first + i + 1).padStart(gutter - 3)} │ ${flat(line).slice(left, left + wide)}`, style: 'text', gutter });
  }
  if (field) out.push({ text: pad(`${field.label} ${field.value}`, cols), style: 'bar' });
  const name = s.name.split(/[\\/]/).pop() || 'Untitled-1.txt';
  const state = ` ${cols < 60 ? '' : '[Plain Text]  [CRLF]  [UTF-8]  [Spaces:4]  '}${s.row + 1}:${s.col + 1}${s.dirty ? '  *' : ''}`;
  out.push({ text: s.message ? pad(s.message, cols) : pad(state.padEnd(Math.max(state.length + 1, cols - name.length - 3)) + `[${name}]`, cols), style: 'bar' });
  if (prompt && !field) over(out, prompt.id === 'menu' ? menuBox(s) : dialogBox(s, cols, height));
  const inText = { row: s.row - first + 1, col: gutter + at - left };
  const hints = prompt?.id === 'unsaved' ? [hint('s', 'Save', 'S'), hint('n', "Don't Save", 'N'), hint('Esc', 'Cancel')]
    : prompt ? [hint('CR', 'OK', 'Enter'), hint('Esc', 'Cancel')]
      : [hint('^S', 'Save', 'Ctrl+S'), hint('^Q', 'Exit', 'Ctrl+Q'), hint('^Z', 'Undo', 'Ctrl+Z'), hint('^F', 'Find', 'Ctrl+F')];
  return { rows: out, cursor: field ? { row: out.length - 2, col: Math.min(cols - 1, field.label.length + 1 + field.value.length) } : prompt ? null : inText, top: first, hints };
}

interface Box { row: number; col: number; lines: Array<{ text: string; style: RowStyle }> }

function menuBox(s: Session): Box {
  const names = Object.keys(MENUS);
  const { label, value } = s.prompt!;
  const { items } = MENUS[label];
  const wide = Math.max(...items.map((i) => i.label.length + i.keys.length + 3));
  return {
    row: 1, col: names.indexOf(label) * 6,
    lines: items.map((i, n) => ({ text: ` ${i.label.padEnd(wide - i.keys.length)}${i.keys} `, style: n === Number(value) ? 'choice' : 'bar' })),
  };
}

function dialogBox(s: Session, cols: number, height: number): Box {
  const buttons = CHOICES.map((c, i) => (i === Number(s.prompt!.value) ? `>${c}<` : `[${c}]`)).join('  ');
  const words = 'Do you want to save the changes you made?';
  const wide = Math.min(cols, words.length + 6);
  const title = ` ${s.prompt!.label} `;
  const inside = (text: string) => `│${pad(centred(text, wide - 2), wide - 2)}│`;
  const texts = [`┌${title.padEnd(wide - 2, '─')}┐`, inside(''), inside(words), inside(''), inside(buttons), inside(''), `└${'─'.repeat(wide - 2)}┘`];
  return { row: Math.max(1, Math.floor((height - texts.length) / 2)), col: Math.floor((cols - wide) / 2), lines: texts.map((text) => ({ text, style: 'choice' })) };
}

/** Draws a box over the rows: the row keeps its text around it. */
function over(rows: Row[], box: Box): void {
  box.lines.forEach(({ text, style }, i) => {
    const at = box.row + i;
    if (!rows[at]) return;
    const under = rows[at].text.padEnd(box.col + text.length);
    rows[at] = { text: under.slice(0, box.col) + text + under.slice(box.col + text.length), style: 'text', marked: [box.col, box.col + text.length], ...(style === 'bar' ? { gutter: 0 } : {}) };
  });
}

