/**
 * Model answers to the level 2 épreuves, written the way a learner would find
 * them from the scenario on screen: the names a draw changes are read in the
 * starting folder, never in the checks. Run in GNU bash and PowerShell 7 too
 * (scripts of the PR), see docs/strategy/2026-12-23-epreuves-metiers.md.
 */
import type { ExamRun } from '@/app/data/exams/exam';
import { createInitialState } from '@/app/data/terminalEngine';
import { activityOf } from '@/app/data/commands/activity';
import { processesOf } from '@/app/data/commands/processes';
import { fileBytes } from '@/app/data/commands/fileBytes';
import { nodeAt, readTree } from '@/app/data/commands/gitTree';
import { fingerprintLine, hostKey } from '@/app/data/commands/sshKeygen';
import { SERVER_SOLUTIONS } from './examsServer.fixtures';
import { LEVEL3_SOLUTIONS } from './examsLevel3.fixtures';

type Env = 'linux' | 'macos' | 'windows';
export interface Seen {
  site: string;
  /** Every file of the work folder. */
  files: Record<string, string>;
  /** The statement of a task, in French. */
  says: (task: string) => string;
  /** The program that takes the processor or the memory, and a named one. */
  hog: number;
  pidOf: (name: string) => number;
  /** What the sheet of the computer says: whole days since it started, memory in GB; and the greedy program. */
  machine: { days: number; memory: number; program: string };
  writable: string;
  /** Id of the commit of `repo` that carries this message. */
  commitOf: (repo: string, message: string) => string;
  /** The sub-folder whose files weigh the most. */
  biggest: (folder: string) => string;
  /** The running program that programmes-habituels.txt does not list. */
  stranger: number;
  /** The first file whose content matches. */
  holding: (re: RegExp) => string;
  /** The server whose key is not the one of serveurs.txt. */
  impostor: string;
  /** What robots.txt asks not to look at. */
  hiddenPage: string;
}

export function look(run: ExamRun, env: Env): Seen {
  const state = run.start(createInitialState(env));
  const files = readTree(state.root, ['home', 'user', run.site]);
  const procs = processesOf(state);
  let dir = state.root;
  for (const part of ['home', 'user', run.site, 'copies']) {
    const next = dir.children[part];
    if (next?.type !== 'directory') break;
    dir = next;
  }
  const robotsFile = nodeAt(state.root, ['var', 'www', 'site', 'robots.txt']);
  const robots = robotsFile?.type === 'file' ? robotsFile.content : '';
  const greedy = [...procs].sort((a, b) => Math.max(b.load?.cpu ?? 0, b.load?.mem ?? 0) - Math.max(a.load?.cpu ?? 0, a.load?.mem ?? 0))[0];
  const { boot, now = 0, memory } = activityOf(state);
  return {
    machine: { days: Math.floor((now - boot) / 86_400_000), memory: Math.ceil((memory?.total ?? 0) / 1024), program: greedy.name },
    site: run.site,
    files,
    says: (task) => run.tasks.find((t) => t.id === task)?.text.fr ?? '',
    hog: greedy.pid,
    pidOf: (name) => procs.find((p) => p.name === name)?.pid ?? 0,
    commitOf: (repo, message) => {
      const git = [state.git, ...(state.otherRepos ?? [])].find((g) => g?.repoPath?.[g.repoPath.length - 1] === repo);
      return git?.commits.find((c) => c.message === message)?.hash.slice(0, 7) ?? '';
    },
    biggest: (folder) => {
      const total = new Map<string, number>();
      for (const [p, content] of Object.entries(files)) {
        const [top, sub] = p.split('/');
        if (top === folder && sub) total.set(sub, (total.get(sub) ?? 0) + fileBytes(content.trimEnd(), false));
      }
      return [...total].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
    },
    stranger: procs.find((p) => !(files['programmes-habituels.txt'] ?? '').split('\n').includes(p.name))?.pid ?? 0,
    holding: (re) => Object.keys(files).find((p) => re.test(files[p])) ?? '',
    impostor: (files['serveurs.txt'] ?? '').split('\n').map((l) => l.split(/\s+/)).find(([name, print]) => {
      const key = state.activity?.hosts?.[name]?.key;
      return key !== undefined && !fingerprintLine(hostKey(key))?.includes(print);
    })?.[0] ?? '',
    hiddenPage: /Disallow: \/(\S+)/.exec(robots)?.[1] ?? '',
    writable: Object.keys(dir.children).find((n) => dir.children[n].permissions === '-rw-rw-rw-') ?? '',
  };
}

const find = (s: Seen, re: RegExp) => Object.keys(s.files).find((p) => re.test(p)) ?? '';

/** Task id → the lines that solve it. */
export type Answer = Record<string, string[]>;

export const SOLUTIONS: Record<string, (s: Seen, env: Env) => Answer> = {
  ...SERVER_SOLUTIONS,
  ...LEVEL3_SOLUTIONS,
  'data-n2': (_s, env) => env === 'windows'
    ? {
        lignes: ['(Get-Content ventes.csv | Select-Object -Skip 1).Count > rendu/lignes.txt'],
        fin: ['Get-Content ventes.csv -Tail 5 > rendu/fin.csv'],
        annulees: ['Get-Content ventes.csv | Where-Object { $_ -match "annulee" } > rendu/annulees.csv'],
        villes: ['Import-Csv ventes.csv -Delimiter ";" | Select-Object -ExpandProperty ville | Sort-Object -Unique > rendu/villes.txt'],
        podium: ['Import-Csv ventes.csv -Delimiter ";" | Group-Object produit | Sort-Object Count -Descending | Select-Object -First 3 > rendu/podium.txt'],
        nouveaux: ['Compare-Object (Get-Content clients-lundi.txt) (Get-Content clients-mardi.txt) | Select-String "=>" > rendu/nouveaux.txt'],
        stocks: ['Expand-Archive recu/stocks.zip -DestinationPath rendu'],
        archive: ['Compress-Archive brut rendu/brut.zip'],
      }
    : {
        lignes: ['tail -n +2 ventes.csv | wc -l > rendu/lignes.txt'],
        fin: ['tail -n 5 ventes.csv > rendu/fin.csv'],
        annulees: ['grep annulee ventes.csv > rendu/annulees.csv'],
        villes: ["tail -n +2 ventes.csv | cut -d ';' -f 2 | sort -u > rendu/villes.txt"],
        podium: ["tail -n +2 ventes.csv | cut -d ';' -f 3 | sort | uniq -c | sort -rn | head -n 3 > rendu/podium.txt"],
        nouveaux: ["diff clients-lundi.txt clients-mardi.txt | grep '>' > rendu/nouveaux.txt"],
        stocks: ['unzip recu/stocks.zip -d rendu'],
        archive: ['tar -czf rendu/brut.tar.gz brut'],
      },
  'creatifs-bureautique-n2': (s, env) => {
    const [, wrong, right] = /mal écrit : (\S+) au lieu de (\S+)\. /.exec(s.says('corriger')) ?? [];
    const poster = find(s, /finale/);
    return env === 'windows'
      ? {
          ranger: ['mkdir vrac/images, vrac/devis', 'Move-Item vrac/*.jpg vrac/images', 'Move-Item vrac/*.pdf vrac/devis'],
          nettoyer: ['Remove-Item vrac/tmp-*'],
          liste: ['Get-ChildItem vrac/images -Name > livraison/liste.txt'],
          affiche: ['Get-ChildItem clients -Recurse -Filter *finale*', `Copy-Item ${poster} livraison/`],
          sauvegarde: ['Copy-Item projet projet-sauvegarde -Recurse'],
          corriger: [`(Get-Content factures.csv) -replace '${wrong}', '${right}' > livraison/factures.csv`],
          total: ['(Import-Csv factures.csv -Delimiter ";" | Measure-Object montant -Sum).Sum > livraison/total.txt'],
          archive: ['Compress-Archive projet livraison/projet.zip'],
        }
      : {
          ranger: ['mkdir vrac/images vrac/devis', 'mv vrac/*.jpg vrac/images', 'mv vrac/*.pdf vrac/devis'],
          nettoyer: ['ls vrac/tmp-*', 'rm vrac/tmp-*'],
          liste: ['ls vrac/images > livraison/liste.txt'],
          affiche: ["find clients -name '*finale*'", `cp ${poster} livraison/`],
          sauvegarde: ['cp -r projet projet-sauvegarde'],
          corriger: [`sed 's/${wrong}/${right}/g' factures.csv > livraison/factures.csv`],
          total: ["awk -F ';' 'NR > 1 { t += $4 } END { print t }' factures.csv > livraison/total.txt"],
          archive: ['zip -r livraison/projet.zip projet'],
        };
  },
  'support-informatique-n2': (s, env) => {
    const lost = find(s, /-signe\.txt$/);
    const person = lost.split('/')[0];
    const host = /machine (\S+) répond/.exec(s.says('reseau'))?.[1] ?? '';
    const big = Object.keys(s.files).find((p) => p.endsWith('/partie-1.bin'))?.split('/')[1] ?? '';
    return env === 'windows'
      ? {
          egare: [`Get-ChildItem ${person} -Recurse -Filter "${lost.split('/').pop()?.split('-')[0]}*"`, `Copy-Item ${lost} rendu/`],
          copie: [`Copy-Item ${person}/documents sauvegarde -Recurse`],
          reglage: ['Compare-Object (Get-Content config/appli.conf.hier) (Get-Content config/appli.conf) | Where-Object SideIndicator -eq "=>" | Select-Object -ExpandProperty InputObject > rendu/reglage.txt'],
          erreurs: ['Select-String ERREUR journal.log > rendu/erreurs.txt'],
          inventaire: ['Import-Csv inventaire.csv -Delimiter ";" | Where-Object systeme -eq "Windows 10" | Select-Object -ExpandProperty poste > rendu/postes.txt'],
          processus: ['Get-Process | Sort-Object CPU -Descending', `Stop-Process -Id ${s.hog}`],
          place: ['Get-ChildItem partage -Recurse', `"${big}" > rendu/dossier.txt`],
          archive: [`Compress-Archive ${person}/anciens rendu/anciens.zip`],
          reseau: [`ping ${host} > rendu/reseau.txt`],
        }
      : {
          egare: [`find ${person} -name '${lost.split('/').pop()?.split('-')[0]}*'`, `cp ${lost} rendu/`],
          copie: [`cp -r ${person}/documents sauvegarde/`],
          reglage: ["diff config/appli.conf.hier config/appli.conf | grep '>' > rendu/reglage.txt"],
          erreurs: ['grep ERREUR journal.log > rendu/erreurs.txt'],
          inventaire: ["awk -F ';' '$3 == \"Windows 10\" { print $1 }' inventaire.csv > rendu/postes.txt"],
          processus: ['ps aux', `kill ${s.hog}`],
          place: ['du -sh partage/* | sort -h | tail -n 1 > rendu/dossier.txt'],
          archive: [`cd ${person}`, 'zip -r ../rendu/anciens.zip anciens', 'cd ..'],
          reseau: [`ping -c 3 ${host} > rendu/reseau.txt`],
        };
  },
  'enseignants-etudiants-n2': (s, env) => {
    const folder = find(s, /sujet\.txt$/).replace(/\/sujet\.txt$/, '');
    const group = /groupe-[abc]/.exec(s.says('groupe'))?.[0] ?? '';
    const pupil = /absences de (\S+)/.exec(s.says('absences'))?.[1] ?? '';
    const asked = (/commandes : ([^.]+)\./.exec(s.says('equivalents'))?.[1] ?? '').split(', ');
    const words = (/« (.+) »/.exec(s.says('anatomie'))?.[1] ?? '').split(' ');
    const toUnix: Record<string, string> = { 'Get-ChildItem': 'ls', 'Get-Content': 'cat', 'Copy-Item': 'cp', 'Move-Item': 'mv', 'Remove-Item': 'rm', 'Get-Location': 'pwd', 'Set-Location': 'cd' };
    const toWindows = Object.fromEntries(Object.entries(toUnix).map(([w, u]) => [u, w]));
    const typed = (list: string[], file: string) => list.map((w, i) => `echo "${w}" ${i ? '>>' : '>'} ${file}`);
    const common = {
      equivalents: typed(asked.map((c) => (env === 'windows' ? toWindows : toUnix)[c]), 'rendu/equivalents.txt'),
      anatomie: typed(words, 'rendu/anatomie.txt'),
      processus: [env === 'windows' ? 'Get-Process editeur' : 'ps aux', `echo ${s.pidOf('editeur')} > rendu/pid.txt`],
    };
    const up = folder.split('/').map(() => '..').join('/');
    return env === 'windows'
      ? {
          ...common,
          arborescence: ['mkdir classe/groupe-a/travaux, classe/groupe-b/travaux, classe/groupe-c/travaux'],
          chemin: ['Get-ChildItem ressources -Recurse -Filter sujet.txt', `cd ${folder}`, `(Get-Location).Path > ${up}/rendu/chemin.txt`, `cd ${up}`],
          droits: ['icacls copies/*', `echo ${s.writable} > rendu/ouvert.txt`],
          groupe: [`Get-Content eleves.txt | Select-String ${group} | Sort-Object > rendu/liste.txt`],
          absences: [`(Get-Content presences.txt | Select-String ${pupil} | Select-String absence).Count > rendu/absences.txt`],
        }
      : {
          ...common,
          arborescence: ['mkdir -p classe/groupe-a/travaux classe/groupe-b/travaux classe/groupe-c/travaux'],
          chemin: ['find ressources -name sujet.txt', `cd ${folder}`, `pwd > ${up}/rendu/chemin.txt`, `cd ${up}`],
          droits: ['ls -l copies', `echo ${s.writable} > rendu/ouvert.txt`],
          groupe: [`grep ${group} eleves.txt | sort > rendu/liste.txt`],
          absences: [`grep ${pupil} presences.txt | grep absence | wc -l > rendu/absences.txt`],
        };
  },
};
