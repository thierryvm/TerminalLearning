/**
 * Lessons that sort, count, cut and compare text, and the PowerShell script
 * blocks they need. Expected values: GNU coreutils 9.4, diffutils 3.10 and
 * PowerShell 7.7.1, captured on 21 December 2026.
 */
import { describe, expect, it } from 'vitest';
import { getLessonById, type EnvId } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';
import { listsToCount, listsToSort, tablesToCut } from '@/app/data/textSetup';
import { replayExercise } from '@/lib/verify/replayExercise';

const windows = [listsToSort, listsToCount, tablesToCut].reduce((s, setup) => setup.apply(s, 'windows'), createInitialState());
const ps = (cmd: string) => {
  const { lines, status } = processCommand(windows, cmd, 'windows');
  return { out: lines.filter((l) => l.type === 'output').map((l) => l.text), other: lines.filter((l) => l.type !== 'output'), status };
};

/** Plays a lesson: the step reached, and the advice after the last command. */
function play(lesson: string, env: EnvId, cmds: string[]) {
  const exercise = getLessonById('lecture', lesson)!.exercise!;
  let state = exercise.setup!.apply(createInitialState(env), env);
  let index = 0;
  let warn: string | undefined;
  for (const command of cmds) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx);
  }
  return { index, warn };
}

describe('ForEach-Object { … } on lines of text', () => {
  it.each<[string, string[]]>([
    ["Get-Content Documents/contacts.csv | ForEach-Object { $_.Split(',')[0] }", ['nom', 'Nora', 'Adam', 'Lina']],
    ['Get-Content Documents/contacts.csv | % { $_.Split(",")[1] }', ['ville', 'Namur', 'Mons', 'Bruges']],
    ["gc Documents/contacts.csv | foreach {$_.split(',')[-1]}", ['email', 'nora@example.org', 'adam@example.org', 'lina@example.org']],
    ["Get-Content Documents/contacts.csv | ForEach-Object { ($_ -split ',')[0] }", ['nom', 'Nora', 'Adam', 'Lina']],
    ["Get-Content Documents/contacts.csv | ForEach-Object { $_.Split(',')[9] }", []],
    ["Get-Content Documents/stock.csv | Select-Object -Skip 1 | ForEach-Object { $_.Split(';')[1].ToUpper() }", ['MAISON', 'BUREAU', 'BUREAU', 'CUISINE']],
    ["Get-Content Documents/scores.txt | ForEach-Object { $_.Split(',') }", ['120', '9', '45', '300']],
    ['Get-Content Documents/scores.txt | ForEach-Object { $_.Length }', ['3', '1', '2', '3']],
  ])('%s', (cmd, expected) => {
    expect(ps(cmd)).toEqual({ out: expected, other: [], status: 0 });
  });

  it('says what it does not simulate instead of inventing a result', () => {
    for (const block of ["{ ($_ -split '|')[0] }", '{ [math]::Sqrt($_) }']) {
      const { out, other } = ps(`Get-Content Documents/scores.txt | ForEach-Object ${block}`);
      expect([out, other.map((l) => l.type)], block).toEqual([[], ['info']]);
    }
    expect(ps('Get-Process | ForEach-Object { $_.StartTime }').other.map((l) => l.type)).toEqual(['info']);
    expect(ps('Get-Content Documents/scores.txt | ForEach-Object').other[0].text)
      .toBe('ForEach-Object: Cannot process command because of one or more missing mandatory parameters: Process.');
  });

  it('works out any value of a line, and nothing of the engine behind it', () => {
    expect(ps("'12', '9' | ForEach-Object { $_ + 1 }").out).toEqual(['121', '91']);
    expect(ps("'12', '9' | ForEach-Object { [int]$_ + 1 }").out).toEqual(['13', '10']);
    for (const block of ['{ $_.constructor }', '{ }']) expect(ps(`'12' | ForEach-Object ${block}`), block).toEqual({ out: [], other: [], status: 0 });
    expect(ps("'12' | ForEach-Object { Remove-Item $_ }").other.map((l) => l.text))
      .toEqual(["Remove-Item: Cannot find path 'C:\\Users\\user\\12' because it does not exist."]);
  });

  it('reports a method called on nothing', () => {
    const { out, other } = ps("Get-Content Documents/scores.txt | Select-Object -First 1 | ForEach-Object { $_.Split(',')[1].Trim() }");
    expect([out, other.map((l) => l.text)]).toEqual([[], ['InvalidOperation: You cannot call a method on a null-valued expression.']]);
  });

  it('is a PowerShell cmdlet only', () => {
    expect(processCommand(windows, "cat Documents/scores.txt | ForEach-Object { $_.Length }", 'linux').lines.some((l) => l.type === 'error')).toBe(true);
  });
});

describe('Sort-Object { … } on lines of text', () => {
  it.each<[string, string[]]>([
    ['Get-Content Documents/scores.txt | Sort-Object { [int]$_ }', ['9', '45', '120', '300']],
    ['Get-Content Documents/scores.txt | Sort-Object { [int]$_ } -Descending', ['300', '120', '45', '9']],
    ['Get-Content Documents/scores.txt | Sort-Object -Descending { [int]$_ } -Top 2', ['300', '120']],
    ['Get-Content Documents/scores.txt | Sort-Object -Property { [int]$_ } -Bottom 1', ['300']],
    ['Get-Content Documents/votes.txt | Sort-Object { $_.Length } -Unique', ['pizza', 'salade']],
    ["Get-Content Documents/stock.csv | Select-Object -Skip 1 | Sort-Object { [int]$_.Split(';')[2] } -Descending",
      ['cahier;bureau;140', 'stylo;bureau;95', 'tasse;cuisine;30', 'lampe;maison;12']],
  ])('%s', (cmd, expected) => {
    expect(ps(cmd)).toEqual({ out: expected, other: [], status: 0 });
  });

  it('keeps the lines it cannot convert first, with the error of PowerShell', () => {
    const { out, other } = ps("Get-Content Documents/stock.csv | Sort-Object { [int]$_.Split(';')[2] }");
    expect(other).toEqual([{ type: 'error', text: 'Sort-Object: Cannot convert value "quantite" to type "System.Int32". Error: "The input string \'quantite\' was not in a correct format."' }]);
    expect(out).toEqual(['article;rayon;quantite', 'lampe;maison;12', 'tasse;cuisine;30', 'stylo;bureau;95', 'cahier;bureau;140']);
  });
});

describe('other honest ways through the exercises', () => {
  it.each<[string, EnvId, string[]]>([
    ['sort', 'linux', ['sort Documents/courses.txt | uniq', 'sort -n Documents/depenses.txt', 'cat Documents/depenses.txt | sort -nr']],
    ['sort', 'windows', ['gc Documents/courses.txt | sort -Unique', 'cd Documents', 'cat depenses.txt | sort {[int]$_} -Descending']],
    ['uniq', 'macos', ['sort -u Documents/visites.txt', 'cd Documents', 'sort visites.txt | uniq -c | sort -nr']],
    ['uniq', 'windows', ['Get-Content Documents/visites.txt | Select-Object -Unique', 'Get-Content Documents/visites.txt | Group-Object | Sort-Object Count -Descending']],
    ['cut', 'linux', ["cut -d ';' -f 1 Documents/stock.csv", "cut -d\\; -f3 Documents/stock.csv | tail -n 4"]],
    ['cut', 'windows', ["Get-Content Documents/stock.csv | Select-Object -Skip 1 | % { $_.Split(';')[0] }", "Get-Content Documents/stock.csv | % { $_.Split(';')[-1] } | Select-Object -Skip 1"]],
    ['diff', 'linux', ['cd Documents && diff config-avant.txt config-apres.txt', 'diff -s config-copie.txt config-avant.txt']],
    ['diff', 'windows', ['diff (cat Documents/config-avant.txt) (cat Documents/config-apres.txt)', 'compare (gc Documents/config-copie.txt) (gc Documents/config-avant.txt)']],
    ['mission-lecture', 'linux', [
      'cat Documents/ventes.csv', "cut -d, -f2 Documents/ventes.csv | tail -n +2", "cut -d, -f2 Documents/ventes.csv | tail -n +2 | sort | uniq -c | sort -nr", "cut -d, -f3 Documents/ventes.csv | sort -nr | head -3",
    ]],
  ])('lecture/%s [%s]', (lesson, env, cmds) => {
    expect(replayExercise(getLessonById('lecture', lesson)!.exercise!, env, cmds).ok).toBe(true);
  });
});

describe('known mistakes get an advice, not a success', () => {
  it.each<[string, EnvId, string[], number, RegExp]>([
    ['sort', 'linux', ['sort -u Documents/courses.txt', 'sort -r Documents/depenses.txt'], 1, /tri par nombre/],
    ['sort', 'windows', ['Get-Content Documents/courses.txt | Sort-Object -Unique', 'Get-Content Documents/depenses.txt | Sort-Object -Descending'], 1, /tri par nombre/],
    ['sort', 'linux', ['rm Documents/courses.txt'], 0, /Documents\/courses\.txt.*Réinitialiser/],
    ['uniq', 'linux', ['uniq Documents/visites.txt'], 0, /Il manque une étape avant/],
    ['uniq', 'linux', ['sort -u Documents/visites.txt', 'sort Documents/visites.txt | uniq -c'], 1, /Il reste à les classer/],
    ['cut', 'linux', ["cut -d',' -f1 Documents/stock.csv"], 0, /séparateur demandé/],
    ['cut', 'linux', ['cut -d; -f1 Documents/stock.csv'], 0, /entre apostrophes/],
    ['cut', 'linux', ["cut -d';' -f1,3 Documents/stock.csv"], 0, /plusieurs colonnes/],
    ['uniq', 'linux', ['sort Documents/visites.txt | uniq -c | sort -rn'], 0, /villes seules/],
    ['uniq', 'linux', ['sort -u Documents/visites.txt', 'sort -r Documents/visites.txt | uniq -c'], 1, /Il reste à les classer/],
    ['uniq', 'windows', ['Get-Content Documents/visites.txt | Sort-Object -Unique', 'Get-Content Documents/visites.txt | Group-Object -NoElement | Sort-Object -Descending'], 1, /Il reste à les classer/],
    ['cut', 'windows', ["Get-Content Documents/stock.csv | ForEach-Object { $_.Split(',')[0] }"], 0, /séparateur demandé/],
    ['cut', 'linux', ["cut -d';' -f1 Documents/stock.csv", "cut -d';' -f3 Documents/stock.csv"], 1, /ligne de titre/],
    ['diff', 'windows', ['diff Documents/config-avant.txt Documents/config-apres.txt'], 0, /les deux noms/],
    ['diff', 'linux', ['diff Documents/config-avant.txt Documents/config-apres.txt', 'diff Documents/config-avant.txt Documents/config-apres.txt'], 1, /config-copie/],
    ['mission-lecture', 'linux', ['head Documents/ventes.csv', "cut -d',' -f2 Documents/ventes.csv"], 1, /ligne de titre/],
  ])('lecture/%s [%s] %j', (lesson, env, cmds, step, advice) => {
    const { index, warn } = play(lesson, env, cmds);
    expect(index).toBe(step);
    expect(warn).toMatch(advice);
  });

  it('a note is no proof that two files match', () => {
    const start = 'diff Documents/config-avant.txt Documents/config-apres.txt';
    expect(play('diff', 'linux', [start, 'diff -u Documents/config-avant.txt Documents/config-copie.txt']).index).toBe(1);
  });

  it('typing the ranking by hand does not count', () => {
    expect(play('uniq', 'linux', ['sort -u Documents/visites.txt', 'echo "4 Mons"; echo "3 Namur"; echo "2 Arlon"; echo "1 Bruges"']).index).toBe(1);
  });

  it.each<[string, EnvId, string[]]>([
    ['sort', 'linux', ['echo "beurre\nfarine\nlait\npain"']],
    ['uniq', 'linux', ['cat Documents/visites.txt']],
    ['cut', 'linux', ['cat Documents/stock.csv']],
    ['diff', 'linux', ['cat Documents/config-avant.txt Documents/config-apres.txt']],
  ])('lecture/%s [%s] %j does not count', (lesson, env, cmds) => {
    expect(play(lesson, env, cmds).index).toBe(0);
  });
});
