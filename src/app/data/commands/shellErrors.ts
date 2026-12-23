import type { OutputLine, TerminalEnv } from './types';

/**
 * An error of the shell itself. bash puts the reason last (`bash: x: Permission
 * denied`), zsh first and in lower case (`zsh: permission denied: x`): bash 5.2
 * and zsh 5.9, captured on 21 December 2026.
 */
export function shellError(env: TerminalEnv, what: string, reason: string): OutputLine {
  const text = env === 'windows' ? `${what}: ${reason}`
    : env === 'macos' ? `zsh: ${reason[0].toLowerCase()}${reason.slice(1)}: ${what}`
    : `bash: ${what}: ${reason}`;
  return { text, type: 'error' };
}

/** `cd`'s errors: zsh names the builtin, not the shell (`cd: no such file or directory: x`). */
export function cdError(env: TerminalEnv, what: string, reason: string): OutputLine {
  const text = env === 'windows' ? `cd: ${what}: ${reason}`
    : env === 'macos' ? `cd: ${reason[0].toLowerCase()}${reason.slice(1)}: ${what}`
    : `bash: cd: ${what}: ${reason}`;
  return { text, type: 'error' };
}

/** Words that open a loop, a condition or a function: several lines of PowerShell the simulator does not run. */
const POWERSHELL_KEYWORDS = new Set(['if', 'elseif', 'else', 'for', 'foreach', 'while', 'do', 'switch', 'function', 'try', 'catch', 'finally', 'param']);

/** The note shown for PowerShell's `foreach ($f in …) { … }`, or null when the line is an ordinary command. */
export function controlKeywordNote(line: string, env: TerminalEnv): OutputLine | null {
  if (env !== 'windows') return null;
  const word = /^[a-z]+(?=$|[\s({;])/i.exec(line)?.[0];
  if (word === undefined || !POWERSHELL_KEYWORDS.has(word.toLowerCase())) return null;
  return {
    text: "Les boucles et les conditions de PowerShell (foreach, while, if…) ne sont pas simulées dans ce terminal d'entraînement. Elles fonctionnent dans un vrai terminal.",
    type: 'info',
  };
}
