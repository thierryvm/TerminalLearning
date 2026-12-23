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
