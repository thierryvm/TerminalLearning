import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import { withOwnFiles } from '@/app/data/lessonSetup';
import real from './fixtures/powershellCsv.json';

/** CSV files, `-replace` and `[math]` against what PowerShell 7.7 printed on a screen of 120 columns. */

function run(line: string) {
  let state = withOwnFiles(createInitialState('windows'), 'windows', real.files, 'w');
  state = processCommand(state, 'cd ~/w', 'windows').newState;
  const { lines } = processCommand(state, line, 'windows');
  return { shown: lines.map((l) => l.text.trimEnd()).join('\n').trimEnd(), note: lines.some((l) => l.type === 'info') };
}

/** Right in PowerShell, and said here not to be simulated: never a wrong answer. */
const NOTED = new Set([
  "Import-Csv v.csv | Select-Object client,@{n='x';e={$_.montant}}",
  'Import-Csv v.csv | Get-Member',
  'Import-Csv v.csv | Group-Object',
  "Import-Csv v.csv | Where-Object { $_.ville -eq 'Liège' } | Measure-Object montant -Sum | Select-Object Sum",
  "$c = Import-Csv v.csv; $c[0].client = 'X'; $c[0].client",
  'Import-Csv v.csv | ForEach-Object -Begin { $t = 0 } -Process { $t += [double]$_.montant } -End { $t }',
  'Import-Csv v.csv | Out-String',
  'Import-Csv v.csv | Where-Object { $_.montant -as [int] -gt 100 }',
  'Import-Csv v.csv | Get-Random -Count 0',
  'Import-Csv v.csv | Sort-Object client | Format-Table -GroupBy client',
  '[math]::Rond(3)',
]);

describe('CSV files, compared with a real PowerShell', () => {
  it.each(real.runs as [string, string][])('%s', (line, shown) => {
    const here = run(line);
    expect(here.note).toBe(NOTED.has(line));
    if (!here.note) expect(here.shown).toBe(shown);
  });
});
