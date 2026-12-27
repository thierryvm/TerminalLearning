import { describe, it, expect } from 'vitest';
import { createInitialState, processCommand } from '../app/data/terminalEngine';
import type { TerminalEnv, TerminalState, OutputLine } from '../app/data/commands/types';

/**
 * diff (GNU diffutils 3.10), Compare-Object and Where-Object (PowerShell 7.7).
 * Every expected value below was captured in a real shell on the same two
 * files: x.txt = a b c, y.txt = a c d (one word per line).
 */
function setup(): TerminalState {
  const cmd = 'echo a > x.txt; echo b >> x.txt; echo c >> x.txt; echo a > y.txt; echo c >> y.txt; echo d >> y.txt';
  return processCommand(createInitialState(), cmd, 'linux').newState;
}

function run(cmd: string, env: TerminalEnv): { lines: OutputLine[]; status: number | undefined } {
  const r = processCommand(setup(), cmd, env);
  return { lines: r.lines, status: r.status };
}

const texts = (lines: OutputLine[]) => lines.map((l) => l.text);

describe('diff (Linux, macOS)', () => {
  it.each(['linux', 'macos'] as const)('prints the normal format and exits 1 when files differ (%s)', (env) => {
    const { lines, status } = run('diff x.txt y.txt', env);
    expect(texts(lines)).toEqual(['2d1', '< b', '3a3', '> d']);
    expect(status).toBe(1);
  });

  it('prints nothing and exits 0 for identical files', () => {
    const { lines, status } = run('diff x.txt x.txt', 'linux');
    expect(texts(lines).filter(Boolean)).toEqual([]);
    expect(status).toBe(0);
  });

  it('-q and -s print one sentence', () => {
    expect(texts(run('diff -q x.txt y.txt', 'linux').lines)).toEqual(['Files x.txt and y.txt differ']);
    expect(run('diff -q x.txt y.txt', 'linux').status).toBe(1);
    expect(texts(run('diff -s x.txt x.txt', 'linux').lines)).toEqual(['Files x.txt and x.txt are identical']);
  });

  it('a change of one line is a "c" hunk', () => {
    const s = processCommand(setup(), 'echo a > z.txt; echo B >> z.txt; echo c >> z.txt', 'linux').newState;
    // Real: diff x.txt z.txt -> 2c2 / < b / --- / > B ; diff -i x.txt z.txt -> nothing, exit 0
    expect(texts(processCommand(s, 'diff x.txt z.txt', 'linux').lines)).toEqual(['2c2', '< b', '---', '> B']);
    expect(processCommand(s, 'diff -i x.txt z.txt', 'linux').status).toBe(0);
  });

  it('reads standard input for "-"', () => {
    expect(texts(run('cat x.txt | diff - y.txt', 'linux').lines)).toEqual(['2d1', '< b', '3a3', '> d']);
  });

  it('reports usage errors like GNU diff, exit 2', () => {
    const tryHelp = "diff: Try 'diff --help' for more information.";
    const cases: [string, string][] = [
      ['diff', "diff: missing operand after 'diff'"],
      ['diff x.txt', "diff: missing operand after 'x.txt'"],
      ['diff x.txt y.txt z', "diff: extra operand 'z'"],
      ['diff -k x.txt y.txt', "diff: invalid option -- 'k'"],
      ['diff --foo x.txt y.txt', "diff: unrecognized option '--foo'"],
    ];
    for (const [cmd, first] of cases) {
      const { lines, status } = run(cmd, 'linux');
      expect(texts(lines), cmd).toEqual([first, tryHelp]);
      expect(status, cmd).toBe(2);
    }
  });

  it('a missing file, or a file compared with a folder, is an error with exit 2', () => {
    expect(texts(run('diff x.txt nope.txt', 'linux').lines)).toEqual(['diff: nope.txt: No such file or directory']);
    const dir = run('diff x.txt Documents', 'linux');
    expect(texts(dir.lines)).toEqual(['diff: Documents/x.txt: No such file or directory']);
    expect(dir.status).toBe(2);
  });

  it('says plainly when an option is not simulated', () => {
    const { lines } = run('diff -u x.txt y.txt', 'linux');
    expect(lines).toHaveLength(1);
    expect(lines[0].type).toBe('info');
  });
});

describe('Compare-Object (Windows)', () => {
  const header = ['', 'InputObject SideIndicator', '----------- -------------'];

  it('lists what only one side has: the difference first, then the reference', () => {
    expect(texts(run('Compare-Object (Get-Content x.txt) (Get-Content y.txt)', 'windows').lines))
      .toEqual([...header, 'd           =>', 'b           <=', '']);
  });

  it('-IncludeEqual adds the shared lines; -ExcludeDifferent keeps only them', () => {
    expect(texts(run('Compare-Object (gc x.txt) (gc y.txt) -IncludeEqual', 'windows').lines))
      .toEqual([...header, 'a           ==', 'c           ==', 'd           =>', 'b           <=', '']);
    expect(texts(run('Compare-Object -ReferenceObject (gc x.txt) -DifferenceObject (gc y.txt) -ExcludeDifferent', 'windows').lines))
      .toEqual([...header, 'a           ==', 'c           ==', '']);
  });

  it('prints nothing for identical lists', () => {
    expect(texts(run('Compare-Object (gc x.txt) (gc x.txt)', 'windows').lines).filter(Boolean)).toEqual([]);
  });

  it('without Get-Content, compares the names themselves (diff and compare are aliases)', () => {
    for (const cmd of ['Compare-Object x.txt y.txt', 'compare x.txt y.txt', 'diff x.txt y.txt']) {
      expect(texts(run(cmd, 'windows').lines), cmd).toEqual([...header, 'y.txt       =>', 'x.txt       <=', '']);
    }
  });

  it('resolves parameter prefixes like PowerShell 7.7', () => {
    // Real: -r/-d/-i/-e resolve; -c is ambiguous (Culture, CaseSensitive).
    expect(texts(run('Compare-Object -r x.txt -d y.txt -i', 'windows').lines)).toEqual([...header, 'y.txt       =>', 'x.txt       <=', '']);
    expect(texts(run('Compare-Object x.txt y.txt -c', 'windows').lines))
      .toEqual(["Compare-Object: Parameter cannot be processed because the parameter name 'c' is ambiguous. Possible matches include: -Culture -CaseSensitive."]);
    expect(texts(run('Compare-Object x.txt y.txt -p', 'windows').lines))
      .toEqual(["Compare-Object: Parameter cannot be processed because the parameter name 'p' is ambiguous. Possible matches include: -Property -PassThru -ProgressAction -PipelineVariable."]);
  });

  it('says plainly what is not simulated: real parameters, variables', () => {
    for (const cmd of ['Compare-Object x.txt y.txt -PassThru', 'Compare-Object $r (Get-Content y.txt)']) {
      expect(run(cmd, 'windows').lines.map((l) => l.type), cmd).toEqual(['info']);
    }
  });

  it('reports a missing list, an unknown parameter and a missing file', () => {
    expect(texts(run('Compare-Object (gc x.txt)', 'windows').lines))
      .toEqual(['Compare-Object: Cannot process command because of one or more missing mandatory parameters: DifferenceObject.']);
    expect(texts(run('Compare-Object (gc x.txt) (gc y.txt) -Foo', 'windows').lines))
      .toEqual(["Compare-Object: A parameter cannot be found that matches parameter name 'Foo'."]);
    const missing = texts(run('Compare-Object (gc x.txt) (gc nope.txt)', 'windows').lines);
    expect(missing).toHaveLength(1);
    expect(missing[0]).toMatch(/^Get-Content: Cannot find path '.*nope\.txt' because it does not exist\.$/);
  });
});

describe('Where-Object on text lines (Windows)', () => {
  const where = (cond: string) => texts(run(`Get-Content x.txt | Where-Object ${cond}`, 'windows').lines).filter(Boolean);

  it('filters lines with the comparison operators', () => {
    expect(where("{ $_ -match 'b|c' }")).toEqual(['b', 'c']);
    expect(where("{ $_ -like '*a*' }")).toEqual(['a']);
    expect(where("{ $_ -notmatch 'a' }")).toEqual(['b', 'c']);
    expect(where("{ $_ -eq 'C' }")).toEqual(['c']);
    expect(where("{ $_ -ne 'a' }")).toEqual(['b', 'c']);
    expect(where("{ $_ -gt 'b' }")).toEqual(['c']);
    expect(where("{ $_ -cmatch 'B' }")).toEqual([]);
    expect(where('{ $_.Length -gt 0 }')).toEqual(['a', 'b', 'c']);
    expect(where('Length -gt 0')).toEqual(['a', 'b', 'c']);
  });

  it('the "?" alias works the same', () => {
    expect(texts(run("gc x.txt | ? { $_ -notlike '*a*' }", 'windows').lines).filter(Boolean)).toEqual(['b', 'c']);
  });

  it('an invalid wildcard class is an error, not a crash', () => {
    const lines = run("Get-Content x.txt | Where-Object { $_ -like '[z-a]' }", 'windows').lines;
    expect(lines[0].type).toBe('error');
    expect(lines[0].text).toBe('WildcardPatternException: The specified wildcard character pattern is not valid: [z-a]');
  });

  it('an invalid pattern is an error', () => {
    const lines = run("Get-Content x.txt | Where-Object { $_ -match '(' }", 'windows').lines;
    expect(lines[0].type).toBe('error');
    expect(lines[0].text).toMatch(/^OperationStopped: Invalid pattern '\('/);
  });

  it('combines conditions', () => {
    const lines = run("Set-Content l.txt \"un`ndeux`ntrois\"; Get-Content l.txt | Where-Object { $_ -eq 'un' -or $_ -match 'x$' }", 'windows').lines;
    expect(lines.map((l) => l.text)).toEqual(['un', 'deux']);
  });

  it('reads the properties of a process, and says plainly which one is not simulated', () => {
    const lines = run('Get-Process | Where-Object { $_.Id -gt 2000 }', 'windows').lines;
    expect(lines.slice(3, -1).map((l) => l.text.trim().split(/\s+/).slice(4))).toEqual([['2048', '1', 'node'], ['5678', '1', 'pwsh']]);
    expect(run('Get-Process | Where-Object { $_.StartTime }', 'windows').lines.map((l) => l.type)).toEqual(['info']);
  });
});
