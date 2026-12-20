import { describe, it, expect } from 'vitest';
import { processCommand, createInitialState } from '../app/data/terminalEngine';
import type { TerminalState } from '../app/data/terminalEngine';
import type { TerminalEnv } from '../app/data/commands/types';

// Expected outputs captured in GNU bash 5.2 / coreutils 9.4 run by a regular
// user, and PowerShell 7 for `ps` (an alias of Get-Process there).
function run(commands: string[], env: TerminalEnv = 'linux') {
  let state: TerminalState = createInitialState();
  let last = processCommand(state, 'pwd', env);
  for (const c of commands) {
    last = processCommand(state, c, env);
    state = last.newState;
  }
  return { state, lines: last.lines.map((l) => l.text), types: last.lines.map((l) => l.type) };
}

describe('.. and . in absolute and ~ paths', () => {
  it('cd /home/user/../.. reaches the root', () => {
    expect(run(['cd /home/user/../..', 'pwd']).lines).toEqual(['/']);
  });
  it('cd ~/../user/./documents resolves every segment', () => {
    expect(run(['cd ~/../user/./documents', 'pwd']).lines).toEqual(['/home/user/documents']);
  });
  it('ls /home/./user lists the home folder', () => {
    expect(run(['ls /home/./user']).lines).toEqual(['documents  downloads  projets']);
  });
});

describe('the root folder', () => {
  it('mkdir / says the root exists and creates nothing', () => {
    const r = run(['mkdir /']);
    expect(r.lines).toEqual(['mkdir: cannot create directory ‘/’: File exists']);
    expect(run(['mkdir /', 'ls /']).lines).toEqual(['home  tmp']);
  });
  it('mkdir -p / is silent', () => {
    expect(run(['mkdir -p /']).lines).toEqual([]);
  });
  it('touch / is refused to a regular user', () => {
    expect(run(['touch /']).lines).toEqual(["touch: setting times of '/': Permission denied"]);
  });
});

describe('an empty file', () => {
  it('cat prints nothing, with or without -n', () => {
    expect(run(['touch vide.txt', 'cat vide.txt']).lines).toEqual([]);
    expect(run(['touch vide.txt', 'cat -n vide.txt']).lines).toEqual([]);
  });
});

describe('grep long options', () => {
  it('--ignore-case does not turn on -c or -n', () => {
    expect(run(['echo abc | grep --ignore-case ABC']).lines).toEqual(['abc']);
  });
  it('a bundle of short options still works', () => {
    expect(run(['echo abc | grep -in ABC']).lines).toEqual(['1:abc']);
  });
  it('--line-number on a file', () => {
    expect(run(['echo un > f.txt', 'echo deux >> f.txt', 'grep --line-number deux f.txt']).lines).toEqual(['2:deux']);
  });
  it('--count on a file', () => {
    expect(run(['echo un > f.txt', 'echo deux >> f.txt', 'grep --count u f.txt']).lines).toEqual(['2']);
  });
});

describe('ps under PowerShell 7', () => {
  it('is Get-Process, not the Unix ps', () => {
    const lines = run(['ps'], 'windows').lines;
    expect(lines[0]).toMatch(/^Handles\s+NPM\(K\)/);
    expect(lines.some((l) => l.includes('ProcessName'))).toBe(true);
  });
  it('stays the Unix ps under Linux', () => {
    expect(run(['ps']).lines[0]).toMatch(/PID TTY/);
  });
});
