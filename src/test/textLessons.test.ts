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
  let state = exercise.setup!.apply(createInitialState(), env);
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
    ["Get-Content documents/contacts.csv | ForEach-Object { $_.Split(',')[0] }", ['nom', 'Nora', 'Adam', 'Lina']],
    ['Get-Content documents/contacts.csv | % { $_.Split(",")[1] }', ['ville', 'Namur', 'Mons', 'Bruges']],
    ["gc documents/contacts.csv | foreach {$_.split(',')[-1]}", ['email', 'nora@example.org', 'adam@example.org', 'lina@example.org']],
    ["Get-Content documents/contacts.csv | ForEach-Object { ($_ -split ',')[0] }", ['nom', 'Nora', 'Adam', 'Lina']],
    ["Get-Content documents/contacts.csv | ForEach-Object { $_.Split(',')[9] }", []],
    ["Get-Content documents/stock.csv | Select-Object -Skip 1 | ForEach-Object { $_.Split(';')[1].ToUpper() }", ['MAISON', 'BUREAU', 'BUREAU', 'CUISINE']],
    ["Get-Content documents/scores.txt | ForEach-Object { $_.Split(',') }", ['120', '9', '45', '300']],
    ['Get-Content documents/scores.txt | ForEach-Object { $_.Length }', ['3', '1', '2', '3']],
  ])('%s', (cmd, expected) => {
    expect(ps(cmd)).toEqual({ out: expected, other: [], status: 0 });
  });

  it('says what it does not simulate instead of inventing a result', () => {
    for (const block of ['{ [int]$_ }', '{ $_ + 1 }', '{ Remove-Item $_ }', '{ $_.constructor }', "{ ($_ -split '|')[0] }", '{ }']) {
      const { out, other } = ps(`Get-Content documents/scores.txt | ForEach-Object ${block}`);
      expect([out, other.map((l) => l.type)], block).toEqual([[], ['info']]);
    }
    expect(ps('Get-ChildItem | ForEach-Object { $_.Length }').other.map((l) => l.type)).toEqual(['info']);
    expect(ps('Get-Content documents/scores.txt | ForEach-Object').other[0].text)
      .toBe('ForEach-Object: Cannot process command because of one or more missing mandatory parameters: Process.');
  });

  it('reports a method called on nothing', () => {
    const { out, other } = ps("Get-Content documents/scores.txt | Select-Object -First 1 | ForEach-Object { $_.Split(',')[1].Trim() }");
    expect([out, other.map((l) => l.text)]).toEqual([[], ['InvalidOperation: You cannot call a method on a null-valued expression.']]);
  });

  it('is a PowerShell cmdlet only', () => {
    expect(processCommand(windows, "cat documents/scores.txt | ForEach-Object { $_.Length }", 'linux').lines.some((l) => l.type === 'error')).toBe(true);
  });
});

describe('Sort-Object { … } on lines of text', () => {
  it.each<[string, string[]]>([
    ['Get-Content documents/scores.txt | Sort-Object { [int]$_ }', ['9', '45', '120', '300']],
    ['Get-Content documents/scores.txt | Sort-Object { [int]$_ } -Descending', ['300', '120', '45', '9']],
    ['Get-Content documents/scores.txt | Sort-Object -Descending { [int]$_ } -Top 2', ['300', '120']],
    ['Get-Content documents/scores.txt | Sort-Object -Property { [int]$_ } -Bottom 1', ['300']],
    ['Get-Content documents/votes.txt | Sort-Object { $_.Length } -Unique', ['pizza', 'salade']],
    ["Get-Content documents/stock.csv | Select-Object -Skip 1 | Sort-Object { [int]$_.Split(';')[2] } -Descending",
      ['cahier;bureau;140', 'stylo;bureau;95', 'tasse;cuisine;30', 'lampe;maison;12']],
  ])('%s', (cmd, expected) => {
    expect(ps(cmd)).toEqual({ out: expected, other: [], status: 0 });
  });

  it('keeps the lines it cannot convert first, with the error of PowerShell', () => {
    const { out, other } = ps("Get-Content documents/stock.csv | Sort-Object { [int]$_.Split(';')[2] }");
    expect(other).toEqual([{ type: 'error', text: 'Sort-Object: Cannot convert value "quantite" to type "System.Int32". Error: "The input string \'quantite\' was not in a correct format."' }]);
    expect(out).toEqual(['article;rayon;quantite', 'lampe;maison;12', 'tasse;cuisine;30', 'stylo;bureau;95', 'cahier;bureau;140']);
  });
});

describe('other honest ways through the exercises', () => {
  it.each<[string, EnvId, string[]]>([
    ['sort', 'linux', ['sort documents/courses.txt | uniq', 'sort -n documents/depenses.txt', 'cat documents/depenses.txt | sort -nr']],
    ['sort', 'windows', ['gc documents/courses.txt | sort -Unique', 'cd documents', 'cat depenses.txt | sort {[int]$_} -Descending']],
    ['uniq', 'macos', ['sort -u documents/visites.txt', 'cd documents', 'sort visites.txt | uniq -c | sort -nr']],
    ['uniq', 'windows', ['Get-Content documents/visites.txt | Select-Object -Unique', 'Get-Content documents/visites.txt | Group-Object | Sort-Object Count -Descending']],
    ['cut', 'linux', ["cut -d ';' -f 1 documents/stock.csv", "cut -d\\; -f3 documents/stock.csv | tail -n 4"]],
    ['cut', 'windows', ["Get-Content documents/stock.csv | Select-Object -Skip 1 | % { $_.Split(';')[0] }", "Get-Content documents/stock.csv | % { $_.Split(';')[-1] } | Select-Object -Skip 1"]],
    ['diff', 'linux', ['cd documents && diff config-avant.txt config-apres.txt', 'diff -s config-copie.txt config-avant.txt']],
    ['diff', 'windows', ['diff (cat documents/config-avant.txt) (cat documents/config-apres.txt)', 'compare (gc documents/config-copie.txt) (gc documents/config-avant.txt)']],
    ['mission-lecture', 'linux', [
      'cat documents/ventes.csv', "cut -d, -f2 documents/ventes.csv | tail -n +2", "cut -d, -f2 documents/ventes.csv | tail -n +2 | sort | uniq -c | sort -nr", "cut -d, -f3 documents/ventes.csv | sort -nr | head -3",
    ]],
  ])('lecture/%s [%s]', (lesson, env, cmds) => {
    expect(replayExercise(getLessonById('lecture', lesson)!.exercise!, env, cmds).ok).toBe(true);
  });
});

describe('known mistakes get an advice, not a success', () => {
  it.each<[string, EnvId, string[], number, RegExp]>([
    ['sort', 'linux', ['sort -u documents/courses.txt', 'sort -r documents/depenses.txt'], 1, /tri par nombre/],
    ['sort', 'windows', ['Get-Content documents/courses.txt | Sort-Object -Unique', 'Get-Content documents/depenses.txt | Sort-Object -Descending'], 1, /tri par nombre/],
    ['sort', 'linux', ['rm documents/courses.txt'], 0, /documents\/courses\.txt.*Réinitialiser/],
    ['uniq', 'linux', ['uniq documents/visites.txt'], 0, /Il manque une étape avant/],
    ['uniq', 'linux', ['sort -u documents/visites.txt', 'sort documents/visites.txt | uniq -c'], 1, /Il reste à les classer/],
    ['cut', 'linux', ["cut -d',' -f1 documents/stock.csv"], 0, /séparateur demandé/],
    ['cut', 'linux', ['cut -d; -f1 documents/stock.csv'], 0, /entre apostrophes/],
    ['cut', 'linux', ["cut -d';' -f1,3 documents/stock.csv"], 0, /plusieurs colonnes/],
    ['uniq', 'linux', ['sort documents/visites.txt | uniq -c | sort -rn'], 0, /villes seules/],
    ['uniq', 'linux', ['sort -u documents/visites.txt', 'sort -r documents/visites.txt | uniq -c'], 1, /Il reste à les classer/],
    ['uniq', 'windows', ['Get-Content documents/visites.txt | Sort-Object -Unique', 'Get-Content documents/visites.txt | Group-Object -NoElement | Sort-Object -Descending'], 1, /Il reste à les classer/],
    ['cut', 'windows', ["Get-Content documents/stock.csv | ForEach-Object { $_.Split(',')[0] }"], 0, /séparateur demandé/],
    ['cut', 'linux', ["cut -d';' -f1 documents/stock.csv", "cut -d';' -f3 documents/stock.csv"], 1, /ligne de titre/],
    ['diff', 'windows', ['diff documents/config-avant.txt documents/config-apres.txt'], 0, /les deux noms/],
    ['diff', 'linux', ['diff documents/config-avant.txt documents/config-apres.txt', 'diff documents/config-avant.txt documents/config-apres.txt'], 1, /config-copie/],
    ['mission-lecture', 'linux', ['head documents/ventes.csv', "cut -d',' -f2 documents/ventes.csv"], 1, /ligne de titre/],
  ])('lecture/%s [%s] %j', (lesson, env, cmds, step, advice) => {
    const { index, warn } = play(lesson, env, cmds);
    expect(index).toBe(step);
    expect(warn).toMatch(advice);
  });

  it('a note is no proof that two files match', () => {
    const start = 'diff documents/config-avant.txt documents/config-apres.txt';
    expect(play('diff', 'linux', [start, 'diff -u documents/config-avant.txt documents/config-copie.txt']).index).toBe(1);
  });

  it('typing the ranking by hand does not count', () => {
    expect(play('uniq', 'linux', ['sort -u documents/visites.txt', 'echo "4 Mons"; echo "3 Namur"; echo "2 Arlon"; echo "1 Bruges"']).index).toBe(1);
  });

  it.each<[string, EnvId, string[]]>([
    ['sort', 'linux', ['echo "beurre\nfarine\nlait\npain"']],
    ['uniq', 'linux', ['cat documents/visites.txt']],
    ['cut', 'linux', ['cat documents/stock.csv']],
    ['diff', 'linux', ['cat documents/config-avant.txt documents/config-apres.txt']],
  ])('lecture/%s [%s] %j does not count', (lesson, env, cmds) => {
    expect(play(lesson, env, cmds).index).toBe(0);
  });
});
