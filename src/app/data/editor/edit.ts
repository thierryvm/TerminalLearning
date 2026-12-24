/**
 * Microsoft Edit, the editor of the terminal on Windows 11: usual shortcuts,
 * menus, a dialog before losing anything. Words and layout from its source
 * code (github.com/microsoft/edit, read on 23 December 2026), not from a screen.
 */
import { arrow, backspace, change, deleteChar, findText, insert, lineCount, moveTo, newline, redo, textOf, undo, written } from './buffer';
import { isText } from './keys';
import type { Prompt, Session } from './types';

export interface MenuItem { letter: string; label: string; keys: string; does: string }
export const MENUS: Record<string, { label: string; items: MenuItem[] }> = {
  'M-F': { label: 'File', items: [{ letter: 's', label: 'Save', keys: 'Ctrl+S', does: '^S' }, { letter: 'x', label: 'Exit', keys: 'Ctrl+Q', does: '^Q' }] },
  'M-E': { label: 'Edit', items: [{ letter: 'u', label: 'Undo', keys: 'Ctrl+Z', does: '^Z' }, { letter: 'r', label: 'Redo', keys: 'Ctrl+Y', does: '^Y' }, { letter: 'f', label: 'Find', keys: 'Ctrl+F', does: '^F' }] },
  'M-V': { label: 'View', items: [{ letter: 'g', label: 'Go to Line:Column…', keys: 'Ctrl+G', does: '^G' }] },
};
export const CHOICES = ['Save', "Don't Save", 'Cancel'];

const closed = (s: Session): Session => ({ ...s, prompt: null });
const leave = (s: Session): Session => ({ ...closed(s), done: true });

export function openEdit(s: Session): Session {
  if (s.file.status === 'folder' || s.file.status === 'refused') return { ...s, name: '', message: `Error: ${s.name}: Access is denied.` };
  return s;
}

export function pressEdit(before: Session, key: string): Session {
  const s = { ...before, message: '' };
  if (s.prompt) return inPrompt(s, key, s.prompt);
  if (isText(key)) return insert(s, key);
  if (MENUS[key]) return { ...s, prompt: { id: 'menu', label: key, value: '0' } };
  switch (key) {
    case 'CR': return newline(s);
    case 'Tab': return insert(s, ' '.repeat(4 - (s.col % 4)));
    case 'BS': return backspace(s);
    case 'Del': return deleteChar(s);
    case '^S': return s.name ? write(s, s.name, false) : { ...s, prompt: { id: 'save-as', label: 'File name:', value: '' } };
    case '^Q': case '^W': return s.dirty ? { ...s, prompt: { id: 'unsaved', label: 'Unsaved Changes', value: '0' } } : leave(s);
    case '^Z': return undo(s) ?? s;
    case '^Y': return redo(s) ?? s;
    case '^X': return { ...change(s, s.lines.length > 1 ? s.lines.filter((_, i) => i !== s.row) : [''], s.row, 0), clip: { lines: [s.lines[s.row]], whole: true } };
    case '^C': return { ...s, clip: { lines: [s.lines[s.row]], whole: true } };
    case '^V': return s.clip.lines.length ? change(s, [...s.lines.slice(0, s.row), ...s.clip.lines, ...s.lines.slice(s.row)], s.row + s.clip.lines.length, s.col) : s;
    case '^F': return { ...s, prompt: { id: 'find', label: 'Find:', value: s.search } };
    case '^G': return { ...s, prompt: { id: 'goto', label: 'Go to Line:Column…', value: '' } };
    case 'F3': return s.search ? find(s, s.search) : s;
  }
  return arrow(s, key) ?? s;
}

function write(s: Session, name: string, leaving: boolean): Session {
  const text = textOf(s);
  const result = s.host.save(s.state, name, text);
  if ('why' in result) return { ...closed(s), message: `Error: ${name}: ${result.why}` };
  const saved = { ...written(closed(s)), name, state: result.state, message: '' };
  return leaving ? leave(saved) : saved;
}

function find(s: Session, word: string): Session {
  const found = findText(s, word);
  return found ? { ...moveTo(s, found.row, found.col), search: word } : { ...s, search: word, message: `${word}: 0/${lineCount(textOf(s))}` };
}

function inPrompt(s: Session, key: string, prompt: Prompt): Session {
  if (key === 'Esc') return closed(s);
  if (prompt.id === 'unsaved') return choose(s, key, Number(prompt.value));
  if (prompt.id === 'menu') return inMenu(s, key, prompt);
  const put = (value: string): Session => ({ ...s, prompt: { ...prompt, value } });
  if (isText(key)) return put(prompt.value.length < 400 ? prompt.value + key : prompt.value);
  if (key === 'BS') return put(prompt.value.slice(0, -1));
  if (key !== 'CR') return s;
  if (prompt.id === 'find') return prompt.value ? { ...find(s, prompt.value), prompt } : closed(s);
  if (prompt.id === 'goto') {
    const m = /^(\d+)(?::(\d+))?$/.exec(prompt.value.trim());
    return m ? moveTo(closed(s), Number(m[1]) - 1, Number(m[2] ?? 1) - 1) : s;
  }
  return prompt.value.trim() ? write(s, prompt.value.trim(), prompt.id === 'save-exit') : s;
}

function choose(s: Session, key: string, at: number): Session {
  const move = (to: number): Session => ({ ...s, prompt: { ...s.prompt!, value: String((to + CHOICES.length) % CHOICES.length) } });
  if (key === 'Right' || key === 'Tab') return move(at + 1);
  if (key === 'Left') return move(at - 1);
  const letter = key.toLowerCase();
  const choice = letter === 's' ? 0 : letter === 'n' ? 1 : key === 'CR' || key === ' ' ? at : -1;
  if (choice === 0) return s.name ? write(s, s.name, true) : { ...s, prompt: { id: 'save-exit', label: 'File name:', value: '' } };
  return choice === 1 ? leave(s) : choice === 2 ? closed(s) : s;
}

function inMenu(s: Session, key: string, prompt: Prompt): Session {
  const names = Object.keys(MENUS);
  const { items } = MENUS[prompt.label];
  const at = Number(prompt.value);
  const go = (label: string, to: number): Session => ({ ...s, prompt: { ...prompt, label, value: String(to) } });
  if (MENUS[key]) return go(key, 0);
  if (key === 'Down') return go(prompt.label, (at + 1) % items.length);
  if (key === 'Up') return go(prompt.label, (at + items.length - 1) % items.length);
  if (key === 'Right' || key === 'Left') return go(names[(names.indexOf(prompt.label) + (key === 'Right' ? 1 : names.length - 1)) % names.length], 0);
  const item = key === 'CR' ? items[at] : items.find((i) => i.letter === key.toLowerCase() || i.does === key);
  return item ? pressEdit(closed(s), item.does) : s;
}
