/**
 * `history` — the shell's list of typed commands, as bash (Linux) and zsh (macOS) print it.
 *
 * Expected values come from GNU bash 5.2 and zsh 5.9 (Ubuntu 24.04):
 * - bash counts the `history` line itself; zsh lists the lines before it, the last 16 by default.
 * - bash: `history N` (last N), `-c` (clear), `-d OFFSET` (delete; negative counts from the end),
 *   `-a`, `-n`, `-r`, `-w` (file sync: silent here).
 * - zsh: `history -N` (last N), `history N` (from event N); `-c` does not exist.
 */
import type { OutputLine, TerminalEnv } from './types';

export interface HistoryResult {
  lines: OutputLine[];
  /** The history after the command, when it changed (`-c`, `-d`). */
  history?: string[];
  status?: number;
}

const row = (n: number, command: string): OutputLine => ({ text: `${String(n).padStart(5)}  ${command}`, type: 'output' });
const error = (text: string, status: number, extra: string[] = []): HistoryResult => ({
  lines: [text, ...extra].map((t) => ({ text: t, type: 'error' as const })),
  status,
});
const list = (history: string[], from: number): OutputLine[] => history.slice(from).map((c, i) => row(from + i + 1, c));

/** zsh: the current line is not listed yet. */
function zshHistory(history: string[], args: string[]): HistoryResult {
  const past = history.slice(0, -1);
  if (!args.length || args[0] === '-') return { lines: list(past, Math.max(0, past.length - 16)) };
  const [arg] = args;
  const last = arg.match(/^-(\d+)$/);
  if (last) return { lines: list(past, Math.max(0, past.length - Number(last[1]))) };
  if (/^\d+$/.test(arg)) {
    if (Number(arg) > past.length) return error(`fc: no such event: ${arg}`, 1);
    return { lines: list(past, Math.max(0, Number(arg) - 1)) };
  }
  if (arg.startsWith('-')) return error(`history: bad option: -${arg[1]}`, 1);
  return error(`fc: event not found: ${arg}`, 1);
}

/** bash: `history` is already in the list it prints. */
function bashHistory(history: string[], args: string[]): HistoryResult {
  if (!args.length) return { lines: list(history, 0) };
  const [arg, ...rest] = args;
  if (/^-c+$/.test(arg)) return { lines: [], history: [] };
  if (arg === '-d') {
    const offset = rest[0];
    if (offset === undefined) return error('bash: history: -d: option requires an argument', 2, [USAGE]);
    const n = /^-?\d+$/.test(offset) ? Number(offset) : NaN;
    const index = n < 0 ? history.length + n : n - 1;
    if (!Number.isInteger(index) || index < 0 || index >= history.length) {
      return error(`bash: history: ${offset}: history position out of range`, 1);
    }
    return { lines: [], history: history.filter((_, i) => i !== index) };
  }
  // Reading or writing the history file: nothing to show in the simulator.
  if (/^-[anrw]$/.test(arg)) return { lines: [] };
  if (/^-./.test(arg)) {
    const bad = [...arg.slice(1)].find((c) => c !== 'c') ?? arg[1];
    return error(`bash: history: -${bad}: invalid option`, 2, [USAGE]);
  }
  if (rest.length) return error('bash: history: too many arguments', 1);
  if (!/^\d+$/.test(arg)) return error(`bash: history: ${arg}: numeric argument required`, 1);
  return { lines: list(history, Math.max(0, history.length - Number(arg))) };
}

const USAGE = 'history: usage: history [-c] [-d offset] [n] or history -anrw [filename] or history -ps arg [arg...]';

export function runHistory(history: string[], args: string[], env: TerminalEnv): HistoryResult {
  return env === 'macos' ? zshHistory(history, args) : bashHistory(history, args);
}
