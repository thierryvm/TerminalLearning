import { describe, expect, it } from 'vitest';
import { psSplit } from '@/app/data/commands/psSyntax';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import real from './fixtures/powershellObjects.json';

/** The object cmdlets on lines and files, against what PowerShell 7.7 printed in the same folder. */

function run(line: string) {
  let state = processCommand(createInitialState('windows'), 'mkdir w', 'windows').newState;
  for (const step of ['cd w', ...real.setup]) state = processCommand(state, step, 'windows').newState;
  const lines = psSplit(line, ';').flatMap((part) => {
    const result = processCommand(state, part.trim(), 'windows');
    state = result.newState;
    return result.lines;
  });
  return { shown: lines.map((l) => l.text.trimEnd()).join('\n').replace(/^\n+|\n+$/g, ''), lines, note: lines.some((l) => l.type === 'info' || /simul/.test(l.text)) };
}

describe('object cmdlets, compared with a real PowerShell', () => {
  it.each(real.runs as [string, string][])('%s', (line, shown) => {
    expect(run(line).shown).toBe(shown.split('~\\').join('C:\\Users\\user\\w\\'));
  });

  it.each(real.noted)('says that it does not simulate: %s', (line) => {
    expect(run(line).note).toBe(true);
  });
});

describe('what the real screen showed as an error', () => {
  it.each([
    ["Get-Content n.txt | Sort-Object { [int]$_ }", 'Sort-Object: Cannot convert value "poire" to type "System.Int32". Error: "The input string \'poire\' was not in a correct format."'],
    ['Get-Content n.txt | Where-Object Length -zz 3', "Where-Object: A parameter cannot be found that matches parameter name 'zz'."],
    ['Add-Content *.zip z', 'Add-Content: An object at the specified path *.zip does not exist, or has been filtered by the -Include or -Exclude parameter.'],
    ['Rename-Item v.txt', 'Rename-Item: Cannot process command because of one or more missing mandatory parameters: NewName.'],
  ])('%s', (line, message) => {
    expect(run(line).lines[0]).toEqual({ text: message, type: 'error' });
  });

  it('Add-Content on a folder', () => {
    expect(run('Add-Content d z').lines[0].text).toMatch(/^Add-Content: Unable to write content because it is a directory: '.*d'\.$/);
  });

  it('Add-Content with a wildcard writes to every file it finds', () => {
    expect(run('Add-Content *.txt fin -PassThru; Get-Content v.txt').shown).toBe('fin\nfin\napp 1\napp 2\nfin');
  });

  it('a number with decimals keeps three of them in a table', () => {
    expect(run("Get-ChildItem r.md | Select-Object Name, @{ Name = 'Ko'; Expression = { 5.5 / 2 } }").shown).toMatch(/r\.md\s+2\.750$/);
  });
});
