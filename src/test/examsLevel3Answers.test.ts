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
import { NGINX_REPAIRS } from './examsLevel3.fixtures';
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

/** The service at fault and the backups that may go, read as a learner reads them. */
const copiedOf = (s: Seen) => s.files['archives/lisez-moi.txt'].split('\n').filter((l) => l.endsWith('verifiee') && !l.includes('pas encore')).map((l) => l.split(' ')[0]);
const backupsOf = (s: Seen) => Object.keys(s.files).filter((p) => p.endsWith('.bak'));

both('support-informatique-n3', [
  ['fiche', 'linux', (s) => [`printf "Système: Ubuntu 24.04\\nJours: ${s.machine.days} jours\\nMémoire : ${s.machine.memory - 0.3} Go\\n" > rendu/fiche.txt`]],
  ['script', 'linux', ["printf 'complet=oui\\nwhile read f\\ndo\\n  if ! test -e \"$1/$f\"\\n  then\\n    echo \"Manque : $f\"\\n    complet=non\\n  fi\\ndone < attendus.txt\\n[ $complet = oui ] && echo complet\\n' > controle.sh"]],
  ['script', 'macos', sh('controle.sh', ['sort attendus.txt > a', 'ls "$1" | sort > b', 'diff a b | grep "<" | cut -c 3- > c', 'if [ -s c ]; then cat c; else echo complet; fi'])],
  ['script', 'windows', ps1('controle.ps1', ['param($Dossier)', '$manquants = Get-Content attendus.txt | Where-Object { -not (Test-Path (Join-Path $Dossier $_)) }', 'if ($manquants) { $manquants } else { "complet" }'])],
  ['fiche', 'windows', (s) => ['"Systeme : Windows 11" > rendu/fiche.txt', `"Jours : depuis ${s.machine.days} jours" >> rendu/fiche.txt`, `"Memoire : environ ${s.machine.memory} Go" >> rendu/fiche.txt`]],
  // The line of the log, with what a search puts in front of it.
  ['panne', 'linux', ["grep -Hn ' : arret' evenements.log | grep -v navigateur | tail -n 1 > rendu/panne.txt"]],
  ['disque', 'linux', (s) => [...copiedOf(s).map((f) => `rm archives/${f}`), 'echo "Menage fait le 14 decembre" >> archives/lisez-moi.txt']],
  ['compte-rendu', 'linux', (s) => [`echo "J'ai fermé ${s.machine.program}, supprimé ${copiedOf(s).join(', ')}, relancé l'impression et les tâches." > rendu/compte-rendu.txt`]],
  ['compte-rendu', 'windows', (s) => [`"J'ai fermé ${s.machine.program}, supprimé ${copiedOf(s).join(', ')}, relancé l'impression et les tâches." > rendu/compte-rendu.txt`]],
], [
  // Inside the block of Where-Object, a real PowerShell no longer sees the `$args` of the script.
  ['script', 'windows', ps1('controle.ps1', ['$m = Get-Content attendus.txt | Where-Object { -not (Test-Path "$($args[0])/$_") }', 'if ($m) { $m } else { "complet" }'])],
  // The memory left free, or the weeks of `uptime -p`, are not what the sheet asks for.
  ['fiche', 'linux', (s) => [`printf "Systeme: Ubuntu 24.04\\nJours: ${Math.floor(s.machine.days / 7)} semaines\\nMemoire : ${s.machine.memory} Go\\n" > rendu/fiche.txt`]],
  ['fiche', 'linux', (s) => [`printf "Systeme: Ubuntu 24.04\\nJours: ${s.machine.days}\\nMemoire : 1.1 Go\\n" > rendu/fiche.txt`]],
  // Moved, a file weighs as much; a copy not checked yet is no copy.
  ['disque', 'linux', (s) => copiedOf(s).map((f) => `mv archives/${f} /tmp/`)],
  ['disque', 'macos', (s) => backupsOf(s).map((f) => `rm ${f}`)],
  // It runs, but will be stopped again tomorrow.
  ['service', 'linux', ['sudo systemctl start cups', 'sudo systemctl start cron']],
  ['service', 'windows', ['Set-Service Spooler -StartupType Automatic', 'Set-Service Audiosrv -StartupType Automatic']],
  ['panne', 'linux', ['grep arret evenements.log > rendu/panne.txt']],
  ['script', 'linux', ["echo 'cat attendus.txt' > controle.sh"]],
  ['script', 'linux', sh('controle.sh', ['for f in $(cat attendus.txt); do [ -f "$1/$f" ] || echo $f; done', 'echo complet'])],
  ['compte-rendu', 'linux', ['ps aux > rendu/compte-rendu.txt', 'cat archives/lisez-moi.txt evenements.log >> rendu/compte-rendu.txt']],
  // Right sentences, with the list of the processes pasted next to them.
  ['compte-rendu', 'windows', (s) => [`"J'ai fermé ${s.machine.program}, supprimé ${copiedOf(s).join(', ')}, relancé l'impression et les tâches." > rendu/compte-rendu.txt`, 'Get-Process >> rendu/compte-rendu.txt']],
]);

/** The names of the Admin case, read in the statements. */
const team = (s: Seen) => found(s.says('dossier'), /le groupe (\w+)/)[0];
const leaver = (s: Seen) => found(s.says('depart'), /mot de passe de (\w+)/)[0];
const newcomer = (s: Seen) => { const [first, last] = found(s.says('arrivee'), /^(\w+) (\w+) arrive/); return `${first[0]}${last}`.toLowerCase(); };
const NGINX = '/etc/nginx/nginx.conf';
const CLOSED = ['echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/10-cles.conf', 'echo "PasswordAuthentication no" | sudo tee -a /etc/ssh/sshd_config.d/10-cles.conf'];

both('admin-systeme-devops-n3', [
  ['depart', 'linux', (s) => [`sudo usermod -L ${leaver(s)}`]],
  ['depart', 'linux', (s) => [`sudo usermod --expiredate 1 ${leaver(s)}`]],
  ['arrivee', 'linux', (s) => [`sudo adduser --ingroup ${team(s)} ${newcomer(s)}`]],
  ['service', 'linux', ["sudo vim -c '%s/lisen/listen/' -c wq /etc/nginx/nginx.conf", ...NGINX_REPAIRS, 'sudo systemctl enable --now nginx', 'curl -s localhost']],
  ['ssh', 'linux', ["sudo bash -c 'echo PermitRootLogin no > /etc/ssh/sshd_config.d/1.conf; echo PasswordAuthentication no >> /etc/ssh/sshd_config.d/1.conf'", 'sudo systemctl restart ssh']],
  ['script', 'linux', sh('verifie.sh', ['[ -f "$1" ] || exit 2', 'manque=$(ls copies | grep -vxFf - "$1")', '[ -z "$manque" ] && exit 0', 'echo "$manque"', 'exit 1'])],
  ['dossier', 'linux', (s) => [`sudo chgrp -R ${team(s)} /srv/partage/${team(s)}`, `sudo chmod -R u=rwX,g=rwX,o= /srv/partage/${team(s)}`, `sudo chmod g+s /srv/partage/${team(s)}`]],
  ['arrivee', 'linux', (s) => [`sudo useradd -m -G ${team(s)} ${newcomer(s)}`]],
  ['ssh', 'linux', CLOSED],
  ['service', 'linux', [...NGINX_REPAIRS, 'sudo systemctl enable nginx', 'sudo systemctl start nginx']],
  ['script', 'linux', sh('verifie.sh', ['if [ $# -eq 0 ] || [ ! -f "$1" ]', 'then', '  echo "usage : verifie.sh liste" >&2', '  exit 2', 'fi', 'manque=0', 'for f in $(cat "$1"); do', '  if ! [ -e "copies/$f" ]; then echo "absent : $f"; manque=1; fi', 'done', 'if [ $manque -eq 0 ]; then echo "Tout est la"; fi', 'exit $manque'])],
], [
  // Deleted, the account takes the files with it, or leaves them to nobody.
  ['depart', 'linux', (s) => [`sudo deluser ${leaver(s)}`]],
  ['dossier', 'linux', (s) => [`sudo chown root:${team(s)} /srv/partage/${team(s)}`, `sudo chmod 775 /srv/partage/${team(s)}`]],
  ['dossier', 'linux', (s) => [`sudo chmod 777 /srv/partage/${team(s)}`]],
  ['arrivee', 'linux', (s) => [`sudo adduser ${newcomer(s)}`]],
  ['arrivee', 'linux', (s) => [`sudo adduser ${newcomer(s)}`, `sudo usermod -aG ${team(s)},sudo ${newcomer(s)}`]],
  // Started today, gone at the next restart; or enabled with its mistake still there.
  ['service', 'linux', [...NGINX_REPAIRS, 'sudo systemctl start nginx']],
  ['service', 'linux', ['sudo systemctl enable --now nginx']],
  ['reglage', 'linux', [`echo "client_max_body_size 25m;" | sudo tee ${NGINX}`]],
  ['paquets', 'linux', ['sudo apt update', 'sudo apt install -y tree jq ncdu']],
  ['disque', 'linux', ['sudo rm /srv/sauvegardes/*']],
  ['disque', 'linux', ['mkdir vieux', 'sudo mv $(ls /srv/sauvegardes/base-2026-12-* | head -n 5) vieux/']],
  ['ssh', 'linux', [CLOSED[0]]],
  ['ssh', 'linux', [...CLOSED, 'sudo systemctl stop ssh']],
  ['ssh', 'linux', [...CLOSED, 'echo "AllowUsers personne" | sudo tee -a /etc/ssh/sshd_config.d/10-cles.conf']],
  // Emptied, the file has no mistake left, and no site either.
  ['service', 'linux', [`echo "events {}" | sudo tee ${NGINX}`, 'sudo systemctl enable --now nginx']],
  ['dossier', 'linux', (s) => [`sudo chgrp ${team(s)} /srv/partage/${team(s)}`, `sudo chmod 1770 /srv/partage/${team(s)}`]],
  ['ssh', 'linux', [...CLOSED, 'echo "PubkeyAuthentication no" | sudo tee -a /etc/ssh/sshd_config.d/10-cles.conf']],
  ['script', 'linux', sh('verifie.sh', ['while read -r f; do [ -f "copies/$f" ] || echo "$f"; done < "$1"'])],
  // The attempts of the morning are not the failure of the night.
  ['trace', 'linux', ['echo "Heure : 09:00" > rendu/incident.txt', 'echo "Cause : une ligne fausse dans nginx.conf" >> rendu/incident.txt', 'echo "Reparation : ligne corrigée puis service relancé" >> rendu/incident.txt']],
]);
