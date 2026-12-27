/** `nano f`, `vim +12 f`, `edit f`: what the command line of an editor says, before the full screen opens. */
import type { EditorKind, OpenAt } from '../editor';
import type { TerminalEnv, TerminalState } from './types';

/** The program behind a name on this machine. Null: this machine has none. */
export function editorKind(command: string, state: TerminalState, env: TerminalEnv): EditorKind | null {
  const added = (id: string) => Boolean(state.packages?.installed[id]);
  switch (command) {
    case 'nano':
      // Since macOS 12.3, Apple's `nano` starts pico; the one of Homebrew is the real one.
      return env === 'macos' ? (added('nano') ? 'nano' : 'pico') : env === 'linux' || added('GNU.Nano') ? 'nano' : null;
    case 'pico': return env === 'macos' ? 'pico' : env === 'linux' ? 'nano' : null;
    case 'vi': return env === 'windows' ? null : 'vim';
    case 'vim': return env !== 'windows' || added('vim.vim') ? 'vim' : null;
    // Windows Notepad opens a window of its own: here the file opens in the terminal's editor.
    case 'edit': case 'edit.exe': case 'notepad': case 'notepad.exe': return env === 'windows' ? 'edit' : null;
    default: return null;
  }
}

const VERSION: Record<EditorKind, string> = { nano: ' GNU nano, version 7.2', pico: 'Pico 5.09', vim: 'VIM - Vi IMproved 9.1 (2024 Jan 02)', edit: 'edit version 1.2.1' };

/** The file and the line to start at, or the version asked for, or an option the program refuses. */
export function editorArguments(kind: EditorKind, args: string[]): { at: OpenAt } | { print: string; status: number } {
  let row: number | undefined;
  const files: string[] = [];
  const orders: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if ((arg === '--version' || (arg === '-V' && kind !== 'vim')) && kind !== 'edit') return { print: VERSION[kind], status: 0 };
    if (/^\+\d*$/.test(arg) && kind !== 'edit') row = arg === '+' ? Infinity : Number(arg.slice(1)) - 1;
    else if (kind === 'vim' && arg === '-c') orders.push(args[++i] ?? '');
    else if (kind === 'vim' && /^\+./.test(arg)) orders.push(arg.slice(1));
    else if (arg === '--') { files.push(...args.slice(i + 1)); break; }
    else if (/^-./.test(arg)) continue;
    else files.push(arg);
  }
  return { at: { name: files[0] ?? '', row, ...(orders.length ? { orders } : {}) } };
}
