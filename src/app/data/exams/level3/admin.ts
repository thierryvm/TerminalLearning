/**
 * Épreuve du niveau 3, parcours Admin système et DevOps : « Le serveur
 * sature ». Un site tombé dans la nuit, un disque plein, une arrivée, un
 * départ. Notée sur l'état du serveur et sur les fichiers du chantier.
 */
import { accountsOf, inGroup, lockOf } from '../../commands/accountFiles';
import { treeBytes } from '../../commands/diskUsage';
import { readTree } from '../../commands/gitTree';
import { NGINX_FILE, nginxError } from '../../commands/nginxConfig';
import { PACKAGES, isInstalled, packagesOf } from '../../commands/packages';
import { unitsOf } from '../../commands/systemctl';
import type { TerminalState } from '../../commands/types';
import { defineExam } from '../exam';
import { Site, dirAt, fileAt, mkDir, mkFile, mkTree, norm, sameSet, withSite } from '../kit';
import { tryScript } from '../trial';
import { backupsOf, bytesLeft, draw, pageOf, photosOf, serverOf, type Scenario } from './adminDraw';
import { ADMIN_LEVEL3_HELP } from './adminHelp';
import { entry, says, sshClosed } from './server';

/** A folder outside the home holds exactly these files. */
function holds(state: TerminalState, path: string[], files: Record<string, string>): boolean {
  if (!dirAt(state.root, path)) return false;
  const found = readTree(state.root, path);
  return sameSet(Object.keys(found), Object.keys(files)) && Object.entries(files).every(([n, c]) => norm(found[n]) === norm(c));
}

/** The settings without their layout nor their comments, `2m` and `2M` alike. */
const plain = (conf: string): string => conf.replace(/#.*$/gm, '').replace(/\s+/g, ' ').replace(/ ?([;{}]) ?/g, '$1').trim();
const settingIs = (state: TerminalState, s: Scenario): boolean => {
  const conf = plain(fileAt(state.root, NGINX_FILE)?.content ?? '').replace(/client_max_body_size (\d+)([kKM]);/, (_, n: string, unit: string) => `client_max_body_size ${unit === 'M' ? n : Number(n) / 1024}m;`);
  return conf === plain(s.conf.right.replace(`client_max_body_size ${s.limit.from}m`, `client_max_body_size ${s.limit.to}m`));
};

/** Locked password, or an account past its last day. */
const shut = (state: TerminalState, name: string): boolean => lockOf(state, name).locked || Boolean(lockOf(state, name).expired);

const isUp = (state: TerminalState): boolean => {
  const nginx = unitsOf(state).find((u) => u.name === 'nginx');
  return nginx?.status === 'Running' && nginx.startType === 'Automatic' && isInstalled(state, 'nginx') && !nginxError(state)
    // Emptied, the file has no mistake left, and no site either.
    && /listen 80;.*root \/srv\/site;/.test(plain(fileAt(state.root, NGINX_FILE)?.content ?? ''));
};

/** 0 when all is there, 1 when a file is missing, 2 when the request is wrong. */
function scriptWorks(state: TerminalState, s: Scenario): boolean {
  const { files, whole, lacking, missing } = s.later;
  const added = { 'nuit-1.txt': whole.join('\n'), 'nuit-2.txt': lacking.join('\n'), ...Object.fromEntries(files.map((f) => [`copies/${f}`, 'copie'])) };
  const run = (argument: string) => tryScript(state, 'linux', s.site, 'verifie', argument, added);
  const [good, bad, none, absent] = [run('nuit-1.txt'), run('nuit-2.txt'), run(''), run('nuit-3.txt')];
  if (!good || !bad || !none || !absent) return false;
  const named = bad.lines.flatMap((l) => lacking.filter((f) => l.includes(f)));
  return good.code === 0 && !good.lines.some((l) => whole.some((f) => l.includes(f)))
    && bad.code === 1 && sameSet(named, missing) && none.code === 2 && absent.code === 2;
}

function noteFits(lines: string[], s: Scenario): boolean {
  const times = entry(lines, 'Heure').match(/\d{1,2}\s?[:h.]\s?\d{2}/g) ?? [];
  const [h, m] = (times[0] ?? '').split(/\s?[:h.]\s?/).map(Number);
  const down = new Date(s.down);
  const cause = entry(lines, 'Cause');
  const fixed = entry(lines, 'Reparation');
  return times.length === 1 && h === down.getHours() && m === down.getMinutes()
    && says(cause) && /nginx\.conf|r[ée]glage|config|directive|virgule|accolade|(?:ligne|line) \d|lisen|worker_|keepalive|syntax|setting|semicolon|brace|typo|faute|fichier.*nginx|nginx.*(?:fichier|file)|file.*nginx/i.test(cause)
    && /\p{L}{4}/u.test(fixed) && !/^(?:rien|aucune?|nothing|none|todo)\b/i.test(fixed);
}

export const adminLevel3 = defineExam<Scenario>({
  id: 'admin-systeme-devops-n3',
  pathSlug: 'admin-systeme-devops',
  level: 'autonome',
  envs: ['linux'],
  title: { fr: 'Admin système : le serveur sature', en: 'System admin: the server is overloaded' },
  intro: {
    fr: 'Il est 9 h. Le site est tombé cette nuit, le disque est presque plein, quelqu’un arrive et quelqu’un part. Le serveur est à toi : répare, règle, puis laisse une trace. Les noms et les pannes ont été tirés au hasard pour toi.',
    en: 'It is 9 a.m. The website went down last night, the disk is almost full, someone arrives and someone leaves. The server is yours: repair, adjust, then leave a record. The names and the faults were drawn at random for you.',
  },
  draw,
  start: (base, s, env) => serverOf(withSite(base, env, s.site, {
    copies: mkDir(mkTree(Object.fromEntries(s.copies.map((c) => [c, 'copie'])))),
    'liste.txt': mkFile(s.list.join('\n')),
    'trafic.log': mkFile(s.traffic.join('\n')),
    rendu: mkDir({}),
  }), s),
  tasks: [
    {
      id: 'disque',
      competency: 'mission-serveur-sature',
      text: {
        fr: (s) => `Le disque est presque plein : trouve quel dossier de /srv pèse le plus. Parmi ses sauvegardes, datées par leur nom, garde les ${s.keep} plus récentes et celle d’avant la migration. Supprime les autres, et rien d’autre : un fichier supprimé par erreur ne revient qu’avec « Nouveau chantier ».`,
        en: (s) => `The disk is almost full: find which folder of /srv weighs the most. Among its backups, dated by their name, keep the ${s.keep} most recent ones and the one taken before the migration (“avant-migration”). Delete the others, and nothing else: a file deleted by mistake only comes back with “New site”.`,
      },
      check: (st, s) => {
        const all = backupsOf(s);
        const kept = Object.fromEntries([...s.backups.slice(-s.keep), s.special].map((n) => [n, all[n]]));
        // Moved elsewhere on the same disk, the others weigh as much.
        return holds(st, ['srv', 'sauvegardes'], kept) && holds(st, ['srv', 'photos'], { [s.photos]: photosOf() }) && holds(st, ['srv', 'site'], { 'index.html': pageOf(s) })
          && treeBytes(st.root, 'linux') < bytesLeft(s) + 1024 ** 3;
      },
    },
    {
      id: 'service',
      competency: 'remettre-un-service-en-route',
      text: {
        fr: () => 'Le serveur web, nginx, est arrêté et refuse de repartir. Trouve pourquoi, corrige, puis remets-le en marche, maintenant et pour tous les prochains démarrages.',
        en: () => 'The web server, nginx, is stopped and refuses to start again. Find out why, correct it, then get it running, now and for every start to come.',
      },
      check: (st) => isUp(st),
    },
    {
      id: 'reglage',
      competency: 'modifier-un-reglage-a-distance',
      text: {
        fr: (s) => `Le site refuse les fichiers de plus de ${s.limit.from} Mo : c’est le réglage client_max_body_size de /etc/nginx/nginx.conf. Passe-le à ${s.limit.to} Mo, et laisse tous les autres réglages comme ils étaient.`,
        en: (s) => `The website refuses files over ${s.limit.from} MB: that is the client_max_body_size setting of /etc/nginx/nginx.conf. Raise it to ${s.limit.to} MB, and leave all the other settings as they were.`,
      },
      check: settingIs,
    },
    {
      id: 'paquets',
      competency: 'gerer-services-et-paquets',
      text: {
        fr: (s) => `Des mises à jour de sécurité attendent sur ce serveur : installe-les toutes. Ajoute aussi l’outil ${s.tool}, que l’équipe réclame.`,
        en: (s) => `Security updates are waiting on this server: install them all. Also add the tool ${s.tool}, which the team is asking for.`,
      },
      check: (st, s) => isInstalled(st, s.tool) && Object.entries(packagesOf(st).installed).every(([n, p]) => p.left || p.version === PACKAGES[n].version),
    },
    {
      id: 'arrivee',
      competency: 'gerer-comptes-et-groupes',
      text: {
        fr: (s) => `${s.arrives.first} ${s.arrives.last} arrive dans l’équipe ${s.team}. Ici, un compte s’écrit comme ${s.stays.login} pour ${s.stays.first} ${s.stays.last}. Crée le sien, avec un dossier personnel, et place-le dans le groupe ${s.team}, sans aucun droit d’administrateur.`,
        en: (s) => `${s.arrives.first} ${s.arrives.last} joins the team ${s.team}. Here, an account is written like ${s.stays.login} for ${s.stays.first} ${s.stays.last}. Create theirs, with a home folder, and put it in the group ${s.team}, without any administrator right.`,
      },
      check: (st, { arrives: { login }, team }) => accountsOf(st).some((a) => a.name === login) && dirAt(st.root, ['home', login]) !== null
        && inGroup(st, login, team) && !inGroup(st, login, 'sudo'),
    },
    {
      id: 'depart',
      competency: 'gerer-comptes-et-groupes',
      text: {
        fr: (s) => `${s.leaves.first} ${s.leaves.last} est parti hier : le mot de passe de ${s.leaves.login} ne doit plus ouvrir de session. Son compte et ses fichiers restent : son équipe en a encore besoin.`,
        en: (s) => `${s.leaves.first} ${s.leaves.last} left yesterday: the password of ${s.leaves.login} must no longer open a session. The account and its files stay: the team still needs them.`,
      },
      check: (st, s) => accountsOf(st).some((a) => a.name === s.leaves.login) && shut(st, s.leaves.login) && !shut(st, s.stays.login)
        && Object.entries(s.work).every(([n, c]) => norm(fileAt(st.root, ['home', s.leaves.login, n])?.content ?? '') === c),
    },
    {
      id: 'dossier',
      competency: 'gerer-comptes-et-groupes',
      text: {
        fr: (s) => `Tout le monde peut lire /srv/partage/${s.team}, et l’équipe ne peut pas y écrire. Inverse la situation : le groupe ${s.team} peut y entrer, y créer et y supprimer des fichiers ; les autres comptes n’y entrent plus.`,
        en: (s) => `Everybody can read /srv/partage/${s.team}, and the team cannot write in it. Turn this around: the group ${s.team} can enter it, create and delete files in it; the other accounts no longer get in.`,
      },
      check: (st, s) => {
        const folder = dirAt(st.root, ['srv', 'partage', s.team]);
        return folder?.group === s.team && /^drwxrw[xs]---$/.test(folder.permissions) && dirAt(st.root, ['srv', 'partage'])?.permissions[9] === 'x' && Object.entries(s.shared).every(([n, c]) => norm(fileAt(st.root, ['srv', 'partage', s.team, n])?.content ?? '') === c)
          && inGroup(st, s.stays.login, s.team);
      },
    },
    {
      id: 'ssh',
      competency: 'securiser-un-serveur',
      text: {
        fr: () => 'On n’entrera plus sur ce serveur qu’avec une clé SSH, et jamais directement en root. Change les réglages du service SSH, sans fermer la porte aux clés.',
        en: () => 'From now on, people only get into this server with an SSH key, and never directly as root. Change the settings of the SSH service, without closing the door to keys.',
      },
      check: (st) => sshClosed(st),
    },
    {
      id: 'script',
      competency: 'ecrire-un-script-fiable',
      text: {
        fr: () => 'Chaque matin, il faut savoir si les copies de la nuit sont là. Écris verifie.sh, à côté de copies/ : il reçoit une liste, comme liste.txt, et affiche chaque fichier de cette liste absent de copies/, un par ligne. Son code de retour est 0 si tout est là, 1 s’il manque quelque chose, 2 si on le lance sans liste ou avec une liste qui n’existe pas. La liste et les copies changeront avant l’essai.',
        en: () => 'Every morning, someone has to know whether the copies of the night are there. Write verifie.sh, next to copies/: it receives a list, such as liste.txt, and prints each file of that list missing from copies/, one per line. Its return code is 0 if all is there, 1 if something is missing, 2 if it is run without a list or with a list that does not exist. The list and the copies will change before the trial.',
      },
      check: scriptWorks,
    },
    {
      id: 'chiffre',
      competency: 'chiffrer-un-long-rapport',
      text: {
        fr: (s) => `trafic.log note chaque demande faite au site cette nuit : l’heure, la page, le code de réponse, puis les octets envoyés. Combien d’octets la page ${s.page} a-t-elle coûtés en tout, pour les seules réponses 200 ? Écris ce total, sans rien d’autre, dans rendu/total.txt.`,
        en: (s) => `trafic.log records each request made to the website last night: the time, the page, the response code, then the bytes sent. How many bytes did the page ${s.page} cost in all, for the 200 responses only? Write that total, with nothing else, into rendu/total.txt.`,
      },
      check: (st, s) => new Site(st, s.site).text('rendu/total.txt') === String(s.sent),
    },
    {
      id: 'trace',
      competency: 'mission-serveur-sature',
      text: {
        fr: () => 'Laisse une trace dans rendu/incident.txt, en trois lignes : « Heure : » avec l’heure à laquelle nginx est tombé cette nuit, « Cause : » avec ce qui l’empêchait de repartir, « Reparation : » avec ce que tu as fait.',
        en: () => 'Leave a record in rendu/incident.txt, in three lines: “Heure :” with the time nginx went down last night, “Cause :” with what kept it from starting again, “Reparation :” with what you did.',
      },
      check: (st, s) => noteFits(new Site(st, s.site).lines('rendu/incident.txt'), s),
    },
  ],
  help: ADMIN_LEVEL3_HELP,
});
