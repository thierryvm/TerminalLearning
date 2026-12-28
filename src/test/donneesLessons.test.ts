/**
 * Exercises of « Données & calculs », replayed like a learner would:
 * other right ways, wrong answers, steps in the wrong order, on the three systems.
 */
import { describe, expect, it } from 'vitest';
import { curriculum, type EnvId, type Exercise } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { createInitialState, processCommand } from '@/app/data/terminalEngine';

const exerciseOf = (id: string): Exercise => {
  const found = curriculum.find((m) => m.id === 'donnees')?.lessons.find((l) => l.id === id)?.exercise;
  if (!found) throw new Error(id);
  return found;
};

/** Plays an exercise: the step reached after the commands, the last advice, the last lines shown. */
function play(id: string, env: EnvId, cmds: string[]) {
  const exercise = exerciseOf(id);
  let state = exercise.setup!.apply(createInitialState(env), env);
  let index = 0;
  let warn: string | undefined;
  let shown: string[] = [];
  for (const command of cmds) {
    const { lines, newState } = processCommand(state, command, env);
    const ctx = { command, env, lines, state: newState, prevState: state };
    state = newState;
    shown = lines.map((l) => l.text);
    index = progressExercise(exercise, index, ctx).index;
    warn = exercise.steps?.[index]?.warn?.(ctx);
  }
  return { index, warn, shown };
}
const UNIX: EnvId[] = ['linux', 'macos'];

describe('remplacer', () => {
  const ID = 'remplacer';
  const SHOW = "sed 's/http:/https:/g' site.conf";
  const APPLY = "sed -i.bak 's/http:/https:/g' site.conf";
  it.each(UNIX)('accepts another separator, a pipe, a copy made by hand [%s]', (env) => {
    expect(play(ID, env, ["sed 's|http://|https://|g' site.conf", 'cp site.conf site.conf.bak', "sed 's|http://|https://|g' site.conf.bak > site.conf", "sed -i.v2 -E 's/^port=[0-9]+$/port=443/' site.conf"]).index).toBe(3);
    expect(play(ID, env, ["cat site.conf | sed 's/http:/https:/g'", APPLY, "sed 's/port=.*/port=443/' site.conf > neuf.conf", 'mv neuf.conf site.conf']).index).toBe(3);
  });
  it('accepts sed -i alone on Linux, for the last step', () => {
    expect(play(ID, 'linux', [SHOW, APPLY, "sed -i 's/port=[0-9]*/port=443/' site.conf"]).index).toBe(3);
  });
  it('accepts a variable, -creplace and .Replace() in PowerShell', () => {
    expect(play(ID, 'windows', ["(Get-Content site.conf).Replace('http:', 'https:')", 'cp site.conf site.conf.bak', "$t = Get-Content site.conf", "$t -creplace 'http:', 'https:' | Set-Content site.conf", "(gc site.conf) -replace '^port=.*', 'port=443' | Set-Content site.conf"]).index).toBe(3);
  });
  it('explains the missing g, the missing copy, and the file emptied by >', () => {
    expect(play(ID, 'linux', ["sed 's/http:/https:/' site.conf"]).warn).toBeTruthy();
    expect(play(ID, 'linux', [SHOW, "sed -i 's/http:/https:/g' site.conf"]).warn).toContain('pas de copie');
    expect(play(ID, 'linux', [SHOW, "sed 's/http:/https:/g' site.conf > site.conf"]).warn).toContain('vide');
    expect(play(ID, 'linux', [SHOW, APPLY, "sed -i.v2 's/8080/443/' site.conf"]).warn).toContain("qu'à ce fichier");
  });
  it.each(UNIX)('does not praise the last step once a second -i.bak has replaced the original [%s]', (env) => {
    const again = play(ID, env, [SHOW, APPLY, "sed -i.bak 's/port=[0-9]*/port=443/' site.conf"]);
    expect(again.index).toBe(2);
    expect(again.warn).toContain("version d'origine");
  });
});

describe('colonnes', () => {
  const ID = 'colonnes';
  it.each(UNIX)('accepts cut, another order and other conditions [%s]', (env) => {
    expect(play(ID, env, ["cut -d';' -f2,4 factures.csv", "awk -F';' '$4 > 100 && NR != 1 { print $2 }' factures.csv", "head -1 factures.csv > liege.csv", 'grep Liège factures.csv >> liege.csv']).index).toBe(3);
    expect(play(ID, env, ["awk -F ';' '{ print $4 \" \" $2 }' factures.csv", "tail -n +2 factures.csv | awk -F';' '$4 >= 101'", "awk -F';' '$3 == \"Liège\" || NR == 1 { print }' factures.csv > liege.csv"]).index).toBe(3);
  });
  it('accepts a variable, a script block and Set-Content in PowerShell', () => {
    expect(play(ID, 'windows', ["$f = Import-Csv factures.csv -Delimiter ';'", '$f | Format-Table client, montant', '$f | ? { [double]$_.montant -gt 100 } | ft', "$f | Where-Object { $_.ville -eq 'Liège' } | ConvertTo-Csv -Delimiter ';' -NoTypeInformation | Set-Content liege.csv"]).index).toBe(3);
  });
  it('explains the heading, the whole table, the text comparison, the comma', () => {
    const [two, big] = ["awk -F';' '{ print $2, $4 }' factures.csv", "awk -F';' 'NR > 1 && $4 > 100' factures.csv"];
    expect(play(ID, 'linux', ['cat factures.csv']).index).toBe(0);
    expect(play(ID, 'linux', [two, "awk -F';' '$4 > 100' factures.csv"]).warn).toContain('ligne de titre');
    expect(play(ID, 'linux', [two, big, "grep Liège factures.csv > liege.csv"]).warn).toContain('sans la ligne de titre');
    const psTwo = "Import-Csv factures.csv -Delimiter ';' | Select-Object client, montant";
    const psBig = "Import-Csv factures.csv -Delimiter ';' | Where-Object { [int]$_.montant -gt 100 }";
    expect(play(ID, 'windows', [psTwo, "Import-Csv factures.csv -Delimiter ';' | Where-Object { $_.montant -gt 100 }"]).index).toBe(1);
    expect(play(ID, 'windows', [psTwo, psBig, "Import-Csv factures.csv -Delimiter ';' | Where-Object ville -eq 'Liège' | Export-Csv liege.csv"]).warn).toContain('virgule');
    expect(play(ID, 'windows', [psTwo, psBig, "Import-Csv factures.csv -Delimiter ';' | Where-Object ville -eq 'Liège' > liege.csv"]).warn).toContain("dessin de l'écran");
  });
});

describe('calculer', () => {
  const ID = 'calculer';
  const TOTAL = "awk -F';' '{ s += $4 } END { print s }' ventes.csv";
  const MEAN = "awk -F';' 'NR > 1 { s += $4 } END { print s / (NR - 1) }' ventes.csv";
  const LINA = "awk -F';' '$2 == \"Lina\" { s += $4 } END { print s }' ventes.csv";
  it.each(UNIX)('accepts labels, printf and other names [%s]', (env) => {
    expect(play(ID, env, ["cut -d';' -f4 ventes.csv | awk '{ s += $1 } END { print \"Total :\", s, \"euros\" }'", LINA, "awk -F';' 'NR > 1 { s += $4; n += 1 } END { printf \"%.2f\\n\", s / n }' ventes.csv", "tail -n +2 ventes.csv | awk -F';' '{ v[$2] = v[$2] + $4 } END { for (x in v) printf \"%s : %d\\n\", x, v[x] }'"]).index).toBe(4);
  });
  it('accepts foreach and the whole Measure-Object in PowerShell', () => {
    expect(play(ID, 'windows', ["Import-Csv ventes.csv -Delimiter ';' | Measure-Object montant -Sum", "Import-Csv ventes.csv -Delimiter ';' | Where-Object vendeur -eq 'Lina' | Measure-Object montant -Sum", "Import-Csv ventes.csv -Delimiter ';' | measure montant -Average", "$v = Import-Csv ventes.csv -Delimiter ';'", 'foreach ($g in $v | Group-Object vendeur) { "$($g.Name) : $(($g.Group | Measure-Object montant -Sum).Sum)" }']).index).toBe(4);
  });
  it('refuses a typed figure, and explains the heading counted', () => {
    expect(play(ID, 'linux', ['echo 500']).index).toBe(0);
    expect(play(ID, 'linux', [TOTAL, LINA, "awk -F';' '{ s += $4; n++ } END { print s / n }' ventes.csv"]).warn).toContain('6 au lieu de 5');
    expect(play(ID, 'linux', [TOTAL, LINA, MEAN, "awk -F';' '{ v[$2] += $4 } END { for (x in v) print x, v[x] }' ventes.csv"]).warn).toContain('sautez la ligne de titre');
    expect(play(ID, 'linux', [TOTAL, LINA, MEAN, "awk -F';' 'NR > 1 { v[$2]++ } END { for (x in v) print x, v[x] }' ventes.csv"]).warn).toContain('nombre de ventes');
  });
});

/** Found by a review that typed other answers (23 December 2026). */
describe('right answers once refused, wrong ones once accepted, advice once missing', () => {
  const [SHOW, APPLY] = ["sed 's/http:/https:/g' site.conf", "sed -i.bak 's/http:/https:/g' site.conf"];
  it('a too precise pattern does not pass with the next command, nor a pattern too wide', () => {
    const only = [SHOW, APPLY, "sed -i.v2 's/port=8080/port=443/' site.conf", 'ls'];
    expect(play('remplacer', 'linux', only).index).toBe(2);
    expect(play('remplacer', 'linux', only).warn).toContain('nombre quelconque');
    expect(play('remplacer', 'linux', [...only, "sed -i.v3 's/port=[0-9]*/port=443/' site.conf"]).index).toBe(3);
    for (const wide of ['s/=.*/=443/', 's/[0-9]*/443/']) expect(play('remplacer', 'linux', [SHOW, APPLY, `sed -i.v2 '${wide}' site.conf`, 'cat site.conf']).warn, wide).toContain('trop large');
  });
  it('PowerShell: $1443 is no group, ${1}443 is', () => {
    const start = ["(Get-Content site.conf) -replace 'http:', 'https:'", "cp site.conf site.conf.bak; (Get-Content site.conf) -replace 'http:', 'https:' | Set-Content site.conf"];
    expect(play('remplacer', 'windows', [...start, "(Get-Content site.conf) -replace '(port=)\\d+', '$1443' | Set-Content site.conf"]).index).toBe(2);
    expect(play('remplacer', 'windows', [...start, "(Get-Content site.conf) -replace '(port=)\\d+', '${1}443' | Set-Content site.conf"]).index).toBe(3);
  });
  it('sees the old version under its other names', () => {
    expect(play('remplacer', 'linux', [SHOW, 'mv site.conf site.conf.bak']).warn).toContain('à partir d');
    expect(play('remplacer', 'linux', [SHOW, 'mv site.conf site.conf.bak', "sed 's/http:/https:/g' site.conf.bak > site.conf"]).index).toBe(2);
    expect(play('remplacer', 'linux', [SHOW, "sed -i.old 's/http:/https:/g' site.conf"]).warn).toContain('Renommez-la');
    expect(play('remplacer', 'linux', [SHOW, "sed -i.old 's/http:/https:/g' site.conf", 'mv site.conf.old site.conf.bak']).index).toBe(2);
    expect(play('remplacer', 'linux', [SHOW, "sed -i.bak 's/http/https:/g' site.conf"]).warn).toContain('ne sont pas justes');
  });
  it('takes the two columns in any order of lines', () => {
    expect(play('colonnes', 'linux', ["cut -d';' -f2,4 factures.csv | sort"]).index).toBe(1);
    expect(play('colonnes', 'linux', ["awk -F';' '{ print $4, $2 }' factures.csv | sort -n"]).index).toBe(1);
    expect(play('colonnes', 'windows', ["Import-Csv factures.csv -Delimiter ';' | Select-Object client, montant | Sort-Object client"]).index).toBe(1);
    expect(play('colonnes', 'linux', ["awk -F';' '{ print $2; print $4 }' factures.csv"]).warn).toContain('même ligne');
  });
  it('names the separator nobody gave, and text without columns', () => {
    for (const c of ["awk '{ print $2, $4 }' factures.csv", 'cut -f2,4 factures.csv']) expect(play('colonnes', 'linux', [c]).warn, c).toContain('séparateur');
    for (const c of ["awk 'BEGIN { FS = \";\" } { print $2 }' factures.csv", "cut -d ';' -f2 factures.csv", "awk -F\\; '{ print $2 }' factures.csv", 'awk -F ";" "{ print }" factures.csv']) expect(play('colonnes', 'linux', [c]).warn ?? '', c).not.toContain('séparateur');
    expect(play('colonnes', 'windows', ['Import-Csv factures.csv | Select-Object client, montant']).warn).toContain('séparateur');
    expect(play('colonnes', 'windows', ['Get-Content factures.csv | Select-Object client, montant']).warn).toContain('sans colonnes');
    expect(play('calculer', 'linux', ["awk '{ total += $4 } END { print total }' ventes.csv"]).warn).toContain('séparateur');
  });
  it('colonnes: the number of the invoice alone, the lost semicolons, the screen only', () => {
    const two = "cut -d';' -f2,4 factures.csv";
    expect(play('colonnes', 'linux', [two, "awk -F';' 'NR > 1 && $4 > 100 { print $1 }' factures.csv"]).warn).toContain('affichez aussi le client');
    expect(play('colonnes', 'linux', [two, "awk -F';' 'NR > 1 && $4 > 100' factures.csv", "awk -F';' 'NR == 1 || $3 == \"Liège\" { print $1, $2, $3, $4 }' factures.csv > liege.csv"]).warn).toContain('points-virgules');
    expect(play('colonnes', 'windows', ["$f = Import-Csv factures.csv -Delimiter ';'", '$f | Select-Object client, montant', '$f | Where-Object { [int]$_.montant -gt 100 }', "$f | Where-Object ville -eq 'Liège'"]).warn).toContain("à l'écran seulement");
  });
  it('mission: an empty report, and the first one overwritten', () => {
    const start = ["cut -d';' -f3 ventes-s10.csv | sort | uniq -c", "sed 's/Liege/Liège/' ventes-s10.csv > propre.csv"];
    const sums = (status: string, from: string, to: string) => `awk -F';' '$5 == "${status}" { t[$3] += $4 } END { for (v in t) print v, t[v] }' ${from} > ${to}`;
    expect(play('mission-donnees', 'linux', [...start, sums('payée', 'propre.csv', 'rapport.txt')]).warn).toContain('sans accent');
    expect(play('mission-donnees', 'linux', [...start, sums('payee', 'propre.csv', 'rapport.txt'), "grep payee propre.csv | sort -t';' -k4 -rn | head -3", "sed 's/Liege/Liège/' ventes-s11.csv > p11.csv", sums('payee', 'p11.csv', 'rapport.txt')]).warn).toContain('semaine 10');
  });
});

describe('mission-donnees', () => {
  const ID = 'mission-donnees';
  const [COUNT, CLEAN] = ["cut -d';' -f3 ventes-s10.csv | sort | uniq -c", "sed 's/Liege/Liège/' ventes-s10.csv > propre.csv"];
  const report = (from: string, to: string) => `awk -F';' '$5 == "payee" { t[$3] += $4 } END { for (v in t) print v, t[v] }' ${from} > ${to}`;
  it.each(UNIX)('accepts other ways, and no dead end when the clean file comes first [%s]', (env) => {
    expect(play(ID, env, [
      CLEAN, "grep payee propre.csv | awk -F';' '{ t[$3] += $4 } END { for (v in t) print v \" : \" t[v] }' > rapport.txt",
      "awk -F';' '$5 != \"annulee\" && NR > 1 { print $4, $2 }' propre.csv | sort -nr | head -n 3",
      "sed 's/Liege/Liège/g' ventes-s11.csv > propre11.csv", report('propre11.csv', 'rapport-s11.txt'),
    ]).index).toBe(5);
  });
  it('accepts tables in PowerShell', () => {
    const sums = (from: string, to: string) => `Import-Csv ${from} -Delimiter ';' | Where-Object statut -eq payee | Group-Object ville | ForEach-Object { "$($_.Name) $(($_.Group | Measure-Object montant -Sum).Sum)" } | Set-Content ${to}`;
    expect(play(ID, 'windows', [
      "Import-Csv ventes-s10.csv -Delimiter ';' | Group-Object ville", "(Get-Content ventes-s10.csv) -replace 'Liege', 'Liège' | Set-Content propre.csv", sums('propre.csv', 'rapport.txt'),
      "Import-Csv propre.csv -Delimiter ';' | Where-Object { $_.statut -eq 'payee' } | Sort-Object { [int]$_.montant } -Descending | Select-Object -First 3",
      "(Get-Content ventes-s11.csv) -replace 'Liege', 'Liège' > propre11.csv", sums('propre11.csv', 'rapport-s11.txt'),
    ]).index).toBe(5);
  });
  it('names cancelled sales, the wrong spelling, the wrong order, and the original changed', () => {
    const all = "awk -F';' 'NR > 1 { t[$3] += $4 } END { for (v in t) print v, t[v] }' propre.csv > rapport.txt";
    expect(play(ID, 'linux', [COUNT, CLEAN, all]).warn).toContain('annulées');
    expect(play(ID, 'linux', [COUNT, CLEAN, report('ventes-s10.csv', 'rapport.txt')]).warn).toContain('deux noms');
    expect(play(ID, 'linux', [COUNT, CLEAN, report('propre.csv', 'rapport.txt'), "sort -t';' -k 4 -rn propre.csv | head -3"]).warn).toContain('200 euros');
    expect(play(ID, 'linux', [COUNT, "sed -i 's/Liege/Liège/' ventes-s10.csv"]).warn).toContain('devait rester intact');
  });
});
