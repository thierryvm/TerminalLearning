/** The `:` line of vim: saving, leaving, replacing, options. Messages read on vim 9.1 (Ubuntu 24.04). */
import { grepPattern } from '../commands/grepPattern';
import { affordsPattern } from '../commands/patternWork';
import { change, moveTo, redo, textOf, undo, written } from './buffer';
import type { Session } from './types';
import { firstWord } from './vimMotions';

export const tell = (s: Session, message: string): Session => ({ ...s, message, age: 0 });
const leave = (s: Session): Session => ({ ...s, done: true, prompt: null });
const bytes = (text: string) => (text === '' ? 0 : new TextEncoder().encode(text).length + 1);
export const sizes = (text: string) => `${text === '' ? 0 : text.split('\n').length}L, ${bytes(text)}B`;

const UNSAVED = 'E37: No write since last change (add ! to override)';

export function pattern(source: string, ignoreCase = false): RegExp | null {
  // vim's own classes, in the words of grep.
  const words = source.replace(/\\([\s\S])/g, (all, c: string) => ({ d: '[0-9]', D: '[^0-9]', a: '[A-Za-z]', l: '[a-z]', u: '[A-Z]', x: '[0-9A-Fa-f]' } as Record<string, string>)[c] ?? all);
  const compiled = grepPattern([words], { dialect: 'basic', ignoreCase });
  if (!compiled.ok) return null;
  try { return new RegExp(compiled.source, compiled.flags.includes('g') ? compiled.flags : `${compiled.flags}g`); } catch { return null; }
}

/** `/word`, `n`, `N`. */
export function lookFor(s: Session, word: string, backwards: boolean, shown: string): Session {
  const re = pattern(word);
  const next = { ...s, search: word };
  if (!re) return tell(next, `E486: Pattern not found: ${word}`);
  const places: Array<[number, number]> = [];
  for (let row = 0; row < s.lines.length; row++) {
    if (!affordsPattern(re.source, s.lines[row].length)) return tell(next, `E486: Pattern not found: ${word}`);
    for (const m of s.lines[row].matchAll(re)) { places.push([row, m.index]); if (places.length > 5000) break; }
  }
  if (!places.length) return tell(next, `E486: Pattern not found: ${word}`);
  const after = ([r, c]: [number, number]) => r > s.row || (r === s.row && c > s.col);
  const before = ([r, c]: [number, number]) => r < s.row || (r === s.row && c < s.col);
  const found = backwards ? places.filter(before).pop() : places.find(after);
  const [row, col] = found ?? (backwards ? places[places.length - 1] : places[0]);
  return tell(moveTo(next, row, col), found ? shown : backwards ? 'search hit TOP, continuing at BOTTOM' : 'search hit BOTTOM, continuing at TOP');
}

export function save(s: Session, name: string, force: boolean, leaving: boolean): Session {
  const target = name || s.name;
  if (!target) return tell(s, 'E32: No file name');
  const own = target === s.name;
  if (own && !s.file.writable && !force && s.file.status === 'file') return tell(s, "E45: 'readonly' option is set (add ! to override)");
  const there = s.host.open(s.state, target);
  if (!own && there.status === 'file' && !force) return tell(s, 'E13: File exists (add ! to override)');
  if (there.status === 'folder') return tell(s, `"${target}" E17: is a directory`);
  const text = textOf(s);
  const result = s.host.save(s.state, target, text, force);
  if ('why' in result) return tell(s, `"${target}" E212: Can't open file for writing`);
  const kept = own || !s.name ? { ...written(s), name: target, file: { ...s.file, status: 'file' as const } } : s;
  const next = { ...kept, state: result.state };
  return leaving ? leave(next) : tell(next, `"${target}"${there.status === 'new' ? ' [New]' : ''} ${sizes(text)} written`);
}

/** `1,3`, `%`, `.,$`: the lines an order works on, and what follows. */
function range(s: Session, text: string): { from: number; to: number; given: boolean; rest: string } | null {
  if (text.startsWith('%')) return { from: 0, to: s.lines.length - 1, given: true, rest: text.slice(1).trimStart() };
  const m = /^(\d+|[.$])?(?:\s*([+-])(\d+))?(\s*,\s*(\d+|[.$])?(?:\s*([+-])(\d+))?)?/.exec(text)!;
  if (!m[0].trim()) return { from: s.row, to: s.row, given: false, rest: text };
  const at = (where: string | undefined, sign: string | undefined, by: string | undefined) =>
    (where === undefined || where === '.' ? s.row : where === '$' ? s.lines.length - 1 : Number(where) - 1) + (by ? (sign === '-' ? -1 : 1) * Number(by) : 0);
  const from = at(m[1], m[2], m[3]);
  const to = m[4] ? at(m[5], m[6], m[7]) : from;
  return { from: Math.min(from, to), to: Math.max(from, to), given: true, rest: text.slice(m[0].length).trimStart() };
}

/** `:%s/a/b/|wq`: one order after the other, until one of them fails. */
export function runEx(s: Session, line: string): Session {
  let now = s;
  for (const order of line.split(/(?<!\\)\|/)) {
    now = runOrder(now, order.replace(/\\\|/g, '|'));
    if (now.done || /^E\d+:/.test(now.message)) break;
  }
  return now;
}

/** An order typed in the help window: `:q` closes it, `:qa` leaves vim, `:help dd` looks for another word. */
function fromHelp(s: Session, typed: string): Session {
  if (/^(?:q|quit|clo|close|x|xit|exit|wq|hide|bd|bdelete)!?$/.test(typed)) return tell({ ...s, help: null }, '');
  return /^(?:h|help|qa|qall|quitall|wqa|wqall|xa|xall)(?![a-z])/.test(typed) ? runOrder({ ...s, help: null }, typed) : s;
}

function runOrder(s: Session, line: string): Session {
  const typed = line.trim();
  if (!typed) return tell(s, '');
  if (s.help !== null) return fromHelp(s, typed);
  const area = range(s, typed)!;
  if (area.given && !area.rest) {
    const row = Math.max(0, Math.min(area.to, s.lines.length - 1));
    return tell(moveTo(s, row, firstWord(s.lines[row])), `:${line}`);
  }
  if (area.given && (area.to >= s.lines.length || area.from < 0)) return tell(s, 'E16: Invalid range');
  if (/^s[^\w\s"|]/.test(area.rest)) return substitute(s, area.from, area.to, area.rest, line);
  const m = /^([a-zA-Z]+)(!?)\s*(.*)$/.exec(area.rest);
  const unknown = tell(s, `E492: Not an editor command: ${typed}`);
  if (!m) return unknown;
  const [, name, bang, arg] = m;
  const force = bang === '!';
  switch (name) {
    case 'w': case 'write': return area.given && !(area.from === 0 && area.to === s.lines.length - 1) ? tell(s, 'E140: Use ! to write partial buffer') : save(s, arg, force, false);
    case 'wq': return save(s, arg, force, true);
    case 'wqa': case 'wqall': case 'xa': case 'xall': return save(s, '', force, true);
    case 'x': case 'xit': case 'exi': case 'exit': return s.dirty || s.file.status === 'new' && textOf(s) !== '' ? save(s, arg, force, true) : leave(s);
    case 'up': case 'update': return s.dirty || s.file.status === 'new' ? save(s, arg, force, false) : tell(s, `:${line}`);
    case 'wa': case 'wall': return save(s, '', force, false);
    case 'q': case 'quit': case 'qa': case 'qall': case 'quita': case 'quitall': case 'clo': case 'close':
      return s.dirty && !force ? tell(s, UNSAVED) : leave(s);
    case 'cq': case 'cquit': return { ...leave(s), status: 1 };
    case 'e': case 'edit':
      if (arg) return unplayed(s);
      return force ? tell({ ...change(s, s.saved === '' ? [''] : s.saved.split('\n'), s.row, 0), dirty: false }, `"${s.name}" ${sizes(s.saved)}`) : s.dirty ? tell(s, UNSAVED) : tell(s, `"${s.name}" ${sizes(s.saved)}`);
    case 'd': case 'de': case 'del': case 'delete': {
      const gone = s.lines.slice(area.from, area.to + 1);
      const next = change({ ...s, clip: { lines: gone, whole: true } }, s.lines.filter((_, i) => i < area.from || i > area.to), area.from, 0);
      return tell(next, gone.length > 2 ? `${gone.length} fewer lines` : '');
    }
    case 'u': case 'undo': return stepBack(s);
    case 'red': case 'redo': return stepForward(s);
    case 'se': case 'set': return setOption(s, arg, line);
    case 'noh': case 'nohlsearch': case 'syntax': case 'syn': return tell(s, `:${line}`);
    case 'h': case 'help': return { ...s, message: '', help: arg };
    case 'r': case 'read': case 'sp': case 'split': case 'vs': case 'vsplit': case 'g': case 'global': case 'sort': case 'tabnew': case 'terminal': case 'term': case 'm': case 'move': case 't': case 'copy': case 'norm': case 'normal':
      return unplayed(s);
    default: return unknown;
  }
}

const unplayed = (s: Session): Session => tell(s, "Cette commande de vim n'est pas simulée ici");

function setOption(s: Session, arg: string, line: string): Session {
  if (/^(?:nu|number)$/.test(arg)) return tell({ ...s, numbers: true }, `:${line}`);
  if (/^(?:nonu|nonumber)$/.test(arg)) return tell({ ...s, numbers: false }, `:${line}`);
  if (/^(?:nu|number|invnu|invnumber)!?$/.test(arg)) return tell({ ...s, numbers: !s.numbers }, `:${line}`);
  if (/^(?:(?:no)?(?:hls|hlsearch|ic|ignorecase|is|incsearch|wrap|paste|et|expandtab|ai|autoindent|rnu|relativenumber|list|ruler|ru)|(?:ts|tabstop|sw|shiftwidth|mouse|encoding)=\S*)$/.test(arg)) return tell(s, `:${line}`);
  return tell(s, arg ? `E518: Unknown option: ${arg}` : `:${line}`);
}

function substitute(s: Session, from: number, to: number, order: string, line: string): Session {
  const parts = splitOrder(order.slice(1));
  const word = parts[0] || s.search;
  const flags = parts[2] ?? '';
  if (/[^gieIn&]/.test(flags.trim())) return tell(s, `E488: Trailing characters: ${flags.trim()}`);
  const re = pattern(word, flags.includes('i'));
  const missing = tell({ ...s, search: word }, `E486: Pattern not found: ${word}`);
  if (!re) return missing;
  let done = 0;
  let touched = 0;
  let lastRow = -1;
  const out: string[] = [];
  for (let row = 0; row < s.lines.length; row++) {
    const text = s.lines[row];
    if (row < from || row > to) { out.push(text); continue; }
    if (!affordsPattern(re.source, text.length)) return missing;
    let n = 0;
    re.lastIndex = 0;
    const put = text.replace(re, (...m: unknown[]) => {
      if (n > 0 && !flags.includes('g')) return m[0] as string;
      n++;
      return replacement(parts[1] ?? '', m.map((x) => (typeof x === 'string' ? x : '')));
    });
    out.push(...put.split('\r'));
    if (n) { done += n; touched++; lastRow = out.length - 1; }
  }
  if (!done) return missing;
  if (flags.includes('n')) return tell(s, `${done} match${done === 1 ? '' : 'es'} on ${touched} line${touched === 1 ? '' : 's'}`);
  const next = change({ ...s, search: word }, out, lastRow, 0);
  return tell({ ...next, col: firstWord(out[next.row]) }, done > 2 ? `${done} substitutions on ${touched} line${touched === 1 ? '' : 's'}` : `:${line}`);
}

function splitOrder(text: string): string[] {
  const by = text[0];
  const parts = [''];
  for (let i = 1; i < text.length; i++) {
    if (text[i] === '\\' && text[i + 1] === by) { parts[parts.length - 1] += by; i++; }
    else if (text[i] === '\\' && i + 1 < text.length) { parts[parts.length - 1] += text[i] + text[i + 1]; i++; }
    else if (text[i] === by && parts.length < 3) parts.push('');
    else parts[parts.length - 1] += text[i];
  }
  return parts;
}

const replacement = (text: string, groups: string[]): string =>
  text.replace(/\\([\s\S])|&/g, (_, c: string | undefined) => (c === undefined ? groups[0] : /\d/.test(c) ? groups[Number(c)] ?? '' : c === 'r' ? '\r' : c === 't' ? '\t' : c === 'n' ? '\0' : c));

const undoWords = (from: Session, to: Session) => {
  const d = to.lines.length - from.lines.length;
  if (d === 0) { const n = to.lines.filter((l, i) => l !== from.lines[i]).length; return `${n} change${n === 1 ? '' : 's'}`; }
  return d === 1 ? '1 more line' : d > 1 ? `${d} more lines` : d === -1 ? '1 line less' : `${-d} fewer lines`;
};

export function stepBack(s: Session, times = 1): Session {
  let prev = undo(s);
  if (!prev) return tell(s, 'Already at oldest change');
  for (let i = 1; i < times; i++) prev = undo(prev) ?? prev;
  return tell(prev, `${undoWords(s, prev)}; before #${prev.past.length + 1}  0 seconds ago`);
}
export function stepForward(s: Session): Session {
  const next = redo(s);
  return next ? tell(next, `${undoWords(s, next)}; after #${next.past.length}  0 seconds ago`) : tell(s, 'Already at newest change');
}
