/**
 * The full-screen editors of the terminal: nano (pico on a Mac), vim and
 * Microsoft Edit. An editor is a value, `Session`; a key gives the next one.
 * Nothing here knows the screen or the file system: `host` opens and saves.
 */
import type { TerminalState } from '../commands/types';

export type EditorKind = 'nano' | 'pico' | 'vim' | 'edit';

/** What the editor finds at a path. `refused`: neither shown nor written. */
export interface OpenedFile {
  status: 'file' | 'new' | 'folder' | 'refused' | 'no-folder';
  text: string;
  writable: boolean;
  /** The learner owns the file: vim's `:w!` can then pass over a missing write permission. */
  mine: boolean;
  /** Written after the name in nano's title: the absolute path of a file that cannot be written. */
  fullPath: string;
}

export interface EditorHost {
  open: (state: TerminalState, name: string) => OpenedFile;
  /** `force`: write even without the write bit, when the file is the learner's. */
  save: (state: TerminalState, name: string, text: string, force?: boolean) => { state: TerminalState } | { why: string };
}

export interface Snapshot { lines: string[]; row: number; col: number; dirty: boolean }

/** A line asked at the bottom of the screen; `value` is what is typed so far. */
export interface Prompt { id: string; label: string; value: string }

export interface Session {
  kind: EditorKind;
  /** The file as named on the command line; '' for a new one. */
  name: string;
  file: OpenedFile;
  lines: string[];
  row: number;
  col: number;
  /** The text as last read or written. */
  saved: string;
  /** Changed since: typing a letter and erasing it counts, undoing it does not. */
  dirty: boolean;
  message: string;
  /** Keys pressed since the message appeared: nano clears it after twenty. */
  age: number;
  past: Snapshot[];
  future: Snapshot[];
  /** Same letter: the change joins the one before in a single undo. */
  run: string;
  prompt: Prompt | null;
  clip: { lines: string[]; whole: boolean };
  search: string;
  state: TerminalState;
  host: EditorHost;
  done: boolean;
  /** Printed by the shell once the editor is closed. */
  status: number;
  numbers: boolean;
  /** The editor's own help covers the text (Ctrl+G, F1, `:help`): the word it was asked about, '' for none. Null: closed. */
  help: string | null;
  vim: VimState;
}

export interface VimState {
  mode: 'normal' | 'insert' | 'replace' | 'visual' | 'visual-line';
  /** Keys of the command being typed: `d`, `2d`, `"`… */
  pending: string;
  /** Where the selection, or the insertion, started. */
  anchor: { row: number; col: number };
  /** Keys of the last change, for `.`, and those of the one under way. */
  last: string[];
  keys: string[];
  /** An empty screen shows vim's greeting until the first key. */
  greeting: boolean;
  backwards: boolean;
  /** `3ofoo`: what is typed until Esc comes that many times, from this key on. */
  times: number;
  from: number;
}
