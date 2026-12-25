import { describe, expect, it } from 'vitest';
import { curriculum } from '@/app/data/curriculum';
import { ELSEWHERE } from '@/app/data/elsewhere';
import { shownCommands } from '@/app/data/reminders';
import { stepAnswer } from '@/app/data/lessonSolutions';
import { exerciseSteps } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand, type TerminalEnv } from '@/app/data/terminalEngine';
import { localizeTerminalLine } from '@/app/i18n/terminal';

const ENVS: TerminalEnv[] = ['linux', 'macos', 'windows'];
const lines = (env: TerminalEnv, command: string) => processCommand(createInitialState(env), command, env).lines.map((l) => l.text);

/** Words that belong to no system: what a lesson makes the learner create or install, and words of the shell. */
const NOT_OF_A_SYSTEM = new Set([
  'long-task', 'haut', 'pro', 'notes', 'menu', 'command', 'bash', 'eval', 'foreach', 'function',
  'npm', 'code', 'starship', 'oh-my-posh', 'omz', 'vim', 'sshd',
]);

/** First word of every command a system shows (prompt lines of the theory) or expects (answers). */
function programsOf(env: TerminalEnv): Set<string> {
  const found = new Set<string>();
  const add = (command: string) => {
    const name = /^(?:sudo )?([A-Za-z][\w.-]*)(?=\s|$)/.exec(command.trim())?.[1];
    if (name) found.add(name);
  };
  for (const mod of curriculum) {
    for (const lesson of mod.lessons) {
      for (const line of shownCommands(lesson, env).split('\n')) {
        const typed = /^(?:\$|PS>|%) (.*)$/.exec(line);
        if (typed) add(typed[1]);
      }
      if (lesson.exercise) exerciseSteps(lesson.exercise).forEach((_, i) => add(stepAnswer(`${mod.id}/${lesson.id}`, env, i) ?? ''));
    }
  }
  return found;
}

describe('a command of another system', () => {
  it.each(ENVS)('is never just « introuvable » on %s when a lesson shows it elsewhere', (env) => {
    const others = new Set(ENVS.filter((e) => e !== env).flatMap((e) => [...programsOf(e)]));
    const silent = [...others].filter((name) => {
      if (NOT_OF_A_SYSTEM.has(name.toLowerCase())) return false;
      const said = lines(env, name);
      return said.length === 1 && said[0].includes('commande introuvable');
    });
    expect(silent).toEqual([]);
  });

  it('suggests only commands that answer on the system they are for', () => {
    for (const env of ENVS) {
      for (const [name, entry] of ELSEWHERE) {
        const instead = entry[env];
        if (instead) expect(lines(env, instead).join('\n'), `${env}: ${name} → ${instead}`).not.toMatch(/introuvable|n'existe que|pas simul/);
      }
    }
  });

  it('says where `free` lives, and what replaces it on a Mac', () => {
    expect(lines('macos', 'free -h')).toEqual([
      "free: commande introuvable. Tapez 'help' pour la liste des commandes.",
      "free n'existe que sous Linux. L'équivalent sous macOS : sysctl -n hw.memsize",
    ]);
    expect(lines('macos', 'cat /proc/meminfo')).toEqual([
      'cat: /proc/meminfo: No such file or directory',
      "Ce fichier n'existe que sous Linux. Votre terminal est réglé sur macOS.",
    ]);
    // Captured with procps 4 on Ubuntu 24.04, 25 December 2026.
    expect(lines('linux', 'sysctl -n hw.memsize')[0]).toBe('sysctl: cannot stat /proc/sys/hw/memsize: No such file or directory');
  });

  it('leaves a typing mistake alone', () => {
    for (const env of ENVS) expect(lines(env, 'fre')).toHaveLength(1);
  });

  it('never explains the options of a Unix program for a PowerShell alias', () => {
    for (const command of ['man ls', 'help ls', 'help cp']) expect(lines('windows', command).join('\n')).not.toMatch(/-la\b|Options/);
  });

  it('says it in English too', () => {
    expect(lines('macos', 'free -h').map(localizeTerminalLine)[1]).toBe('free only exists on Linux. The equivalent on macOS: sysctl -n hw.memsize');
    expect(localizeTerminalLine(lines('windows', 'which git')[1])).toBe('which only exists on Linux and macOS.');
  });
});
