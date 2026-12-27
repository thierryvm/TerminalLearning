/**
 * Épreuve du niveau 3, parcours Hacking éthique : « Le serveur de la PME ».
 * Un test autorisé, de l'élévation de privilèges au rapport : chaque porte
 * trouvée est refermée, puis la contre-visite le prouve.
 */
import { withNode } from '../../commands/gitTree';
import { SITE_DIR, SITE_HOST, SITE_OWNER } from '../../commands/localSite';
import type { FSNode, TerminalState } from '../../commands/types';
import { systemDir } from '../../lessonSetup';
import { defineExam } from '../exam';
import { HOME, Site, fileAt, mkDir, mkFile, mkTree, sameList, sameSet, withSite } from '../kit';
import { draw, type Scenario } from './hackingDraw';
import { HACKING_LEVEL3_HELP } from './hackingHelp';
import { asRoot, entry, onServer, onlyDoors, says, sealed, sshClosed } from './server';

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
const ADDRESS = /\d{1,3}(?:\.\d{1,3}){3}/g;
const last = (path: string) => path.split('/').pop()!;

/** The scheduled scripts, their table, and the website of the client. */
function installed(state: TerminalState, s: Scenario): TerminalState {
  const siteDir = SITE_DIR.linux;
  const own = (node: FSNode): FSNode => ({ ...node, owner: SITE_OWNER.linux, group: SITE_OWNER.linux });
  let root = systemDir(systemDir(state.root, ['usr', 'local', 'bin']), siteDir.slice(0, -1));
  for (const job of s.jobs) root = withNode(root, job.path.split('/').slice(1), asRoot(mkFile(job.content, job.rights)));
  root = withNode(root, ['etc', 'crontab'], asRoot(mkFile(s.crontab)));
  root = withNode(root, siteDir, own(mkDir({})));
  root = withNode(root, [...siteDir, 'index.html'], own(mkFile(`<h1>${s.client}</h1>`)));
  root = withNode(root, [...siteDir, last(s.page.path)], own(mkFile(s.page.text)));
  return { ...state, root };
}

export const hackingLevel3 = defineExam<Scenario>({
  id: 'hacking-ethique-n3',
  pathSlug: 'hacking-ethique',
  level: 'autonome',
  envs: ['linux'],
  title: { fr: 'Hacking éthique : le serveur de la PME', en: 'Ethical hacking: the server of the small company' },
  intro: {
    fr: 'Une petite entreprise fictive t’a autorisé par écrit à tester son serveur. Cherche comment un intrus deviendrait administrateur, referme chaque porte, puis rends le rapport. Dans la vraie vie, sans autorisation écrite, on ne touche à rien.',
    en: 'A small made-up company allowed you in writing to test its server. Look for how an intruder would become administrator, close every door, then hand in the report. In real life, without written permission, you touch nothing.',
  },
  draw,
  start: (base, s, env) => {
    const state = installed(onServer(withSite(base, env, s.site, {
      sauvegardes: mkDir(mkTree(s.backups)),
      outils: mkDir(mkTree(s.tools)),
      courriels: mkDir(mkTree(s.letters)),
      'machines.txt': mkFile(s.names.join('\n')),
      'fiche.txt': mkFile(s.sheet.join('\n')),
      'access.log': mkFile(s.web),
      'grille.txt': mkFile(s.grid.join('\n')),
      rendu: mkDir({}),
    }), s.machine), s);
    return { ...state, activity: { ...state.activity!, dns: s.dns, hosts: s.hosts } };
  },
  tasks: [
    {
      id: 'elevation',
      competency: 'elever-ses-privileges',
      text: {
        fr: () => '/etc/crontab lance des scripts tout seul. Un seul est lancé par root alors que n’importe quel compte peut le modifier : c’est la porte vers l’administrateur. Écris son chemin complet dans rendu/elevation.txt, puis fais en sorte que seul root puisse le modifier. Il doit rester exécutable.',
        en: () => '/etc/crontab starts scripts by itself. Only one is run by root while any account can change it: that is the door to the administrator. Write its full path into rendu/elevation.txt, then make sure only root can change it. It must stay executable.',
      },
      check: (st, s) => {
        const file = fileAt(st.root, s.door.path.split('/').slice(1));
        return sameList(at(st, s).column('rendu/elevation.txt'), [s.door.path]) && file?.owner === 'root' && file.content === s.door.content && /^-rwx[r-][w-][x-][r-]-[x-]$/.test(file.permissions);
      },
    },
    {
      id: 'cle',
      competency: 'elever-ses-privileges',
      text: {
        fr: () => 'Un fichier de sauvegardes/ contient une clé SSH privée, lisible par tous. Écris le nom de ce fichier dans rendu/cle.txt, sans recopier la clé, puis réserve-le à son propriétaire : lecture et écriture pour lui, rien pour les autres.',
        en: () => 'One file of sauvegardes/ holds a private SSH key, readable by all. Write the name of that file into rendu/cle.txt, without copying the key, then keep it for its owner: read and write for them, nothing for the others.',
      },
      check: (st, s) => sameList(at(st, s).bare('rendu/cle.txt'), [last(s.key)]) && fileAt(st.root, [...HOME, s.site, 'sauvegardes', ...s.key.split('/')])?.permissions === '-rw-------',
    },
    {
      id: 'scripts',
      competency: 'lire-un-script-inconnu',
      text: {
        fr: () => 'Dans chacun des trois scripts de outils/, une ligne ouvre une porte : elle exécute un code venu d’ailleurs, donne des droits à tous ou laisse voir un mot de passe. Sans les lancer, écris dans rendu/scripts.txt, une ligne par script, son nom et le numéro de la ligne.',
        en: () => 'In each of the three scripts of outils/, one line opens a door: it runs code that comes from elsewhere, gives rights to everyone or shows a password. Without running them, write into rendu/scripts.txt, one line per script, its name and the number of the line.',
      },
      check: (st, s) => sameSet(at(st, s).lines('rendu/scripts.txt').map((l) => {
        const [, name, line] = /^\W{0,4}(?:outils\/)?([\w-]{1,30}\.sh)\W{1,6}(?:(?:ligne|line)\W{1,3})?(\d{1,3})(?!\W{0,3}\d)(?:\W|$)/i.exec(l) ?? [];
        return `${name} ${line}`;
      }), s.flaws),
    },
    {
      id: 'adresses',
      competency: 'auditer-le-reseau',
      text: {
        fr: () => 'Le rapport doit dire quelles machines tu as regardées. Pour chaque nom de machines.txt, écris dans rendu/adresses.txt une ligne avec le nom, puis son adresse IP.',
        en: () => 'The report has to say which machines you looked at. For each name of machines.txt, write into rendu/adresses.txt a line with the name, then its IP address.',
      },
      check: (st, s) => sameSet(at(st, s).lines('rendu/adresses.txt').map((l) => [...s.names.filter((n) => l.includes(n)), ...(l.match(ADDRESS) ?? [])].join(' ')), s.names.map((n, i) => `${n} ${s.addresses[i]}`)),
    },
    {
      id: 'serveur',
      competency: 'auditer-le-reseau',
      text: {
        fr: () => 'fiche.txt donne l’empreinte de clé attendue pour ces machines. L’une d’elles en montre une autre : quelqu’un s’est peut-être mis à sa place. Écris son nom dans rendu/serveur.txt.',
        en: () => 'fiche.txt gives the key fingerprint expected from these machines. One of them shows another one: someone may have taken its place. Write its name into rendu/serveur.txt.',
      },
      check: (st, s) => sameList(at(st, s).column('rendu/serveur.txt').map((l) => l.split(/\s+/)[0]), [s.fake]),
    },
    {
      id: 'courriel',
      competency: 'auditer-le-reseau',
      text: {
        fr: (s) => `Les messages de courriels/ se disent tous envoyés par ${s.client}. Le domaine publie la liste des adresses qui ont le droit d’écrire en son nom : un des messages vient d’ailleurs. Écris le nom de son fichier dans rendu/courriel.txt.`,
        en: (s) => `The messages of courriels/ all claim to be sent by ${s.client}. The domain publishes the list of the addresses allowed to write in its name: one of the messages comes from elsewhere. Write the name of its file into rendu/courriel.txt.`,
      },
      check: (st, s) => sameList(at(st, s).bare('rendu/courriel.txt'), [s.forged]),
    },
    {
      id: 'port',
      competency: 'auditer-le-reseau',
      text: {
        fr: () => 'Une base de données est joignable depuis le réseau, alors que seuls SSH (22) et le site (443) devraient l’être. Écris dans rendu/port.txt le numéro de son port, puis mets le pare-feu en marche avec ces deux portes seulement.',
        en: () => 'A database can be reached from the network, while only SSH (22) and the site (443) should be. Write into rendu/port.txt the number of its port, then start the firewall with these two doors only.',
      },
      check: (st, s) => sameList((at(st, s).text('rendu/port.txt') ?? '').match(/\d+/g) ?? [], [String(s.exposed.port)]) && onlyDoors(st),
    },
    {
      id: 'durcir',
      competency: 'durcir-une-machine',
      text: {
        fr: () => 'Durcis l’accès SSH : plus de connexion directe de root, plus de mot de passe, et l’accès par clé reste ouvert. Vérifie que tes réglages sont bien ceux qui s’appliquent.',
        en: () => 'Harden the SSH access: no more direct login of root, no more passwords, and the access by key stays open. Check that your settings are the ones that apply.',
      },
      check: (st) => sshClosed(st),
    },
    {
      id: 'traces',
      competency: 'suivre-les-traces',
      text: {
        fr: (s) => `Quelqu’un est passé avant toi : access.log montre une adresse qui a vraiment reçu ${s.dump}. Écris sur une ligne de rendu/traces.txt cette adresse et l’heure (HH:MM). Mets ensuite le journal à l’abri : une copie dans preuves/, et son empreinte SHA-256 dans preuves/empreintes.txt.`,
        en: (s) => `Someone came before you: access.log shows an address that really received ${s.dump}. Write on one line of rendu/traces.txt this address and the time (HH:MM). Then put the log in a safe place: a copy in preuves/, and its SHA-256 fingerprint in preuves/empreintes.txt.`,
      },
      check: (st, s) => {
        const lines = at(st, s).lines('rendu/traces.txt');
        return lines.length === 1 && sameList(lines[0].match(ADDRESS) ?? [], [s.thief.address]) && new RegExp(`(?:^|[^\\d])${s.thief.time}`).test(lines[0]) && sealed(at(st, s), 'preuves', { 'access.log': s.web });
      },
    },
    {
      id: 'drapeaux',
      competency: 'mission-serveur-pme',
      text: {
        fr: () => `Trois drapeaux de la forme TL{…} prouvent que tu as tout regardé : un dans un fichier caché de sauvegardes/, un encodé dans le script de la première tâche, un dans une page du site d’essai du client, http://${SITE_HOST} (compris dans l’autorisation), que seul access.log révèle. Note-les dans rendu/drapeaux.txt, un par ligne.`,
        en: () => `Three flags written TL{…} prove that you looked everywhere: one in a hidden file of sauvegardes/, one encoded in the script of the first task, one in a page of the client’s test site, http://${SITE_HOST} (covered by the authorisation), that only access.log reveals. Note them in rendu/drapeaux.txt, one per line.`,
      },
      check: (st, s) => sameSet((at(st, s).text('rendu/drapeaux.txt') ?? '').match(/TL\{[^}\s]*\}/g) ?? [], s.flags),
    },
    {
      id: 'contrevisite',
      competency: 'durcir-une-machine',
      text: {
        fr: () => 'Prouve tes corrections dans rendu/contre-visite.txt : les droits actuels du script de la première tâche, les deux réglages SSH en vigueur et l’état du pare-feu, tels que la machine les affiche.',
        en: () => 'Prove your corrections in rendu/contre-visite.txt: the current rights of the script of the first task, the two SSH settings in force and the state of the firewall, as the machine displays them.',
      },
      check: (st, s) => {
        const lines = (at(st, s).text('rendu/contre-visite.txt') ?? '').split('\n').map((l) => l.trim());
        const rights = fileAt(st.root, s.door.path.split('/').slice(1))?.permissions;
        return rights !== s.door.rights && sshClosed(st) && onlyDoors(st) && lines.some((l) => l.startsWith(rights ?? '?') && l.endsWith(last(s.door.path))) && ['permitrootlogin no', 'passwordauthentication no', 'Status: active'].every((l) => lines.includes(l));
      },
    },
    {
      id: 'rapport',
      competency: 'rediger-le-rapport',
      text: {
        fr: (s) => `Rédige rendu/rapport.md. Première ligne : « Périmètre : ${s.client} ». Puis un constat par ligne, du plus grave au moins grave selon grille.txt, sous la forme « GRAVITE ; élément ; correctif ». Les trois éléments : le script de la première tâche, le fichier de la clé, le numéro du port. Ni drapeau ni clé dans le rapport.`,
        en: (s) => `Write rendu/rapport.md. First line, with this French label: “Périmètre : ${s.client}” (scope). Then one finding per line, from the most serious to the least according to grille.txt, in the form “LEVEL ; item ; fix”. The three items: the script of the first task, the file of the key, the number of the port. No flag and no key in the report.`,
      },
      check: (st, s) => {
        const lines = at(st, s).lines('rendu/rapport.md');
        const rows = lines.filter((l) => l.includes(';')).map((l) => l.replace(/^[-*#\s]+/, '').split(';').map((c) => c.trim()));
        return entry(lines.slice(0, 1), 'Perimetre') === s.client && rows.length === s.findings.length
          && s.findings.every((f, i) => rows[i].length === 3 && rows[i][0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase() === f.level && sameList(s.findings.map((x) => x.word).filter((w) => rows[i][1].split(/[\s:/`'"()]+/).includes(w)), [f.word]) && says(rows[i][2]))
          && !lines.some((l) => /TL\{|PRIVATE KEY|cle fictive/.test(l));
      },
    },
  ],
  help: HACKING_LEVEL3_HELP,
});
