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
    if (eq < 0) {
      const value = aliases.get(name);
      if (value !== undefined) lines.push(line(show(name, value, env)));
      else {
        status = 1;
        if (env !== 'macos') lines.push(error(`bash: alias: ${name}: not found`));
      }
    } else if (!name || /[\s/$`="'\\|&;()<>]/.test(name)) {
      lines.push(error(`bash: alias: \`${name}': invalid alias name`));
      status = 1;
    } else if (aliases.has(name) || aliases.size < MAX_ALIASES) aliases.set(name, word.slice(eq + 1, eq + 1 + MAX_ALIAS_LENGTH));
  }
  return { lines, newState: { ...state, aliases: Object.fromEntries(aliases) }, status };
}

/**
 * The command with its first word replaced when it is an alias. An alias may use
 * the name it hides (`alias ls='ls -F'`): the same one is not replaced twice.
 */
export function expandAlias(text: string, state: TerminalState, env: TerminalEnv): string {
  if (env === 'windows' || !state.aliases) return text;
  const aliases = new Map(Object.entries(state.aliases));
  const seen = new Set<string>();
  let current = text;
  for (;;) {
    const word = /^[^\s'"\\$`]+(?=\s|$)/.exec(current)?.[0];
    const value = word === undefined || seen.has(word) ? undefined : aliases.get(word);
    if (word === undefined || value === undefined) return current;
    seen.add(word);
    current = value.trim() + current.slice(word.length);
  }
}
