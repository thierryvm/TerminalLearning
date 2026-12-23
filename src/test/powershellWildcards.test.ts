/**
 * Paths with wildcards, lists of folders, `-Quiet`, Join-Path, Write-Error and
 * throw. Every expected value was read in PowerShell 7.7 (bash 5.2 and zsh 5.9
 * for `${f/a/b}`), on the same files, on 23 December 2026.
 */
import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import type { TerminalEnv } from '@/app/data/commands/types';

const FILES = [
  'mkdir copies, copies/sous, l, l/a, l/b | Out-Null',
  "Set-Content copies/adam.txt 'Un', 'Schema ok'",
  "Set-Content copies/bo.txt 'Deux'",
  "Set-Content l/a/1.tif 'x'", "Set-Content l/b/2.tif 'x'", "Set-Content l/b/2.jpg 'y'",
];

function last(commands: string[], env: TerminalEnv = 'windows'): string[] {
  let state = createInitialState();
  let lines: string[] = [];
  for (const command of commands) {
    const result = processCommand(state, command, env);
    state = result.newState;
    lines = result.lines.map((l) => l.text);
  }
  return lines;
}
const ps = (...commands: string[]) => last([...FILES, ...commands]);

describe('wildcards of PowerShell', () => {
  it.each<[string, string[]]>([
    ['Get-Content copies/*.txt', ['Un', 'Schema ok', 'Deux']],
    ['Get-Content copies/*', ['Un', 'Schema ok', 'Deux']],
    ['Get-Content copies/*.zz', []],
    ['Get-Content copies/*.txt -TotalCount 1', ['Un', 'Deux']],
    ['Select-String Schema copies/*.txt', ['copies\\adam.txt:2:Schema ok']],
    ['Select-String Schema copies/*.zz', []],
    ['Select-String -Path copies/*.txt -Pattern Schema -Quiet', ['True']],
    ['Select-String -Path copies/*.txt -Pattern Zorro -Quiet', ['False']],
    ['Get-Content copies/adam.txt | Select-String Schema -Quiet', ['True']],
    ['Get-Content copies/adam.txt | Select-String Zorro -Quiet', []],
    ['Select-String Schema copies/adam.txt, copies/bo.txt -NotMatch', ['copies\\adam.txt:1:Un', 'copies\\bo.txt:1:Deux']],
    ['$ok = Select-String Zorro copies/adam.txt -Quiet; $ok -eq $false', ['True']],
    ['(Get-ChildItem l/*/*.tif).Name', ['1.tif', '2.tif']],
    ['Get-ChildItem l/*/*.tif -Name', ['1.tif', '2.tif']],
    ['(Get-ChildItem copies, l).Name', ['sous', 'adam.txt', 'bo.txt', 'a', 'b']],
    ['(Get-ChildItem copies -File | Select-String Schema).Filename', ['adam.txt']],
    ['(Get-ChildItem copies -File | Select-String Schema).Line', ['Schema ok']],
    ['(Get-ChildItem copies -File | Where-Object { !($_ | Select-String "Schema") }).Name', ['bo.txt']],
  ])('%s', (command, expected) => { expect(ps(command)).toEqual(expected); });

  it('a wildcard made of many stars answers at once', () => {
    const from = performance.now();
    ps(`New-Item ${'a'.repeat(60)}.txt | Out-Null`, `Get-ChildItem ${'*a'.repeat(30)}*b`);
    expect(performance.now() - from).toBeLessThan(2000);
  });
});

describe('Join-Path, Write-Error and throw', () => {
  it.each<[string, string[]]>([
    ['Join-Path copies "*.txt"', ['copies\\*.txt']],
    ['Join-Path copies/ a b', ['copies\\a\\b']],
    ['Join-Path -Path copies -ChildPath x.txt', ['copies\\x.txt']],
    ['(Get-ChildItem (Join-Path copies "*.txt")).Name', ['adam.txt', 'bo.txt']],
    ["Write-Error 'Fichier absent'", ['Write-Error: Fichier absent']],
    ['$x = 3; $x = Zorro; "x=$x"', ["Zorro: commande introuvable. Tapez 'help' pour la liste des commandes.", 'x=3']],
  ])('%s', (command, expected) => { expect(ps(command)).toEqual(expected); });

  it('a pipeline whose argument fails does nothing', () => {
    expect(ps('Get-ChildItem (Zorro x) | ForEach-Object { "vu $_" }; "apres"').slice(1)).toEqual(['apres']);
  });
  it('Write-Error lets the script go on, throw stops it', () => {
    expect(ps("Set-Content a.ps1 \"Write-Error 'non'`necho suite\"", 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser', './a.ps1')).toEqual(['Write-Error: non', 'suite']);
    expect(ps("Set-Content a.ps1 \"throw 'non'`necho suite\"", 'Set-ExecutionPolicy RemoteSigned -Scope CurrentUser', './a.ps1')).toEqual(['Exception: non']);
    expect(ps("throw 'non'", 'echo encore')).toEqual(['encore']);
  });
});

describe('a list written in the folder it lists holds its own name', () => {
  it.each<[TerminalEnv, string, string]>([
    ['linux', 'mkdir d; touch d/b; ls d > d/a; cat d/a', 'a b'],
    ['macos', 'mkdir d; touch d/b; ls d > d/a; cat d/a', 'a b'],
    ['windows', 'mkdir d | Out-Null; New-Item d/b | Out-Null; Get-ChildItem d -Name > d/a; Get-Content d/a', 'a b'],
    ['windows', 'mkdir d | Out-Null; New-Item d/b | Out-Null; Get-ChildItem d -Name | Out-File d/a; Get-Content d/a', 'a b'],
    ['windows', 'mkdir d | Out-Null; New-Item d/b | Out-Null; Get-ChildItem d | % { $_.Name } | Set-Content d/a; Get-Content d/a', 'a b'],
  ])('%s: %s', (env, command, expected) => { expect(last([command], env).join(' ')).toBe(expected); });
});

describe('${f/old/new}', () => {
  it.each<TerminalEnv>(['linux', 'macos'])('%s', (env) => {
    expect(last(['f=a.jpeg.jpeg', 'echo ${f/.jpeg/.jpg} ${f//.jpeg/.jpg} ${f/%.jpeg/.jpg} ${f/#a/b} ${f/.jpeg} ${f/.jpeg/} ${f/x/y}'], env))
      .toEqual(['a.jpg.jpeg a.jpg.jpg a.jpeg.jpg b.jpeg.jpeg a.jpeg a.jpeg a.jpeg.jpeg']);
    expect(last(["echo 'echo ${1%/}/x ${1%.tif}' > s.sh", 'bash s.sh d/'], env)).toEqual(['d/x d/']);
  });
});
