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
