/** The editors of the terminal: open one, press a key, play a whole session again. */
import type { TerminalState } from '../commands/types';
import { linesOf } from './buffer';
import { openEdit, pressEdit } from './edit';
import { openNano, pressNano } from './nano';
import type { EditorHost, EditorKind, OpenedFile, Session } from './types';
import { openVim, pressVim } from './vim';
import { runEx } from './vimEx';

export type { EditorKind, Session } from './types';

const NOTHING: OpenedFile = { status: 'new', text: '', writable: true, mine: true, fullPath: '' };

/** `orders`: what `vim -c` or `vim +` runs once the file is open. */
export interface OpenAt { name: string; row?: number; orders?: string[] }

export function openEditor(kind: EditorKind, { name, row = 0, orders = [] }: OpenAt, state: TerminalState, host: EditorHost): Session {
  const file = name ? host.open(state, name) : NOTHING;
  const lines = linesOf(kind, file.text);
  const session: Session = {
    kind, name, file, lines, row: Math.max(0, Math.min(row, lines.length - 1)), col: 0, saved: file.text, dirty: false, message: '', age: 0, past: [], future: [], run: '', prompt: null,
    clip: { lines: [], whole: true }, search: '', state, host, done: false, status: 0, numbers: false, help: null,
    vim: { mode: 'normal', pending: '', anchor: { row: 0, col: 0 }, last: [], keys: [], greeting: false, backwards: false, times: 1, from: 0 },
  };
  return kind === 'vim' ? orders.reduce((s, order) => (s.done ? s : runEx(s, order)), openVim(session)) : kind === 'edit' ? openEdit(session) : openNano(session);
}

export function press(s: Session, key: string): Session {
  if (s.done) return s;
  return s.kind === 'vim' ? pressVim(s, key) : s.kind === 'edit' ? pressEdit(s, key) : pressNano(s, key);
}

export const play = (s: Session, keys: readonly string[]): Session => keys.reduce(press, s);
