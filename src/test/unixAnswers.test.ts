import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

/**
 * Read on 27 December 2026 on Ubuntu 24.04: coreutils 9.4, procps-ng 4.0.4,
 * findutils 4.9, bash 5.2 and zsh 5.9. macOS: Apple's own pages, no Mac at hand.
 */
function play(env: 'linux' | 'macos', ...lines: string[]): string[] {
  let state = createInitialState(env);
  let shown: string[] = [];
  for (const line of lines) {
    const result = processCommand(state, line, env);
    state = result.newState;
    shown = result.lines.map((l) => l.text);
  }
  return shown;
}
const linux = (...lines: string[]) => play('linux', ...lines);
const macos = (...lines: string[]) => play('macos', ...lines);

describe('sort and uniq', () => {
  it.each([
    ['sort -n -V', '-nV'], ['sort -Mn', '-Mn'], ['sort -n -h', '-hn'], ['sort -d -n', '-dn'], ['sort -Cc', '-cC'], ['sort -k1,1nV', '-nV'],
  ])('%s: these options do not go together', (line, letters) => {
    expect(linux(`printf '10\\n9\\n' | ${line}`)).toEqual([`sort: options '${letters}' are incompatible`]);
  });

  it.each([
    ["printf '0x1F\\n20\\nnan\\n-inf\\ninf\\n1e3\\nabc\\n5\\n0x2\\n' | sort -g", ['abc', 'nan', '-inf', '0x2', '5', '20', '0x1F', '1e3', 'inf']],
    ["printf '3K\\nM\\n2G\\n1M\\nK\\n5\\nabc\\n0\\n1T\\n' | sort -h", ['0', 'abc', 'K', 'M', '5', '3K', '1M', '2G', '1T']],
    ["printf 'b\\nA\\na\\nB\\n' | sort", ['a', 'A', 'b', 'B']],
    ["printf 'b\\nA\\na\\nB\\n' | LC_ALL=C sort", ['A', 'B', 'a', 'b']],
    ["printf 'b\\nA\\na\\nB\\n' | LC_ALL=C sort -f", ['A', 'a', 'B', 'b']],
    ["printf 'b\\na\\n' | sort --rev", ['b', 'a']],
    ["printf 'a\\na\\nb\\n' | uniq -D -u", ['a']],
  ])('%s', (line, shown) => expect(linux(line)).toEqual(shown));

  it('LC_ALL=C only counts for its own command', () => {
    const file = "printf 'b\\nA\\na\\n' > l";
    expect(linux(file, 'LC_ALL=C sort l')).toEqual(['A', 'a', 'b']);
    expect(linux(file, 'LC_ALL=C sort l', 'sort l')).toEqual(['a', 'A', 'b']);
    expect(linux(file, 'cat l | LC_ALL=C sort', 'echo "[$LC_ALL]"')).toEqual(['[]']);
  });

  it('two options with the same start', () => {
    expect(linux('ls --al')).toEqual(["ls: option '--al' is ambiguous; possibilities: '--all' '--almost-all'", "Try 'ls --help' for more information."]);
  });

  it('Linux tells WC from wc after a pipe too', () => {
    expect(linux('ls | WC -l').join()).toMatch(/^WC: /);
  });
});

describe('awk, kill and find', () => {
  it('exit 3 is what the shell receives', () => {
    expect(linux("printf '1\\n2\\n3\\n' | awk '$1==2 { exit 3 } { print } END { print \"end\" }'")).toEqual(['1', 'end']);
    expect(linux("printf '1\\n2\\n' | awk '$1==2 { exit 3 }'", 'echo $?')).toEqual(['3']);
  });

  it('kill -l turns numbers into names, and names into numbers', () => {
    expect(linux('kill -l 15 9 1')).toEqual(['TERM', 'KILL', 'HUP']);
    expect(linux('kill -l SIGTERM RTMIN 34 0 EXIT 143')).toEqual(['15', '34', 'RTMIN', 'EXIT', '0', 'TERM']);
    expect(macos('kill -l 10 TERM 99')).toEqual(['BUS', '15', '99']);
  });

  it('a suspended process waits for -CONT', () => {
    expect(linux('kill -STOP 2048', 'ps -p 2048 -o stat=')).toEqual(['Tl']);
    expect(linux('kill -STOP 2048', 'kill 2048', 'ps -p 2048 -o stat=')).toEqual(['Tl']);
    expect(linux('kill -STOP 2048', 'kill 2048', 'kill -CONT 2048', 'ps -p 2048 -o stat=')).toEqual([]);
    expect(linux('killall -STOP node', 'kill -9 2048', 'ps -p 2048 -o stat=')).toEqual([]);
    // 17 is STOP on macOS, 19 on Linux.
    expect(macos('kill -17 2048', 'ps aux | grep node').join()).toContain(' Tl ');
  });

  it('find on macOS wants its starting folder', () => {
    expect(macos('find -name a.txt')[0]).toBe('find: illegal option -- n');
    expect(macos('touch a', 'chmod 700 a', 'find . -type f -perm +111')).toContain('./a');
  });

  it('find names an unquoted pattern only when the file exists', () => {
    expect(linux('find . -name x y')).toEqual(["find: paths must precede expression: `y'"]);
    expect(linux('touch y', 'find . -name x y')).toHaveLength(2);
  });

  it('tail -r -c on macOS turns the lines around too', () => {
    expect(macos("printf 'un\\ndeux\\ntrois\\n' > t", 'tail -r -c 11 t')).toEqual(['trois', 'deux']);
  });
});

describe('ps of Linux', () => {
  const heads = { short: '  PID TTY          TIME CMD', full: 'UID        PID  PPID  C STIME TTY          TIME CMD', user: 'USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND', bsd: '  PID TTY      STAT   TIME COMMAND' };
  it.each([
    ['ps', 'short', [1234, 2048, 5678]], ['ps -e', 'short', [1, 1234, 2048, 5678]], ['ps -e -f', 'full', [1, 1234, 2048, 5678]], ['ps -efw', 'full', [1, 1234, 2048, 5678]],
    ['ps -A -f', 'full', [1, 1234, 2048, 5678]], ['ps -f', 'full', [1234, 2048, 5678]], ['ps -p 1 -f', 'full', [1]], ['ps -f -C bash', 'full', [1234]], ['ps -fp 1,2048', 'full', [1, 2048]],
    ['ps u', 'user', [1234, 2048, 5678]], ['ps au', 'user', [1234, 2048, 5678]], ['ps -e u', 'user', [1, 1234, 2048, 5678]], ['ps u -p 2048', 'user', [2048]], ['ps -u', 'user', [1234, 2048, 5678]],
    ['ps 2048', 'bsd', [2048]], ['ps ax', 'bsd', [1, 1234, 2048, 5678]], ['ps x', 'bsd', [1234, 2048, 5678]],
    ['ps -p 1 -p 2048', 'short', [1, 2048]], ['ps -C node -C bash', 'short', [1234, 2048]], ['ps -C zork', 'short', []],
    ['ps aux k -pid', 'user', [5678, 2048, 1234, 1]], ['ps -ef --sort=-pid', 'full', [5678, 2048, 1234, 1]],
  ] as const)('%s', (line, shape, pids) => {
    const [head, ...rows] = linux(line);
    expect(head).toBe(heads[shape]);
    expect(rows.map((r) => Number(r.trim().split(/\s+/)[shape === 'full' || shape === 'user' ? 1 : 0]))).toEqual(pids);
  });

  it('-o chooses the columns and their headings', () => {
    expect(linux('ps -o pid=N,comm -p 2048')).toEqual(['    N COMMAND', ' 2048 node']);
    expect(linux('ps -o pid= -o comm= -p 2048')).toEqual([' 2048 node']);
    expect(linux('ps -eo comm,pid | head -n 2')).toEqual(['COMMAND           PID', 'init                1']);
    expect(linux('ps -ef --no-headers')).toHaveLength(4);
  });

  it.each([
    ['ps --sort=zork', 'unknown sort specifier'], ['ps -p abc', 'process ID list syntax error'], ['ps -p 0', 'process ID out of range'], ['ps -o', 'format specification must follow -o'],
    ['ps -o zork', 'unknown user-defined format specifier "zork"'], ['ps -p', 'list of process IDs must follow -p'], ['ps -C', 'list of command names must follow -C'], ['ps k', "long sort specification must follow 'k'"],
    ['ps -u zork', 'user name does not exist'], ['ps -f u', 'conflicting format options'],
  ])('%s: the error of procps', (line, why) => expect(linux(line).slice(0, 4)).toEqual([`error: ${why}`, '', 'Usage:', ' ps [options]']));
});

it('sudo --help shows the help of sudo, and does not look for a command of that name', () => {
  expect(linux('sudo --help')).toEqual(linux('man sudo'));
  expect(macos('sudo -h')).toEqual(macos('man sudo'));
  expect(linux('sudo -E ls')).toEqual(["L'option -E de sudo n'est pas simulée dans ce terminal d'entraînement."]);
});

describe('ps, kill and find, once more', () => {
  it.each([
    ['ps -p $$', ['  PID TTY          TIME CMD', ' 1234 pts/0    00:00:00 bash']], ['ps --version', ['ps from procps-ng 4.0.4']], ['ps -u 99999', ['  PID TTY          TIME CMD']],
    ['ps -o user:10,pid -p 1', ['USER         PID', 'root           1']], ['ps -o args -p 1', ['COMMAND', '/sbin/init']], ['ps -u 0 -o pid=', ['    1']],
    ['kill -nTERM 999999', ['bash: kill: nTERM: invalid signal specification']], ['ps -V', ['ps from procps-ng 4.0.4']], ['ps -o comm:2,pid -p 1234', ['COMMAND PID', 'ba  1234']],
    ['kill -sigterm 999999', ['bash: kill: igterm: invalid signal specification']], ['kill -s9 999999', ['bash: kill: s9: invalid signal specification']],
    ["printf '1,5\\n1.5\\n12\\n' | LC_ALL=C sort -n", ['1,5', '1.5', '12']],
  ] as [string, string[]][])('%s', (line, said) => expect(linux(line)).toEqual(said));

  it('ps names an unknown long option, and says when a column is not played', () => {
    expect(linux('ps --zork')[0]).toBe('error: unknown gnu long option');
    expect(linux('ps -o pid:0')[0]).toBe('error: column widths must be unsigned decimal numbers');
    expect(linux("ps -o '%p %c'")[0]).toMatch(/n'est pas simulée/);
  });

  it('find -size: rounded up on Linux, to the byte on macOS', () => {
    const files = ['mkdir t', 'touch t/vide', 'printf abc > t/a'];
    expect(linux(...files, 'find t -type f -size -1M')).toEqual(['t/vide']);
    expect(macos(...files, 'find t -type f -size -1M').sort()).toEqual(['t/a', 't/vide']);
  });

  it('macOS knows its own signals by name', () => {
    expect(macos('kill -INFO 2048', 'ps -p 2048').join(' ')).toMatch(/node/);
    expect(macos('kill -EMT 2048')).toEqual([]);
  });

  it('a script called where still runs', () => {
    expect(linux('mkdir -p bin', "printf '#!/bin/bash\\necho ici\\n' > bin/where", 'chmod +x bin/where', 'PATH=$HOME/bin:$PATH', 'where')).toEqual(['ici']);
  });
});
