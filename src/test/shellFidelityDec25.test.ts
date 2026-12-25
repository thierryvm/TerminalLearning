/**
 * Gaps found by the 25/12 audit. Every expected line was read from a real shell
 * (bash 5.2 and coreutils 9.4 as a plain user, iputils ping, PowerShell 7.5).
 * macOS wordings follow BSD/zsh and were not replayed on a Mac.
 */
import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '../app/data/terminalEngine';
import type { TerminalEnv } from '../app/data/terminalEngine';

/** Runs the lines in one session and returns what the last one printed. */
function last(env: TerminalEnv, ...commands: string[]): string[] {
  let state = createInitialState(env);
  let printed: string[] = [];
  for (const command of commands) {
    const out = processCommand(state, command, env);
    state = out.newState;
    printed = out.lines.map((l) => l.text);
  }
  return printed;
}

describe("the learner's own permissions are enforced", () => {
  it.each([
    [['echo x >> s'], 'bash: s: Permission denied'],
    [['echo x > s'], 'bash: s: Permission denied'],
    [['cat s'], 'cat: s: Permission denied'],
    [['cp s t'], "cp: cannot open 's' for reading: Permission denied"],
  ])('chmod 000 shuts the owner out: %s', (commands, message) => {
    expect(last('linux', 'touch s', 'chmod 000 s', ...commands)).toEqual([message]);
  });

  it('a read-only file refuses a redirection but not touch', () => {
    expect(last('linux', 'touch s', 'chmod 444 s', 'echo y > s')).toEqual(['bash: s: Permission denied']);
    expect(last('linux', 'touch s', 'chmod 444 s', 'touch s')).toEqual([]);
  });

  it('a folder without x cannot be entered, and can again once x is back', () => {
    expect(last('linux', 'mkdir d', 'chmod 600 d', 'cd d')).toEqual(['bash: cd: d: Permission denied']);
    expect(last('linux', 'mkdir d', 'chmod 600 d', 'chmod 755 d', 'cd d', 'pwd')).toEqual(['/home/user/d']);
  });

  it('a script that cannot be read does not run', () => {
    expect(last('linux', 'touch x.sh', 'chmod 111 x.sh', './x.sh')).toEqual(['bash: ./x.sh: Permission denied']);
  });
});

describe('unknown options are refused', () => {
  it.each(['uname', 'date', 'whoami'])('%s -x', (command) => {
    expect(last('linux', `${command} -x`)).toEqual([`${command}: invalid option -- 'x'`, `Try '${command} --help' for more information.`]);
  });

  it('git -v prints the version; rev-parse is not called unknown', () => {
    expect(last('linux', 'git -v')[0]).toMatch(/^git version /);
    expect(last('linux', 'git rev-parse HEAD')[0]).not.toContain('not a git command');
  });
});

describe('ping speaks like each system', () => {
  it('Linux: iputils header, numbering from 1, round-trip summary', () => {
    const lines = last('linux', 'ping -c 2 8.8.8.8');
    expect(lines[0]).toBe('PING 8.8.8.8 (8.8.8.8) 56(84) bytes of data.');
    expect(lines[1]).toBe('64 bytes from 8.8.8.8: icmp_seq=1 ttl=54 time=12.3 ms');
    expect(lines).toContain('2 packets transmitted, 2 received, 0% packet loss, time 1001ms');
    expect(lines[lines.length - 1]).toBe('rtt min/avg/max/mdev = 11.800/12.050/12.300/0.250 ms');
  });

  it('macOS keeps the BSD form', () => {
    expect(last('macos', 'ping -c 2 8.8.8.8')[0]).toBe('PING 8.8.8.8 (8.8.8.8): 56 data bytes');
  });
});

describe('PowerShell', () => {
  it('prints $HOME and a quoted text with a doubled quote', () => {
    expect(last('windows', '$HOME')).toEqual(['C:\\Users\\user']);
    expect(last('windows', "'it''s'")).toEqual(["it's"]);
  });

  it('honours Select-String -CaseSensitive, on a file and in a pipe', () => {
    expect(last('windows', 'Select-String mes documents/notes.txt').length).toBe(1);
    expect(last('windows', 'Select-String mes documents/notes.txt -CaseSensitive')).toEqual([]);
    expect(last('windows', 'Get-Content documents/notes.txt | Select-String mes -CaseSensitive')).toEqual([]);
  });
});

describe('archives with read-only files and folders', () => {
  const archive = ['mkdir src', 'mkdir src/ro', 'touch src/ro/f', 'touch src/k', 'chmod 444 src/k', 'chmod 555 src/ro', 'tar -cf a.tar -C src .', 'mkdir o', 'tar -xf a.tar -C o'];

  it('fills a read-only folder before sealing it', () => {
    expect(last('linux', ...archive)).toEqual([]);
    expect(last('linux', ...archive, 'ls o/ro')).toEqual(['f']);
    expect(last('linux', ...archive, 'touch o/ro/new')).toEqual(["touch: cannot touch 'o/ro/new': Permission denied"]);
  });

  it('replaces a read-only file, but not one held by a read-only folder', () => {
    const again = last('linux', ...archive, 'tar -xf a.tar -C o');
    expect(again.join('\n')).toContain('ro/f');
    expect(again.join('\n')).not.toMatch(/\bk:/);
  });
});
