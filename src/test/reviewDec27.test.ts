/** Findings of the fresh review of PR 649: exercise checks and lookups that answered wrong. */
import { describe, expect, it } from 'vitest';
import { replayLesson } from '../lib/verify/replayExercise';
import { createInitialState, processCommand } from '../app/data/terminalEngine';
import { removeDialog } from '../app/data/removeDialog';
import type { TerminalEnv } from '../app/data/commands/types';

const passes = (lessonKey: string, env: TerminalEnv, commands: string[]) => replayLesson({ lessonKey, env, commands }).ok;
const said = (line: string, env: TerminalEnv) => processCommand(createInitialState(env), line, env).lines.map((l) => l.text).join('\n');

describe('anatomy of a command, step 2', () => {
  const unix = (...lines: string[]) => passes('navigation/command-anatomy', 'linux', ['man ls', ...lines]);

  it('wants the largest file first', () => {
    for (const line of ['ls -S Documents', 'ls -lhS Documents', 'ls -l --sort=size Documents']) expect(unix(line), line).toBe(true);
    for (const line of ['ls -Sr Documents', 'ls -lrS Documents', 'ls -S --reverse Documents', 'ls -Sd Documents', 'ls -St Documents']) expect(unix(line), line).toBe(false);
  });

  it('accepts every way to name the folder', () => {
    expect(unix('cd Documents', 'ls -S .')).toBe(true);
    expect(unix('cd projets', 'ls -S ../Documents')).toBe(true);
    for (const line of ['Get-ChildItem ..\\Documents -Name', 'gci $env:USERPROFILE\\Documents -Name']) {
      expect(passes('navigation/command-anatomy', 'windows', ['Get-Help Get-ChildItem', 'cd projets', line]), line).toBe(true);
    }
  });
});

describe('listing the folder of a colleague', () => {
  it('accepts quotes, $HOME, --all and, on Linux, options after the folder', () => {
    for (const line of ['ls -la "projets"', 'ls projets -la', 'ls -l --all projets', 'ls -la $HOME/projets']) {
      expect(passes('navigation/ls-la', 'linux', [line]), line).toBe(true);
    }
    expect(passes('navigation/ls-la', 'windows', ['Get-ChildItem "projets" -Force'])).toBe(true);
    expect(passes('navigation/ls-la', 'macos', ['ls projets -la'])).toBe(false);
  });
});

describe('looking a command up', () => {
  it('Get-Command knows aliases, programs and the cmdlets of the lessons', () => {
    expect(said('Get-Command ls', 'windows')).toContain('ls -> Get-ChildItem');
    expect(said('Get-Command git', 'windows')).toContain('git.exe');
    expect(said('Get-Command Get-Acl', 'windows')).toContain('Cmdlet          Get-Acl');
    expect(said('Get-Command docker', 'windows')).toContain('un vrai PC peut en trouver');
  });

  it('whatis follows the system', () => {
    expect(said('whatis ufw', 'macos')).toContain('nothing appropriate');
    expect(said('whatis rmdir', 'linux')).toMatch(/^rmdir \(1\)/);
  });
});

describe('rm -i', () => {
  it('claims no deletion when nothing was removed', () => {
    expect(said('rm -i absent', 'linux')).not.toContain('a supprimé sans demander');
  });

  it('keeps the failure of a missing file, and asks as BSD rm on a Mac', () => {
    const turn = removeDialog(createInitialState('linux'), 'rm -i absent Documents/notes.txt', 'linux');
    const after = turn?.ask?.reply('y');
    expect(after?.done?.newState.lastStatus).toBe(1);
    expect(removeDialog(createInitialState('macos'), 'rm -i Documents/notes.txt', 'macos')?.ask?.text).toBe('remove Documents/notes.txt? ');
  });
});
