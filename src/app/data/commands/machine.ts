import { activityOf, type MachineActivity } from './activity';
import { strftime } from './dateFormat';
import { processesOf } from './processes';
import { parsePsArgs, psList, type PsCmdlet } from './psParams';
import type { PsRecord, PsValue } from './psValue';
import type { TextToolResult } from './textTools';
import type { OutputLine, TerminalEnv, TerminalState } from './types';

/**
 * What a computer says of itself: `uptime`, `free` and `hostnamectl` (captured
 * on Ubuntu 24.04 on 23 December 2026), `Get-ComputerInfo` and `Get-Uptime`
 * (PowerShell 7.6 on Windows 11, same day), `sw_vers` and `sysctl` on macOS,
 * which follow their manual pages.
 */
const MINUTE = 60_000;
const MIB = 1024 * 1024;
const MEMORY: NonNullable<MachineActivity['memory']> = { total: 7900, free: 4200, cache: 1300 };

const shown = (...texts: string[]): TextToolResult => ({ lines: texts.map((text) => ({ text, type: 'output' })), status: 0 });
const failed = (status: number, ...texts: string[]): TextToolResult => ({ lines: texts.map((text) => ({ text, type: 'error' })), status });
const noted = (text: string): TextToolResult => ({ lines: [{ text, type: 'info' }], status: 0 });

export const nowOf = (state: TerminalState): number => activityOf(state).now ?? Date.now();
export const memoryOf = (state: TerminalState): { total: number; free: number; cache: number; used: number } => {
  const { held, ...set } = activityOf(state).memory ?? MEMORY;
  const freed = held && !processesOf(state).some((p) => p.pid === held.pid) ? held.mib : 0;
  const memory = { ...set, free: set.free + freed };
  // procps 4: everything that is not available.
  return { ...memory, used: memory.total - memory.free - Math.round(memory.cache * 0.9) };
};
/** What is fitted in the machine; `free` counts a little less, the part the system keeps for itself. */
const fitted = (state: TerminalState): number => Math.ceil(memoryOf(state).total / 1024) * 1024 * MIB;
export const loadOf = (state: TerminalState): string[] => (activityOf(state).load ?? [0.12, 0.08, 0.05]).map((n) => n.toFixed(2));

const upMinutes = (state: TerminalState): number => Math.max(0, Math.floor((nowOf(state) - activityOf(state).boot) / MINUTE));
/** `34 days,  2:05`, `3:05`, `15 min`, as `uptime` and `top` write it. */
export function upFor(state: TerminalState): string {
  const minutes = upMinutes(state);
  const [days, hours, rest] = [Math.floor(minutes / 1440), Math.floor(minutes / 60) % 24, minutes % 60];
  const time = hours ? `${String(hours).padStart(2)}:${String(rest).padStart(2, '0')}` : `${rest} min`;
  return `${days ? `${days} day${days > 1 ? 's' : ''}, ` : ''}${time}`;
}
/** `up 4 weeks, 6 days, 2 hours, 5 minutes`. */
function prettyUp(state: TerminalState): string {
  const minutes = upMinutes(state);
  const days = Math.floor(minutes / 1440);
  const parts: Array<[number, string]> = [[Math.floor(days / 7), 'week'], [days % 7, 'day'], [Math.floor(minutes / 60) % 24, 'hour'], [minutes % 60, 'minute']];
  const said = parts.filter(([n]) => n > 0).map(([n, word]) => `${n} ${word}${n > 1 ? 's' : ''}`);
  return `up ${said.join(', ') || '0 minutes'}`;
}

export function runUptime(state: TerminalState, args: string[], env: TerminalEnv): TextToolResult {
  const now = new Date(nowOf(state));
  if (env === 'macos') {
    if (args.length) return failed(1, 'usage: uptime');
    return shown(`${strftime(now, '%H:%M')}  up ${upFor(state)}, 1 user, load averages: ${loadOf(state).join(' ')}`);
  }
  const [option] = args;
  if (!option) return shown(` ${strftime(now, '%H:%M:%S')} up ${upFor(state)},  1 user,  load average: ${loadOf(state).join(', ')}`);
  if (option === '-p' || option === '--pretty') return shown(prettyUp(state));
  if (option === '-s' || option === '--since') return shown(strftime(new Date(activityOf(state).boot), '%Y-%m-%d %H:%M:%S'));
  return noted('Ici, uptime connaît -p (en toutes lettres) et -s (depuis quand).');
}

/** `7.7Gi`, `712Mi`: three figures at most, as `free -h` writes them. */
function human(mib: number): string {
  if (!mib) return '0B';
  if (mib < 1024) return `${Math.round(mib)}Mi`;
  const gib = mib / 1024;
  return gib < 10 ? `${gib.toFixed(1)}Gi` : `${Math.floor(gib)}Gi`;
}

export function runFree(state: TerminalState, args: string[]): TextToolResult {
  const known: Record<string, (mib: number) => string> = {
    '-h': human, '--human': human, '-m': (n) => String(n), '--mebi': (n) => String(n), '-g': (n) => String(Math.floor(n / 1024)), '--gibi': (n) => String(Math.floor(n / 1024)), '-k': (n) => String(n * 1024),
  };
  const unknown = args.some((a) => !Object.prototype.hasOwnProperty.call(known, a));
  if (unknown) return noted('Ici, free connaît -h (unités lisibles), -m (mébioctets) et -g (gibioctets).');
  const size = known[args[args.length - 1] || '-k'];
  const { total, free, cache, used } = memoryOf(state);
  const row = (name: string, ...cells: number[]) => name.padEnd(8) + cells.map((n) => size(n).padStart(12)).join('');
  return shown(
    '               total        used        free      shared  buff/cache   available',
    row('Mem:', total, used, free, Math.round(cache / 10), cache, free + Math.round(cache * 0.9)),
    row('Swap:', 2048, 0, 2048),
  );
}

export function runHostnamectl(state: TerminalState, args: string[]): TextToolResult {
  if (args.length && args[0] !== 'status') return noted('Ici, hostnamectl lit la fiche de la machine, sans rien changer. Tapez-le seul.');
  const { kernel } = activityOf(state);
  return shown(
    ` Static hostname: ${state.hostname}`,
    '       Icon name: computer-desktop',
    '         Chassis: desktop',
    '      Machine ID: 86bc6de5ee66085fd19c8d780ef28d86',
    '         Boot ID: 27357d2346aa4ea3bd803028e7a8a362',
    'Operating System: Ubuntu 24.04.5 LTS',
    `          Kernel: Linux ${kernel}`,
    '    Architecture: x86-64',
  );
}

export function runLsbRelease(args: string[]): TextToolResult {
  const rows: Array<[string, string, string]> = [['-i', 'Distributor ID:', 'Ubuntu'], ['-d', 'Description:', 'Ubuntu 24.04.5 LTS'], ['-r', 'Release:', '24.04'], ['-c', 'Codename:', 'noble']];
  const asked = rows.filter(([option]) => args.includes(option));
  const wanted = args.includes('-a') || args.includes('--all') ? rows : asked;
  return shown(...wanted.map(([, title, value]) => `${title}\t${value}`));
}

const MAC: Array<[option: string, title: string, value: string]> = [['-productName', 'ProductName:', 'macOS'], ['-productVersion', 'ProductVersion:', '14.0'], ['-buildVersion', 'BuildVersion:', '23A344']];
export function runSwVers(args: string[]): TextToolResult {
  if (!args.length) return shown(...MAC.map(([, title, value]) => `${title}\t\t${value}`));
  const asked = MAC.find(([option]) => option === args[0].replace(/^--/, '-'));
  return asked ? shown(asked[2]) : noted('Ici, sw_vers connaît -productName, -productVersion et -buildVersion.');
}

export function runSysctl(state: TerminalState, args: string[]): TextToolResult {
  const values: Record<string, string> = { 'hw.memsize': String(fitted(state)), 'hw.ncpu': '8', 'kern.hostname': state.hostname };
  const names = args.filter((a) => !a.startsWith('-'));
  if (!names.length || args.some((a) => a.startsWith('-') && a !== '-n')) return noted('Ici, sysctl lit une valeur à la fois, par exemple : sysctl -n hw.ncpu');
  const wrong = names.find((n) => !Object.prototype.hasOwnProperty.call(values, n));
  if (wrong !== undefined) return noted(`Ici, sysctl connaît hw.memsize, hw.ncpu et kern.hostname, pas ${wrong}.`);
  return shown(...names.map((n) => (args.includes('-n') ? values[n] : `${n}: ${values[n]}`)));
}

// ─── Windows ────────────────────────────────────────────────────────────────

/** A .NET TimeSpan: `34.02:05:00` in a table, one line for each part when shown alone. */
function timeSpan(seconds: number): PsRecord {
  const part = (size: number, turn: number) => Math.floor(seconds / size) % turn;
  const [days, hours, minutes, rest] = [Math.floor(seconds / 86400), part(3600, 24), part(60, 60), seconds % 60];
  const two = (n: number) => String(n).padStart(2, '0');
  const row: [string, PsValue][] = [
    ['Days', days], ['Hours', hours], ['Minutes', minutes], ['Seconds', rest], ['Milliseconds', 0], ['Ticks', seconds * 1e7],
    ['TotalDays', seconds / 86400], ['TotalHours', seconds / 3600], ['TotalMinutes', seconds / 60], ['TotalSeconds', seconds], ['TotalMilliseconds', seconds * 1000],
  ];
  const digits = (v: PsValue) => String(Number(Number(v).toPrecision(15)));
  const lines = row.map(([name, value]) => `${name.padEnd(17)} : ${digits(value)}`);
  return { row, look: { head: ['', ...lines.slice(0, -1)], line: lines[lines.length - 1], text: `${days ? `${days}.` : ''}${two(hours)}:${two(minutes)}:${two(rest)}` } };
}
const secondsUp = (state: TerminalState): number => Math.floor((nowOf(state) - activityOf(state).boot) / 1000);

const COMPUTER_INFO: PsCmdlet = { name: 'Get-ComputerInfo', own: [{ name: 'Property', type: 'System.String[]' }], positions: ['Property'] };

function facts(state: TerminalState): [string, PsValue][] {
  const { total, free, cache } = memoryOf(state);
  const boot = new Date(activityOf(state).boot);
  return [
    ['WindowsProductName', 'Windows 10 Pro'], ['BiosManufacturer', 'Simulab'],
    ['CsManufacturer', 'Simulab'], ['CsModel', 'Bureau 14'], ['CsName', state.hostname.toUpperCase()], ['CsNumberOfLogicalProcessors', 8],
    ['CsTotalPhysicalMemory', fitted(state)], ['CsUserName', `${state.hostname.toUpperCase()}\\${state.user}`],
    ['OsName', 'Microsoft Windows 11 Pro'], ['OsVersion', '10.0.26100'], ['OsBuildNumber', '26100'], ['OsArchitecture', '64-bit'],
    ['OsLastBootUpTime', strftime(boot, '%m/%d/%Y %H:%M:%S')], ['OsUptime', timeSpan(secondsUp(state))],
    ['OsTotalVisibleMemorySize', total * 1024], ['OsFreePhysicalMemory', (free + cache) * 1024],
  ];
}

/** `systeminfo`: the lines a technician reads first, laid out like Windows (from its documentation). */
export function runSystemInfo(state: TerminalState, args: string[]): TextToolResult {
  if (args.length) return noted('Ici, systeminfo se tape seul.');
  const mb = (mib: number) => `${mib.toLocaleString('en-US')} MB`;
  const { total, free, cache } = memoryOf(state);
  const rows: Array<[string, string]> = [
    ['Host Name', state.hostname.toUpperCase()], ['OS Name', 'Microsoft Windows 11 Pro'], ['OS Version', '10.0.26100 N/A Build 26100'],
    ['System Boot Time', strftime(new Date(activityOf(state).boot), '%m/%d/%Y, %H:%M:%S')], ['System Manufacturer', 'Simulab'], ['System Model', 'Bureau 14'],
    ['System Type', 'x64-based PC'], ['Total Physical Memory', mb(total)], ['Available Physical Memory', mb(free + cache)],
  ];
  return shown('', ...rows.map(([title, value]) => `${`${title}:`.padEnd(27)}${value}`));
}

/** `Os*`: only a star, at one end or the other. */
function matches(pattern: string, name: string): boolean {
  const [p, n] = [pattern.toLowerCase(), name.toLowerCase()];
  const word = p.replace(/^\*+|\*+$/g, '');
  if (p === n) return true;
  if (!p.includes('*')) return false;
  return p.startsWith('*') ? (p.endsWith('*') ? n.includes(word) : n.endsWith(word)) : n.startsWith(word);
}

/** `Get-ComputerInfo`: the object, or the line that explains why there is none. */
export function computerInfo(state: TerminalState, args: string[]): { record: PsRecord; whole: boolean } | OutputLine {
  const parsed = parsePsArgs(COMPUTER_INFO, args);
  if (!('switches' in parsed)) return parsed;
  const asked = psList(parsed.values.Property);
  const all = facts(state);
  // Each name in the order it is asked for, as on a real Windows.
  const row = asked.length ? asked.flatMap((name) => all.filter(([known]) => matches(name, known))) : all;
  return { record: { row: row.filter(([name], i) => row.findIndex(([other]) => other === name) === i) }, whole: !asked.length };
}

export const uptimeRecord = (state: TerminalState): PsRecord => timeSpan(secondsUp(state));
export const bootDate = (state: TerminalState): Date => new Date(activityOf(state).boot);
