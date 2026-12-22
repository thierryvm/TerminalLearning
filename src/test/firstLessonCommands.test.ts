import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand, type TerminalEnv } from '@/app/data/terminalEngine';

function play(env: TerminalEnv, commands: string[]) {
  let state = createInitialState(env);
  let text = '';
  for (const command of commands) {
    const result = processCommand(state, command, env);
    state = result.newState;
    text = result.lines.map((l) => l.text).join('\n');
  }
  return { state, text };
}

describe('commands a beginner types in the first lessons', () => {
  it('renames with Rename-Item and ren', () => {
    const { text } = play('windows', [
      'Rename-Item Documents\\rapport.md rapport-final.md',
      'ren Documents\\notes.txt idees.txt',
      'Get-ChildItem Documents -Name',
    ]);
    expect(text).toContain('rapport-final.md');
    expect(text).toContain('idees.txt');
    expect(text).not.toContain('notes.txt');
  });

  it('refuses what Rename-Item refuses', () => {
    expect(play('windows', ['Rename-Item']).text).toContain('missing mandatory parameters');
    expect(play('windows', ['Rename-Item nope.txt a.txt']).text).toContain('Cannot find path');
    expect(play('windows', ['Rename-Item Documents\\notes.txt Desktop\\a.txt']).text).toContain('represents a path');
    expect(play('windows', ['Rename-Item Documents\\notes.txt rapport.md']).text).toContain('already exists');
  });

  it('copies into the current folder when Copy-Item has no destination', () => {
    expect(play('windows', ['Copy-Item Documents\\notes.txt', 'Get-ChildItem -Name']).text).toContain('notes.txt');
    expect(play('windows', ['cd Documents', 'Copy-Item notes.txt']).text).toContain('with itself');
  });

  it('renames nothing with -WhatIf, and leaves a name that does not change', () => {
    expect(play('windows', ['Rename-Item Documents\\notes.txt a.txt -WhatIf', 'Get-ChildItem Documents -Name']).text).toContain('notes.txt');
    expect(play('windows', ['cd Documents', 'ren notes.txt notes.txt']).text).toBe('');
    expect(play('windows', ['mkdir sub', 'ren sub Sub']).text).toBe('Rename-Item: Source and destination path must be different.');
  });

  it('never copies one source over another', () => {
    const { state } = play('windows', ['Set-Content a.txt AAA', 'Set-Content b.txt BBB']);
    const copied = processCommand(state, 'Copy-Item a.txt,b.txt', 'windows');
    expect(processCommand(copied.newState, 'Get-Content b.txt', 'windows').lines.map((l) => l.text)).toEqual(['BBB']);
    expect(play('windows', ['Copy-Item -Destination a.txt']).text).toContain('missing mandatory parameters');
  });

  it('understands `cd..` and `cd\\` on Windows only', () => {
    expect(play('windows', ['cd Documents', 'cd..']).state.cwd).toEqual(createInitialState('windows').cwd);
    expect(play('windows', ['cd\\']).state.cwd).toEqual([]);
    expect(play('linux', ['cd..']).text).toContain('commande introuvable');
  });

  it('stops processes by name with pkill', () => {
    const stopped = play('linux', ['pkill nod', 'ps aux']);
    expect(stopped.text).not.toContain('node');
    expect(play('linux', ['pkill nothing']).text).toBe('');
    expect(play('linux', ['pkill']).text).toContain('no matching criteria');
    expect(play('linux', ['pkill init']).text).toBe('pkill: killing pid 1 failed: Operation not permitted');
    expect(play('linux', ['pkill -x nod', 'ps aux']).text).toContain('node');
    expect(play('windows', ['pkill node']).text).not.toBe('');
  });

  it('says why `rm -rf / --no-preserve-root` removes nothing', () => {
    const { state, text } = play('linux', ['rm -rf / --no-preserve-root']);
    expect(text).toContain('effacerait tout le système');
    expect(state.root).toEqual(createInitialState('linux').root);
  });
});
