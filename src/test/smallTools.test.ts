/**
 * tr, basename, dirname, pgrep, pidof and ps -o; then the PowerShell objects of
 * psObjects.ts. Expected values: GNU coreutils 9.4 and procps in bash 5.2, and
 * PowerShell 7 on Linux (23 December 2026). GNU's curly quotes are written straight,
 * as everywhere in the engine.
 */
import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

type Env = 'linux' | 'macos' | 'windows';
function run(env: Env, lines: string[]) {
  let state = createInitialState(env);
  let shown: string[] = [];
  let kinds: string[] = [];
  for (const line of lines) {
    const out = processCommand(state, line, env);
    state = out.newState;
    shown = out.lines.map((l) => l.text);
    kinds = out.lines.map((l) => l.type);
  }
  return { shown, kinds, state };
}

describe('tr', () => {
  const file = ["printf 'a;b\\nx  y\\n' > t"];
  it.each([
    ["tr ';' ',' < t", ['a,b', 'x  y']],
    ['cat t | tr a-z A-Z', ['A;B', 'X  Y']],
    ["tr '[:lower:]' '[:upper:]' < t", ['A;B', 'X  Y']],
    ["tr -s ' ' < t", ['a;b', 'x y']],
    ["tr -d ';' < t", ['ab', 'x  y']],
    ["tr -d ';\\n' < t", ['abx  y']],
    ["tr -cd 'a-z' < t", ['abxy']],
    ["echo 'a b' | tr ' ' '\\n'", ['a', 'b']],
    ["echo 'a-b_c' | tr '_-' '  '", ['a b c']],
    ['echo aabbcc | tr -s a-c x-z', ['xyz']],
    ['echo aabb | tr -ds a b', ['b']],
    ['echo hello | tr --delete l', ['heo']],
    ['echo hello | tr --squeeze-repeats l', ['helo']],
    ["echo 'a-b_c' | tr -d -- '-_'", ['abc']],
    ["echo abc | tr '\\141-\\172' 'A-Z'", ['ABC']],
  ])('%s', (line, expected) => expect(run('linux', [...file, line]).shown).toEqual(expected));

  it.each([
    ['echo abc | tr', ['tr: missing operand', "Try 'tr --help' for more information."]],
    ['echo abc | tr a', ["tr: missing operand after 'a'", 'Two strings must be given when translating.', "Try 'tr --help' for more information."]],
    ['echo abc | tr z-a b', ["tr: range-endpoints of 'z-a' are in reverse collating sequence order"]],
    ["echo abc | tr abc ''", ['tr: when not truncating set1, string2 must be non-empty']],
    ["echo abc | tr '[:foo:]' x", ["tr: invalid character class 'foo'"]],
    ['echo abc | tr --foo a', ["tr: unrecognized option '--foo'", "Try 'tr --help' for more information."]],
    ['echo abc | tr -d a b', ["tr: extra operand 'b'", 'Only one string may be given when deleting without squeezing repeats.', "Try 'tr --help' for more information."]],
  ])('%s says what is wrong', (line, expected) => expect(run('linux', [line])).toMatchObject({ shown: expected, kinds: expected.map(() => 'error') }));

  it('keeps an accented letter whole, and explains why it cannot replace one', () => {
    expect(run('linux', ['echo école | tr a-z A-Z']).shown).toEqual(['éCOLE']);
    expect(run('linux', ['echo école | tr é e']).kinds).toEqual(['info']);
  });

  it('does not exist in PowerShell', () => expect(run('windows', ['echo abc | tr a b']).kinds).toContain('error'));
});

describe('basename and dirname', () => {
  it.each([
    ['basename a/b.txt .txt', ['b']], ['basename /', ['/']], ['basename a/b/', ['b']], ['basename -a a/b c/d', ['b', 'd']], ['basename .txt .txt', ['.txt']],
    ['dirname a/b/c', ['a/b']], ['dirname a', ['.']], ['dirname /a', ['/']], ['dirname a/b c/d', ['a', 'c']],
    ['basename', ['basename: missing operand', "Try 'basename --help' for more information."]],
    ['basename a b c', ["basename: extra operand 'c'", "Try 'basename --help' for more information."]],
  ])('%s', (line, expected) => expect(run('linux', [line]).shown).toEqual(expected));
});

describe('finding a process', () => {
  it('pgrep, pidof and ps -o give its number', () => {
    expect(run('linux', ['pgrep node']).shown).toEqual(['2048']);
    expect(run('linux', ['pidof node']).shown).toEqual(['2048']);
    expect(run('linux', ['ps -C node -o pid=']).shown).toEqual([' 2048']);
    expect(run('linux', ['ps -eo pid,comm']).shown[0]).toBe('  PID COMMAND');
    expect(run('linux', ["ps -ef | grep node | awk '{ print $2 }'"]).shown).toEqual(['2048']);
    expect(run('linux', ['pgrep absent']).shown).toEqual([]);
    expect(run('linux', ["pgrep '^node$'"]).shown).toEqual(['2048']);
    expect(run('linux', ["pgrep -f 'node|sshd'"]).shown).toEqual(['2048']);
    expect(run('linux', ["pgrep '(a+)+$'"]).kinds).toEqual(['info']);
    expect(run('linux', ['ps -p 1']).shown).toEqual(['  PID TTY          TIME CMD', '    1 ?        00:00:01 init']);
    expect(run('linux', ['ps -eo comm= --sort=comm']).shown).toEqual(['bash', 'init', 'node', 'ps']);
    expect(run('linux', ['ps -eo pid --no-headers | wc -l']).shown).toEqual(['4']);
    expect(run('linux', ['ps -fp 2048']).shown).toHaveLength(2);
  });

  it('macOS has no pidof, PowerShell has neither', () => {
    // The « info » line says where the command lives (data/elsewhere.ts).
    expect(run('macos', ['pidof node']).kinds).toEqual(['error', 'info']);
    expect(run('windows', ['pgrep node']).kinds).toContain('error');
  });

  it('xargs kill stops it for good', () => {
    expect(run('linux', ['pgrep node | xargs kill', 'pgrep node']).shown).toEqual([]);
  });
});

describe('objects of PowerShell', () => {
  const files = ["Set-Content f.txt 'b x'; Add-Content f.txt 'a x'; Add-Content f.txt 'c'", 'echo a, "b x" > g.txt'];
  it.each([
    ['(Get-Process node).Id', ['2048']],
    ['Get-Process node | Select-Object -ExpandProperty Id', ['2048']],
    ['(Get-Content f.txt | Select-Object -Skip 1).Count', ['2']],
    ['(gc f.txt | measure -Line).Lines', ['3']],
    ['Select-String x f.txt | ForEach-Object { $_.LineNumber }', ['1', '2']],
    ['Select-String x f.txt | % Line', ['b x', 'a x']],
    ['Compare-Object (gc f.txt) (gc g.txt) | ? SideIndicator -eq "=>" | % InputObject', ['a']],
    ['$a = gc f.txt; $b = gc g.txt; (Compare-Object $a $b).InputObject', ['a', 'a x', 'c']],
    ['gc g.txt', ['a', 'b x']],
    ['"-Confirm" > h.txt; ac h.txt "-Raw"; gc h.txt', ['-Confirm', '-Raw']],
    ['(Get-Location).Path', ['C:\\Users\\user']],
    ['Get-Process node | Stop-Process -WhatIf', ['What if: Performing the operation "Stop-Process" on target "node (2048)".']],
  ])('%s', (line, expected) => expect(run('windows', [...files, line]).shown).toEqual(expected));

  it.each([
    // PATH, USERNAME, USERPROFILE, COMPUTERNAME, OS, APPDATA, LOCALAPPDATA: those this terminal knows.
    ['(Get-ChildItem env:).Count', ['7']],
    ['(gc f.txt) -join ";"', ['b x;a x;c']],
    ["(gc f.txt) -match 'x'", ['b x', 'a x']],
    ['(Test-Path f.txt)', ['True']],
    ['New-Item n.txt -ItemType File -Value "salut" | Out-Null; gc n.txt', ['salut']],
    ["New-Item n.txt -Value 'salut' > $null; gc n.txt", ['salut']],
    ["foreach ($p in 'a','b') { New-Item \"$p.log\" -Value \"log $p\" | Out-Null }; gc b.log", ['log b']],
    ['Set-Content f.txt "- a" -Encoding utf8; gc f.txt', ['- a']],
    ['Set-Content f.txt "un","deux" -Encoding utf8; gc f.txt', ['un', 'deux']],
    ['echo "a", "b" > "mon f.txt"; gc "mon f.txt"', ['a', 'b']],
    ['Write-Output "a","b" | Set-Content k.txt; gc k.txt', ['a', 'b']],
    ['gc f.txt | Measure-Object -Line | Select-Object -ExpandProperty Lines', ['3']],
    ['Copy-Item (gci zzz*) Documents', ["Copy-Item: Cannot bind argument to parameter 'Path' because it is null."]],
    ['Get-Process | Select-Object Name | findstr node', ['node']],
    ['mkdir d | Out-Null; cd d; mkdir e | Out-Null; Set-Content a.txt abc -NoNewline; Get-ChildItem | Select-Object Name, Length',
      ['', 'Name  Length', '----  ------', 'e     ', 'a.txt 3', '']],
  ])('%s', (line, expected) => expect(run('windows', [...files, line]).shown).toEqual(expected));

  it('Stop-Process takes what the pipe gives', () => {
    expect(run('windows', ['Get-Process | Where-Object Name -eq node | Stop-Process', '(Get-Process).Name']).shown).not.toContain('node');
  });

  it('several files go into one archive', () => {
    expect(run('windows', [...files, 'Get-ChildItem *.txt | Compress-Archive -DestinationPath t.zip', 'Expand-Archive t.zip out', '(Get-ChildItem out).Name']).shown).toEqual(['f.txt', 'g.txt']);
  });

  it('icacls answers for each file of a pattern', () => {
    const { shown } = run('windows', [...files, 'icacls *.txt']);
    expect(shown.filter((l) => /^[fg]\.txt /.test(l))).toHaveLength(2);
    expect(shown[shown.length - 1]).toBe('Successfully processed 2 files; Failed processing 0 files');
  });
});
