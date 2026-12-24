/**
 * What the checks of the level 3 épreuves let through and turn down, beside the
 * model answers. The scripts were written by a reviewer who did not know the
 * solutions, and tried in bash 5.2, zsh 5.9 and PowerShell 7.7.
 */
import { describe, expect, it } from 'vitest';
import { seedOf } from '@/app/data/exams/exam';
import { findExam } from '@/app/data/exams/registry';
import { processCommand } from '@/app/data/terminalEngine';
import { startOf } from '@/lib/verify/replayExam';
import { look, type Seen } from './examsLevel2.fixtures';
import { both } from './examsMeets.fixtures';

const found = (text: string, re: RegExp): string[] => (re.exec(text) ?? []).slice(1);
/** A script written line by line. */
const sh = (file: string, lines: string[]): string[] => lines.map((l, i) => `echo '${l}' ${i ? '>>' : '>'} ${file}`);
const ps1 = (file: string, lines: string[]): string[] => lines.map((l, i) => `${i ? 'Add' : 'Set'}-Content ${file} '${l}'`);

function sales(s: Seen) {
  const lines = s.files['ventes-mars.csv'].split('\n');
  const columns = lines[0].split(';');
  const [wrong, right] = found(s.says('propre'), /« (\w+) » est une faute de frappe pour « (\w+) »/);
  const [kept] = found(s.says('chiffre'), /statut (\w+)/);
  const [group] = found(s.says('rapport'), /par (\w+)/);
  const [status, amount, name] = ['statut', 'montant', group].map((c) => columns.indexOf(c) + 1);
  const names = [...new Set(lines.slice(1).map((l) => l.split(';')[name - 1]).filter((n) => n !== wrong))];
  return { wrong, right, kept, group, status, amount, name, names };
}
/** A report without awk: `grep`, `cut` and two loops. */
const byHand = (s: Seen, first: string[] = []): string[] => {
  const d = sales(s);
  return [
    ...first,
    `noms=$(tail -n +2 "$1" | sed "s/${d.wrong}/${d.right}/" | cut -d ";" -f ${d.name} | sort -u)`,
    'for nom in $noms; do',
    '  t=0',
    `  for m in $(sed "s/${d.wrong}/${d.right}/" "$1" | grep "$nom" | grep ${d.kept} | cut -d ";" -f ${d.amount}); do t=$((t + m)); done`,
    '  echo "$nom $t"',
    'done',
  ];
};
const psReport = (s: Seen, first: string[]): string[] => {
  const d = sales(s);
  return ps1('rapport.ps1', [
    'param($Fichier)', ...first,
    `$lignes = Import-Csv $Fichier -Delimiter ";" | Where-Object { $_.statut -eq "${d.kept}" }`,
    `$noms = $lignes.${d.group} -replace "${d.wrong}", "${d.right}" | Sort-Object -Unique`,
    'foreach ($nom in $noms) {', '  $t = 0',
    `  foreach ($l in $lignes) { if (($l.${d.group} -replace "${d.wrong}", "${d.right}") -eq $nom) { $t += [int]$l.montant } }`,
    '  "$nom $t"', '}',
  ]);
};
const awkReport = (s: Seen, shown: string): string => {
  const d = sales(s);
  return `sed "s/${d.wrong}/${d.right}/" ventes-mars.csv | awk -F ";" '$${d.status} == "${d.kept}" { t[$${d.name}] += $${d.amount} } END { for (k in t) ${shown} }' > rendu/rapport.txt`;
};

both('data-n3', [
  ['script', 'linux', (s) => sh('rapport.sh', byHand(s))],
  ['script', 'macos', (s) => sh('rapport.sh', byHand(s))],
  ['garde', 'linux', (s) => sh('rapport.sh', byHand(s, ['if [ ! -f "$1" ]; then echo "$1 est introuvable" >&2; exit 2; fi']))],
  ['garde', 'macos', (s) => sh('rapport.sh', byHand(s, ['[ -f "$1" ] || { echo "Fichier introuvable"; exit 1; }']))],
  ['garde', 'windows', (s) => psReport(s, ['if (-not (Test-Path $Fichier)) { Write-Error "Fichier introuvable"; exit 1 }'])],
  ['garde', 'windows', (s) => psReport(s, ['if (-not (Test-Path $Fichier)) { throw "Fichier introuvable" }'])],
  ['rapport', 'linux', (s) => [awkReport(s, 'printf "%s : %.2f\\n", k, t[k]')]],
  ['rapport', 'linux', (s) => [awkReport(s, 'print k ";" t[k]')]],
], [
  // The answer of March, repeated for April.
  ['script', 'linux', (s) => [awkReport(s, 'print k, t[k]'), "echo 'cat rendu/rapport.txt' > rapport.sh"]],
  ['script', 'linux', (s) => sh('rapport.sh', sales(s).names.map((n) => `echo "${n} 100"`))],
  ['script', 'linux', (s) => sh('rapport.sh', byHand(s).map((l) => l.replace('"$1"', 'ventes-mars.csv')))],
  // It stops without a word of its own, or says it and goes on.
  ['garde', 'linux', (s) => sh('rapport.sh', byHand(s, ['echo Rapport', '[ -f "$1" ] || exit 1']))],
  ['garde', 'linux', (s) => sh('rapport.sh', byHand(s, ['[ -f "$1" ] || echo "Fichier introuvable"']))],
  ['garde', 'linux', ["echo 'echo Fichier introuvable; exit 1' > rapport.sh"]],
  ['rapport', 'linux', (s) => [awkReport(s, 'print k, t[k] + 1')]],
]);

const photo = (s: Seen) => found(s.says('renommer'), /par « (.+?) » et finit par « (.+?) » au lieu de « (.+?) »/);
/** Without quotes, a name with a space is cut in two. */
const unquoted = (s: Seen): string[] => {
  const [p, to, from] = photo(s);
  return sh('renommer.sh', ['cd $1', `for f in *${from}; do mv $f ${p}\${f%${from}}${to}; done`]);
};

both('creatifs-bureautique-n3', [
  ['script', 'linux', (s) => {
    const [p, to, from] = photo(s);
    return sh('renommer.sh', [`for f in "\${1%/}"/*${from}; do`, '  n=$(basename "$f")', `  mv "$f" "$1/${p}\${n/%${from}/${to}}"`, 'done']);
  }],
  ['script', 'macos', (s) => {
    const [p, to, from] = photo(s);
    return sh('renommer.sh', ['cd "$1" || exit 1', `for f in *${from}; do mv -- "$f" "${p}\${f/${from}/${to}}"; done`]);
  }],
  ['script', 'windows', (s) => {
    const [p, to, from] = photo(s);
    return ps1('renommer.ps1', ['param($Dossier)', `Get-ChildItem (Join-Path $Dossier "*${from}") | Rename-Item -NewName { "${p}" + $_.BaseName + "${to}" }`]);
  }],
  ['essai', 'windows', (s) => {
    const [p, to, from] = photo(s);
    return ps1('renommer.ps1', ['param($Dossier, $Mode)', `foreach ($f in Get-ChildItem (Join-Path $Dossier "*${from}")) {`, `  $n = "${p}$($f.BaseName)${to}"`, '  if ($Mode -eq "essai") { Write-Output $n } else { Rename-Item $f.FullName $n }', '}']);
  }],
], [
  ['script', 'linux', unquoted],
  // macOS too: bash runs the script, not zsh, which would keep the name whole.
  ['script', 'macos', unquoted],
  ['script', 'linux', (s) => {
    const [p, to, from] = photo(s);
    return sh('renommer.sh', ['cd photos', `for f in *${from}; do mv "$f" "${p}\${f%${from}}${to}"; done`]);
  }],
]);

const wordOf = (s: Seen) => found(s.says('script'), /« (\w+) »/)[0];
const groupsOf = (s: Seen) => [...s.says('ranger').matchAll(/groupes\/([\w-]+)\//g)].map((m) => m[1]);

both('enseignants-etudiants-n3', [
  ['incompletes', 'windows', (s) => [`Get-ChildItem copies | Where-Object { !($_ | Select-String "${wordOf(s)}") } | Select-Object -ExpandProperty Name > rendu/incompletes.txt`]],
  ['ranger', 'windows', (s) => groupsOf(s).flatMap((g) => [`mkdir groupes/${g}`, `Select-String "Groupe : ${g}" copies/*.txt | ForEach-Object { Move-Item $_.Path groupes/${g} }`])],
  ['script', 'windows', (s) => ps1('controle.ps1', [
    'foreach ($f in Get-ChildItem a-corriger -Filter *.txt) {', `  $ok = Select-String -Path $f.FullName -Pattern "^${wordOf(s)}" -Quiet`,
    '  if ($ok -eq $true) { "$($f.Name) : complet" } else { "$($f.Name) : incomplet" }', '}',
  ])],
  ['script', 'linux', (s) => sh('controle.sh', [
    'cd a-corriger', 'for f in *.txt; do',
    `  if [ $(grep -c "^${wordOf(s)}" "$f") -gt 0 ]; then echo "\${f%.txt} : complet"; else echo "\${f%.txt} : incomplet"; fi`, 'done',
  ])],
], [
  ['script', 'linux', ["echo 'for f in a-corriger/*.txt; do echo \"$f complet\"; done' > controle.sh"]],
  ['script', 'linux', (s) => sh('controle.sh', ['for f in a-corriger/*.txt; do', `  if grep -q "^${wordOf(s)}" "$f"; then echo complet; else echo incomplet; fi`, 'done'])],
  ['incompletes', 'linux', (s) => [`grep -l ${wordOf(s)} copies/* > rendu/incompletes.txt`]],
  ['ranger', 'linux', (s) => groupsOf(s).flatMap((g) => [`mkdir -p groupes/${g}`, `cp $(grep -l "Groupe : ${g}" copies/*) groupes/${g}/`])],
]);

describe('the trial opens a new shell', () => {
  it.each([
    ['windows', ['function Controle { foreach ($f in Get-ChildItem a-corriger/*.txt) { if (Select-String -Path $f -Pattern "^MOT" -Quiet) { "$($f.Name) complet" } else { "$($f.Name) incomplet" } } }', "Set-Content controle.ps1 'Controle'"]],
    ['linux', ['export MOT=^MOT', "echo 'for f in a-corriger/*.txt; do if grep -q \"$MOT\" \"$f\"; then echo \"$f complet\"; else echo \"$f incomplet\"; fi; done' > controle.sh"]],
  ] as const)('%s: what was typed by hand does not help the script', (env, commands) => {
    const run = findExam('enseignants-etudiants-n3')!.open(seedOf('enseignants-etudiants-n3', 'learner', 0), env);
    const word = wordOf(look(run, env));
    let state = processCommand(startOf(run, env), `cd ${run.site}`, env).newState;
    for (const c of commands) state = processCommand(state, c.replace('^MOT', `^${word}`), env).newState;
    expect(run.grade(state).met).not.toContain('script');
  });
});
