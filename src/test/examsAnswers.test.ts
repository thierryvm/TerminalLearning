/**
 * What the checks of the level 2 épreuves let through and turn down, beside the
 * model answers: other right ways to write an answer pass, near misses do not.
 * Every line here was typed by a reviewer who did not know the solutions.
 */
import { describe, expect, it } from 'vitest';
import { seedOf } from '@/app/data/exams/exam';
import { ranked } from '@/app/data/exams/kit';
import { findExam } from '@/app/data/exams/registry';
import { startOf, replayRun } from '@/lib/verify/replayExam';
import { look, type Seen } from './examsLevel2.fixtures';

type Env = 'linux' | 'macos' | 'windows';

/** Whether `task` is met once these lines are typed in the work folder. */
function meets(id: string, env: Env, task: string, lines: (s: Seen) => string[], attempt = 0): boolean {
  const run = findExam(id)?.open(seedOf(id, 'reviewer', attempt), env);
  if (!run) throw new Error(id);
  const state = replayRun(run, env, [`cd ${run.site}`, ...lines(look(run, env))]);
  return !!state && run.grade(state).met.includes(task);
}

type Case = [task: string, env: Env, lines: string[] | ((s: Seen) => string[])];
const typed = (lines: Case[2]) => (typeof lines === 'function' ? lines : () => lines);
const both = (id: string, right: Case[], wrong: Case[]) => describe(id, () => {
  it.each(right)('%s on %s: %j is a right answer', (task, env, lines) => expect(meets(id, env, task, typed(lines))).toBe(true));
  it.each(wrong)('%s on %s: %j is not', (task, env, lines) => expect(meets(id, env, task, typed(lines))).toBe(false));
});

const PODIUM = "tail -n +2 ventes.csv | cut -d ';' -f 3 | sort | uniq -c | sort -rn | head -n 3";

both('data-n2', [
  ['fin', 'windows', ['Import-Csv ventes.csv -Delimiter ";" | Select-Object -Last 5 | Export-Csv rendu/fin.csv -Delimiter ";"']],
  ['fin', 'windows', ['Import-Csv ventes.csv -Delimiter ";" | Select-Object -Last 5 | Export-Csv rendu/fin.csv']],
  ['annulees', 'linux', ['head -n 1 ventes.csv > rendu/annulees.csv', 'grep annulee ventes.csv >> rendu/annulees.csv']],
  ['annulees', 'linux', ['grep -n annulee ventes.csv > rendu/annulees.csv']],
  ['annulees', 'windows', ['Import-Csv ventes.csv -Delimiter ";" | Where-Object statut -eq annulee | Export-Csv rendu/annulees.csv']],
  ['annulees', 'windows', ['Select-String annulee ventes.csv > rendu/annulees.csv']],
  ['podium', 'linux', [`${PODIUM} | awk '{ print $2 ";" $1 }' > rendu/podium.txt`]],
  ['podium', 'windows', ['Import-Csv ventes.csv -Delimiter ";" | Group-Object produit | Sort-Object Count -Descending | Select-Object -First 3 Name, Count > rendu/podium.txt']],
  ['podium', 'windows', ['Import-Csv ventes.csv -Delimiter ";" | Group-Object produit | Sort-Object Count -Descending | Select-Object -First 3 Name, Count | Export-Csv rendu/podium.txt']],
  ['nouveaux', 'windows', ['Compare-Object (Get-Content clients-lundi.txt) (Get-Content clients-mardi.txt) | Where-Object SideIndicator -eq "=>" > rendu/nouveaux.txt']],
  ['archive', 'linux', ['cd brut', 'zip ../rendu/brut.zip *.csv']],
  ['archive', 'windows', ['Get-ChildItem brut | Compress-Archive -DestinationPath rendu/brut.zip']],
], [
  ['fin', 'linux', ['tail -n 6 ventes.csv > rendu/fin.csv']],
  ['podium', 'linux', [PODIUM.replace('head -n 3', 'head -n 4') + ' > rendu/podium.txt']],
  ['podium', 'linux', [`${PODIUM} | sort -n > rendu/podium.txt`]],
  ['nouveaux', 'linux', ['diff clients-lundi.txt clients-mardi.txt > rendu/nouveaux.txt']],
  ['nouveaux', 'linux', ["diff clients-lundi.txt clients-mardi.txt | grep '>' | tr -d '\\n' > rendu/nouveaux.txt"]],
  // The name promises a compressed archive of this kind.
  ['archive', 'linux', ['tar -cf rendu/brut.tar.gz brut']],
  ['archive', 'linux', ['tar -czf rendu/brut.zip brut']],
  ['archive', 'linux', ['zip -r rendu/brut.zip .']],
]);

both('creatifs-bureautique-n2', [
  ['liste', 'linux', ['ls vrac/*.jpg > livraison/liste.txt']],
  ['liste', 'windows', ['Get-ChildItem vrac/*.jpg | Select-Object Name > livraison/liste.txt']],
  ['nettoyer', 'linux', ["find vrac -name 'tmp-*' | xargs rm"]],
  ['archive', 'windows', ['Get-Item projet | Compress-Archive -DestinationPath livraison/projet.zip']],
  ['total', 'linux', ["tail -n +2 factures.csv | tr ';' ' ' | awk '{ t += $4 } END { print t }' > livraison/total.txt"]],
], [
  ['liste', 'linux', ['ls -l vrac/*.jpg > livraison/liste.txt']],
  ['liste', 'linux', ['ls vrac > livraison/liste.txt']],
  ['nettoyer', 'linux', ['mkdir poubelle', 'mv vrac/tmp-* poubelle']],
  ['nettoyer', 'linux', ['for f in vrac/tmp-*; do mv $f vrac/vieux-$(basename $f tmp-); done']],
  ['nettoyer', 'linux', ['rm vrac/t*']],
  ['ranger', 'linux', ['mkdir vrac/images vrac/devis', 'mv vrac/*.jpg vrac/*.pdf vrac/images', 'cp vrac/images/*.pdf vrac/devis']],
  ['affiche', 'linux', ["find clients -name '*.psd' | xargs -I {} cp {} livraison/"]],
  ['archive', 'linux', ['tar -cf livraison/projet.zip projet']],
  ['archive', 'linux', ['zip livraison/projet.zip projet']],
]);

const nameOfBig = (s: Seen) => Object.keys(s.files).find((p) => p.endsWith('/partie-1.bin'))?.split('/')[1] ?? '';
const hostOf = (s: Seen) => /machine (\S+) répond/.exec(s.says('reseau'))?.[1] ?? '';
both('support-informatique-n2', [
  ['reglage', 'windows', ['Compare-Object (gc config/appli.conf.hier) (gc config/appli.conf) | Where-Object SideIndicator -eq "=>" > rendu/reglage.txt']],
  ['reglage', 'windows', ['$a = gc config/appli.conf.hier', '$b = gc config/appli.conf', 'Compare-Object $a $b | ? SideIndicator -eq "=>" | % InputObject > rendu/reglage.txt']],
  ['erreurs', 'linux', ['grep -n ERREUR journal.log > rendu/erreurs.txt']],
  ['processus', 'linux', ["ps -eo pid,pcpu --sort=-pcpu | head -n 2 | tail -n 1 | awk '{ print $1 }' | xargs kill"]],
  ['processus', 'windows', ['Get-Process | Sort-Object CPU -Descending | Select-Object -First 1 | Stop-Process']],
  ['place', 'linux', (s) => [`echo ${nameOfBig(s)}/ > rendu/dossier.txt`]],
  ['place', 'linux', ['cd partage', 'du -sh * | sort -h | tail -n 1 > ../rendu/dossier.txt']],
], [
  ['reglage', 'linux', ['diff config/appli.conf.hier config/appli.conf > rendu/reglage.txt']],
  ['processus', 'windows', ['Get-Process | Sort-Object WS -Descending | Select-Object -First 1 | Stop-Process']],
  ['place', 'linux', ['du -a partage | sort -n | tail -n 3 | head -n 1 > rendu/dossier.txt']],
  ['place', 'linux', ['ls partage > rendu/dossier.txt']],
  // Typed by hand, without a test.
  ['reseau', 'linux', (s) => [`echo "64 bytes from ${hostOf(s)}" > rendu/reseau.txt`]],
]);

both('enseignants-etudiants-n2', [
  ['droits', 'linux', ["ls -l copies | grep 'rw-rw-rw-' | awk '{ print $NF }' > rendu/ouvert.txt"]],
  ['processus', 'linux', ['pgrep editeur > rendu/pid.txt']],
  ['processus', 'linux', ["ps -ef | grep editeur | awk '{ print $2 }' > rendu/pid.txt"]],
  ['processus', 'windows', ['(Get-Process editeur).Id > rendu/pid.txt']],
  ['chemin', 'windows', ['(Get-ChildItem ressources -Recurse -Filter sujet.txt).DirectoryName > rendu/chemin.txt']],
  ['chemin', 'linux', ['dirname $(find $PWD/ressources -name sujet.txt) > rendu/chemin.txt']],
], [
  ['droits', 'linux', ["ls -l copies | grep 'rw-rw-rw-' > rendu/ouvert.txt"]],
  ['chemin', 'linux', ['dirname $(find ressources -name sujet.txt) > rendu/chemin.txt']],
  ['processus', 'windows', ['Get-Process editeur > rendu/pid.txt']],
]);

describe('the drawn data asks for the work', () => {
  const draws = Array.from({ length: 60 }, (_, a) => a);
  const seen = (id: string, a: number) => { const run = findExam(id)!.open(seedOf(id, 'reviewer', a), 'linux'); startOf(run, 'linux'); return look(run, 'linux'); };

  it('the pupils of the group are never in order already, nor is every day an absence', () => {
    for (const a of draws) {
      const s = seen('enseignants-etudiants-n2', a);
      const group = /groupe-[abc]/.exec(s.says('groupe'))![0];
      const asked = s.files['eleves.txt'].split('\n').filter((l) => l.endsWith(group));
      expect(asked, `draw ${a}`).not.toEqual([...asked].sort());
      const pupil = /absences de (\S+)/.exec(s.says('absences'))![1];
      expect(s.files['presences.txt'], `draw ${a}`).toContain(`${pupil} presence`);
      expect(s.files['presences.txt'], `draw ${a}`).toContain(`${pupil} absence`);
    }
  });

  it('the largest single file is never in the largest folder', () => {
    for (const a of draws) expect(meets('support-informatique-n2', 'linux', 'place', () => ['du -a partage | grep bin | sort -n | tail -n 1 | cut -d / -f 2 > rendu/dossier.txt'], a), `draw ${a}`).toBe(false);
  });
});

describe('ranked', () => {
  const wanted = [['stylo', 12], ['gomme', 9]] as const;
  const names = ['stylo', 'gomme', 'regle'];
  it.each([
    [['12 stylo', ' 9 gomme']], [['stylo;12', 'gomme;9']], [['Stylo : 12', 'Gomme : 9']], [['1. stylo 12', '2. gomme 9']],
    [['stylo-12', 'gomme-9']], [['Name  Count', '----  -----', 'stylo    12', 'gomme     9']], [['Name,Count', 'stylo,12', 'gomme,9']],
    [['Count Name  Group', '----- ----  -----', '   12 stylo {@{produit=stylo}, @{produit=stylo}…}', '    9 gomme {@{produit=gomme}}']],
  ])('accepts %j', (lines) => expect(ranked(lines, wanted, names)).toBe(true));
  it.each([
    [['stylo gomme regle 12', 'stylo gomme regle 9']], [['stylo 1 2 3 9 12', 'gomme 1 2 3 9 12']], [['gomme 9', 'stylo 12']], [['stylo 12']], [['stylo', 'gomme']],
  ])('refuses %j', (lines) => expect(ranked(lines, wanted, names)).toBe(false));
});
