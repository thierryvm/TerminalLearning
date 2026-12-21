/**
 * Ports, sessions, logs and bytes: `ss`, `lsof`, `who`, `last`, `journalctl`,
 * `strings`, `xxd` and their PowerShell equivalents. Expected lines come from
 * the real tools (Ubuntu 24.04, PowerShell 7), captured on 21 December 2026
 * from a hand-made wtmp file, journal and binary file.
 */
import { describe, expect, it } from 'vitest';
import type { MachineActivity } from '../app/data/commands/activity';
import type { TerminalEnv, TerminalState } from '../app/data/commands/types';
import { createInitialState, processCommand } from '../app/data/terminalEngine';

const at = (day: number, hour: number, minute: number) => new Date(2026, 11, day, hour, minute).getTime();
const entry = (time: number, program: string, pid: number, unit: string, priority: number, message: string) => ({ time, program, pid, unit, priority, message });

const ACTIVITY: MachineActivity = {
  boot: at(18, 23, 16),
  kernel: '6.8.0-49-generic',
  logins: [
    { user: 'user', line: 'pts/0', from: '192.168.1.20', start: at(19, 23, 16), end: at(20, 0, 46) },
    { user: 'deploy', line: 'pts/1', from: '203.0.113.7', start: at(20, 23, 16), end: at(20, 23, 20) },
    { user: 'user', line: 'pts/0', from: '192.168.1.20', start: at(21, 22, 16) },
  ],
  sockets: [
    { protocol: 'tcp', localAddress: '127.0.0.1', localPort: 28471, pid: 405, program: 'claude', owner: 'user' },
    { protocol: 'tcp', localAddress: '0.0.0.0', localPort: 2024, pid: 1, program: 'sshd', owner: 'root' },
    { protocol: 'tcp', localAddress: '10.0.0.5', localPort: 22, peer: { address: '203.0.113.7', port: 40112 }, pid: 902, program: 'sshd', owner: 'root' },
  ],
  journal: [
    entry(at(21, 21, 16), 'systemd', 1, 'init.scope', 6, 'Started ssh.service - OpenBSD Secure Shell server.'),
    entry(at(21, 22, 16), 'sshd', 902, 'ssh.service', 6, 'Accepted publickey for user from 192.168.1.20 port 51022 ssh2: ED25519 SHA256:abc'),
    entry(at(21, 22, 46), 'sshd', 950, 'ssh.service', 5, 'Failed password for root from 203.0.113.7 port 40112 ssh2'),
    entry(at(21, 23, 6), 'nginx', 820, 'nginx.service', 3, 'connect() failed (111: Connection refused)'),
  ],
  events: [
    { time: at(21, 22, 16), log: 'Security', provider: 'Microsoft-Windows-Security-Auditing', id: 4624, level: 'Information', message: 'An account was successfully logged on.' },
    { time: at(21, 22, 46), log: 'Security', provider: 'Microsoft-Windows-Security-Auditing', id: 4625, level: 'Information', message: 'An account failed to log on.\n\nAccount Name: admin' },
  ],
};

function run(env: TerminalEnv, commands: string | string[], state: TerminalState = { ...createInitialState(), activity: ACTIVITY }) {
  let result = { lines: [] as { text: string; type: string }[], status: 0 as number | undefined, state };
  for (const command of [commands].flat()) {
    const r = processCommand(result.state, command, env);
    result = { lines: r.lines, status: r.status, state: r.newState };
  }
  return { ...result, out: result.lines.filter((l) => l.type === 'output').map((l) => l.text), errors: result.lines.filter((l) => l.type === 'error').map((l) => l.text) };
}
const withFile = (content: string) => {
  const s = createInitialState();
  const file = { type: 'file' as const, content, permissions: '-rw-r--r--', size: content.length, modified: new Date(2026, 11, 21), owner: 'user', group: 'user' };
  const add = (node: TerminalState['root'], path: string[]): TerminalState['root'] => (path.length === 0
    ? { ...node, children: { ...node.children, 'a.bin': file } }
    : { ...node, children: { ...node.children, [path[0]]: add(node.children[path[0]] as TerminalState['root'], path.slice(1)) } });
  return { ...s, root: add(s.root, s.cwd) } as TerminalState;
};

describe('ss, lsof', () => {
  it('lists the waiting ports in the layout of iproute2', () => {
    expect(run('linux', 'ss -tln').out).toEqual([
      'State  Recv-Q Send-Q Local Address:Port  Peer Address:PortProcess',
      'LISTEN 0      511        127.0.0.1:28471      0.0.0.0:*          ',
      'LISTEN 0      511          0.0.0.0:2024       0.0.0.0:*          ',
    ]);
    expect(run('linux', 'ss -tuln').out[0]).toBe('Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:PortProcess');
    expect(run('linux', 'ss -tn').out[1]).toMatch(/^ESTAB +0 +0 +10\.0\.0\.5:22 +203\.0\.113\.7:40112/);
  });
  it('names the programs of the others only for root', () => {
    expect(run('linux', 'ss -tlnp').out.join('\n')).toContain('users:(("claude",pid=405,fd=3))');
    expect(run('linux', 'ss -tlnp').out.join('\n')).not.toContain('sshd');
    expect(run('linux', 'sudo ss -tlnp').out.join('\n')).toContain('users:(("sshd",pid=1,fd=3))');
    expect(run('linux', 'lsof -i -P -n').out).toHaveLength(2);
    expect(run('linux', 'sudo lsof -i -P -n').out).toHaveLength(4);
  });
  it('a stopped program closes its port', () => {
    const start = createInitialState();
    expect(run('linux', 'ss -tln', start).out).toHaveLength(2);
    expect(run('linux', ['kill 2048', 'ss -tln'], start).out).toHaveLength(1);
    expect(run('linux', ['kill 2048', 'lsof -i :3000'], start)).toMatchObject({ lines: [], status: 1 });
    expect(run('windows', ['Stop-Process -Id 2048', 'Get-NetTCPConnection -LocalPort 3000'], start).status).toBe(1);
  });
  it('macOS has lsof, not ss', () => {
    expect(run('macos', 'ss -tln')).toMatchObject({ status: 127 });
    expect(run('macos', 'lsof -iTCP -sTCP:LISTEN -P -n').out).toHaveLength(2);
  });
});

describe('who, last', () => {
  it('prints the sessions as util-linux does', () => {
    expect(run('linux', 'last').out).toEqual([
      'user     pts/0        192.168.1.20     Mon Dec 21 22:16   still logged in',
      'deploy   pts/1        203.0.113.7      Sun Dec 20 23:16 - 23:20  (00:04)',
      'user     pts/0        192.168.1.20     Sat Dec 19 23:16 - 00:46  (01:30)',
      'reboot   system boot  6.8.0-49-generic Fri Dec 18 23:16   still running',
      '',
      'wtmp begins Fri Dec 18 23:16:00 2026',
    ]);
    expect(run('linux', 'last -2').out).toHaveLength(4);
    expect(run('linux', 'last deploy').out[0]).toMatch(/^deploy/);
    expect(run('linux', 'last -n x')).toMatchObject({ errors: ["last: failed to parse number: 'x'"], status: 1 });
  });
  it('who shows only the open sessions', () => {
    expect(run('linux', 'who').out).toEqual(['user     pts/0        2026-12-21 22:16 (192.168.1.20)']);
    expect(run('linux', 'who -q').out).toEqual(['user', '# users=1']);
    expect(run('macos', 'who').out[0]).toContain('ttys000');
    expect(run('windows', 'query user').out[1]).toContain('12/21/2026 10:16 PM');
  });
});

describe('journalctl', () => {
  const journal = (args: string) => run('linux', `sudo journalctl ${args}`);
  it('filters by unit, level, date, word and number of lines', () => {
    expect(journal('-u ssh').out).toEqual([
      'Dec 21 22:16:00 terminal-lab sshd[902]: Accepted publickey for user from 192.168.1.20 port 51022 ssh2: ED25519 SHA256:abc',
      'Dec 21 22:46:00 terminal-lab sshd[950]: Failed password for root from 203.0.113.7 port 40112 ssh2',
    ]);
    expect(journal('-p err').out).toHaveLength(1);
    expect(journal('-p 3..5').out).toHaveLength(2);
    expect(journal('-n1').out[0]).toContain('nginx[820]');
    expect(journal('-r -n 2').out[0]).toContain('nginx[820]');
    expect(journal('--since "2026-12-21 22:30" --until "2026-12-21 23:00"').out).toHaveLength(1);
    expect(journal('-g failed').out).toHaveLength(2);
    expect(journal('-g Failed').out).toHaveLength(1);
    expect(journal('_PID=950 -o cat').out).toEqual(['Failed password for root from 203.0.113.7 port 40112 ssh2']);
    expect(journal('-u ssh | grep -c Failed').out).toEqual(['1']);
  });
  it('answers like systemd when nothing matches or an option is wrong', () => {
    expect(journal('-u nope')).toMatchObject({ out: ['-- No entries --'], status: 0 });
    expect(journal('-u ssh -g zzz')).toMatchObject({ out: ['-- No entries --'], status: 1 });
    expect(journal('-p bad').errors).toEqual(['Unknown log level bad']);
    expect(journal('--since zzz').errors).toEqual(['Failed to parse timestamp: zzz']);
    expect(journal('foo').errors).toEqual(["Failed to add match 'foo': Invalid argument"]);
    expect(journal('-o zz').errors).toEqual(["Unknown output format 'zz'."]);
    expect(journal('--nope').errors).toEqual(["journalctl: unrecognized option '--nope'"]);
    expect(journal('-u').errors).toEqual(["journalctl: option requires an argument -- 'u'"]);
  });
  it('hides the lines of the system without sudo, and says so', () => {
    const { out, lines } = run('linux', 'journalctl');
    expect(out).toEqual(['-- No entries --']);
    expect(lines[0].text).toBe('Hint: You are currently not seeing messages from other users and the system.');
  });
});

describe('strings, xxd, Format-Hex', () => {
  const binary = withFile('MZ\u0001\u0000Hello world\u0000abc\u0000\u0002secret=42\nfin');
  it('strings keeps the runs of 4 readable characters', () => {
    expect(run('linux', 'strings a.bin', binary).out).toEqual(['Hello world', 'secret=42']);
    expect(run('linux', 'strings -n 3 a.bin', binary).out).toEqual(['Hello world', 'abc', 'secret=42', 'fin']);
    expect(run('linux', 'strings -t x a.bin', binary).out).toEqual(['      4 Hello world', '     15 secret=42']);
    expect(run('linux', 'strings nope').errors).toEqual(["strings: 'nope': No such file"]);
    expect(run('linux', 'strings -n 0 a.bin', binary).errors).toEqual(['strings: minimum string length is too small: 0']);
  });
  it('xxd dumps, cuts and reads back', () => {
    expect(run('linux', 'xxd a.bin', binary).out).toEqual([
      '00000000: 4d5a 0100 4865 6c6c 6f20 776f 726c 6400  MZ..Hello world.',
      '00000010: 6162 6300 0273 6563 7265 743d 3432 0a66  abc..secret=42.f',
      '00000020: 696e 0a                                  in.',
    ]);
    expect(run('linux', 'echo Bonjour | xxd').out).toEqual(['00000000: 426f 6e6a 6f75 720a                      Bonjour.']);
    expect(run('linux', 'echo Bonjour | xxd -c 8').out).toEqual(['00000000: 426f 6e6a 6f75 720a  Bonjour.']);
    expect(run('linux', 'echo Bonjour | xxd -p').out).toEqual(['426f6e6a6f75720a']);
    expect(run('linux', 'xxd -s 4 -l 5 a.bin', binary).out).toEqual(['00000004: 4865 6c6c 6f                             Hello']);
    expect(run('linux', 'echo Bonjour | xxd | xxd -r').out).toEqual(['Bonjour']);
    expect(run('linux', 'echo 426f6e | xxd -r -p').out).toEqual(['Bon']);
    expect(run('linux', 'xxd nope')).toMatchObject({ errors: ['xxd: nope: No such file or directory'], status: 2 });
  });
  it('Format-Hex prints the PowerShell table', () => {
    const { out } = run('windows', 'Format-Hex a.bin -Count 16', binary);
    expect(out.slice(3)).toEqual([
      '          Offset Bytes                                           Ascii',
      '                 00 01 02 03 04 05 06 07 08 09 0A 0B 0C 0D 0E 0F',
      '          ------ ----------------------------------------------- -----',
      '0000000000000000 4D 5A 01 00 48 65 6C 6C 6F 20 77 6F 72 6C 64 00 MZ\uFFFD Hello world ',
      '',
    ]);
    expect(run('windows', 'echo abc | Format-Hex').out.join('\n')).toContain('61 62 63 ');
  });
  it('a chain of dumps stops at the limit of the line', () => {
    const { lines } = run('linux', `cat a.bin${' | xxd'.repeat(12)}`, withFile('x'.repeat(5000)));
    expect(lines.length).toBeLessThan(5);
  });
});

describe('Windows: Get-WinEvent, netstat', () => {
  it('reads a filter table, `;` included', () => {
    const { out, status } = run('windows', "Get-WinEvent -FilterHashtable @{ LogName='Security'; Id=4625 }");
    expect(status).toBe(0);
    expect(out).toContain('12/21/2026 10:46:00 PM        4625 Information      An account failed to log on.…');
    expect(out.join('\n')).not.toContain('4624');
  });
  it('says what is wrong', () => {
    expect(run('windows', 'Get-WinEvent -LogName nope').errors).toEqual(['Get-WinEvent: There is not an event log on the localhost computer that matches "nope".']);
    expect(run('windows', 'Get-WinEvent -LogName System').errors).toEqual(['Get-WinEvent: No events were found that match the specified selection criteria.']);
    expect(run('windows', 'Get-WinEvent -LogName Security -MaxEvents 0').status).toBe(1);
  });
  it('netstat -ano finds the program of a port', () => {
    expect(run('windows', 'netstat -ano | findstr :2024').out).toEqual(['  TCP    0.0.0.0:2024           0.0.0.0:0              LISTENING       1']);
    expect(run('windows', 'xxd a.bin').status).toBe(127);
  });
});

describe('what the review found', () => {
  const journal = (args: string) => run('linux', `sudo journalctl ${args}`);
  it('refuses a pattern that would freeze the page', () => {
    const start = performance.now();
    expect(journal('-g "(\\w+\\s?)+$!"').status).toBe(1);
    expect(journal('-g "(.*)*x"').errors).toHaveLength(1);
    expect(run('linux', 'echo aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa! | grep -P "((a)+b?)*$"').status).not.toBe(0);
    expect(run('windows', `Get-WinEvent -FilterHashtable @{ Id='a${' '.repeat(100_000)}b' }`).out).toEqual([]);
    expect(performance.now() - start).toBeLessThan(2000);
    expect(journal('-g "(failed|accepted) \\w+"').out).toHaveLength(2);
  });
  it('journalctl: optional values, globs, fields and dates', () => {
    expect(journal('-p error').errors).toEqual(['Unknown log level error']);
    expect(journal('-q -u zz').out).toEqual([]);
    expect(journal('-b 0').out).toHaveLength(4);
    expect(journal('-b -u ssh').out).toHaveLength(2);
    expect(journal('-b -1').errors).toEqual(['No journal boot entry found from the specified boot offset (-1).']);
    expect(journal('-u "ss*"').out).toHaveLength(2);
    expect(journal('_PID=902 _PID=950').out).toHaveLength(2);
    expect(journal('_PID=902 SYSLOG_IDENTIFIER=nginx').out).toEqual(['-- No entries --']);
    expect(journal('-n all').out).toHaveLength(4);
    expect(journal('-n +2').out[1]).toContain('Accepted publickey');
    expect(journal('--since "2 months ago" --until "1 hours 5 min ago"').status).toBe(0);
    expect(journal('--since 23:00 --until 22:00').errors).toEqual(['--since= must be before --until=.']);
    expect(run('linux', 'sudo journalctl -u cron', createInitialState()).out[0]).toContain('Started cron.service');
  });
  it('the hint of journalctl goes to the error stream', () => {
    expect(run('linux', 'journalctl 2>/dev/null').lines.map((l) => l.text)).toEqual(['-- No entries --']);
    expect(run('linux', 'journalctl 2>&1 | grep -c Hint').out).toEqual(['1']);
  });
  it('lsof names the machine without -n, and -t gives numbers for kill', () => {
    expect(run('linux', 'lsof -i :3000', createInitialState()).out[1]).toContain('localhost:3000 (LISTEN)');
    expect(run('linux', 'lsof -i :3000 -n', createInitialState()).out[1]).toContain('127.0.0.1:3000 (LISTEN)');
    expect(run('linux', 'lsof -ti :3000', createInitialState()).out).toEqual(['2048']);
  });
  it('PowerShell picks and counts events, not lines of text', () => {
    const one = run('windows', 'Get-WinEvent -LogName Security | Select-Object -First 1').out;
    expect(one).toHaveLength(7);
    expect(one[5]).toContain('4625');
    expect(run('windows', 'Get-WinEvent -LogName Security | Measure-Object').out[1]).toMatch(/: 2$/);
    expect(run('windows', 'Get-NetTCPConnection | Measure-Object').out[1]).toMatch(/: 3$/);
    expect(run('windows', 'Format-Hex a.bin | Select-Object -First 1', withFile('x'.repeat(40))).out).toHaveLength(8);
    expect(run('windows', 'Format-Hex a.bin -Count 0', withFile('abc')).errors).toHaveLength(1);
  });
  it('xxd -r says so when the bytes are not text', () => {
    expect(run('linux', 'echo 89504e47 | xxd -r -p | xxd')).toMatchObject({ out: [], errors: [] });
    expect(run('linux', 'echo 89504e47 | xxd -r -p').lines[0].type).toBe('info');
  });
  it('last and who check their words', () => {
    expect(run('linux', 'last -F').out[1]).toMatch(/23:20:00 2026 {2}\(00:04\)$/);
    expect(run('linux', 'last -i').out[3]).toContain('0.0.0.0');
    expect(run('linux', 'who a b c').errors[0]).toBe("who: extra operand 'c'");
    expect(run('linux', 'last -n 99999999999999').status).toBe(1);
  });
});
