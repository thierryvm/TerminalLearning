/**
 * nano 7.2, and the pico that macOS starts under the name `nano`. Every message
 * was read on the real programs (Ubuntu 24.04, 23 December 2026).
 */
import { arrow, backspace, change, deleteChar, findText, insert, lineCount, moveTo, newline, redo, textOf, undo, written } from './buffer';
import { isText } from './keys';
import type { Prompt, Session } from './types';

/** Said in the learner's language: see i18n/terminal.ts. */
const NOT_PLAYED = "[ Ce raccourci n'est pas simulé ici ]";

const say = (s: Session, text: string): Session => ({ ...s, message: text && `[ ${text} ]`, age: 0 });
const ask = (s: Session, id: string, label: string, value = ''): Session => ({ ...s, message: '', prompt: { id, label, value } });
const answered = (s: Session): Session => ({ ...s, prompt: null });
const close = (s: Session): Session => ({ ...s, prompt: null, done: true });

const isPico = (s: Session) => s.kind === 'pico';
export const YES_NO = new Set(['exit', 'exists', 'rename', 'replace-one']);

export function openNano(s: Session): Session {
  const { status, text, writable, fullPath } = s.file;
  if (!s.name) return say(s, isPico(s) ? '' : 'Welcome to nano.  For basic help, type Ctrl+G.');
  if (status === 'folder') return say({ ...s, name: '' }, isPico(s) ? `File "${s.name}" is a directory` : `"${s.name}" is a directory`);
  if (status === 'refused') return say({ ...s, name: isPico(s) ? s.name : '' }, `Error reading ${s.name}: Permission denied`);
  if (status === 'no-folder') return say(s, isPico(s) ? 'New file' : `Directory '${s.name.replace(/\/[^/]*$/, '') || '/'}' does not exist`);
  if (status === 'new') return say(s, isPico(s) ? 'New file' : 'New File');
  if (!writable && !isPico(s)) return say({ ...s, name: fullPath }, `File '${fullPath}' is unwritable`);
  return isPico(s) ? s : say(s, `Read ${count(lineCount(text))}`);
}

const count = (n: number) => `${n} line${n === 1 ? '' : 's'}`;

export function pressNano(before: Session, key: string): Session {
  if (before.help !== null) return key === '^X' || key === 'F2' ? { ...before, help: null } : before;
  const s: Session = { ...before, age: before.age + 1, message: before.age >= 20 ? '' : before.message };
  if (s.prompt) return YES_NO.has(s.prompt.id) ? answer(s, key, s.prompt) : typePrompt(s, key, s.prompt);
  if (isText(key)) return insert(s, key);
  switch (key) {
    case 'CR': return newline(s);
    case 'Tab': return insert(s, '\t');
    case 'BS': case '^H': return backspace(s);
    case 'Del': case '^D': return deleteChar(s);
    case '^A': return moveTo(s, s.row, 0);
    case '^E': return moveTo(s, s.row, Infinity);
    case '^P': return arrow(s, 'Up')!;
    case '^N': return arrow(s, 'Down')!;
    case '^B': return arrow(s, 'Left')!;
    case '^F': return arrow(s, 'Right')!;
    case '^Y': return arrow(s, 'PgUp')!;
    case '^V': return arrow(s, 'PgDn')!;
    case '^K': return cut(s);
    case '^U': return paste(s);
    case '^O': case 'F3': return ask(s, 'write', fileLabel(s), s.name);
    case '^S': return isPico(s) ? unknown(s, key) : s.name ? write(s, s.name) : ask(s, 'write', fileLabel(s));
    case '^X': case 'F2': return s.dirty ? ask(s, 'exit', isPico(s) ? 'Save modified buffer (ANSWERING "No" WILL DESTROY CHANGES) ? ' : 'Save modified buffer? ') : close(s);
    case '^W': case 'F6': return ask(s, 'search', searchLabel(s, 'Search'));
    case '^C': return position(s);
    case '^L': return s;
    case '^G': case 'F1': return { ...s, help: '' };
  }
  if (isPico(s)) return arrow(s, key) ?? unknown(s, key);
  switch (key) {
    case '^\\': case 'M-R': return ask(s, 'replace', searchLabel(s, 'Search (to replace)'));
    case '^_': case '^/': case 'M-G': return ask(s, 'goto', 'Enter line number, column number: ');
    case 'M-W': return s.search ? search(s, s.search) : say(s, 'No current search pattern');
    case 'M-U': case '^Z': return back(s);
    case 'M-E': { const next = redo(s); return next ? say(next, 'Redid change') : say(s, 'Nothing to redo'); }
    case 'M-6': return say({ ...moveTo(s, s.row + 1, s.col), clip: { lines: [s.lines[s.row]], whole: true } }, 'Copied 1 line');
    case 'M-N': case 'M-#': return say({ ...s, numbers: !s.numbers }, `Line numbering ${s.numbers ? 'disabled' : 'enabled'}`);
    case 'M-\\': return moveTo(s, 0, 0);
    case 'M-/': return moveTo(s, s.lines.length - 1, 0);
  }
  return arrow(s, key) ?? unknown(s, key);
}

function unknown(s: Session, key: string): Session {
  if (/^\^[RTJ]$/.test(key)) return { ...s, message: NOT_PLAYED, age: 0 };
  if (key === 'Esc') return s;
  return say(s, isPico(s) ? `Unknown Command: ${key}` : `Unbound key: ${key}`);
}

const fileLabel = (s: Session) => (isPico(s) ? 'File Name to write : ' : 'File Name to Write: ');
const searchLabel = (s: Session, label: string) => (s.search ? `${label} [${s.search}]: ` : `${label}: `);

function cut(s: Session): Session {
  const last = s.row === s.lines.length - 1;
  if (last && s.lines[s.row] === '') return isPico(s) ? s : say(s, 'Nothing was cut');
  const lines = s.lines.filter((_, i) => i !== s.row);
  if (last) lines.push('');
  // Cuts that follow one another are pasted back together.
  const clip = { lines: s.run === 'cut' ? [...s.clip.lines, s.lines[s.row]] : [s.lines[s.row]], whole: true };
  return { ...change({ ...s, run: '' }, lines, s.row, 0), clip, message: '', run: 'cut' };
}

function paste(s: Session): Session {
  if (!s.clip.lines.length) return isPico(s) ? s : say(s, 'Cutbuffer is empty');
  const { lines } = s.clip;
  const here = s.lines[s.row];
  const put = s.col === 0 ? [...lines, here] : [here.slice(0, s.col) + lines[0], ...lines.slice(1), here.slice(s.col)];
  return { ...change(s, [...s.lines.slice(0, s.row), ...put, ...s.lines.slice(s.row + 1)], s.row + lines.length, 0), message: '' };
}

const UNDONE: Record<string, string> = { type: 'addition', erase: 'deletion', delete: 'deletion' };
function back(s: Session): Session {
  const before = undo(s);
  if (!before) return say(s, 'Nothing to undo');
  const fewer = before.lines.length - s.lines.length;
  return say(before, `Undid ${UNDONE[s.run] ?? (fewer > 0 ? 'cut' : fewer < 0 ? 'line break' : 'addition')}`);
}

function position(s: Session): Session {
  const total = s.lines.join('\n').length;
  const at = s.lines.slice(0, s.row).reduce((n, l) => n + l.length + 1, 0) + s.col;
  const share = (n: number, of: number) => (of ? Math.floor((100 * n) / of) : 0);
  const rows = s.lines.length;
  if (isPico(s)) return say(s, `line ${s.row + 1} of ${rows} (${share(s.row + 1, rows)}%), character ${at} of ${total} (${share(at, total)}%)`);
  const wide = s.lines[s.row].length + 1;
  const pad = (n: number, size: number) => String(n).padStart(size);
  return say(s, `line ${pad(s.row + 1, Math.max(2, String(rows).length))}/${rows} (${pad(share(s.row + 1, rows), 2)}%), col ${pad(s.col + 1, 2)}/${pad(wide, 2)} (${pad(share(s.col + 1, wide), 3)}%), char ${pad(at, String(total).length)}/${total} (${pad(share(at, total), 2)}%)`);
}

function search(s: Session, needle: string): Session {
  const found = findText(s, needle);
  const next = { ...s, search: needle };
  if (!found) return say(next, `"${needle}" not found`);
  const moved = moveTo(next, found.row, found.col);
  if (found.row === s.row && found.col === s.col) return say(moved, 'This is the only occurrence');
  return found.wrapped ? say(moved, isPico(s) ? 'Search Wrapped' : 'Search Wrapped') : { ...moved, message: '' };
}

/** The text asked at the bottom: a file name, a word, a line number. */
function typePrompt(s: Session, key: string, prompt: Prompt): Session {
  const put = (value: string): Session => ({ ...s, prompt: { ...prompt, value } });
  if (isText(key)) return put(prompt.value.length < 400 ? prompt.value + key : prompt.value);
  if (key === 'BS' || key === '^H') return put(prompt.value.slice(0, -1));
  if (key === '^K' || key === '^U') return put('');
  if (key === '^C') return say(answered(s), isPico(s) && prompt.id === 'search' ? 'Search Cancelled' : 'Cancelled');
  if (key === '^T' && prompt.id === 'search' && !isPico(s)) return ask(answered(s), 'goto', 'Enter line number, column number: ');
  if (key === '^R' && prompt.id === 'search' && !isPico(s)) return ask(answered(s), 'replace', searchLabel(s, 'Search (to replace)'), prompt.value);
  if (key !== 'CR') return s;
  const { value } = prompt;
  const next = answered(s);
  switch (prompt.id) {
    case 'write': case 'write-exit': return value ? propose(next, value, prompt.id === 'write-exit') : say(next, 'Cancelled');
    case 'search': return value || s.search ? search(next, value || s.search) : say(next, 'Cancelled');
    case 'replace': return value || s.search ? ask({ ...next, search: value || s.search }, 'replace-with', 'Replace with: ') : say(next, 'Cancelled');
    case 'replace-with': return offer({ ...next, vim: { ...next.vim, pending: value, anchor: { row: s.row, col: s.col } } }, 0, -1);
    case 'goto': {
      const m = /^\s*(-?\d+)?\s*(?:[,.;]\s*(\d+))?\s*$/.exec(value);
      if (!m || (!m[1] && !m[2])) return say(next, 'Invalid line or column number');
      const row = m[1] === undefined ? s.row : Number(m[1]) < 0 ? s.lines.length + Number(m[1]) : Number(m[1]) - 1;
      return { ...moveTo(next, row, m[2] ? Number(m[2]) - 1 : 0), message: '' };
    }
  }
  return next;
}

/** Another name than the file's own: nano asks before writing there. */
function propose(s: Session, name: string, leaving: boolean): Session {
  if (name === s.name) return write(s, name, leaving);
  const id = (step: string) => ({ ...s, prompt: { id: step, label: '', value: `${leaving ? '1' : '0'}${name}` } });
  if (s.name && !isPico(s)) return { ...id('rename'), prompt: { ...id('rename').prompt, label: 'Save file under DIFFERENT NAME? ' } };
  if (s.host.open(s.state, name).status === 'file') return { ...id('exists'), prompt: { ...id('exists').prompt, label: `File "${name}" exists; OVERWRITE? ` } };
  return write(s, name, leaving);
}

function write(s: Session, name: string, leaving = false): Session {
  const text = textOf(s);
  const result = s.host.save(s.state, name, text);
  if ('why' in result) return say(answered(s), isPico(s) ? `Cannot open file for writing: ${result.why}` : `Error writing ${name}: ${result.why}`);
  const saved = { ...written(answered(s)), name, state: result.state };
  return leaving ? close(saved) : say(saved, `Wrote ${count(lineCount(text))}`);
}

function answer(s: Session, key: string, prompt: Prompt): Session {
  const letter = key.toLowerCase();
  if (key === '^C') return prompt.id === 'exit' ? say(answered(s), isPico(s) ? 'Exit cancelled' : 'Cancelled') : prompt.id === 'replace-one' ? finish(s, Number(prompt.value)) : ask(s, 'write', fileLabel(s), prompt.value.slice(1));
  const yes = letter === 'y' || (letter === 'o' && !isPico(s));
  if (prompt.id === 'replace-one') return replaceOne(s, yes ? 'y' : letter, Number(prompt.value));
  if (!yes && letter !== 'n') return s;
  if (prompt.id === 'exit') return yes ? ask(answered(s), 'write-exit', fileLabel(s), s.name) : close(s);
  const leaving = prompt.value[0] === '1';
  const name = prompt.value.slice(1);
  if (!yes) return ask(s, leaving ? 'write-exit' : 'write', fileLabel(s), name);
  if (prompt.id === 'rename' && s.host.open(s.state, name).status === 'file') return { ...s, prompt: { id: 'exists', label: `File "${name}" exists; OVERWRITE? `, value: prompt.value } };
  return write(s, name, leaving);
}

/**
 * Shows the next place to replace, `from` characters after the cursor. The new
 * text waits in `vim.pending`, the place to come back to in `vim.anchor`.
 */
function offer(s: Session, done: number, from: number): Session {
  const found = findText({ ...s, col: s.col + from }, s.search);
  // Going round the end is only for the first one: past the last line, it is over.
  if (!found || (found.wrapped && from !== -1)) return finish(s, done);
  return { ...moveTo(answered(s), found.row, found.col), message: '', prompt: { id: 'replace-one', label: 'Replace this instance?', value: String(done) } };
}

function replaceOne(s: Session, letter: string, done: number): Session {
  const put = s.vim.pending;
  if (letter === 'n') return offer(s, done, 0);
  if (letter === 'y') {
    const line = s.lines[s.row];
    const lines = s.lines.slice();
    lines[s.row] = line.slice(0, s.col) + put + line.slice(s.col + s.search.length);
    const next = change(s, lines, s.row, s.col);
    return offer(next, done + 1, put.length - 1);
  }
  if (letter !== 'a') return s;
  // All of them: every line, from the top.
  let n = done;
  const wanted = s.search.toLowerCase();
  const lines = s.lines.map((line) => {
    const low = line.toLowerCase();
    let out = '';
    let from = 0;
    for (let i = low.indexOf(wanted); i >= 0; i = low.indexOf(wanted, from)) { out += line.slice(from, i) + put; from = i + wanted.length; n++; }
    return out + line.slice(from);
  });
  return finish(change(s, lines, s.row, s.col), n);
}

function finish(s: Session, done: number): Session {
  const { row, col } = s.vim.anchor;
  return say(moveTo(answered(s), row, col), done ? `Replaced ${done} occurrence${done === 1 ? '' : 's'}` : `"${s.search}" not found`);
}
