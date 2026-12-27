/**
 * Every command an exercise asks for answers `help`. A learner who types
 * `help Get-Service` must not read "no help for this command".
 */
import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '../app/data/terminalEngine';
import { LESSON_SOLUTIONS } from '../app/data/lessonSolutions';
import { KEYWORD_HELP, UNIX_HELP, WINDOWS_HELP } from '../app/data/commands/lessonHelp';
import type { TerminalEnv } from '../app/data/commands/types';

const ENVS: TerminalEnv[] = ['linux', 'macos', 'windows'];

/** Words of a solution that are not commands to look up: keywords, names of the exercise. */
const NOT_A_COMMAND = new Set([
  'help', 'get-help', 'do', 'done', 'then', 'else', 'fi', 'foreach', 'function', '$lastexitcode', 'lastexitcode',
  'ventes', 'pro', 'menu', 'ai-help', 'starship', 'omz', 'oh-my-posh', 'set-content',
]);

const run = (command: string, env: TerminalEnv) => processCommand(createInitialState(env), command, env);
const text = (command: string, env: TerminalEnv) => run(command, env).lines.map((l) => l.text).join('\n');

const strings = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  return value && typeof value === 'object' ? Object.values(value).flatMap(strings) : [];
};

/** The first word of each command of the solutions of one system. */
function commandsOf(env: TerminalEnv): string[] {
  const words = new Set<string>();
  for (const solution of Object.values(LESSON_SOLUTIONS as unknown as Record<string, Partial<Record<TerminalEnv | 'all', unknown>>>)) {
    for (const line of strings(solution[env] ?? solution.all ?? [])) {
      for (const part of line.replace(/"[^"]*"|'[^']*'/g, '""').split(/\||&&|;/)) {
        const word = part.trim().split(/\s+/)[0]?.replace(/^[($]+/, '');
        if (word && word.length > 1 && /^[A-Za-z][\w.-]*$/.test(word)) words.add(word);
      }
    }
  }
  return [...words].filter((w) => !NOT_A_COMMAND.has(w.toLowerCase()));
}

describe.each(ENVS)('help of the lesson commands on %s', (env) => {
  it('answers for every command an exercise asks for', () => {
    const silent = commandsOf(env).filter((word) => run(`help ${word}`, env).lines[0]?.type === 'error');
    expect(silent).toEqual([]);
  });
});

describe('the short help pages', () => {
  const answers = new Set(Object.values(LESSON_SOLUTIONS as unknown as Record<string, unknown>).flatMap(strings));
  const pages = [...WINDOWS_HELP.values(), ...UNIX_HELP.values(), ...KEYWORD_HELP.values()];

  it('never gives an exercise answer as an example', () => {
    expect(pages.flatMap((p) => p.examples).filter((e) => answers.has(e))).toEqual([]);
  });

  it('opens with Get-Help too, and with /? for the Windows programs', () => {
    expect(text('Get-Help Get-Service', 'windows')).toContain('Running');
    expect(text('icacls /?', 'windows')).toContain('(F) tout');
  });

  it('keeps the Unix pages on their own system', () => {
    expect(text('help sw_vers', 'macos')).toContain('macOS');
    expect(run('help sw_vers', 'linux').lines[0]?.type).toBe('error');
    expect(text('rmdir --help', 'linux')).toContain('dossier vide');
    for (const typed of ['help umask', 'umask --help', 'man umask']) expect(text(typed, 'linux')).toContain('umask 027');
  });
});
