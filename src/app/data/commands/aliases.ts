import { substitutionEnd } from './shellExpand';
import type { CommandOutput, OutputLine, TerminalEnv, TerminalState } from './types';

/** `alias` and `unalias` of bash 5.2 and zsh 5.9 (captured on 21 December 2026). */

const MAX_ALIASES = 100;
const MAX_ALIAS_LENGTH = 1024;
const line = (text: string): OutputLine => ({ text, type: 'output' });
const error = (text: string): OutputLine => ({ text, type: 'error' });

/** `ll='ls -la'`: bash quotes every value, zsh only the ones that need it. */
function show(name: string, value: string, env: TerminalEnv): string {
  const quoted = `'${value.split("'").join("'\\''")}'`;
  if (env === 'macos') return `${name}=${/^[\w./:-]+$/.test(value) ? value : quoted}`;
  return `alias ${name}=${quoted}`;
}

export function runAlias(cmd: 'alias' | 'unalias', args: string[], state: TerminalState, env: TerminalEnv): CommandOutput {
  const aliases = new Map(Object.entries(state.aliases ?? {}));
  const lines: OutputLine[] = [];
  let status = 0;
  if (cmd === 'unalias') {
    if (args[0] === '-a') return { lines, newState: { ...state, aliases: {} }, status };
    for (const name of args) {
      if (aliases.delete(name)) continue;
      lines.push(error(env === 'macos' ? `unalias: no such hash table element: ${name}` : `bash: unalias: ${name}: not found`));
      status = 1;
    }
    return { lines, newState: { ...state, aliases: Object.fromEntries(aliases) }, status };
  }
  const operands = args.filter((a) => a !== '-p');
  if (!operands.length) {
    const sorted = [...aliases].sort(([a], [b]) => (a < b ? -1 : 1));
    return { lines: sorted.map(([n, v]) => line(show(n, v, env))), newState: state, status };
  }
  for (const word of operands) {
    const eq = word.indexOf('=');
    const name = eq < 0 ? word : word.slice(0, eq);
    // `alias x = 'ls'`: three words, and none of them is an alias.
    if (eq === 0 && env === 'macos') { lines.push(error('zsh: bad assignment')); status = 1; break; }
    if (eq < 0 || word === '=') {
      const value = aliases.get(word);
      if (value !== undefined) lines.push(line(show(name, value, env)));
      else {
        status = 1;
        if (env !== 'macos') lines.push(error(`bash: alias: ${word}: not found`));
      }
    } else if (!name || /[\s/$`="'\\|&;()<>]/.test(name)) {
      lines.push(error(`bash: alias: \`${name}': invalid alias name`));
      status = 1;
    } else if (aliases.has(name) || aliases.size < MAX_ALIASES) aliases.set(name, word.slice(eq + 1, eq + 1 + MAX_ALIAS_LENGTH));
  }
  return { lines, newState: { ...state, aliases: Object.fromEntries(aliases) }, status };
}

/** Aliases can call each other: past this length the names are left as typed. */
const MAX_EXPANDED = 100_000;

/** What replaces the alias at the start of `text`. An alias may use the name it hides (`alias ls='ls -F'`). */
function expandFirst(text: string, aliases: Map<string, string>, anyCase: boolean): { value: string; rest: string } | null {
  const seen = new Set<string>();
  let value = '';
  let rest = text;
  for (;;) {
    // The first word, wherever it stands: at the start of the last value, or of the line.
    const first = /^[^\s'"\\$`|;&<>()]+(?=[\s|;&<>()]|$)/.exec(value || rest)?.[0];
    const word = anyCase ? first?.toLowerCase() : first;
    const found = word === undefined || seen.has(word) || value.length > MAX_EXPANDED ? undefined : aliases.get(word);
    if (word === undefined || found === undefined) return seen.size ? { value, rest } : null;
    seen.add(word);
    if (value) value = found.trim() + value.slice(word.length);
    else { value = found.trim(); rest = rest.slice(word.length); }
    if (!value) return { value, rest };
  }
}

/**
 * The line with its aliases replaced, at the start of each command (`a; b | c`),
 * before it is parsed: an alias may hold a whole pipeline.
 */
export function expandAliases(line: string, state: TerminalState, env: TerminalEnv): string {
  if (!state.aliases) return line;
  // A PowerShell alias names one command, without its arguments, whatever the case it is typed in.
  const windows = env === 'windows';
  const aliases = new Map(Object.entries(state.aliases).filter(([, value]) => !windows || !/\s/.test(value)));
  if (!aliases.size) return line;
  let out = '';
  let quote = '';
  let atStart = true;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (atStart && /\S/.test(c)) {
      atStart = false;
      const found = out.length > MAX_EXPANDED ? null : expandFirst(line.slice(i), aliases, windows);
      if (found) {
        out += found.value;
        i = line.length - found.rest.length - 1;
        continue;
      }
    }
    const end = quote !== "'" && (c === '$' || c === '`') ? substitutionEnd(line, i) : -1;
    if (end > 0) { out += line.slice(i, end + 1); i = end; continue; }
    out += c;
    if (!windows && c === '\\' && quote !== "'") { out += line[++i] ?? ''; continue; }
    if (quote) { if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '|' || c === ';' || (c === '&' && line[i - 1] === '&')) atStart = true;
  }
  return out;
}
