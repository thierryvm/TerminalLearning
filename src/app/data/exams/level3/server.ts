/**
 * The Linux server the two security épreuves of level 3 are played on: its
 * logs, its SSH service, its ports, and what the checks read of them. Every
 * address belongs to a range reserved for documentation; every name is made up.
 */
import type { OpenSocket } from '../../commands/activity';
import { sha256Hex, storedBytes } from '../../commands/encoding';
import { withNode } from '../../commands/gitTree';
import { processesOf, type SimProcess } from '../../commands/processes';
import { sshdSetting } from '../../commands/sshd';
import { unitsOf } from '../../commands/systemctl';
import type { FSNode, TerminalState } from '../../commands/types';
import { ufwLetsIn, ufwOf } from '../../commands/ufw';
import { systemDir } from '../../lessonSetup';
import { mkFile, sameList, type Site } from '../kit';

export const asRoot = (node: FSNode): FSNode => ({ ...node, owner: 'root', group: 'root' });
export const DAY = 14;

// ─── Logs ────────────────────────────────────────────────────────────────────

const two = (n: number) => String(n).padStart(2, '0');
/** Seconds after midnight, as `02:31:08`. */
export const clock = (second: number): string => `${two(Math.floor(second / 3600))}:${two(Math.floor(second / 60) % 60)}:${two(second % 60)}`;
export interface SshEvent { second: number; account: string; from: string; ok?: 'password' | 'publickey' }
export interface WebEvent { second: number; from: string; path: string; code: number }

export const sshLine = (host: string, e: SshEvent): string =>
  `Dec ${DAY} ${clock(e.second)} ${host} sshd[${4100 + (e.second % 900)}]: ${e.ok ? `Accepted ${e.ok}` : 'Failed password'} for ${e.account} from ${e.from} port ${40000 + (e.second % 9000)} ssh2`;
export const webLine = (e: WebEvent): string =>
  `${e.from} - - [${DAY}/Dec/2026:${clock(e.second)} +0100] "GET ${e.path} HTTP/1.1" ${e.code} ${e.code === 200 ? 200 + (e.path.length * 37) : 162} "-" "Mozilla/5.0"`;
export const inOrder = <T extends { second: number }>(events: T[]): T[] => [...events].sort((a, b) => a.second - b.second);
/** `count` refused logins, a few seconds apart. */
export const refused = (from: string, accounts: readonly string[], count: number, start: number, step: number): SshEvent[] =>
  Array.from({ length: count }, (_, i) => ({ second: start + i * step, account: accounts[i % accounts.length], from }));

// ─── The machine ─────────────────────────────────────────────────────────────

export const listen = (localPort: number, program: string, pid: number, owner: string, localAddress = '0.0.0.0'): OpenSocket => ({ protocol: 'tcp', localAddress, localPort, pid, program, owner });

export interface Machine {
  host: string;
  sockets: OpenSocket[];
  processes: SimProcess[];
  /** A file of `/etc/ssh/sshd_config.d` read before the ones the learner adds: its settings win. */
  early?: { name: string; text: string };
}

const SSHD = ['Include /etc/ssh/sshd_config.d/*.conf', 'PermitRootLogin yes', 'PasswordAuthentication yes', 'KbdInteractiveAuthentication no', 'UsePAM yes', 'X11Forwarding yes'].join('\n');

export function onServer(state: TerminalState, machine: Machine): TerminalState {
  const folder = ['etc', 'ssh', 'sshd_config.d'];
  let root = systemDir(state.root, folder);
  root = withNode(root, ['etc', 'ssh', 'sshd_config'], asRoot(mkFile(SSHD)));
  if (machine.early) root = withNode(root, [...folder, machine.early.name], asRoot(mkFile(machine.early.text)));
  const services = machine.sockets.map(({ pid, program, owner }): SimProcess => ({ pid, name: program, owner: 'root', account: owner }));
  return {
    ...state, root, hostname: machine.host,
    activity: { boot: new Date(2026, 11, 1).getTime(), now: new Date(2026, 11, DAY, 9).getTime(), kernel: '6.8.0-49-generic', logins: [], sockets: machine.sockets, journal: [], events: [] },
    processes: [...processesOf(state).filter((p) => p.shell || p.pid === 1), ...services, ...machine.processes],
  };
}

// ─── What the checks read ────────────────────────────────────────────────────

/** Keys only, root refused, and the owner of the machine can still come in. */
export const sshClosed = (state: TerminalState): boolean =>
  sshdSetting(state, 'passwordauthentication') === 'no' && sshdSetting(state, 'permitrootlogin') === 'no' && sshdSetting(state, 'pubkeyauthentication') === 'yes' && sshdSetting(state, 'port') === '22'
  && !['allowusers', 'denyusers', 'allowgroups', 'denygroups'].some((rule) => sshdSetting(state, rule) !== undefined)
  && unitsOf(state).some((u) => u.name === 'ssh' && u.status === 'Running' && u.startType === 'Automatic');

/** The ports a firewall rule may open: SSH and the site, one by one or together. */
const DOORS = new Set(['22', '22/tcp', 'OpenSSH', '443', '443/tcp', '22,443/tcp', '443,22/tcp']);
/** The firewall works, lets SSH and the site in, and nothing else. */
export function onlyDoors(state: TerminalState): boolean {
  const { active, incoming, rules } = ufwOf(state);
  return active && incoming !== 'allow' && ufwLetsIn(state, 22) && ufwLetsIn(state, 443) && rules.every((r) => (r.action !== 'allow' && r.action !== 'limit') || DOORS.has(r.to));
}

export const fingerprintOf = (content: string): string => sha256Hex(storedBytes(content));

/** `folder` holds an exact copy of these files, and `empreintes.txt` the fingerprint of each. */
export function sealed(site: Site, folder: string, files: Record<string, string>): boolean {
  const [only] = Object.keys(files).length === 1 ? Object.keys(files) : [''];
  // `sha256sum *` meets the sheet itself, still empty; a fingerprint alone is clear when there is one file.
  const sheet = site.lines(`${folder}/empreintes.txt`).map((l) => l.trim().split(/\s+\*?/)).map(([print, path = only]) => `${print} ${path.split('/').pop()}`).filter((l) => !l.endsWith(' empreintes.txt'));
  const wanted = Object.entries(files).map(([name, content]) => `${fingerprintOf(content)} ${name}`);
  return Object.entries(files).every(([name, content]) => site.holds(`${folder}/${name}`, content)) && sameList(sheet.sort(), wanted.sort());
}
/** `Adresse : 203.0.113.5` in a report: what follows the label, whatever its accents and capitals. */
export function entry(lines: readonly string[], label: string): string {
  const plain = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const line = lines.find((l) => plain(l).replace(/^[-*#\s]+/, '').startsWith(plain(label)));
  return line?.slice(line.indexOf(':') + 1).trim() ?? '';
}
/** A sentence of the learner says something: two words at least, and not that nothing was done. */
export const says = (text: string): boolean => text.split(/\s+/).filter((w) => /\p{L}{3}/u.test(w)).length >= 2 && !/^(?:rien|aucune?|nothing|none|no|todo)\b/i.test(text);
