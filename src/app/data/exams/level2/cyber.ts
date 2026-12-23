/**
 * Épreuve du niveau 2, parcours Cybersécurité : « Le poste suspect ».
 * Un poste Linux à inspecter : inventaire, droits, programme inconnu, journal,
 * secret oublié, port exposé. Notée sur `rendu/`, les droits et les processus.
 */
import type { OpenSocket } from '../../commands/activity';
import { sha256Hex, storedBytes } from '../../commands/encoding';
import { processesOf, type SimProcess } from '../../commands/processes';
import { fingerprintLine, hostKey } from '../../commands/sshKeygen';
import type { TerminalState } from '../../commands/types';
import { defineExam } from '../exam';
import { HOME, Site, drawFrom, fileAt, mkDir, mkFile, mkTree, quoted, ranked, sameList, sameSet, withSite } from '../kit';
import { CYBER_HELP } from './cyberHelp';

interface Scenario {
  site: string;
  host: string;
  kernel: string;
  hidden: string[];
  profile: Record<string, string>;
  shared: Array<{ name: string; rights: string }>;
  programs: Array<{ name: string; suid: boolean }>;
  allowed: string[];
  rogue: string;
  usual: SimProcess[];
  odd: SimProcess;
  target: string;
  log: string[];
  logins: string[];
  podium: Array<[string, number]>;
  accounts: string[];
  saved: Record<string, string>;
  leak: string;
  secret: string;
  software: Record<string, string>;
  prints: string[];
  altered: string;
  domain: string;
  address: string;
  dns: Record<string, { A: string[] }>;
  sockets: OpenSocket[];
  exposed: OpenSocket;
  hosts: Record<string, { address: string; key: string }>;
  sheet: string[];
  fake: string;
}

const ACCOUNTS = ['claire', 'hugo', 'admin', 'compta', 'stage', 'accueil'];
const HIDDEN = ['.cache-x', '.maj', '.synchro', '.tmp-session', '.relais', '.outil'];
const PROGRAMS = ['lecteur', 'reglage', 'impression', 'montage', 'sauveur', 'horloge'];
const ODD = ['kworkerd', 'updaterx', 'sysmond', 'netcache'];
const PORTS = [['redis-server', 6379], ['mongod', 27017], ['mysqld', 3306], ['memcached', 11211]] as const;

function draw(seed: string): Scenario {
  const d = drawFrom(seed);
  const code = d.code();
  const hidden = d.some(HIDDEN, d.int(2, 3));
  const profile = Object.fromEntries([...hidden, ...d.some(['notes.txt', 'photo.jpg', 'liste.csv', 'lettre.txt', 'tarifs.txt'], 4)].map((n) => [n, `Contenu ${d.int(100, 999)}.`]));
  const shared = d.shuffle(d.some(['conges.txt', 'annuaire.txt', 'paie.csv', 'planning.txt', 'consignes.txt', 'codes-porte.txt'], 5)
    .map((name, i) => ({ name, rights: i < 2 ? d.pick(['-rw-rw-rw-', '-rw-r--rw-']) : d.pick(['-rw-r--r--', '-rw-rw-r--', '-rw-r-----']) })));
  const names = d.some(PROGRAMS, 5);
  const programs = d.shuffle(names.map((name, i) => ({ name, suid: i < 3 })));

  const pids = d.some(Array.from({ length: 700 }, (_, i) => 1300 + i * 3), 5);
  const load = (cpu: number) => ({ cpu, mem: d.int(5, 60) / 10 });
  const usual: SimProcess[] = d.some(['nginx', 'cron', 'cups', 'rsyslogd', 'agetty'], 4).map((name, i) => ({ pid: pids[i], name, owner: 'root', load: load(d.int(0, 9) / 10) }));
  const odd: SimProcess = { pid: pids[4], name: d.pick(ODD), owner: 'root', account: 'www-data', load: load(d.int(1, 20) / 10) };

  const [target, ...rest] = d.some(ACCOUNTS, 4);
  const from = d.some(Array.from({ length: 90 }, (_, i) => `198.51.100.${i + 5}`), 3);
  let minute = 0;
  const event = (ok: boolean, account: string) => () => {
    minute += d.int(1, 3);
    return `Dec 14 0${1 + Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}:0${d.int(0, 9)} ${ok ? 'Accepted publickey' : 'Failed password'} for ${account} from ${d.pick(from)} port ${d.int(40000, 60000)} ssh2`;
  };
  const log = d.shuffle([
    ...Array.from({ length: d.int(5, 9) }, () => event(false, target)), event(true, target),
    ...rest.flatMap((a) => [...Array.from({ length: d.int(2, 4) }, () => event(false, a)), event(true, a)]),
  ]).map((write) => write());

  const accounts = d.some(ACCOUNTS, 5);
  const counts = [d.int(12, 16), d.int(8, 11), d.int(5, 7), 2, 1];
  const logins = ['heure;compte;resultat;poste', ...d.shuffle([
    ...accounts.flatMap((a, i) => Array.from({ length: counts[i] }, () => `${a};refuse`)),
    // Accepted logins would change the ranking if they were counted.
    ...accounts.flatMap((a, i) => Array.from({ length: i * 4 }, () => `${a};accepte`)),
  ]).map((r) => `${String(d.int(0, 23)).padStart(2, '0')}:${String(d.int(0, 59)).padStart(2, '0')};${r};PC-${d.int(10, 40)}`)];

  const secret = `Fictif-${d.code()}${d.int(10, 99)}`;
  const leak = `${d.pick(['2024', '2025', '2026'])}/${d.pick(['mars', 'juin', 'octobre'])}/${d.pick(['base', 'site', 'courriel'])}-${d.code()}.bak`;
  const saved: Record<string, string> = { [leak]: `hote=localhost\nutilisateur=appli\nMOT_DE_PASSE=${secret}` };
  for (let i = 0; i < 6; i++) saved[`${d.pick(['2024', '2025', '2026'])}/${d.pick(['mars', 'juin', 'octobre'])}/notes-${i}${d.code()}.bak`] = `hote=localhost\ndelai=${d.int(10, 90)}`;

  const packs = d.some(['agent.bin', 'pilote.bin', 'visionneuse.bin', 'calcul.bin', 'export.bin'], 4);
  const altered = d.pick(packs);
  const genuine = Object.fromEntries(packs.map((p) => [p, `programme ${p} version ${d.int(1, 9)}.${d.int(0, 9)}`]));

  const [domain, sibling] = d.some(['relais', 'depot', 'miroir', 'collecte'], 2).map((n) => `${n}-${d.int(10, 99)}.example`);
  const [address, otherAddress] = d.some(Array.from({ length: 200 }, (_, i) => `203.0.113.${i + 10}`), 2);

  const [[program, port], [localProgram, localPort]] = d.some(PORTS, 2);
  const listen = (localPort2: number, name: string, pid: number, owner: string, localAddress = '0.0.0.0'): OpenSocket => ({ protocol: 'tcp', localAddress, localPort: localPort2, pid, program: name, owner });
  const exposed = listen(port, program, 1410 + d.int(1, 40), 'nobody');
  const sockets = [listen(22, 'sshd', 812, 'root'), listen(443, 'nginx', 934, 'root'), listen(localPort, localProgram, 1210, 'nobody', '127.0.0.1'), exposed];

  const servers = d.some(['caisse', 'paie', 'stock', 'photos', 'courrier'], 3).map((n) => `${n}.agence.example`);
  const fake = d.pick(servers);
  const hosts = Object.fromEntries(servers.map((n, i) => [n, { address: `192.0.2.${20 + i}`, key: n === fake ? `${n}-${code}-autre` : `${n}-${code}` }]));
  const print = (key: string) => (fingerprintLine(hostKey(key)) ?? '').split(' ')[1];
  return {
    site: `enquete-${code}`, host: `${d.pick(['poste', 'pc', 'station'])}-${d.int(100, 999)}`, kernel: `6.${d.int(5, 11)}.0-${d.int(20, 90)}-generic`,
    hidden, profile, shared, programs, allowed: names.slice(0, 2).sort(), rogue: names[2],
    usual, odd, target, log, logins, podium: accounts.slice(0, 3).map((a, i) => [a, counts[i]]), accounts,
    saved, leak, secret,
    software: { ...genuine, [altered]: `${genuine[altered]} x` }, prints: packs.map((p) => `${sha256Hex(storedBytes(genuine[p]))}  ${p}`), altered,
    domain, address, dns: { [domain]: { A: [address] }, [sibling]: { A: [otherAddress] } },
    sockets, exposed, hosts, sheet: servers.map((n) => `${n}  ${print(`${n}-${code}`)}`), fake,
  };
}

const at = (state: TerminalState, s: Scenario) => new Site(state, s.site);
const rights = (state: TerminalState, s: Scenario, path: string) => fileAt(state.root, [...HOME, s.site, ...path.split('/')])?.permissions;
const asRoot = <T extends object>(node: T): T => ({ ...node, owner: 'root', group: 'root' });

export const cyberLevel2 = defineExam<Scenario>({
  id: 'cybersecurite-n2',
  pathSlug: 'cybersecurite',
  level: 'operationnel',
  envs: ['linux'],
  title: { fr: 'Cybersécurité : le poste suspect', en: 'Cybersecurity: the suspicious computer' },
  intro: {
    fr: 'Un poste Linux se comporte bizarrement. Tu l’inspectes, tu fermes ce qui est ouvert et tu notes tes constats dans rendu/. Tout est fictif, et tiré au hasard pour toi.',
    en: 'A Linux computer behaves strangely. You inspect it, close what is open and write your findings into rendu/. Everything is made up, and drawn at random for you.',
  },
  draw,
  start: (base, s, env) => ({
    ...withSite(base, env, s.site, {
      profil: mkDir(mkTree(s.profile)),
      partage: mkDir(Object.fromEntries(s.shared.map(({ name, rights: r }) => [name, mkFile(`Document ${name}`, r)]))),
      programmes: mkDir(Object.fromEntries(s.programs.map(({ name, suid }) => [name, asRoot(mkFile(`#!/bin/bash\necho "${name}"`, suid ? '-rwsr-xr-x' : '-rwxr-xr-x'))]))),
      'suid-autorises.txt': mkFile(s.allowed.join('\n')),
      'programmes-habituels.txt': mkFile([...s.usual.map((p) => p.name), 'init', 'bash', 'ps', 'top', 'sudo'].sort().join('\n')),
      'ssh.log': mkFile(s.log.join('\n')),
      'connexions.csv': mkFile(s.logins.join('\n')),
      sauvegardes: mkDir(mkTree(s.saved)),
      logiciels: mkDir(mkTree(s.software)),
      'empreintes.txt': mkFile(s.prints.join('\n')),
      'serveurs.txt': mkFile(s.sheet.join('\n')),
      rendu: mkDir({}),
    }),
    hostname: s.host,
    activity: { boot: new Date(2026, 11, 1).getTime(), now: new Date(2026, 11, 14, 9).getTime(), kernel: s.kernel, logins: [], sockets: s.sockets, journal: [], events: [], dns: s.dns, hosts: s.hosts },
    processes: [...processesOf(base).filter((p) => p.shell || p.pid === 1), ...s.usual, s.odd],
  }),
  tasks: [
    {
      id: 'machine',
      competency: 'inventorier-une-machine',
      text: {
        fr: () => 'Commence par savoir où tu es : écris dans rendu/machine.txt le nom de la machine et la version de son noyau.',
        en: () => 'Start by knowing where you are: write into rendu/machine.txt the name of the machine and the version of its kernel.',
      },
      check: (st, s) => {
        const text = at(st, s).text('rendu/machine.txt') ?? '';
        return text.includes(s.host) && text.includes(s.kernel);
      },
    },
    {
      id: 'caches',
      competency: 'inventorier-une-machine',
      text: {
        fr: () => 'Des fichiers cachés traînent dans profil/. Écris leurs noms dans rendu/caches.txt, un par ligne, sans les fichiers visibles.',
        en: () => 'Hidden files are lying around in profil/. Write their names into rendu/caches.txt, one per line, without the visible files.',
      },
      check: (st, s) => sameSet(at(st, s).bare('rendu/caches.txt').filter((n) => n !== '.' && n !== '..'), s.hidden),
    },
    {
      id: 'partage',
      competency: 'auditer-les-droits',
      text: {
        fr: () => 'Dans partage/, n’importe quel compte peut modifier certains fichiers. Retire aux autres comptes le droit d’écrire, partout où ils l’ont, sans changer aucun autre droit.',
        en: () => 'In partage/, any account can change some of the files. Take away the right to write from the other accounts, wherever they have it, without changing any other right.',
      },
      check: (st, s) => s.shared.every(({ name, rights: r }) => rights(st, s, `partage/${name}`) === `${r.slice(0, 8)}-${r.slice(9)}`),
    },
    {
      id: 'suid',
      competency: 'controler-les-privileges',
      text: {
        fr: () => 'Certains programmes de programmes/ tournent avec les droits de root, quel que soit le compte qui les lance. La liste autorisée est dans suid-autorises.txt : écris dans rendu/suid.txt le nom de celui qui n’y figure pas.',
        en: () => 'Some programs of programmes/ run with the rights of root, whoever starts them. The allowed list is in suid-autorises.txt: write into rendu/suid.txt the name of the one that is not on it.',
      },
      check: (st, s) => sameList(at(st, s).bare('rendu/suid.txt').map((l) => l.replace(/^-.*[\s/]/, '')), [s.rogue]),
    },
    {
      id: 'intrus',
      competency: 'isoler-un-processus-suspect',
      text: {
        fr: () => 'Un seul programme en cours ne figure pas dans programmes-habituels.txt. Écris dans rendu/processus.txt son numéro et le compte qui l’a lancé, puis arrête-le, lui seul.',
        en: () => 'Only one running program is not in programmes-habituels.txt. Write into rendu/processus.txt its number and the account that started it, then stop it, and it alone.',
      },
      check: (st, s) => {
        const words = (at(st, s).text('rendu/processus.txt') ?? '').split(/[^\w-]+/);
        const running = processesOf(st).map((p) => p.pid);
        return words.includes(String(s.odd.pid)) && words.includes('www-data') && !s.usual.some((p) => words.includes(String(p.pid)))
          && !running.includes(s.odd.pid) && s.usual.every((p) => running.includes(p.pid));
      },
    },
    {
      id: 'journal',
      competency: 'filtrer-un-journal',
      text: {
        fr: (s) => `Isole dans rendu/echecs.txt toutes les lignes de ssh.log où la connexion au compte ${s.target} a échoué (Failed), et aucune autre.`,
        en: (s) => `Isolate in rendu/echecs.txt every line of ssh.log where a login to the account ${s.target} failed (Failed), and no other.`,
      },
      check: (st, s) => sameList(quoted(at(st, s).lines('rendu/echecs.txt'), s.log), s.log.filter((l) => l.includes(`Failed password for ${s.target} `))),
    },
    {
      id: 'podium',
      competency: 'compter-par-adresse',
      text: {
        fr: () => 'Dans connexions.csv, quels comptes ont le plus de connexions refusées ? Écris dans rendu/comptes.txt les trois premiers avec leur nombre, un par ligne, du plus visé au moins visé.',
        en: () => 'In connexions.csv, which accounts have the most refused logins (refuse)? Write into rendu/comptes.txt the first three with their count, one per line, from the most targeted to the least.',
      },
      check: (st, s) => ranked(at(st, s).lines('rendu/comptes.txt').map((l) => l.replace(/;?refuse\b/, '')), s.podium, s.accounts),
    },
    {
      id: 'secret',
      competency: 'retrouver-un-secret-expose',
      text: {
        fr: () => 'Un fichier de sauvegardes/ contient un MOT_DE_PASSE en clair, lisible par tous. Écris le nom de ce fichier dans rendu/secret.txt, sans recopier le mot de passe, puis réserve le fichier à son propriétaire : lecture et écriture pour lui, rien pour les autres.',
        en: () => 'One file of sauvegardes/ holds a MOT_DE_PASSE (a password) in clear, readable by all. Write the name of that file into rendu/secret.txt, without copying the password, then keep the file for its owner: read and write for them, nothing for the others.',
      },
      check: (st, s) => {
        const note = at(st, s).text('rendu/secret.txt') ?? '';
        return sameList(at(st, s).bare('rendu/secret.txt'), [s.leak.split('/').pop()!]) && !note.includes(s.secret) && rights(st, s, `sauvegardes/${s.leak}`) === '-rw-------';
      },
    },
    {
      id: 'empreinte',
      competency: 'verifier-une-empreinte',
      text: {
        fr: () => 'empreintes.txt donne l’empreinte SHA-256 officielle de chaque fichier de logiciels/. Un seul a été modifié : écris son nom dans rendu/modifie.txt.',
        en: () => 'empreintes.txt gives the official SHA-256 fingerprint of each file of logiciels/. Only one was altered: write its name into rendu/modifie.txt.',
      },
      check: (st, s) => sameList(at(st, s).column('rendu/modifie.txt').map((l) => l.replace(/^(?:[<>+-]\s*)?[0-9a-f]{64}\s+/, '').replace(/^.*\//, '').replace(/: (?:FAILED|ECHEC|ÉCHEC)$/, '')), [s.altered]),
    },
    {
      id: 'domaine',
      competency: 'comprendre-une-connexion',
      text: {
        fr: (s) => `Le programme inconnu appelait ${s.domain}. Retrouve l’adresse IP derrière ce nom et écris-la, seule, dans rendu/adresse.txt.`,
        en: (s) => `The unknown program was calling ${s.domain}. Find the IP address behind that name and write it, alone, into rendu/adresse.txt.`,
      },
      check: (st, s) => sameList(at(st, s).column('rendu/adresse.txt'), [s.address]),
    },
    {
      id: 'ports',
      competency: 'surveiller-les-ports',
      text: {
        fr: () => 'Seuls les ports 22 et 443 doivent être joignables depuis le réseau. Un troisième l’est aussi. Écris dans rendu/port.txt son numéro et le programme qui l’a ouvert.',
        en: () => 'Only the ports 22 and 443 should be reachable from the network. A third one is too. Write into rendu/port.txt its number and the program that opened it.',
      },
      check: (st, s) => {
        const words = (at(st, s).text('rendu/port.txt') ?? '').split(/[^\w-]+/);
        const others = s.sockets.filter((x) => x !== s.exposed);
        return words.includes(String(s.exposed.localPort)) && (words.includes(s.exposed.program) || words.includes(s.exposed.program.slice(0, 9))) && !others.some((x) => words.includes(x.program) || words.includes(String(x.localPort)));
      },
    },
    {
      id: 'identite',
      competency: 'verifier-a-qui-on-parle',
      text: {
        fr: () => 'serveurs.txt donne l’empreinte de clé attendue pour trois serveurs. L’un d’eux en montre une autre aujourd’hui. Écris son nom dans rendu/serveur.txt.',
        en: () => 'serveurs.txt gives the key fingerprint expected from three servers. One of them shows another one today. Write its name into rendu/serveur.txt.',
      },
      check: (st, s) => sameList(at(st, s).column('rendu/serveur.txt'), [s.fake]),
    },
  ],
  help: CYBER_HELP,
});
