import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import type { TerminalState } from '@/app/data/commands/types';

/**
 * How PowerShell 7 shows the current folder and the processes. Every shape below was read
 * in PowerShell 7.7 on 28 December 2026; the widths of the process table come from its format data.
 */
function play(lines: string[], start: TerminalState = createInitialState('windows')): string[] {
  let state = start;
  let shown: string[] = [];
  for (const line of lines) {
    const result = processCommand(state, line, 'windows');
    state = result.newState;
    shown = result.lines.map((l) => l.text);
  }
  return shown;
}

const HOME = 'C:\\Users\\user';
const TABLE = ['', 'Path', '----', HOME, ''];

describe('the current folder', () => {
  it.each([
    'pwd', 'gl', 'Get-Location', '$PWD', '(pwd)', 'echo $PWD', 'Write-Output $PWD', '$x = pwd; $x', 'if ($true) { pwd }',
    'pwd | Format-Table', 'pwd | Out-Host', 'pwd | Sort-Object', 'pwd | Select-Object -First 1', 'pwd | ForEach-Object { $_ }',
    'pwd | Tee-Object t.txt', 'pwd | Select-Object Path', 'pwd | ft -AutoSize', '$PWD | ft', '$PWD | Sort-Object',
  ])('%s: a table', (line) => {
    expect(play([line])).toEqual(TABLE);
  });

  it.each([
    '"$PWD"', '"$(pwd)"', '(pwd).Path', '$PWD.Path', '$PWD.ProviderPath', '$x = pwd; "$x"', '$x = pwd; $x.Path', 'Write-Host $PWD', 'Write-Host (Get-Location)',
    'pwd | ForEach-Object { "$_" }', 'pwd | ForEach-Object { $_.Path }', 'pwd | Select-Object -ExpandProperty Path', 'pwd | Set-Content t.txt; Get-Content t.txt',
  ])('%s: the path alone', (line) => {
    expect(play([line])).toEqual([HOME]);
  });

  it.each(['pwd', '$PWD', 'echo $PWD', '$x = pwd; $x', '$x = pwd; echo $x'])('%s: a file written with > holds the table', (line) => {
    expect(play([`${line} > t.txt`, 'Get-Content t.txt']).slice(0, 4)).toEqual(TABLE.slice(0, 4));
  });

  it('an object is not equal to its text', () => {
    expect(play([`$PWD -eq '${HOME}'`])).toEqual(['False']);
    expect(play([`$PWD.Path -eq '${HOME}'`])).toEqual(['True']);
    expect(play([`'${HOME}' -eq $PWD`])).toEqual(['True']);
    expect(play(["$PWD -like '*user'"])).toEqual(['True']);
  });

  it.each(['pwd', '$PWD', 'echo $PWD'])('%s: shows its properties', (line) => {
    expect(play([`${line} | Format-List`])).toEqual(['', 'Drive        : C', 'Provider     : Microsoft.PowerShell.Core\\FileSystem', `ProviderPath : ${HOME}`, `Path         : ${HOME}`, '']);
  });

  it('knows its drive', () => {
    expect(play(['$PWD.Drive.Name'])).toEqual(['C']);
  });

  it('is still a folder to go to', () => {
    expect(play(['$d = pwd', 'cd projets', 'cd $d', '$PWD.Path'])).toEqual([HOME]);
    expect(play(['Split-Path -Leaf $PWD'])).toEqual(['user']);
    expect(play(['Join-Path $PWD a.txt'])).toEqual([`${HOME}\\a.txt`]);
  });
});

describe('the processes', () => {
  const HEAD = [
    '',
    ' NPM(K)    PM(M)      WS(M)     CPU(s)      Id  SI ProcessName',
    ' ------    -----      -----     ------      --  -- -----------',
  ];
  const NODE = '      8     2.00       4.00       0.02    2048   1 node';

  it.each(['Get-Process node', 'gps node', 'Get-Process | Where-Object Id -eq 2048', '$p = Get-Process node; $p', 'Get-Process node | Sort-Object Handles', 'Get-Process node | Sort-Object Handles | Format-Table'])('%s: the table of PowerShell 7', (line) => {
    expect(play([line])).toEqual([...HEAD, NODE, '']);
  });

  it('keeps the figures the table rounds, and those it does not show', () => {
    expect(play(['(Get-Process node).CPU'])).toEqual(['0.016']);
    expect(play(['(Get-Process WindowsTerminal).PM'])).toEqual([String(4560 * 1024)]);
    expect(play(['(Get-Process node).Handles'])).toEqual(['64']);
    expect(play(['Get-Process | Sort-Object Handles | Select-Object -ExpandProperty Id'])).toEqual(['5678', '2048', '1234']);
  });

  it('writes a comma for the thousands, and still sorts by the number', () => {
    const start = createInitialState('windows');
    const list = processCommand(start, 'Get-Process', 'windows').newState;
    const busy: TerminalState = { ...list, processes: [
      { pid: 700, name: 'small', owner: 'user', load: { cpu: 1, mem: 10 } },
      { pid: 701, name: 'big', owner: 'user', load: { cpu: 900, mem: 40 } },
    ] };
    const rows = play(['Get-Process | Sort-Object WS -Descending'], busy).slice(3, -1);
    expect(rows[0]).toBe('     31 3,160.00   3,792.00   1,080.00     701   1 big');
    expect(rows.map((r) => r.split(' ').pop())).toEqual(['big', 'small', 'pwsh']);
  });

  it('stops what the table hands over', () => {
    expect(play(['Get-Process | Sort-Object CPU -Descending | Select-Object -Skip 1 -First 1 | Stop-Process', 'Get-Process | Select-Object -ExpandProperty Name'])).toEqual(['WindowsTerminal', 'pwsh']);
  });
});
