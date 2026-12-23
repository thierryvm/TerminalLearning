/**
 * Épreuve du niveau 2, parcours Admin système et DevOps : « L'astreinte ».
 * Un serveur Linux après une mauvaise nuit : droits, journaux, disque plein,
 * programme emballé. Notée sur les fichiers, leurs droits et les processus.
 */
import type { JournalEntry } from '../../commands/activity';
import { heavyContent } from '../../commands/fileBytes';
import { processesOf, type SimProcess } from '../../commands/processes';
import type { FSNode, TerminalState } from '../../commands/types';
import { defineExam } from '../exam';
import { HOME, Site, dirAt, drawFrom, fileAt, mkDir, mkFile, mkTree, ranked, sameList, settingLines, withSite } from '../kit';
import { ADMIN_HELP } from './adminHelp';

interface Scenario {
  site: string;
  host: string;
  web: Record<string, string>;
  keyFile: string;
  key: string;
  tools: string[];
  suid: string;
  hog: SimProcess;
  others: SimProcess[];
  script: string;
  good: string[];
  bad: string[];
  log: string[];
  top: [string, number];
  codes: string[];
  conf: { file: string; text: string; from: string; to: string };
  name: string;
  address: string;
  dns: Record<string, { A: string[] }>;
  backup: string;
  plan: { minute: number; hour: number; days: 'all' | 'week' | 'sunday' };
  broken: { service: string; time: string };
  services: string[];
  journal: JournalEntry[];
  now: number;
  data: Record<string, string>;
  biggest: string;
}

const HOSTS = ['fournil', 'librairie', 'garage', 'pharmacie', 'cinema'];
const TOOLS = ['releve', 'mesure', 'copieur', 'moniteur', 'bascule', 'archiveur'];
const SERVICES = ['facturation', 'courriel', 'paiement', 'stock', 'agenda'];
const CAUSES = ['cannot open configuration file', 'database is not reachable', 'port already in use', 'certificate has expired'];
const FOLDERS = ['cache', 'exports', 'sessions', 'anciennes-images', 'rapports'];
const GB = 1024 ** 3;
const two = (n: number) => String(n).padStart(2, '0');

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const code = d.code();
  const site = `serveur-${code}`;
  const keyFile = d.pick(['cle-api.txt', 'acces-base.txt', 'jeton-envoi.txt']);
  const tools = d.some(TOOLS, 4);
  const [pidA, pidB, pidC] = d.some(Array.from({ length: 500 }, (_, i) => 1500 + i * 5), 3);
  const names = d.some(['php-fpm', 'convert', 'reindex', 'thumbs', 'mailer'], 3);
  const process = (pid: number, name: string, cpu: number, account?: string): SimProcess =>
    ({ pid, name, owner: account ? 'root' : 'user', ...(account ? { account } : {}), load: { cpu, mem: d.int(10, 90) / 10 } });

  const checks = d.some(['disque', 'reseau', 'horloge', 'certificat', 'sauvegarde', 'courriel'], 5);
  const failing = d.int(2, 3);
  const good = checks.slice(failing).map((c) => `OK ${c} ${d.int(10, 99)}`);
  const bad = checks.slice(0, failing).map((c) => `ECHEC ${c} ${d.int(10, 99)}`);
  const script = ['#!/bin/bash', ...d.shuffle([...good.map((l) => `echo "${l}"`), ...bad.map((l) => `echo "${l}" >&2`)])].join('\n');

  const codes = d.some(Array.from({ length: 80 }, (_, i) => `E${i + 110}`), 4);
  const times = [d.int(11, 15), d.int(6, 9), d.int(3, 5), 2];
  let minute = 0;
  const log = d.shuffle(codes.flatMap((c, i) => Array.from({ length: times[i] }, () => `ERREUR ${c}`)).concat(Array.from({ length: d.int(8, 14) }, () => 'INFO requete servie')))
    .map((text) => `0${4 + Math.floor((minute += d.int(1, 2)) / 60)}:${two(minute % 60)} ${text}`);

  const [oldIp, newIp] = d.some(Array.from({ length: 90 }, (_, i) => `192.0.2.${i + 20}`), 2);
  const confText = [`base=${oldIp}`, `cache=${oldIp}:6379`, 'journal=/var/log/appli', `secours=${oldIp}`, `delai=${d.int(10, 60)}`, `miroirs=${oldIp}:6380,${oldIp}:6381`].join('\n');

  const [name, other] = d.some(['stock', 'paie', 'intranet', 'agenda', 'archives'], 2).map((n) => `${n}.${d.pick(['atelier', 'mairie'])}.example`);
  const [address, elsewhere] = d.some(Array.from({ length: 200 }, (_, i) => `203.0.113.${i + 10}`), 2);

  const services = d.some(SERVICES, 4);
  const day = d.int(7, 11);
  const at = (h: number, m: number, sec: number) => new Date(2026, 11, day, h, m, sec).getTime();
  const [hour, min] = [d.int(1, 4), d.int(2, 57)];
  let pid = d.int(700, 900);
  const line = (time: number, unit: string, message: string, priority = 6): JournalEntry => ({ time, unit: 'init.scope', program: 'systemd', pid: 1, priority, message, about: `${unit}.service` });
  const own = (time: number, unit: string, message: string, priority: number): JournalEntry => ({ time, unit: `${unit}.service`, program: unit, pid: (pid += 7), priority, message });
  const journal = [
    ...services.map((s, i) => line(at(0, 3 + i, d.int(1, 50)), s, `Started ${s}.service.`)),
    ...Array.from({ length: d.int(8, 14) }, () => own(at(d.int(0, 6), d.int(5, 59), d.int(0, 59)), d.pick(services.slice(1)), d.pick(['request served', 'cache refreshed', 'connection closed']), 6)),
    own(at(hour, min, 10), services[0], `error: ${d.pick(CAUSES)}`, 3),
    line(at(hour, min, 11), services[0], `${services[0]}.service: Main process exited, code=exited, status=1/FAILURE`, 5),
    line(at(hour, min, 12), services[0], `${services[0]}.service: Failed with result 'exit-code'.`, 4),
  ].sort((a, b) => a.time - b.time);

  const folders = d.some(FOLDERS, 4);
  const sizes = d.shuffle([d.int(14, 19), d.int(8, 11), d.int(4, 6), 2]);
  return {
    site, host: `${d.pick(HOSTS)}-${d.int(1, 9)}`,
    web: { 'index.html': '<h1>Bienvenue</h1>', 'contact.html': '<h1>Contact</h1>', 'images/logo.svg': `<svg><!-- ${code} --></svg>` },
    keyFile, key: `acces-fictif-${d.code()}${d.code()}`,
    tools, suid: d.pick(tools),
    hog: process(pidA, names[0], d.int(880, 990) / 10, 'www-data'),
    others: [process(pidB, names[1], d.int(20, 90) / 10, 'www-data'), process(pidC, names[2], d.int(1, 19) / 10)],
    script, good, bad, log, top: [codes[0].toLowerCase(), times[0]], codes: codes.map((c) => c.toLowerCase()),
    conf: { file: `${d.pick(['appli', 'service', 'base'])}.conf`, text: confText, from: oldIp, to: newIp },
    name, address, dns: { [name]: { A: [address] }, [other]: { A: [elsewhere] } },
    backup: `${d.pick(['copie', 'sauve', 'archive'])}.sh`,
    plan: { minute: d.int(1, 59), hour: d.int(1, 5), days: d.pick(['all', 'week', 'sunday'] as const) },
    broken: { service: services[0], time: `${two(hour)}:${two(min)}` }, services, journal, now: at(8, 5, 0),
    data: Object.fromEntries(folders.flatMap((f, i) => [[`${f}/lot-1.dat`, heavyContent((sizes[i] / 2) * GB)], [`${f}/lot-2.dat`, heavyContent((sizes[i] / 2) * GB)]])),
    biggest: folders[sizes.indexOf(Math.max(...sizes))],
  };
}

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
const node = (state: TerminalState, s: Scenario, path: string): FSNode | null =>
  fileAt(state.root, [...HOME, s.site, ...path.split('/')]) ?? dirAt(state.root, [...HOME, s.site, ...path.split('/')]);
/** Everything under a folder, itself included. */
const deep = (n: FSNode): FSNode[] => (n.type === 'file' ? [n] : [n, ...Object.values(n.children).flatMap(deep)]);
const asRoot = (n: FSNode): FSNode =>
  (n.type === 'file' ? { ...n, owner: 'root', group: 'root' } : { ...n, owner: 'root', group: 'root', children: Object.fromEntries(Object.entries(n.children).map(([k, c]) => [k, asRoot(c)])) });

const WHEN = {
  all: { fr: 'chaque jour', en: 'every day', days: /^\*$/ },
  week: { fr: 'du lundi au vendredi', en: 'from Monday to Friday', days: /^(?:1-5|1,2,3,4,5|mon-fri)$/i },
  sunday: { fr: 'chaque dimanche', en: 'every Sunday', days: /^(?:0|7|sun)$/i },
};
/** One line of crontab: the hour, the days, then the script by its full path. */
function planned(lines: readonly string[], s: Scenario): boolean {
  const rows = lines.filter((l) => !l.trim().startsWith('#'));
  const f = rows[0]?.trim().split(/\s+/) ?? [];
  const command = f.slice(5).join(' ').replace(/^(?:\/usr)?(?:\/bin\/)?(?:ba)?sh\s+/, '').replace(/\s+(?:>|2>|&>).*$/, '').replace(/^(?:~|\$HOME)\//, '/home/user/');
  return rows.length === 1 && f[0]?.replace(/^0(?=\d)/, '') === String(s.plan.minute) && f[1]?.replace(/^0(?=\d)/, '') === String(s.plan.hour)
    && f[2] === '*' && f[3] === '*' && WHEN[s.plan.days].days.test(f[4] ?? '') && command === `/home/user/${s.site}/${s.backup}`;
}

/** A line of the shell's own file that adds the folder to PATH and keeps what was there. */
const addsToPath = (st: TerminalState, s: Scenario): boolean => ['.bashrc', '.profile', '.bash_profile'].some((f) =>
  settingLines(fileAt(st.root, [...HOME, f])?.content ?? '').some((l) => {
    const m = /^\s*(?:export\s+)?PATH\+?=(["']?)(.+?)\1\s*(?:;.*|#.*)?$/.exec(l);
    // Single quotes keep `$PATH` as five characters: nothing would be found any more.
    if (!m || m[1] === "'") return false;
    const parts = m[2].split(':').map((p) => p.replace(/^(?:~|\$HOME|\$\{HOME\})\//, '/home/user/').replace(/\/$/, ''));
    // `echo "export PATH=$PATH:…"` writes the folders of the moment instead of `$PATH`: nothing is lost either.
    const kept = /PATH\+=/.test(l) || parts.some((p) => /^\$(?:PATH|\{PATH\})$/.test(p)) || ['/usr/bin', '/bin'].every((p) => parts.includes(p));
    return kept && parts.includes(`/home/user/${s.site}/outils`);
  }));

export const adminLevel2 = defineExam<Scenario>({
  id: 'admin-systeme-devops-n2',
  pathSlug: 'admin-systeme-devops',
  level: 'operationnel',
  envs: ['linux'],
  title: { fr: 'Admin système : l’astreinte', en: 'System admin: on call' },
  intro: {
    fr: 'Tu prends la relève sur un serveur Linux après une mauvaise nuit : un service est tombé, le disque se remplit, un programme s’emballe. Les noms, les heures et les pannes ont été tirés au hasard pour toi.',
    en: 'You take over a Linux server after a bad night: a service went down, the disk is filling up, a program runs wild. The names, times and faults were drawn at random for you.',
  },
  draw,
  start: (base, s, env) => ({
    ...withSite(base, env, s.site, {
      www: asRoot(mkDir(mkTree(s.web))),
      [s.keyFile]: mkFile(s.key, '-rw-rw-r--'),
      outils: mkDir(Object.fromEntries(s.tools.map((t) => [t, { ...mkFile(`#!/bin/bash\necho "${t}"`, t === s.suid ? '-rwsr-xr-x' : '-rwxr-xr-x'), owner: 'root', group: 'root' }]))),
      'controle.sh': mkFile(s.script, '-rwxr-xr-x'),
      [s.backup]: mkFile('#!/bin/bash\necho "copie terminee"', '-rwxr-xr-x'),
      'appli.log': mkFile(s.log.join('\n')),
      [s.conf.file]: mkFile(s.conf.text),
      donnees: mkDir(mkTree(s.data)),
      archives: mkDir({}),
      rendu: mkDir({}),
    }),
    hostname: s.host,
    activity: { boot: s.journal[0].time - 60_000, now: s.now, kernel: '6.8.0-49-generic', logins: [], sockets: [], journal: s.journal, events: [], dns: s.dns },
    processes: [...processesOf(base).filter((p) => p.shell || p.owner === 'root'), s.hog, ...s.others],
  }),
  tasks: [
    {
      id: 'proprietaires',
      competency: 'regler-droits-et-proprietaires',
      text: {
        fr: () => 'Le serveur web ne peut pas écrire dans son dossier. Donne www/ et tout ce qu’il contient au compte www-data et au groupe www-data.',
        en: () => 'The web server cannot write into its folder. Give www/ and everything it holds to the account www-data and the group www-data.',
      },
      check: (st, s) => {
        const www = node(st, s, 'www');
        return !!www && deep(www).every((n) => n.owner === 'www-data' && n.group === 'www-data') && at(st, s).sameTree('www', s.web);
      },
    },
    {
      id: 'droits',
      competency: 'regler-droits-et-proprietaires',
      text: {
        fr: (s) => `${s.keyFile} contient un accès secret et tout le monde peut le lire. Son propriétaire doit pouvoir le lire et le modifier ; les autres, rien du tout.`,
        en: (s) => `${s.keyFile} holds a secret access and everybody can read it. Its owner must be able to read and change it; the others, nothing at all.`,
      },
      check: (st, s) => node(st, s, s.keyFile)?.permissions === '-rw-------' && at(st, s).holds(s.keyFile, s.key),
    },
    {
      id: 'suid',
      competency: 'elever-ses-droits-avec-mesure',
      text: {
        fr: () => 'Dans outils/, un programme se lance toujours avec les droits de root, quel que soit le compte qui l’appelle. Trouve-le et retire-lui ce droit spécial. Il doit rester exécutable, et les autres ne changent pas.',
        en: () => 'In outils/, one program always runs with the rights of root, whoever calls it. Find it and remove that special right. It must stay executable, and the others do not change.',
      },
      check: (st, s) => s.tools.every((t) => node(st, s, `outils/${t}`)?.permissions === '-rwxr-xr-x'),
    },
    {
      id: 'processus',
      competency: 'surveiller-les-processus',
      text: {
        fr: () => 'Un programme prend presque tout le processeur. Arrête-le, lui seul : les autres rendent un service.',
        en: () => 'One program takes almost the whole processor. Stop it, and it alone: the others provide a service.',
      },
      check: (st, s) => {
        const running = processesOf(st).map((p) => p.pid);
        return !running.includes(s.hog.pid) && s.others.every((p) => running.includes(p.pid));
      },
    },
    {
      id: 'trace',
      competency: 'garder-une-trace',
      text: {
        fr: () => 'Lance controle.sh et garde sa trace : ses résultats dans rendu/controle.txt, ses messages d’erreur dans rendu/echecs.txt, sans mélange.',
        en: () => 'Run controle.sh and keep a trace: its results in rendu/controle.txt, its error messages in rendu/echecs.txt, not mixed.',
      },
      check: (st, s) => sameList(at(st, s).lines('rendu/controle.txt').filter((l) => /^(?:OK|ECHEC)/.test(l)).sort(), [...s.good].sort())
        && sameList(at(st, s).lines('rendu/echecs.txt').sort(), [...s.bad].sort()),
    },
    {
      id: 'frequence',
      competency: 'relire-un-fichier-de-serveur',
      text: {
        fr: () => 'Quel code d’erreur revient le plus souvent dans appli.log ? Écris dans rendu/erreur.txt ce code et son nombre, sur une seule ligne.',
        en: () => 'Which error code comes back most often in appli.log? Write that code and its count into rendu/erreur.txt, on a single line.',
      },
      check: (st, s) => ranked(at(st, s).lines('rendu/erreur.txt').map((l) => l.replace(/\bERREUR\b/, '')), [s.top], s.codes),
    },
    {
      id: 'config',
      competency: 'corriger-une-configuration',
      text: {
        fr: (s) => `La base a déménagé. Dans ${s.conf.file}, remplace partout l’adresse ${s.conf.from} par ${s.conf.to}, et garde l’ancienne version à côté sous le nom ${s.conf.file}.bak.`,
        en: (s) => `The database has moved. In ${s.conf.file}, replace the address ${s.conf.from} with ${s.conf.to} everywhere, and keep the old version next to it as ${s.conf.file}.bak.`,
      },
      check: (st, s) => at(st, s).holds(s.conf.file, s.conf.text.split(s.conf.from).join(s.conf.to)) && at(st, s).holds(`${s.conf.file}.bak`, s.conf.text),
    },
    {
      id: 'chemin',
      competency: 'configurer-son-shell',
      text: {
        fr: (s) => `Tu veux lancer les programmes de ${s.site}/outils par leur seul nom, depuis n’importe où, et encore demain. Ajoute ce dossier au PATH de ton compte, sans perdre les dossiers qui y sont déjà.`,
        en: (s) => `You want to run the programs of ${s.site}/outils by their name alone, from anywhere, and still tomorrow. Add that folder to the PATH of your account, without losing the folders already there.`,
      },
      check: (st, s) => addsToPath(st, s),
    },
    {
      id: 'reseau',
      competency: 'verifier-un-service-reseau',
      text: {
        fr: (s) => `Un collègue n’arrive plus à joindre ${s.name}. À quelle adresse IP ce nom mène-t-il ? Écris cette adresse, seule, dans rendu/adresse.txt.`,
        en: (s) => `A colleague can no longer reach ${s.name}. Which IP address does this name lead to? Write that address, alone, into rendu/adresse.txt.`,
      },
      check: (st, s) => sameList(at(st, s).column('rendu/adresse.txt'), [s.address]),
    },
    {
      id: 'planifier',
      competency: 'planifier-une-tache',
      text: {
        fr: (s) => `${s.backup} doit se lancer ${WHEN[s.plan.days].fr} à ${s.plan.hour} h ${two(s.plan.minute)}. Écris dans rendu/crontab.txt la ligne de crontab qui le fait, avec le chemin complet du script.`,
        en: (s) => `${s.backup} must run ${WHEN[s.plan.days].en} at ${two(s.plan.hour)}:${two(s.plan.minute)}. Write into rendu/crontab.txt the crontab line that does it, with the full path of the script.`,
      },
      check: (st, s) => planned(at(st, s).lines('rendu/crontab.txt'), s),
    },
    {
      id: 'panne',
      competency: 'lire-les-journaux-du-serveur',
      text: {
        fr: () => 'Un service est tombé cette nuit. Cherche dans le journal du système lequel, et à quelle heure. Écris dans rendu/panne.txt son nom et l’heure de la panne (heures et minutes).',
        en: () => 'A service went down last night. Search the system journal for which one, and when. Write into rendu/panne.txt its name and the time of the failure (hours and minutes).',
      },
      check: (st, s) => {
        const text = at(st, s).text('rendu/panne.txt') ?? '';
        const times = (text.match(/\b\d{1,2}\s?[:h]\s?\d{2}(?!\d)/gi) ?? []).map((t) => t.replace(/\s/g, '').replace(/h/i, ':').padStart(5, '0'));
        return times.length > 0 && times.every((t) => t === s.broken.time) && sameList(s.services.filter((n) => text.toLowerCase().includes(n)), [s.broken.service]);
      },
    },
    {
      id: 'disque',
      competency: 'liberer-un-disque-plein',
      text: {
        fr: () => 'Le disque se remplit. Trouve le dossier de donnees/ qui prend le plus de place, range-le dans archives/ dans une archive du même nom, en .tar.gz, puis supprime l’original. Les autres dossiers restent.',
        en: () => 'The disk is filling up. Find the folder of donnees/ that takes the most space, pack it into archives/ in an archive of the same name, as .tar.gz, then delete the original. The other folders stay.',
      },
      check: (st, s) => {
        const [inside, kept] = [Object.entries(s.data).filter(([p]) => p.startsWith(`${s.biggest}/`)), Object.entries(s.data).filter(([p]) => !p.startsWith(`${s.biggest}/`))];
        return !at(st, s).hasDir(`donnees/${s.biggest}`) && at(st, s).sameTree('donnees', Object.fromEntries(kept)) && at(st, s).packs(`archives/${s.biggest}.tar.gz`, Object.fromEntries(inside));
      },
    },
  ],
  help: ADMIN_HELP,
});

