/**
 * `history` and read permissions. Expected values come from a real shell
 * (GNU bash 5.2 with HISTCONTROL=ignoreboth, zsh 5.9 with hist_ignore_space,
 * Ubuntu 24.04), never from the engine.
 */
import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import { exposedShellHistory } from '@/app/data/lessonSetup';
import type { TerminalEnv, TerminalState } from '@/app/data/commands/types';

function run(env: TerminalEnv, commands: string[], start: TerminalState = createInitialState()) {
  let state = start;
  let last = { text: [] as string[], status: undefined as number | undefined };
  for (const c of commands) {
    const r = processCommand(state, c, env);
    state = r.newState;
    last = { text: r.lines.map((l) => l.text), status: r.status };
  }
  return { state, ...last };
}

describe('history (bash)', () => {
  it('numbers the lines, the history command included', () => {
    expect(run('linux', ['pwd', 'ls', 'history']).text).toEqual(['    1  pwd', '    2  ls', '    3  history']);
  });

  it('keeps a line that starts with a space out of the history', () => {
    const r = run('linux', ['pwd', 'ls', ' echo cache', 'echo visible', 'history']);
    expect(r.text).toEqual(['    1  pwd', '    2  ls', '    3  echo visible', '    4  history']);
  });

  it('history N shows the last N lines', () => {
    expect(run('linux', ['pwd', 'ls', 'echo visible', 'history', 'history 2']).text).toEqual(['    4  history', '    5  history 2']);
  });

  it('history -d deletes one line, a negative offset counts from the end', () => {
    expect(run('linux', ['pwd', 'ls', 'echo visible', 'history -d 2', 'history']).text)
      .toEqual(['    1  pwd', '    2  echo visible', '    3  history -d 2', '    4  history']);
    expect(run('linux', ['pwd', 'history -d -1', 'history']).text).toEqual(['    1  pwd', '    2  history']);
  });

  it('keeps one copy of a line typed twice in a row (ignoredups)', () => {
    expect(run('linux', ['echo a', 'echo a', 'history', 'history', 'history 3']).text).toEqual(['    1  echo a', '    2  history', '    3  history 3']);
  });

  it('history -w and the other file options print nothing', () => {
    expect(run('linux', ['history -w'])).toMatchObject({ text: [], status: 0 });
    expect(run('linux', ['history -a', 'history -r /tmp/h']).text).toEqual([]);
  });

  it('history -c empties the list', () => {
    expect(run('linux', ['pwd', 'ls', 'history -c', 'history']).text).toEqual(['    1  history']);
  });

  it('reports the errors of bash', () => {
    expect(run('linux', ['history abc'])).toMatchObject({ text: ['bash: history: abc: numeric argument required'], status: 1 });
    expect(run('linux', ['history 3 4'])).toMatchObject({ text: ['bash: history: too many arguments'], status: 1 });
    expect(run('linux', ['history -d 99'])).toMatchObject({ text: ['bash: history: 99: history position out of range'], status: 1 });
    expect(run('linux', ['history -d x']).text).toEqual(['bash: history: x: history position out of range']);
    const usage = 'history: usage: history [-c] [-d offset] [n] or history -anrw [filename] or history -ps arg [arg...]';
    expect(run('linux', ['history -x'])).toMatchObject({ text: ['bash: history: -x: invalid option', usage], status: 2 });
    expect(run('linux', ['history -5']).text).toEqual(['bash: history: -5: invalid option', usage]);
    expect(run('linux', ['history -d']).text).toEqual(['bash: history: -d: option requires an argument', usage]);
  });
});

describe('history (zsh, macOS)', () => {
  it('lists the lines before the history command', () => {
    expect(run('macos', ['pwd', 'ls', 'echo visible', 'history']).text).toEqual(['    1  pwd', '    2  ls', '    3  echo visible']);
  });

  it('history -N shows the last N, history N starts at event N', () => {
    expect(run('macos', ['pwd', 'ls', 'echo visible', 'history', 'history -2']).text).toEqual(['    3  echo visible', '    4  history']);
    expect(run('macos', ['pwd', 'ls', 'echo visible', 'history 2']).text).toEqual(['    2  ls', '    3  echo visible']);
  });

  it('keeps a line that starts with a space out (hist_ignore_space, set in the .zshrc)', () => {
    expect(run('macos', [' export JETON=abc123', 'echo $JETON', 'history']).text).toEqual(['    1  echo $JETON']);
  });

  it('reports an event past the end', () => {
    expect(run('macos', ['pwd', 'history 0']).text).toEqual(['    1  pwd']);
    expect(run('macos', ['pwd', 'history 5'])).toMatchObject({ text: ['fc: no such event: 5'], status: 1 });
  });

  it('has no -c option', () => {
    expect(run('macos', ['history -c'])).toMatchObject({ text: ['history: bad option: -c'], status: 1 });
    expect(run('macos', ['history abc']).text).toEqual(['fc: event not found: abc']);
  });
});

describe('reading a file someone else owns', () => {
  const start = exposedShellHistory.apply(createInitialState(), 'linux');

  it('works while the others can read it', () => {
    expect(run('linux', ['grep -n mysql /home/alice/.bash_history'], start).text).toEqual(['3:mysql -u admin -pSoleil2026']);
  });

  it('is refused once the mode is 600, except under sudo', () => {
    const locked = run('linux', ['sudo chmod 600 /home/alice/.bash_history'], start).state;
    expect(run('linux', ['cat /home/alice/.bash_history'], locked).text).toEqual(['cat: /home/alice/.bash_history: Permission denied']);
    expect(run('linux', ['grep mysql /home/alice/.bash_history'], locked).text).toEqual(['grep: /home/alice/.bash_history: Permission denied']);
    expect(run('linux', ['sudo cat /home/alice/.bash_history'], locked).text).toContain('mysql -u admin -pSoleil2026');
  });

  it('is refused to every tool that reads it, grep -r included', () => {
    const locked = run('linux', ['sudo chmod 600 /home/alice/.bash_history'], start).state;
    const h = '/home/alice/.bash_history';
    expect(run('linux', [`head ${h}`], locked).text).toEqual([`head: cannot open '${h}' for reading: Permission denied`]);
    expect(run('linux', [`tail ${h}`], locked).text).toEqual([`tail: cannot open '${h}' for reading: Permission denied`]);
    expect(run('linux', [`wc -l ${h}`], locked)).toMatchObject({ text: [`wc: ${h}: Permission denied`], status: 1 });
    expect(run('linux', [`sort ${h}`], locked)).toMatchObject({ text: [`sort: cannot read: ${h}: Permission denied`], status: 2 });
    expect(run('linux', [`base64 ${h}`], locked).text).toEqual([`base64: ${h}: Permission denied`]);
    const r = run('linux', ['grep -r Soleil /home/alice'], locked);
    expect(r.text).toEqual([`grep: ${h}: Permission denied`]);
  });
});

describe('PowerShell history', () => {
  const start = exposedShellHistory.apply(createInitialState(), 'windows');

  it('history is Get-History, -Count keeps the most recent', () => {
    const r = run('windows', ['pwd', 'whoami', 'history -Count 1']);
    expect(r.text.filter((t) => /^\s+\d/.test(t))).toEqual(['   2        0.010 whoami']);
  });

  it('(Get-PSReadLineOption).HistorySavePath names the history file', () => {
    expect(run('windows', ['Get-Content (Get-PSReadLineOption).HistorySavePath'], start).text).toContain('mysql -u admin -pSoleil2026');
  });
});
