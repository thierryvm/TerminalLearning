/**
 * Starting states of the « Sécurité réseau » lessons: the server of a made-up
 * bakery, then a made-up bookshop. Every name ends in `.example` and every
 * public address belongs to a range reserved for documentation.
 */
import type { DnsRecordType, MachineActivity, NetworkCard, OpenSocket, RemoteHost } from './commands/activity';
import { fingerprintLine, hostKey } from './commands/sshKeygen';
import { processesOf } from './commands/processes';
import type { TerminalEnv, TerminalState } from './commands/types';
import { withOwnFiles, type LessonSetup } from './lessonSetup';

export const at = (day: number, hour: number, minute: number): number => new Date(2026, 11, day, hour, minute).getTime();
export const machine = (extra: Partial<MachineActivity>): MachineActivity => ({ boot: at(1, 0, 0), now: at(18, 9, 0), kernel: '6.8.0-49-generic', logins: [], sockets: [], journal: [], events: [], ...extra });

/** The programs behind the ports are in the process table too: `Get-Process -Id` names them. */
function running(state: TerminalState, sockets: OpenSocket[]): TerminalState {
  const known = processesOf(state);
  return { ...state, processes: [...known, ...sockets.map(({ pid, program, owner }) => ({ pid, name: program, owner: 'root' as const, account: owner }))] };
}
export const listen = (localPort: number, program: string, pid: number, owner: string, localAddress = '0.0.0.0'): OpenSocket => ({ protocol: 'tcp', localAddress, localPort, pid, program, owner });

// ── adresses-reseau ────────────────────────────────────────────────────────

export const LOCAL_ADDRESS = '192.168.1.20';
export const VPN_ADDRESS = '10.8.0.6';
export const GATEWAY = '192.168.1.1';
const cards: NetworkCard[] = [
  { kind: 'wired', mac: '02:fc:10:20:30:40', address: LOCAL_ADDRESS, prefix: 24, gateway: GATEWAY },
  { kind: 'vpn', mac: '', address: VPN_ADDRESS, prefix: 24 },
];
export const twoNetworks: LessonSetup = {
  apply: (s) => ({ ...s, hostname: 'fournil', activity: machine({ cards }) }),
  note: 'Vous êtes sur le serveur du Fournil des Dunes. Il est branché au réseau de la boutique et à un VPN.',
};

// ── ports-exposes ──────────────────────────────────────────────────────────

/** The port left open to everyone, and its program. */
export const EXPOSED = { port: 6379, program: 'redis-server' } as const;
const shopSockets: OpenSocket[] = [
  listen(22, 'sshd', 812, 'root'),
  listen(443, 'nginx', 934, 'root'),
  listen(3306, 'mysqld', 1120, 'mysql', '127.0.0.1'),
  listen(EXPOSED.port, EXPOSED.program, 1377, 'redis'),
];
export const openPorts: LessonSetup = {
  apply: (s) => running({ ...s, hostname: 'fournil', activity: machine({ sockets: shopSockets }) }, shopSockets),
  note: 'Vous êtes sur le serveur du Fournil des Dunes. Seuls le site (443) et SSH (22) doivent se voir de l\'extérieur.',
};

// ── dns-domaines-trompeurs ─────────────────────────────────────────────────

export const MAIL = { sender: '198.51.100.77', allowed: '203.0.113.25', real: 'fournil.example', fake: 'fourni1.example' } as const;
type Zone = Record<string, Partial<Record<DnsRecordType, string[]>>>;
/** The domain the theory reads, so the exercise's own answers are never on the page. */
const MILL: Zone = {
  'moulin.example': { A: ['203.0.113.80'], MX: ['10 mail.moulin.example'], TXT: ['v=spf1 ip4:203.0.113.81 -all'] },
  'mail.moulin.example': { A: ['203.0.113.81'] },
};
const BAKERY: Zone = {
  ...MILL,
  [MAIL.real]: { A: ['203.0.113.10'], MX: ['10 mail.fournil.example'], TXT: [`v=spf1 ip4:${MAIL.allowed} -all`] },
  'mail.fournil.example': { A: [MAIL.allowed] },
  [MAIL.fake]: { A: [MAIL.sender] },
};
export const LETTER = [
  `Received: from [${MAIL.sender}]`,
  'From: Comptabilité du Fournil <compta@fournil.example>',
  'Subject: Changement de compte bancaire',
  '',
  'Bonjour,',
  'Notre compte bancaire change ce mois-ci.',
  'Réglez la facture de décembre avant ce soir, ici :',
  `https://${MAIL.fake}/facture`,
].join('\n');
export const strangeMail: LessonSetup = {
  apply: (s, env = 'linux') => ({ ...withOwnFiles(s, env, { 'courriel.txt': LETTER }), activity: machine({ dns: BAKERY }) }),
  note: 'Un client du Fournil des Dunes vous transmet un message étrange : il est dans courriel.txt.',
};

// ── empreinte-serveur ──────────────────────────────────────────────────────

/** Fingerprint of a made-up server's key, as `ssh-keygen -l` writes it. */
export const printOf = (seed: string): string => (fingerprintLine(hostKey(seed)) ?? '').split(' ')[1];
const sheet = (rows: Record<string, string>): string => ['Empreintes officielles, dictées par téléphone par l\'administratrice :', ...Object.entries(rows).map(([name, seed]) => `${name}  ${printOf(seed)}`)].join('\n');
const MILL_HOST: Record<string, RemoteHost> = { 'moulin.example': { address: '203.0.113.80', key: 'moulin' } };

/** The two servers of the lesson; the second one shows another key than the sheet says. */
export const SERVERS = { right: 'web.fournil.example', wrong: 'sauvegarde.fournil.example', rightKey: 'web', shownKey: 'intrus' } as const;
export const SHEET = sheet({ [SERVERS.right]: SERVERS.rightKey, [SERVERS.wrong]: 'sauvegarde' });
export const twoServers: LessonSetup = {
  apply: (s, env = 'linux') => ({
    ...withOwnFiles(s, env, { 'fiche.txt': SHEET }),
    activity: machine({ hosts: { ...MILL_HOST, [SERVERS.right]: { address: '203.0.113.10', key: SERVERS.rightKey }, [SERVERS.wrong]: { address: '203.0.113.30', key: SERVERS.shownKey } } }),
  }),
  note: 'L\'administratrice du Fournil vous a dicté les empreintes de ses deux serveurs : elles sont dans fiche.txt.',
};

// ── pare-feu ───────────────────────────────────────────────────────────────

const DATABASE_RULE = 'PostgreSQL 5432';
const withDatabase = [listen(22, 'sshd', 812, 'root'), listen(443, 'nginx', 934, 'root'), listen(5432, 'postgres', 1502, 'postgres')];
/** An installer let everyone reach its port: on Windows, that is a rule of the firewall. */
const installerRule = (displayName: string, localPort: number) => ({ name: `Installer-In-TCP-${localPort}`, displayName, enabled: true, direction: 'Inbound' as const, action: 'Allow' as const, protocol: 'TCP', localPort: String(localPort) });
export const noFirewall: LessonSetup = {
  apply: (s, env = 'linux') => ({
    ...running(s, withDatabase), hostname: 'fournil', activity: machine({ sockets: withDatabase }),
    ...(env === 'windows' ? { firewallRules: [installerRule(DATABASE_RULE, 5432)] } : {}),
  }),
  note: 'Vous êtes connecté en SSH au serveur du Fournil : site sur 443, SSH sur 22, et une base de données sur 5432.',
  noteByEnv: {
    macos: 'Ce MacBook du Fournil part demain en salon professionnel, sur un Wi-Fi public.',
    windows: 'Sur ce PC du Fournil, un installateur a ouvert la base de données (port 5432) à tout le réseau.',
  },
};

// ── mission-reseau ─────────────────────────────────────────────────────────

export const CASE = { port: 3306, server: 'stock.librairie.example', goodServer: 'caisse.librairie.example', sender: '198.51.100.9', allowed: '203.0.113.40' } as const;
const caseSockets = [listen(22, 'sshd', 790, 'root'), listen(443, 'nginx', 901, 'root'), listen(CASE.port, 'mysqld', 1188, 'mysql'), listen(6379, 'redis-server', 1260, 'redis', '127.0.0.1')];
const letter = (from: string, subject: string, body: string) => [`Received: from [${from}]`, 'From: Librairie du Port <commande@librairie.example>', `Subject: ${subject}`, '', body].join('\n');
export const CASE_FILES = {
  'fiche.txt': sheet({ [CASE.goodServer]: 'caisse', [CASE.server]: 'stock' }),
  'courriel-1.txt': letter(CASE.allowed, 'Votre commande est prête', 'Votre livre vous attend au comptoir.'),
  'courriel-2.txt': letter(CASE.sender, 'Facture impayée', 'Payez aujourd\'hui, sinon votre compte sera fermé.'),
};
export const bookshop: LessonSetup = {
  apply: (s: TerminalState, env: TerminalEnv = 'linux') => ({
    ...withOwnFiles(running(s, caseSockets), env, CASE_FILES), hostname: 'librairie',
    activity: machine({
      sockets: caseSockets,
      dns: { 'librairie.example': { A: ['203.0.113.50'], MX: ['10 mail.librairie.example'], TXT: [`v=spf1 ip4:${CASE.allowed} -all`] }, 'mail.librairie.example': { A: [CASE.allowed] } },
      hosts: { [CASE.goodServer]: { address: '203.0.113.51', key: 'caisse' }, [CASE.server]: { address: '203.0.113.52', key: 'faux' } },
    }),
    ...(env === 'windows' ? { firewallRules: [installerRule('MySQL 3306', CASE.port)] } : {}),
  }),
  note: 'Vous êtes sur le serveur de la Librairie du Port. La fiche des empreintes et deux courriels suspects sont dans votre dossier.',
};
