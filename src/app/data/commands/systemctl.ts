import { activityOf, type JournalEntry } from './activity';
import { strftime } from './dateFormat';
import { nowOf } from './machine';
import { nginxError } from './nginxConfig';
import type { SimService } from './services';
import type { TextToolResult } from './textTools';
import type { OutputLine, TerminalState } from './types';

/**
 * Services on Linux: `systemctl`, against systemd 255 on Ubuntu 24.04, started
 * for real on 23 December 2026. `status` leaves out the memory and the group of
 * processes, which change at every call.
 */
interface UnitFile {
  title: string;
  docs?: string;
  program: string;
  pid: number;
  /** Ubuntu keeps an old-style script beside it: `enable` says so. */
  script?: boolean;
  /** Started by others: `enable` does not apply. */
  isStatic?: boolean;
  reloads?: boolean;
}
const UNITS: Record<string, UnitFile> = {
  cron: { title: 'Regular background program processing daemon', docs: 'man:cron(8)', program: '/usr/sbin/cron -f -P', pid: 702, script: true },
  cups: { title: 'CUPS Scheduler', docs: 'man:cupsd(8)', program: '/usr/sbin/cupsd -l', pid: 931, script: true },
  dbus: { title: 'D-Bus System Message Bus', docs: 'man:dbus-daemon(1)', program: '@dbus-daemon --system --address=systemd: --nofork --nopidfile --systemd-activation --syslog-only', pid: 686, isStatic: true, reloads: true },
  nginx: { title: 'A high performance web server and a reverse proxy server', docs: 'man:nginx(8)', program: 'nginx: master process /usr/sbin/nginx -g daemon on; master_process on;', pid: 1204, script: true, reloads: true },
  ssh: { title: 'OpenBSD Secure Shell server', docs: 'man:sshd(8)', program: 'sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups', pid: 812, script: true, reloads: true },
  'systemd-journald': { title: 'Journal Service', docs: 'man:systemd-journald.service(8)', program: '/usr/lib/systemd/systemd-journald', pid: 402, isStatic: true },
  'systemd-logind': { title: 'User Login Management', docs: 'man:sd-login(3)', program: '/usr/lib/systemd/systemd-logind', pid: 688, isStatic: true, reloads: true },
};

/** A unit of the machine, as a lesson wants it: `linuxService('cups', 'Stopped')`. */
export const linuxService = (name: string, status: SimService['status'] = 'Running', more: Partial<SimService> = {}): SimService =>
  ({ name, display: UNITS[name]?.title ?? name, status, startType: 'Automatic', ...more });
const DEFAULTS = ['cron', 'cups', 'dbus', 'ssh', 'systemd-journald', 'systemd-logind'].map((name) => linuxService(name));
export const withUnits = (...changed: SimService[]): SimService[] =>
  [...DEFAULTS.filter((s) => !changed.some((c) => c.name === s.name)), ...changed].sort((a, b) => (a.name < b.name ? -1 : 1));
export const unitsOf = (state: TerminalState): SimService[] => state.services ?? DEFAULTS;

const out = (text: string): OutputLine => ({ text, type: 'output' });
/** Written beside the output, but nothing went wrong. */
const says = (text: string): OutputLine => ({ text, type: 'info' });
const err = (text: string): OutputLine => ({ text, type: 'error' });
const full = (name: string): string => (/\.[a-z]+$/.test(name) ? name : `${name}.service`);
const bare = (name: string): string => name.replace(/\.service$/, '');
const fileOf = (name: string): string => `/usr/lib/systemd/system/${name}.service`;
const activeOf = (s: SimService): string => (s.status === 'Running' ? 'active' : s.failed ? 'failed' : 'inactive');
const enabledOf = (s: SimService): string => (UNITS[s.name]?.isStatic ? 'static' : s.startType === 'Automatic' ? 'enabled' : 'disabled');

/** `3h 5min ago`, `2 days ago`. */
function ago(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  if (seconds < 1) return `${Math.max(5, Math.floor(ms))}ms ago`;
  const [days, hours, minutes] = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60];
  if (days >= 7) { const weeks = Math.floor(days / 7); return `${weeks} week${weeks > 1 ? 's' : ''}${days % 7 ? ` ${days % 7} day${days % 7 > 1 ? 's' : ''}` : ''} ago`; }
  if (days >= 2) return `${days} days ago`;
  if (days) return `1 day ${hours}h ago`;
  if (hours) return `${hours}h${minutes ? ` ${minutes}min` : ''} ago`;
  return minutes ? `${minutes}min${seconds % 60 ? ` ${seconds % 60}s` : ''} ago` : `${seconds}s ago`;
}

function statusOf(state: TerminalState, s: SimService, last: number, asRoot: boolean): OutputLine[] {
  const unit = UNITS[s.name];
  const { boot, journal } = activityOf(state);
  const since = s.since ?? boot;
  const stamp = `since ${strftime(new Date(since), '%a %Y-%m-%d %H:%M:%S %Z')}; ${ago(nowOf(state) - since)}`;
  const running = s.status === 'Running';
  const loaded = unit?.isStatic ? 'static' : `${enabledOf(s)}; preset: enabled`;
  const logs = journal.filter((e) => (e.unit === full(s.name) || e.about === full(s.name)) && (asRoot || e.own || isAdmin(state)) && e.time <= nowOf(state));
  return [
    `${running ? '●' : s.failed ? '×' : '○'} ${s.name}.service - ${s.display}`,
    `     Loaded: loaded (${fileOf(s.name)}; ${loaded})`,
    `     Active: ${running ? `active (running) ${stamp}` : s.failed ? `failed (Result: exit-code) ${stamp}` : `inactive (dead)${s.since ? ` ${stamp}` : ''}`}`,
    ...(unit?.docs ? [`       Docs: ${unit.docs}`] : []),
    ...(running ? [`   Main PID: ${pidOf(s)} (${programOf(s)})`, '      Tasks: 1 (limit: 9390)', `     CGroup: /system.slice/${s.name}.service`, `             └─${pidOf(s)} ${unit?.program ?? s.name}`]
      : s.failed ? [`   Main PID: ${pidOf(s)} (code=exited, status=1/FAILURE)`] : []),
    ...(logs.length && last ? ['', ...logs.slice(-last).map((e) => `${strftime(new Date(e.time), '%b %d %H:%M:%S')} ${state.hostname} ${e.program}[${e.pid}]: ${e.message}`)] : []),
  ].map(out);
}
/** Ubuntu's first account belongs to `adm`: it reads the journal of the services in `status`. */
const isAdmin = (state: TerminalState): boolean => state.user !== '';
const pidOf = (s: SimService): number => (UNITS[s.name]?.pid ?? 1500) + (s.starts ?? 0) * 1211;
const programOf = (s: SimService): string => ({ cups: 'cupsd', ssh: 'sshd', dbus: 'dbus-daemon' } as Record<string, string>)[s.name] ?? s.name.slice(0, 15);

const HINTS = ['Pass --all to see loaded but inactive units, too.', "To show all installed unit files use 'systemctl list-unit-files'."];
const LEGEND = [
  '', 'Legend: LOAD   → Reflects whether the unit definition was properly loaded.',
  '        ACTIVE → The high-level unit activation state, i.e. generalization of SUB.',
  '        SUB    → The low-level unit activation state, values depend on unit type.', '',
];
function listUnits(services: SimService[], hints: boolean): OutputLine[] {
  if (!services.length) return ['  UNIT LOAD ACTIVE SUB DESCRIPTION', '', `0 loaded units listed.${hints ? ` ${HINTS[0]}` : ''}`, ...(hints ? [HINTS[1]] : [])].map(out);
  const cells = services.map((s) => [full(s.name), 'loaded', activeOf(s), s.status === 'Running' ? 'running' : s.failed ? 'failed' : 'dead', s.display]);
  const width = [0, 1, 2, 3].map((c) => Math.max(...cells.map((row) => row[c].length), ['UNIT', 'LOAD', 'ACTIVE', 'SUB'][c].length));
  const line = (row: string[]) => row.map((cell, c) => (c < 4 ? cell.padEnd(width[c]) : cell)).join(' ');
  return [
    `  ${line(['UNIT', 'LOAD', 'ACTIVE', 'SUB', 'DESCRIPTION'])}`,
    ...cells.map((row, i) => `${services[i].failed && services[i].status !== 'Running' ? '●' : ' '} ${line(row)}`),
    ...LEGEND, `${services.length} loaded units listed.${hints ? ` ${HINTS[0]}` : ''}`, ...(hints ? [HINTS[1]] : []),
  ].map(out);
}

const VERBS = ['status', 'start', 'stop', 'restart', 'reload', 'enable', 'disable', 'is-active', 'is-enabled', 'is-failed', 'list-units', 'list-unit-files'];
const NOT_PLAYED = ['mask', 'unmask', 'edit', 'cat', 'show', 'daemon-reload', 'reset-failed', 'poweroff', 'reboot', 'suspend', 'halt', 'list-timers', 'list-sockets', 'list-dependencies', 'try-restart', 'reload-or-restart', 'kill', 'set-default', 'get-default', 'isolate', 'reenable', 'help', 'is-system-running'];

interface Options { last: number; now: boolean; all: boolean; type?: string; states?: string[]; failed: boolean; quiet: boolean; words: string[] }
function readOptions(args: string[]): Options | { wrong: string } {
  const o: Options = { last: 10, now: false, all: false, failed: false, quiet: false, words: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    const [name, glued] = a.startsWith('--') ? [a.split('=')[0], a.includes('=') ? a.slice(a.indexOf('=') + 1) : undefined] : /^-[nt]./.test(a) ? [a.slice(0, 2), a.slice(2)] : [a, undefined];
    if (name === '-n' || name === '--lines') o.last = Math.max(0, parseInt(glued ?? args[++i] ?? '10', 10) || 0);
    else if (name === '-t' || name === '--type') o.type = glued ?? args[++i];
    else if (name === '--state') o.states = (glued ?? args[++i] ?? '').split(',');
    else if (a === '--now') o.now = true;
    else if (a === '-a' || a === '--all') o.all = true;
    else if (a === '--failed') o.failed = true;
    else if (a === '-q' || a === '--quiet') o.quiet = true;
    else if (a === '--no-pager' || a === '-l' || a === '--full' || a === '--system') continue;
    else if (a.startsWith('-')) return { wrong: a };
    else o.words.push(a);
  }
  return o;
}

export function runSystemctl(state: TerminalState, args: string[], asRoot: boolean): TextToolResult & { state: TerminalState } {
  const only = (status: number, ...lines: OutputLine[]) => ({ lines, status, state });
  const options = readOptions(args);
  if ('wrong' in options) return only(1, err(`systemctl: ${options.wrong.startsWith('--') ? `unrecognized option '${options.wrong}'` : `invalid option -- '${options.wrong[1] ?? ''}'`}`));
  const [verb = 'list-units', ...asked] = options.words;
  if (NOT_PLAYED.includes(verb)) return only(0, { text: 'Ici, systemctl connaît status, start, stop, restart, reload, enable, disable, is-active, is-enabled, is-failed et list-units.', type: 'info' });
  if (!VERBS.includes(verb)) return only(1, err(`Unknown command verb '${verb}'.`));
  const services = unitsOf(state);
  const find = (name: string) => services.find((s) => s.name === bare(name));

  if (verb === 'list-units') {
    if (options.type && options.type !== 'service') return only(0, { text: 'Ici, systemctl list-units montre les services : --type=service', type: 'info' });
    const states = options.failed ? ['failed'] : options.states;
    const kept = services.filter((s) => (states ? states.some((w) => w === activeOf(s) || (w === 'running' && s.status === 'Running') || (w === 'dead' && activeOf(s) === 'inactive')) : options.all || activeOf(s) !== 'inactive')
      && (!asked.length || asked.some((a) => bare(a) === s.name)));
    return only(0, ...listUnits(kept, !states && !options.all));
  }
  if (verb === 'list-unit-files') {
    const kept = services.filter((s) => !asked.length || asked.some((a) => bare(a) === s.name));
    const width = Math.max(9, ...kept.map((s) => full(s.name).length));
    const wide = Math.max(5, ...kept.map((s) => enabledOf(s).length));
    return only(0, ...[`${'UNIT FILE'.padEnd(width)} ${'STATE'.padEnd(wide)} PRESET`, ...kept.map((s) => `${full(s.name).padEnd(width)} ${enabledOf(s).padEnd(wide)} ${enabledOf(s) === 'static' ? '-' : 'enabled'}`), '', `${kept.length} unit files listed.`].map(out));
  }
  if (!asked.length) return only(verb === 'status' ? 0 : 1, verb === 'status' ? { text: 'Indiquez le service : systemctl status cron', type: 'info' } : err('Too few arguments.'));

  if (verb === 'is-active' || verb === 'is-enabled' || verb === 'is-failed') {
    const words = asked.map((a) => { const s = find(a); return s ? (verb === 'is-enabled' ? enabledOf(s) : activeOf(s)) : verb === 'is-enabled' ? 'not-found' : 'inactive'; });
    const good = words.some((w) => (verb === 'is-active' ? w === 'active' : verb === 'is-failed' ? w === 'failed' : w === 'enabled' || w === 'static'));
    const status = good ? 0 : asked.every((a) => !find(a)) ? 4 : verb === 'is-active' ? 3 : 1;
    return only(status, ...(options.quiet ? [] : words.map(out)));
  }
  if (verb === 'status') {
    const missing = asked.filter((a) => !find(a));
    const known = asked.flatMap((a) => find(a) ?? []);
    const lines = [...missing.map((a) => err(`Unit ${full(a)} could not be found.`)), ...known.flatMap((s, i) => [...(i ? [out('')] : []), ...statusOf(state, s, options.last, asRoot)])];
    return only(missing.length ? 4 : known.some((s) => s.status !== 'Running') ? 3 : 0, ...lines);
  }

  // From here on, the machine changes.
  const lines: OutputLine[] = [];
  let status = 0;
  const after = new Map(services.map((s) => [s.name, s]));
  const written: JournalEntry[] = [];
  const now = nowOf(state);
  const journal = (s: SimService, message: string, priority = 6) => written.push({ time: now, unit: 'init.scope', program: 'systemd', pid: 1, priority, message, about: full(s.name) });
  const move = (s: SimService, action: 'start' | 'stop' | 'restart') => {
    if (action !== 'start' && s.status === 'Running') journal(s, `Stopped ${full(s.name)} - ${s.display}.`);
    if (action === 'stop') { if (s.status === 'Running') after.set(s.name, { ...s, status: 'Stopped', since: now }); else if (s.failed) after.set(s.name, { ...s, failed: false }); return; }
    if (action === 'start' && s.status === 'Running') return;
    const wrong = s.name === 'nginx' ? nginxError(state) : undefined;
    if (s.broken || wrong) {
      if (wrong) for (const message of [`nginx: [emerg] ${wrong.message}`, 'nginx: configuration file /etc/nginx/nginx.conf test failed']) written.push({ time: now, unit: full(s.name), program: 'nginx', pid: 3099, priority: 3, message });
      if (wrong) for (const message of ['Control process exited, code=exited, status=1/FAILURE', "Failed with result 'exit-code'."]) journal(s, `${full(s.name)}: ${message}`, 5);
      journal(s, `Failed to start ${full(s.name)} - ${s.display}.`, 3);
      after.set(s.name, { ...s, status: 'Stopped', failed: true, since: now });
      lines.push(err(`Job for ${full(s.name)} failed because the control process exited with error code.`), err(`See "systemctl status ${full(s.name)}" and "journalctl -xeu ${full(s.name)}" for details.`));
      status = 1;
      return;
    }
    journal(s, `Started ${full(s.name)} - ${s.display}.`);
    after.set(s.name, { ...s, status: 'Running', failed: false, since: now, starts: (s.starts ?? 0) + 1 });
  };
  for (const name of asked) {
    const s = after.get(bare(name));
    const unit = full(name);
    if (verb === 'enable' || verb === 'disable') {
      if (!s) { lines.push(err(`Failed to ${verb} unit: Unit file ${unit} does not exist.`)); status = 1; continue; }
      const file = UNITS[s.name];
      if (file?.isStatic) { lines.push({ text: `${unit} n'a pas de réglage de démarrage : d'autres services le lancent quand il faut.`, type: 'info' }); continue; }
      if (file?.script) lines.push(says(`Synchronizing state of ${unit} with SysV service script with /usr/lib/systemd/systemd-sysv-install.`), says(`Executing: /usr/lib/systemd/systemd-sysv-install ${verb} ${s.name}`));
      if (!asRoot) {
        lines.push(...(file?.script ? [err('Reload daemon failed: Interactive authentication required.'), err('Reload daemon failed: Interactive authentication required.')] : []), err(`Failed to ${verb} unit: Interactive authentication required.`));
        status = 1;
        continue;
      }
      const link = `/etc/systemd/system/multi-user.target.wants/${unit}`;
      const on = s.startType === 'Automatic';
      if (verb === 'enable' && !on) lines.push(says(`Created symlink ${link} → ${fileOf(s.name)}.`));
      if (verb === 'disable' && on) lines.push(says(`Removed "${link}".`));
      after.set(s.name, { ...s, startType: verb === 'enable' ? 'Automatic' : 'Disabled' });
      if (options.now) move(after.get(s.name)!, verb === 'enable' ? 'start' : 'stop');
      continue;
    }
    if (!s) { lines.push(err(`Failed to ${verb} ${unit}: Unit ${unit} ${verb === 'stop' ? 'not loaded' : 'not found'}.`)); status = 5; continue; }
    if (!asRoot) {
      lines.push(err(`Failed to ${verb} ${unit}: Interactive authentication required.`), err(`See system logs and 'systemctl status ${unit}' for details.`));
      status = 1;
      continue;
    }
    if (verb === 'reload') {
      const refused = s.name === 'nginx' && s.status === 'Running' ? nginxError(state) : undefined;
      if (refused) { lines.push(err(`Job for ${unit} failed.`), err(`See "systemctl status ${unit}" and "journalctl -xeu ${unit}" for details.`)); status = 1; }
      else if (!UNITS[s.name]?.reloads) { lines.push(err(`Failed to reload ${unit}: Job type reload is not applicable for unit ${unit}.`)); status = 3; }
      else if (s.status !== 'Running') { lines.push(err(`${unit} is not active, cannot reload.`)); status = 1; }
      continue;
    }
    move(s, verb as 'start' | 'stop' | 'restart');
  }
  const next = services.map((s) => after.get(s.name)!);
  if (!written.length && next.every((s, i) => s === services[i])) return { lines, status, state };
  const activity = activityOf(state);
  return { lines, status, state: { ...state, services: next, ...(written.length ? { activity: { ...activity, journal: [...activity.journal, ...written] } } : {}) } };
}
