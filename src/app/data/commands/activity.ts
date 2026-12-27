import { processesOf } from './processes';
import type { TerminalState } from './types';

/**
 * What happens on the simulated machine: who logged in, which ports are open,
 * what the logs kept. `who`, `last`, `ss`, `lsof`, `netstat`, `journalctl` and
 * their PowerShell equivalents all read this one description, so they never
 * contradict each other. A lesson sets its own in its `setup`; times are then
 * built with `new Date(y, m, d, h, min)`, the same on every learner's clock.
 */
export interface LoginRecord {
  user: string;
  /** `tty2`, `pts/0`. */
  line: string;
  /** Where the person came from: an address, or the line itself for a local session. */
  from: string;
  start: number;
  /** Absent: still logged in. */
  end?: number;
}

export interface OpenSocket {
  protocol: 'tcp' | 'udp';
  localAddress: string;
  localPort: number;
  /** Set for a connection between two machines; absent for a port that waits. */
  peer?: { address: string; port: number };
  pid: number;
  program: string;
  /** Account of the program: without root, only one's own programs are named. */
  owner: string;
  /** The port closes with its program: set when the process table lists that program. */
  closes?: boolean;
}

export interface JournalEntry {
  time: number;
  /** `ssh.service`. */
  unit: string;
  /** `sshd`, the name written before the message. */
  program: string;
  pid: number;
  /** 0 (emerg) to 7 (debug); 3 is an error, 6 an information. */
  priority: number;
  message: string;
  /** Written by the learner's own programs: readable without root. */
  own?: boolean;
  /** The service a line of systemd (pid 1) speaks about: `-u cron` shows it too. */
  about?: string;
}

export interface WindowsEvent {
  time: number;
  log: 'Security' | 'System' | 'Application';
  provider: string;
  id: number;
  level: 'Information' | 'Warning' | 'Error' | 'Critical';
  message: string;
}

/** A network card of the machine; each system gives it its own name. */
export interface NetworkCard {
  kind: 'wired' | 'wifi' | 'vpn';
  mac: string;
  address: string;
  /** Length of the network part: 24 for 255.255.255.0. */
  prefix: number;
  /** The machine that leads out of this network, on the card the traffic leaves by. */
  gateway?: string;
}

export type DnsRecordType = 'A' | 'MX' | 'TXT';

/** Another machine of the lesson, met through SSH. */
export interface RemoteHost {
  address: string;
  /** What its public key is made from: another word, another key. */
  key: string;
}

/** How the network was cut: all of it (`nmcli networking off`), the Wi-Fi radio, or one card. */
export interface SwitchedOff {
  networking?: boolean;
  radio?: boolean;
  cards?: NetworkCard['kind'][];
}

export interface MachineActivity {
  /** When the machine started. */
  boot: number;
  /** The moment the lesson takes place, for `--since "1 hour ago"`; the learner's own clock when absent. */
  now?: number;
  kernel: string;
  logins: LoginRecord[];
  sockets: OpenSocket[];
  journal: JournalEntry[];
  events: WindowsEvent[];
  /** Absent: one wired card, 192.168.1.20. */
  cards?: NetworkCard[];
  /** The names a lesson knows. When it is set, any other name does not exist. */
  dns?: Record<string, Partial<Record<DnsRecordType, string[]>>>;
  /** The servers `ssh-keyscan` and `ssh` reach in the lesson. */
  hosts?: Record<string, RemoteHost>;
  /** What the learner switched off: no card on, nothing goes out nor comes in. See `networkSwitch.ts`. */
  switchedOff?: SwitchedOff;
  /** What is cut on the way out: the router, the internet beyond it, or only the names. Absent: all works. */
  cut?: 'gateway' | 'internet' | 'names';
  /** The server this machine asks for names (absent = 8.8.8.8). With `cut: 'names'`, nobody answers there. */
  dnsServer?: string;
  /** Memory in MiB and the load of the last 1, 5 and 15 minutes (absent = those of `commands/machine.ts`). */
  memory?: { total: number; free: number; cache: number; /** What one program holds, given back when it stops. */ held?: { pid: number; mib: number } };
  load?: [number, number, number];
}

const MINUTE = 60_000;
/** The default machine started two hours before the page was opened. */
const OPENED = Math.floor(Date.now() / MINUTE) * MINUTE;
const NODE_PID = 2048;

function defaultActivity(user: string): MachineActivity {
  const boot = OPENED - 120 * MINUTE;
  const at = (minutes: number) => boot + minutes * MINUTE;
  const service = (minutes: number, unit: string, program: string, pid: number, message: string, priority = 6): JournalEntry => ({ time: at(minutes), unit, program, pid, priority, message });
  const event = (minutes: number, log: WindowsEvent['log'], provider: string, id: number, message: string, level: WindowsEvent['level'] = 'Information'): WindowsEvent => ({ time: at(minutes), log, provider, id, level, message });
  return {
    boot,
    kernel: '6.8.0-49-generic',
    logins: [
      { user, line: 'tty2', from: 'tty2', start: at(1) - 24 * 60 * MINUTE, end: at(95) - 24 * 60 * MINUTE },
      { user, line: 'tty2', from: 'tty2', start: at(1) },
    ],
    sockets: [{ protocol: 'tcp', localAddress: '127.0.0.1', localPort: 3000, pid: NODE_PID, program: 'node', owner: user }],
    journal: [
      { ...service(0, 'init.scope', 'systemd', 1, 'Started cron.service - Regular background program processing daemon.'), about: 'cron.service' },
      service(0, 'cron.service', 'cron', 702, '(CRON) INFO (Running @reboot jobs)'),
      service(1, 'systemd-logind.service', 'systemd-logind', 688, `New session 2 of user ${user}.`),
      service(17, 'cron.service', 'CRON', 1511, '(root) CMD (cd / && run-parts --report /etc/cron.hourly)'),
      { ...service(30, 'node.service', 'node', NODE_PID, 'Server listening on http://127.0.0.1:3000'), own: true },
    ],
    events: [
      event(0, 'System', 'EventLog', 6005, 'The Event log service was started.'),
      event(1, 'Security', 'Microsoft-Windows-Security-Auditing', 4624, 'An account was successfully logged on.'),
      event(2, 'System', 'Service Control Manager', 7036, 'The Windows Update service entered the running state.'),
      event(3, 'Application', 'SecurityCenter', 1, 'The Windows Security Center Service has started.'),
    ],
  };
}

export const activityOf = (state: TerminalState): MachineActivity => state.activity ?? defaultActivity(state.user);

const DEFAULT_CARDS: NetworkCard[] = [{ kind: 'wired', mac: '02:fc:10:20:30:40', address: '192.168.1.20', prefix: 24, gateway: '192.168.1.1' }];
export const cardsOf = (state: TerminalState): NetworkCard[] => activityOf(state).cards ?? DEFAULT_CARDS;
/** A VPN goes through another card: it falls with it. */
export function isUp(state: TerminalState, card: NetworkCard): boolean {
  const { networking, radio, cards = [] } = activityOf(state).switchedOff ?? {};
  const on = (c: NetworkCard) => !networking && !(radio && c.kind === 'wifi') && !cards.includes(c.kind);
  return on(card) && (card.kind !== 'vpn' || cardsOf(state).some((c) => c.kind !== 'vpn' && on(c)));
}
/** The learner cut the network: only the machine itself still answers. */
export const isOffline = (state: TerminalState): boolean => activityOf(state).switchedOff !== undefined && !cardsOf(state).some((c) => isUp(state, c));

/** A stopped program closes its ports: only those of programs `kill` did not stop remain. */
export function openSockets(state: TerminalState): OpenSocket[] {
  const alive = state.processes && new Set(state.processes.map((p) => p.pid));
  // Programs the process table never listed (a lesson's own server) stay open.
  const open = activityOf(state).sockets.filter((s) => !alive || alive.has(s.pid) || (s.pid !== NODE_PID && !s.closes));
  const web = state.services ? processesOf(state).find((p) => p.name === 'nginx') : undefined;
  return web && !open.some((s) => s.localPort === 80) ? [...open, { protocol: 'tcp', localAddress: '0.0.0.0', localPort: 80, pid: web.pid, program: 'nginx', owner: 'root' }] : open;
}
