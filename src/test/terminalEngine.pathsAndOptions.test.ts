import { describe, it, expect } from 'vitest';
import { processCommand, createInitialState } from '../app/data/terminalEngine';
import { validateRedirectionSortie } from '../app/data/validators';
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
  it('cd ~/../user/./Documents resolves every segment', () => {
    expect(run(['cd ~/../user/./Documents', 'pwd']).lines).toEqual(['/home/user/Documents']);
  });
  it('ls /home/./user lists the home folder', () => {
    expect(run(['ls /home/./user']).lines).toEqual(['Documents  Downloads  projets']);
  });
});

describe('the root folder', () => {
  it('mkdir / says the root exists and creates nothing', () => {
    const r = run(['mkdir /']);
    expect(r.lines).toEqual(['mkdir: cannot create directory ‘/’: File exists']);
    expect(run(['mkdir /', 'ls /']).lines).toEqual(['etc  home  root  tmp']);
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
    expect(lines[1]).toMatch(/^ NPM\(K\)\s+PM\(M\)/);
    expect(lines.some((l) => l.includes('ProcessName'))).toBe(true);
  });
  it('stays the Unix ps under Linux', () => {
    expect(run(['ps']).lines[0]).toMatch(/PID TTY/);
  });
});

// Captured in PowerShell 7 and Windows PowerShell 5.1 (20/12/2026): Write-Host
// writes to the host, so `>` creates an empty file and `|` receives nothing.
describe('Write-Host writes to the host, not the success stream', () => {
  it('> shows the text and leaves the file empty', () => {
    const { state, lines } = run(['Write-Host "Bonjour le monde!" > bonjour.txt'], 'windows');
    expect(lines).toEqual(['Bonjour le monde!']);
    const after = processCommand(state, 'Get-Content bonjour.txt', 'windows');
    expect(after.lines.map((l) => l.text).filter(Boolean)).toEqual([]);
  });

  it('the redirection exercise no longer accepts Write-Host', () => {
    expect(validateRedirectionSortie('Write-Host "Bonjour le monde!" > bonjour.txt', 'windows')).toBe(false);
    expect(validateRedirectionSortie('Write-Output "Bonjour le monde!" > bonjour.txt', 'windows')).toBe(true);
  });

  it('Write-Output > still writes into the file', () => {
    const { state, lines } = run(['Write-Output "Bonjour" > bonjour.txt'], 'windows');
    expect(lines).toEqual([]);
    expect(processCommand(state, 'Get-Content bonjour.txt', 'windows').lines.map((l) => l.text)).toEqual(['Bonjour']);
  });
});

describe('curl.exe under PowerShell', () => {
  // Windows PowerShell 5.1: `curl` = Invoke-WebRequest alias, `curl -I` fails;
  // `curl.exe` is the real curl (checked on Windows 11, 20/12/2026).
  it('curl.exe -I answers like curl -I', () => {
    const exe = run(['curl.exe -I https://example.com'], 'windows').lines;
    expect(exe[0]).toMatch(/^HTTP\//);
    expect(exe).toEqual(run(['curl -I https://example.com'], 'windows').lines);
  });
});
