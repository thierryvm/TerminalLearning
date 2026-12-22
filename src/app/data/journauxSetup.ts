/**
 * Starting states of the « Journaux et détection » lessons: one night of
 * December 2026 on the server of a made-up bakery, seen through its journal,
 * its logins and its exported log files. Every address belongs to a range
 * reserved for documentation; every name is made up.
 */
import type { JournalEntry, LoginRecord, MachineActivity, WindowsEvent } from './commands/activity';
import { strftime } from './commands/dateFormat';
import { withNode } from './commands/gitTree';
import type { FSNode, TerminalEnv, TerminalState } from './commands/types';
import { file, type LessonSetup } from './lessonSetup';

export const LOG_DIR = 'journaux';
/** The address that got in, during the lessons' night. */
export const INTRUDER = '203.0.113.66';
const HOST = 'boulangerie';
const at = (day: number, hour: number, minute: number, second = 0): number => new Date(2026, 11, day, hour, minute, second).getTime();
const clock = (day: number, time: string): number => {
  const [h, m, s] = time.split(':').map(Number);
  return at(day, h, m, s);
};

/** Files of `~/journaux`, owned by the learner. */
function withLogs(state: TerminalState, env: TerminalEnv, files: Record<string, string>): TerminalState {
  const group = env === 'macos' ? 'staff' : 'user';
  const own = (node: FSNode): FSNode => ({ ...node, group });
  const dir = ['home', 'user', LOG_DIR];
  let root = withNode(state.root, dir, own({ type: 'directory', permissions: 'drwxr-xr-x', owner: 'user', group, children: {} }));
  for (const [name, content] of Object.entries(files)) root = withNode(root, [...dir, name], own(file(content, '-rw-r--r--')));
  return { ...state, root };
}

// ── lire-un-journal: the journal of the server ─────────────────────────────

type Row = [time: string, program: string, pid: number, unit: string, priority: number, message: string, about?: string];
const MORNING: Row[] = [
  ['00:17:01', 'CRON', 3811, 'cron.service', 6, '(root) CMD (cd / && run-parts --report /etc/cron.hourly)'],
  ['01:00:01', 'systemd', 1, 'init.scope', 6, 'Starting backup.service - Nightly backup of the website...', 'backup.service'],
  ['01:00:04', 'systemd', 1, 'init.scope', 5, 'backup.service: Main process exited, code=exited, status=1/FAILURE', 'backup.service'],
  ['01:00:04', 'systemd', 1, 'init.scope', 4, "backup.service: Failed with result 'exit-code'.", 'backup.service'],
  ['01:00:04', 'systemd', 1, 'init.scope', 3, 'Failed to start backup.service - Nightly backup of the website.', 'backup.service'],
  ['02:29:52', 'sshd', 4126, 'ssh.service', 6, `Failed password for deploy from ${INTRUDER} port 40212 ssh2`],
  ['02:30:28', 'sshd', 4134, 'ssh.service', 6, `Failed password for root from ${INTRUDER} port 40268 ssh2`],
  ['02:31:08', 'sshd', 4138, 'ssh.service', 6, `Accepted password for deploy from ${INTRUDER} port 40130 ssh2`],
  ['02:31:08', 'systemd-logind', 688, 'systemd-logind.service', 6, 'New session 41 of user deploy.'],
  ['03:17:01', 'CRON', 4190, 'cron.service', 6, '(root) CMD (cd / && run-parts --report /etc/cron.hourly)'],
  ['06:25:01', 'CRON', 4302, 'cron.service', 6, '(root) CMD (test -x /usr/sbin/anacron || run-parts --report /etc/cron.daily)'],
  ['08:02:13', 'sshd', 4146, 'ssh.service', 6, 'Accepted publickey for user from 192.168.1.20 port 51022 ssh2: ED25519 SHA256:pQ2v8yKf'],
  ['08:02:13', 'systemd-logind', 688, 'systemd-logind.service', 6, 'New session 42 of user user.'],
];
const journal: JournalEntry[] = MORNING.map(([time, program, pid, unit, priority, message, about]) => ({ time: clock(14, time), program, pid, unit, priority, message, ...(about ? { about } : {}) }));
/** The journal as `journalctl > serveur.log` writes it. */
export const SERVER_LOG = journal.map((e) => `${strftime(new Date(e.time), '%b %d %H:%M:%S')} ${HOST} ${e.program}[${e.pid}]: ${e.message}`).join('\n');

const SECURITY = 'Microsoft-Windows-Security-Auditing';
/** Events 4624 and 4625, shortened to the lines an investigator reads first. */
const logon = (time: number, ok: boolean, account: string, type: number, from: string): WindowsEvent => ({
  time, log: 'Security', provider: SECURITY, id: ok ? 4624 : 4625, level: 'Information',
  message: `${ok ? 'An account was successfully logged on.' : 'An account failed to log on.'}\n\nLogon Type:              ${type}\nAccount Name:            ${account}\nSource Network Address:  ${from}`,
});
const system = (time: string, provider: string, id: number, message: string, level: WindowsEvent['level'] = 'Information'): WindowsEvent => ({ time: clock(14, time), log: 'System', provider, id, level, message });
const events: WindowsEvent[] = [
  system('00:00:02', 'EventLog', 6013, 'The system uptime is 1123202 seconds.'),
  system('01:00:01', 'Service Control Manager', 7036, 'The Backup service entered the stopped state.'),
  system('01:00:04', 'Service Control Manager', 7000, 'The Backup service failed to start due to the following error:\nThe system cannot find the file specified.', 'Error'),
  system('03:10:27', 'Microsoft-Windows-WindowsUpdateClient', 44, 'Windows Update started downloading an update.'),
  system('03:14:50', 'Microsoft-Windows-WindowsUpdateClient', 19, 'Installation Successful: Windows successfully installed the following update: Security Intelligence Update'),
  system('06:30:00', 'Microsoft-Windows-Kernel-General', 16, 'The access history in a hive was cleared.'),
  system('07:58:41', 'Service Control Manager', 7036, 'The Print Spooler service entered the running state.'),
  { time: clock(14, '03:15:20'), log: 'Application', provider: 'Microsoft-Windows-RestartManager', id: 10010, level: 'Warning', message: "Application 'C:\\Program Files\\Backup\\backup.exe' (pid 3120) cannot be restarted - Application SID does not match Conductor SID.." },
  logon(at(9, 10, 12), true, 'deploy', 10, '192.168.1.30'),
  logon(at(11, 14, 5), true, 'deploy', 10, '192.168.1.30'),
  logon(clock(14, '02:30:28'), false, 'Administrator', 10, INTRUDER),
  logon(clock(14, '02:29:52'), false, 'deploy', 10, INTRUDER),
  logon(clock(14, '02:31:08'), true, 'deploy', 10, INTRUDER),
  logon(clock(14, '08:02:13'), true, 'user', 10, '192.168.1.20'),
];

const logins: LoginRecord[] = [
  { user: 'deploy', line: 'pts/0', from: '192.168.1.30', start: at(9, 10, 12), end: at(9, 10, 20) },
  { user: 'user', line: 'pts/0', from: '192.168.1.20', start: at(10, 8, 1), end: at(10, 17, 34) },
  { user: 'deploy', line: 'pts/1', from: '192.168.1.30', start: at(11, 14, 5), end: at(11, 14, 40) },
  { user: 'user', line: 'pts/0', from: '192.168.1.20', start: at(11, 8, 4), end: at(11, 17, 12) },
  { user: 'deploy', line: 'pts/1', from: INTRUDER, start: clock(14, '02:31:08') },
  { user: 'user', line: 'pts/0', from: '192.168.1.20', start: clock(14, '08:02:13') },
];
const activity: MachineActivity = { boot: at(1, 0, 0), now: at(14, 8, 5), kernel: '6.8.0-49-generic', logins, sockets: [], journal, events };

export const serverJournal: LessonSetup = {
  apply: (s, env = 'linux') => ({ ...(env === 'macos' ? withLogs(s, env, { 'serveur.log': SERVER_LOG }) : s), hostname: HOST, activity }),
  note: 'Vous êtes sur le serveur de la boulangerie, le lundi 14 décembre 2026 au matin. Ce journal est un extrait de la nuit.',
  noteByEnv: { macos: 'Le journal du serveur de la boulangerie est dans journaux/serveur.log (un extrait). Nous sommes le lundi 14 décembre 2026.' },
};
export const nightLogins: LessonSetup = {
  apply: (s) => ({ ...s, hostname: HOST, activity }),
  note: 'Lundi 14 décembre 2026, 8 h 05. Vous venez de vous connecter au serveur de la boulangerie.',
};

// ── force-brute: the SSH log of the same night ─────────────────────────────

/** `count` failures from one address, a few seconds apart, on the accounts attackers try first. */
function failures(day: number, start: string, count: number, step: number, from: string, accounts: string[]): Array<{ time: number; text: string }> {
  return Array.from({ length: count }, (_, i) => {
    const account = accounts[i % accounts.length];
    const known = ['root', 'user', 'deploy', 'claire'].includes(account);
    return { time: clock(day, start) + i * step * 1000, text: `Failed password for ${known ? '' : 'invalid user '}${account} from ${from} port ${40100 + i * 14} ssh2` };
  });
}
const accepted = (day: number, time: string, method: string, account: string, from: string, port: number) => ({
  time: clock(day, time), text: `Accepted ${method} for ${account} from ${from} port ${port} ssh2${method === 'publickey' ? ': ED25519 SHA256:pQ2v8yKf' : ''}`,
});
const sshLog = (host: string, rows: Array<{ time: number; text: string }>): string =>
  [...rows].sort((a, b) => a.time - b.time).map((r, i) => `${strftime(new Date(r.time), '%b %d %H:%M:%S')} ${host} sshd[${4100 + i * 2}]: ${r.text}`).join('\n');

export const SSH_LOG = sshLog(HOST, [
  ...failures(14, '00:41:10', 5, 61, '198.51.100.23', ['admin', 'test', 'oracle']),
  ...failures(14, '02:28:40', 14, 9, INTRUDER, ['root', 'admin', 'deploy']),
  accepted(14, '02:31:08', 'password', 'deploy', INTRUDER, 40130),
  ...failures(14, '05:12:03', 2, 4, '192.0.2.77', ['root']),
  ...failures(14, '08:01:55', 1, 1, '192.168.1.20', ['user']),
  accepted(14, '08:02:13', 'publickey', 'user', '192.168.1.20', 51022),
]);
export const sshNight: LessonSetup = {
  apply: (s, env = 'linux') => withLogs(s, env, { 'ssh.log': SSH_LOG }),
  note: 'Le journal SSH de la nuit du 14 décembre est dans journaux/ssh.log.',
};

// ── journal-web: what the same address did on the site ─────────────────────

const zone = '+0100';
const hit = (day: number, time: string, from: string, path: string, code: number, size: number, agent: string): string =>
  `${from} - - [${String(day).padStart(2, '0')}/Dec/2026:${time} ${zone}] "GET ${path} HTTP/1.1" ${code} ${size} "-" "${agent}"`;
const CURL = 'curl/8.5.0';
const BROWSER = 'Mozilla/5.0';
export const ACCESS_LOG = [
  hit(13, '21:14:02', '198.51.100.23', '/', 200, 612, BROWSER),
  hit(13, '21:14:40', '198.51.100.23', '/backup/site.sql', 200, 48211, BROWSER),
  hit(14, '02:12:31', INTRUDER, '/wp-login.php', 404, 162, CURL),
  hit(14, '02:12:32', INTRUDER, '/.env', 404, 162, CURL),
  hit(14, '02:12:32', INTRUDER, '/.git/HEAD', 404, 162, CURL),
  hit(14, '02:12:33', INTRUDER, '/phpmyadmin/', 404, 162, CURL),
  hit(14, '02:12:33', INTRUDER, '/robots.txt', 200, 43, CURL),
  hit(14, '02:12:51', INTRUDER, '/backup/site.sql', 200, 48211, CURL),
  hit(14, '02:12:58', INTRUDER, '/admin/', 403, 162, CURL),
  hit(14, '07:31:18', '192.168.1.20', '/', 200, 612, BROWSER),
  hit(14, '07:31:19', '192.168.1.20', '/style.css', 200, 1480, BROWSER),
  hit(14, '07:52:07', '192.0.2.15', '/', 200, 612, BROWSER),
  hit(14, '07:52:30', '192.0.2.15', '/horaires.html', 200, 890, BROWSER),
].join('\n');
export const webNight: LessonSetup = {
  apply: (s, env = 'linux') => withLogs(s, env, { 'access.log': ACCESS_LOG, 'ssh.log': SSH_LOG }),
  note: 'Le journal du site est dans journaux/access.log, à côté de ssh.log.',
};

// ── mission-enquete: another client, another night ─────────────────────────

export const CASE = { address: '198.51.100.140', account: 'claire', time: '03:47', loudest: '192.0.2.200' } as const;
export const CASE_SSH = sshLog('velo', [
  ...failures(16, '01:05:12', 18, 7, CASE.loudest, ['root', 'admin', 'test']),
  ...failures(16, '03:45:50', 6, 11, CASE.address, ['claire']),
  accepted(16, '03:47:21', 'password', CASE.account, CASE.address, 40210),
  ...failures(16, '08:29:41', 1, 1, '192.168.1.44', ['user']),
  accepted(16, '08:30:02', 'password', 'user', '192.168.1.44', 50118),
]);
export const CASE_WEB = [
  hit(16, '01:02:09', CASE.loudest, '/wp-login.php', 404, 162, CURL),
  hit(16, '01:02:10', CASE.loudest, '/.env', 404, 162, CURL),
  hit(16, '03:40:12', CASE.address, '/equipe.html', 200, 1204, BROWSER),
  hit(16, '03:41:55', CASE.address, '/equipe.html', 200, 1204, BROWSER),
  hit(16, '08:31:10', '192.168.1.44', '/', 200, 702, BROWSER),
].join('\n');
export const bikeShop: LessonSetup = {
  apply: (s, env = 'linux') => withLogs(s, env, { 'ssh.log': CASE_SSH, 'access.log': CASE_WEB }),
  note: 'Les journaux du magasin de vélos, nuit du 16 décembre, sont dans le dossier journaux.',
};
