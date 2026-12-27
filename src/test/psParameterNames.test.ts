import { describe, expect, it } from 'vitest';
import { SHORTENED } from '@/app/data/commands/psNames';
import { CMDLET_FACTS } from '@/app/data/manual/cmdletFacts';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

/** Every expected text below was read in PowerShell 7.7 on 27 December 2026. */
function play(...lines: string[]): string[] {
  let state = createInitialState('windows');
  let shown: string[] = [];
  for (const line of lines) {
    const result = processCommand(state, line, 'windows');
    state = result.newState;
    shown = result.lines.map((l) => l.text);
  }
  return shown;
}

describe('parameters of the cmdlets', () => {
  it.each([...SHORTENED.values()].filter((c) => c.name in CMDLET_FACTS).map((c) => [c.name, c] as const))('%s: the names PowerShell gives', (name, cmdlet) => {
    const facts: readonly { name: string; type?: string }[] = CMDLET_FACTS[name as keyof typeof CMDLET_FACTS].parameters;
    const known = [...cmdlet.own, ...(cmdlet.fileSystem ?? [])];
    const all = [...known.map((p) => p.name.toLowerCase()), ...(cmdlet.shouldProcess ? ['whatif', 'confirm'] : [])];
    expect(all.sort()).toEqual(facts.map((p) => p.name.toLowerCase()).sort());
    for (const p of known) {
      const fact = facts.find((f) => f.name.toLowerCase() === p.name.toLowerCase());
      expect([p.name, Boolean(p.type)]).toEqual([p.name, fact?.type !== 'SwitchParameter']);
    }
  });

  it.each([
    ['1,2,3 | select -f 2', ['1', '2']],
    ['1,2,3 | select -First:2', ['1', '2']],
    ['1,2,3 | sort -des', ['3', '2', '1']],
    ['1,2|%{$_*2}', ['2', '4']],
    ['1,2|?{$_ -gt 1}', ['2']],
    ["'a b','c' | measure -w", ['', 'Lines Words Characters Property', '----- ----- ---------- --------', '          3            ', '']],
    ["'abc' | where Length -e 3", ['abc']],
    ["1,'a',2,'b','c' | Get-Unique -OnType", ['1', 'a', '2', 'b']],
    ["'a,b','c,d' | ForEach-Object Split ','", ['a', 'b', 'c', 'd']],
    ['(1..5 | Measure-Object -AllStats).StandardDeviation', ['1.58113883008419']],
  ])('%s', (line, shown) => expect(play(line)).toEqual(shown));

  it.each([
    ['1,2,3 | select -s 2', "Select-Object: Parameter cannot be processed because the parameter name 's' is ambiguous. Possible matches include: -Skip -SkipLast -SkipIndex."],
    ['1,2,3 | measure -Zork', "Measure-Object: A parameter cannot be found that matches parameter name 'Zork'."],
    ['Stop-Process -w', "Stop-Process: Parameter cannot be processed because the parameter name 'w' is ambiguous. Possible matches include: -WarningAction -WarningVariable -WhatIf."],
    ['Get-Process -i', "Get-Process: Parameter cannot be processed because the parameter name 'i' is ambiguous. Possible matches include: -Id -InputObject -IncludeUserName -InformationAction -InformationVariable."],
  ])('%s: the error of PowerShell', (line, message) => expect(play(line)).toEqual([message]));

  it('leaves alone a value that looks like a parameter', () => {
    expect(play("Set-Content a.txt 'x'", "Add-Content a.txt '-l'", 'Get-Content a.txt')).toEqual(['x', '-l']);
    expect(play("Write-Output 'a | select -f 2'")).toEqual(['a | select -f 2']);
  });
});

describe('what the content cmdlets write', () => {
  it.each(["'x' | Set-Content a.txt -WhatIf", "'x' | Add-Content a.txt -wh", "'x' | Out-File a.txt -WhatIf", "Set-Content a.txt 'x','y' -WhatIf", "Get-Content a.txt | Out-File a.txt -WhatIf"])('%s says it, and writes nothing', (line) => {
    expect(play("Set-Content a.txt 'before'", line).join()).toMatch(/^What if: Performing the operation "(?:Set Content|Add Content|Output to File)" on target "(?:Path: C:\\Users\\user\\)?a\.txt"\.$/);
    expect(play("Set-Content a.txt 'before'", line, 'Get-Content a.txt')).toEqual(['before']);
  });

  it('-PassThru gives each value back, once for each file', () => {
    expect(play("Set-Content a.txt 'a','b' -PassThru")).toEqual(['a', 'b']);
    expect(play('mkdir w', 'cd w', "Set-Content a.txt '1'", "Set-Content b.txt '2'", "'x','y' | Set-Content *.txt -PassThru")).toEqual(['x', 'x', 'y', 'y']);
  });

  it.each(["'end' | Add-Content *.txt", "Add-Content *.txt 'end'"])('%s adds to every file', (line) => {
    const before = ['mkdir w', 'cd w', "Set-Content a.txt '1'", "Set-Content b.txt '2'", line];
    expect(play(...before, 'Get-Content a.txt')).toEqual(['1', 'end']);
    expect(play(...before, 'Get-Content b.txt')).toEqual(['2', 'end']);
  });

  it('-NoNewline puts the values end to end', () => {
    expect(play("'x','y' | Set-Content a.txt -NoNewline", 'Get-Content a.txt')).toEqual(['xy']);
  });

  it('an empty line counts, even first', () => {
    expect(play("'','b','a' | sort | measure")[1]).toBe('Count             : 3');
  });
});

/** Our own words: PowerShell would wait, or answer nothing. */
it.each([
  ['Measure-Object', 'Measure-Object attend des lignes par le pipe. Par exemple : Get-ChildItem | Measure-Object'],
  ['select -First 2', 'select attend des lignes par le pipe. Par exemple : Get-ChildItem | select Name'],
  ['? Length -gt 1', '? attend des lignes par le pipe. Par exemple : Get-ChildItem | ? Length -gt 100'],
])('%s without a pipe says what it is missing', (line, said) => {
  expect(play(line)).toEqual([said]);
});

describe('Get-Content, and errors one asks not to see', () => {
  const file = "Set-Content o.txt 'un','deux','trois'";
  it.each([
    ['Get-Content o.txt -Total 2', ['un', 'deux']], ['Get-Content o.txt -Ta 1', ['trois']],
    ['Get-Content o.txt | ForEach-Object -Args 0,1 -MemberName Substring', ['u', 'd', 't']],
    ['Get-Content nada.txt -ErrorAction SilentlyContinue', []], ['Remove-Item nada -ea 0', []], ['Get-Process zork -ErrorAction Ignore', []],
    ['1,2,3 | select -Skip 1', ['2', '3']], ['1,2,3 | select -Skip 1 -First 1', ['2']],
    ["Set-Content g.txt 'a','b' -NoNewline -PassThru", ['a', 'b']], ['"pid $PID"', ['pid 5678']],
    ['Get-Item nada -ErrorAction SilentlyContinue || Write-Output "absent"', ['absent']], ['Get-Item nada -ea 0; $?', ['False']], ["Get-ChildItem nada -ErrorAction 'SilentlyContinue' | Select-Object Name", []],
    ["'y' | Out-File o.txt -NoClobber -Append; Get-Content o.txt -Tail 1", ['y']], ['"pid ${PID}"', ['pid 5678']],
    ['Get-Process noth* | Stop-Process', []], ['Stop-Process -Name noth*', []],
  ] as [string, string[]][])('%s', (line, said) => expect(play(file, line)).toEqual(said));

  it.each([
    ['Get-Content o.txt -T 1', /parameter name 'T' is ambiguous. Possible matches include: -TotalCount -Tail\./], ['Get-Content o.txt -TotalCount 1 -Tail 1', /TotalCount and Tail cannot be used together/],
    ['Get-Content o.txt -Raw -Tail 1', /The 'Raw' and 'Tail' parameters cannot be specified in the same command/], ['Get-Content o.txt -TotalCount abc', /Cannot convert value "abc" to type "System.Int64"/],
    ['Get-Content o.txt -Tail -1', /The -1 argument is less than the minimum allowed range of 0/], ['Get-Process -Id abc', /Cannot convert value "abc" to type "System.Int32"/],
    ['Get-Process -PID 999999', /process identifier 999999/], ["'x' | Set-Content *.zzz", /An object at the specified path \*\.zzz does not exist/], ["'y' | Out-File o.txt -NoClobber", /o\.txt' already exists/],
    ['Get-Content nada.txt -ErrorAction Stop', /Cannot find path/],
    ['Get-ChildItem . -Recurce -ErrorAction SilentlyContinue', /parameter name 'Recurce'/], ['Get-Zork -ea 0', /commande introuvable/], ['Get-Content o.txt -Tail abc -ea 0', /Cannot bind parameter 'Tail'/],
    ['Get-ChildItem . -ea zork', /Cannot bind parameter 'ErrorAction'/], ['$pid = 12', /^Cannot overwrite variable PID because it is read-only or constant\.$/],
  ] as [string, RegExp][])('%s: the error of PowerShell', (line, why) => {
    const said = play(file, line);
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(why);
  });

  it('the value of a parameter is not the name of the file', () => {
    expect(play("'x' | Out-File -Encoding utf8 h.txt", 'Get-Content h.txt')).toEqual(['x']);
  });

  it('counts and adds processes, and the rows of a list kept by tee', () => {
    expect(play('Get-Process -Name pwsh | Measure-Object CPU -Sum').slice(1, 4)).toEqual(['Count             : 1', 'Average           : ', 'Sum               : 0.003']);
    expect(play('Get-Process -Name pwsh | Group-Object ProcessName -NoElement')).toEqual(['', 'Count Name', '----- ----', '    1 pwsh', '']);
    expect(play('mkdir w', 'cd w', file, 'ls | tee x.txt | measure')[1]).toBe('Count             : 1');
    expect(play('mkdir w', 'mkdir w/s', "Set-Content w/a.txt 'a'", "Set-Content w/s/b.txt 'b'", 'ls w -Recurse | tee x.txt | measure')[1]).toBe('Count             : 3');
  });
});
