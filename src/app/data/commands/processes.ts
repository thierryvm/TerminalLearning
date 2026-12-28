/**
 * The processes of the simulated machine. `ps`, `kill`, `killall`,
 * `Get-Process`, `Stop-Process`, `tasklist` and `taskkill` all read and change
 * the same table, so a process that was stopped is gone from the next listing
 * (before, `kill` printed a message and `ps` still showed the process).
 *
 * Messages come from GNU bash 5.2 and procps (captured on 14 December 2026):
 *   kill 999999   → bash: kill: (999999) - No such process
 *   kill 1        → bash: kill: (1) - Operation not permitted
 *   kill abc      → bash: kill: abc: arguments must be process or job IDs
 *   killall nope  → nope: no process found
 * A successful kill prints nothing.
 */
import type { PsRecord, PsValue } from './psValue';
import { findJob } from './jobs';
import { STAR, starSource } from './starPattern';
import type { OutputLine, TerminalState } from './types';

export interface SimProcess {
  pid: number;
  /** Command name, as `ps` shows it (`node`). */
  name: string;
  /** The whole line, for `ps aux` (`sleep 600`). */
  command?: string;
  /** Owner: only root may signal a process of another user. */
  owner: 'root' | 'user';
  /** A service of the machine and the account it runs under: every system lists it, Windows included. */
  account?: string;
  /** What it consumes, when a scenario says so: share of the processor and of the memory, in %. */
  load?: { cpu: number; mem: number };
  /** The shell the learner types in: it ignores SIGTERM and cannot be removed. */
  shell?: boolean;
  /** Suspended by `kill -STOP`, until `-CONT`; a signal that ends it waits until then (`ending`). */
  stopped?: boolean;
  ending?: boolean;
  /** Listed because its service runs: derived from the unit each time, never kept. */
  fromUnit?: boolean;
}

/** PID of the `node` process the lessons of the module talk about. */
export const NODE_PID = 2048;

const DEFAULT_PROCESSES: SimProcess[] = [
  { pid: 1, name: 'init', owner: 'root' },
  { pid: 1234, name: 'bash', owner: 'user', shell: true },
  { pid: NODE_PID, name: 'node', owner: 'user' },
];

/** The web server runs as long as its service does: `systemctl` starts it, not the list below. */
function webServer(state: TerminalState): SimProcess[] {
  const unit = state.services?.find((s) => s.name === 'nginx' && s.status === 'Running');
  return unit ? [{ pid: 1204 + (unit.starts ?? 0) * 1211, name: 'nginx', owner: 'root', fromUnit: true }] : [];
}
export const processesOf = (state: TerminalState): SimProcess[] => {
  const listed = (state.processes ?? DEFAULT_PROCESSES).filter((p) => !p.fromUnit);
  // A machine that declares no nginx unit keeps the web server of its own list:
  // restarting another service there used to make it vanish.
  return state.services?.some((s) => s.name === 'nginx') ? [...listed.filter((p) => p.name !== 'nginx'), ...webServer(state)] : listed;
};

/** A process with this name is running. */
export const processRunning = (state: TerminalState, name: string): boolean =>
  processesOf(state).some((p) => p.name === name);

const without = (state: TerminalState, pids: number[], signal = 15): TerminalState =>
  pids.length ? {
    ...state, ...(state.jobs ? { jobs: { ...state.jobs, list: state.jobs.list.map((j) => (pids.includes(j.pid) ? { ...j, signal, late: true } : j)) } } : {}), processes: processesOf(state).filter((p) => !pids.includes(p.pid)),
    ...(webServer(state).some((p) => pids.includes(p.pid)) ? { services: state.services!.map((s) => (s.name === 'nginx' ? { ...s, status: 'Stopped' as const } : s)) } : {}),
  } : state;

/**
 * Signal names bash knows, by number. A signal ends the process unless it only
 * tests (0), suspends (STOP, TSTP, TTIN, TTOU), resumes (CONT) or is ignored by
 * default (CHLD, URG, WINCH).
 */
const SIGNAL_NUMBERS: Record<string, number> = {
  hup: 1, int: 2, quit: 3, ill: 4, trap: 5, abrt: 6, bus: 7, fpe: 8, kill: 9, usr1: 10, segv: 11, usr2: 12,
  pipe: 13, alrm: 14, term: 15, chld: 17, cont: 18, stop: 19, tstp: 20, ttin: 21, ttou: 22, urg: 23, winch: 28,
  stkflt: 16, xcpu: 24, xfsz: 25, vtalrm: 26, prof: 27, io: 29, pwr: 30, sys: 31,
};
const HARMLESS = new Set([0, 17, 18, 19, 20, 21, 22, 23, 28]);
const SUSPENDS = new Set([19, 20, 21, 22]);

/** The number of a signal as typed (`9`, `KILL`, `SIGKILL`, `sigkill`), or undefined. */
function signalNumber(typed: string): number | undefined {
  if (/^\d+$/.test(typed)) return Number(typed) <= 64 ? Number(typed) : undefined;
  return SIGNAL_NUMBERS[typed.toLowerCase().replace(/^sig/, '')];
}

interface Signalled {
  lines: OutputLine[];
  newState: TerminalState;
}

interface ParsedSignal {
  /** 15 (SIGTERM) when none is typed. */
  signal: number;
  targets: string[];
  /** The signal as typed, when it is not one. */
  invalid?: string;
  /** `-s` or `-n` without its value. */
  missingValue?: string;
}

/** Splits `kill` / `killall` arguments into the signal and the targets. Only the first word may be a signal. */
function parseSignal(args: string[]): ParsedSignal {
  let signal = 15;
  let rest = args;
  const first = args[0] ?? '';
  if (first === '-s' || first === '-n' || first === '--signal') {
    if (args.length < 2) return { signal, targets: [], missingValue: first };
    const n = signalNumber(args[1]);
    if (n === undefined) return { signal, targets: [], invalid: args[1] };
    signal = n;
    rest = args.slice(2);
  } else if (first !== '--' && /^-[A-Za-z0-9]+$/.test(first)) {
    const n = signalNumber(first.slice(1));
    if (n === undefined) return { signal, targets: [], invalid: first.slice(1) };
    signal = n;
    rest = args.slice(1);
  }
  if (rest[0] === '--') rest = rest.slice(1);
  return { signal, targets: rest };
}

/** `kill [-signal] pid…` */
/** `kill -l` of bash: the 31 signals of Linux, then those a program can use as it likes, five to a line. */
function signalNames(): [number, string][] {
  const names = Object.entries(SIGNAL_NUMBERS).map(([name, n]): [number, string] => [n, name.toUpperCase()]);
  for (let n = 34; n <= 64; n++) names.push([n, n === 34 ? 'RTMIN' : n === 64 ? 'RTMAX' : n < 50 ? `RTMIN+${n - 34}` : `RTMAX-${64 - n}`]);
  return names.sort(([a], [b]) => a - b);
}

function signalList(): string[] {
  const cells = signalNames().map(([n, name]) => `${String(n).padStart(2)}) SIG${name}`);
  return Array.from({ length: Math.ceil(cells.length / 5) }, (_, i) => cells.slice(i * 5, i * 5 + 5).join('\t'));
}

function signalAnswer(asked: string): OutputLine {
  const wrong: OutputLine = { text: `bash: kill: ${asked}: invalid signal specification`, type: 'error' };
  const answer = (text: string): OutputLine => ({ text, type: 'output' });
  if (/^\d+$/.test(asked)) {
    // 137 is what a shell answers for a program killed by the signal 9.
    const n = Number(asked) > 128 && Number(asked) <= 192 ? Number(asked) - 128 : Number(asked);
    const name = n === 0 ? 'EXIT' : signalNames().find(([of]) => of === n)?.[1];
    return name ? answer(name) : wrong;
  }
  const name = asked.toUpperCase().replace(/^SIG/, '');
  const n = name === 'EXIT' ? 0 : signalNames().find(([, one]) => one === name)?.[0];
  return n === undefined ? wrong : answer(String(n));
}

export function cmdKill(args: string[], state: TerminalState, asRoot: boolean): Signalled {
  const same = (text: string, type: OutputLine['type'] = 'error'): Signalled => ({ lines: [{ text, type }], newState: state });
  if (args[0] === '-l' || args[0] === '-L') {
    // `kill -l 9` → KILL, `kill -l TERM` → 15, as bash answers; several at once, a line for each.
    if (args.length > 1) return { lines: args.slice(1).map(signalAnswer), newState: state };
    return {
      lines: signalList().map((text): OutputLine => ({ text, type: 'output' })),
      newState: state,
    };
  }
  const { signal, targets, invalid, missingValue } = parseSignal(args);
  if (missingValue !== undefined) return same(`bash: kill: ${missingValue}: option requires an argument`);
  if (invalid !== undefined) return same(`bash: kill: ${invalid}: invalid signal specification`);
  if (!targets.length) return same('kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]');
  const lines: OutputLine[] = [];
  const changed = new Map<number, SimProcess>();
  const gone: number[] = [];
  for (const target of targets) {
    const job = target.startsWith('%') ? findJob(state, target) : undefined;
    if (target.startsWith('%') && !job) {
      lines.push({ text: `bash: kill: ${target}: no such job`, type: 'error' });
      continue;
    }
    if (!job && !/^\d+$/.test(target)) {
      lines.push({ text: `bash: kill: ${target}: arguments must be process or job IDs`, type: 'error' });
      continue;
    }
    const proc = processesOf(state).find((p) => p.pid === (job?.pid ?? Number(target)));
    if (!proc) {
      lines.push({ text: `bash: kill: (${job?.pid ?? target}) - No such process`, type: 'error' });
    } else if (proc.owner === 'root' && !asRoot) {
      lines.push({ text: `bash: kill: (${target}) - Operation not permitted`, type: 'error' });
    } else if (SUSPENDS.has(signal) && !proc.shell && proc.pid !== 1) {
      changed.set(proc.pid, { ...proc, stopped: true });
    } else if (signal === 18 && proc.stopped) {
      if (proc.ending) gone.push(proc.pid);
      else changed.set(proc.pid, { ...proc, stopped: false });
    } else if (HARMLESS.has(signal)) {
      // Signal delivered, the process lives on: nothing to print, nothing to remove.
    } else if (proc.pid === 1) {
      lines.push({ text: '(simulation : init, le premier processus du système, ignore ce signal)', type: 'info' });
    } else if (proc.shell) {
      // An interactive bash ignores SIGTERM; other signals would close the terminal the learner is typing in.
      if (signal !== 15) lines.push({ text: '(simulation : ce signal fermerait le terminal dans lequel vous tapez, il est ignoré ici)', type: 'info' });
    } else if (proc.stopped && signal !== 9 && !job) {
      // By its task number, bash also wakes it up: it ends at once.
      changed.set(proc.pid, { ...proc, ending: true });
    } else {
      gone.push(proc.pid);
    }
  }
  const next = changed.size ? { ...state, processes: processesOf(state).map((p) => changed.get(p.pid) ?? p) } : state;
  return { lines, newState: without(next, gone, signal === 18 ? 15 : signal) };
}

/** `killall [-signal] name…` */
export function cmdKillall(args: string[], state: TerminalState, asRoot: boolean): Signalled {
  const same = (text: string, type: OutputLine['type'] = 'error'): Signalled => ({ lines: [{ text, type }], newState: state });
  // Options of killall that are not signals (`-u user`, `-v`, `-i`…) are not simulated: say so instead of guessing.
  if (/^-[uveqiwIgro]$/.test(args[0] ?? '') || /^--(?!signal)/.test(args[0] ?? '')) {
    return same(`(simulation : l'option ${args[0]} de killall n'est pas simulée. Formes reconnues : killall nom, killall -9 nom, killall -s TERM nom)`, 'info');
  }
  const { signal, targets, invalid, missingValue } = parseSignal(args);
  if (invalid !== undefined) return same(`${invalid}: unknown signal; killall -l lists signals.`);
  if (missingValue !== undefined || !targets.length) return same('Usage: killall [OPTION]... [--] NAME...');
  const lines: OutputLine[] = [];
  const waiting: string[] = [];
  const gone: number[] = [];
  for (const name of targets) {
    const matches = processesOf(state).filter((p) => p.name === name);
    let reached = false;
    for (const proc of matches) {
      if (proc.owner === 'root' && !asRoot) {
        lines.push({ text: `${name}(${proc.pid}): Operation not permitted`, type: 'error' });
        continue;
      }
      reached = true;
      if (SUSPENDS.has(signal) || signal === 18 || (proc.stopped && signal !== 9)) { waiting.push(String(proc.pid)); continue; }
      if (HARMLESS.has(signal)) continue;
      if (proc.shell || proc.pid === 1) lines.push({ text: '(simulation : ce signal fermerait le terminal dans lequel vous tapez, il est ignoré ici)', type: 'info' });
      else gone.push(proc.pid);
    }
    // As psmisc does: a name it could signal nothing under is "not found", after the refusals.
    if (!reached) lines.push({ text: `${name}: no process found`, type: 'error' });
  }
  const next = waiting.length ? cmdKill([`-${signal}`, ...waiting], state, true).newState : state;
  return { lines, newState: without(next, gone, signal) };
}

/** The account a program runs under, as `ps` names it. */
const accountOf = (p: SimProcess, state: TerminalState): string => p.account ?? (p.owner === 'root' ? 'root' : state.user);

/** `pkill [-signal] [-f] [-x] pattern`: every process whose name holds the pattern; silent either way. */
export function cmdPkill(args: string[], state: TerminalState, asRoot: boolean): Signalled & { status?: number } {
  const same = (text: string, type: OutputLine['type'], status: number) => ({ lines: [{ text, type }], newState: state, status });
  // `-u lina`, `-ulina`: the programs of one account, all of them without a pattern.
  const at = args.findIndex((a) => /^-u/.test(a));
  const user = at < 0 ? undefined : args[at].slice(2) || args[at + 1];
  const rest = at < 0 ? args : args.filter((_, i) => i !== at && !(i === at + 1 && args[at] === '-u'));
  const { signal, targets, invalid } = parseSignal(rest.filter((a) => a !== '-f' && a !== '-x'));
  if (invalid !== undefined) return same(`pkill: unknown signal ${invalid}`, 'error', 2);
  if (at >= 0 && !user) return same("pkill: option requires an argument -- 'u'", 'error', 2);
  if (!targets.length && !user) return same('pkill: no matching criteria specified', 'error', 2);
  if (targets.length > 1) return same('pkill: only one pattern can be provided', 'error', 2);
  const exact = args.includes('-x');
  const pids = processesOf(state).filter((p) => (user === undefined || accountOf(p, state) === user) && (!targets.length || (exact ? p.name === targets[0] : p.name.includes(targets[0])))).map((p) => String(p.pid));
  if (!pids.length) return { lines: [], newState: state, status: 1 };
  const { lines, newState } = cmdKill([`-${signal}`, ...pids], state, asRoot);
  return { lines: lines.map((l) => ({ ...l, text: l.text.replace(/^bash: kill: \((\d+)\) - (.+)$/, 'pkill: killing pid $1 failed: $2') })), newState };
}

/** What `ps` and `ps aux` show for the processes every terminal starts with. */
const PS_DETAILS: Record<number, { time: string; aux: string }> = {
  1: { time: '00:00:01', aux: ' 0.0  0.1  22544  1024 ?        Ss   10:00   0:01 /sbin/init' },
  1234: { time: '00:00:00', aux: ' 0.0  0.2  15000  2048 pts/0    Ss   10:01   0:00 bash' },
  [NODE_PID]: { time: '00:00:02', aux: ' 0.1  1.2 450000 12288 pts/0    Sl   10:02   0:02 node' },
};

/** Memory of the simulated machine, as `top` states it. */
const MACHINE_MIB = 7900;
const residentKb = (state: TerminalState, p: SimProcess): number => Math.round(((p.load?.mem ?? 0) / 100) * (state.activity?.memory?.total ?? MACHINE_MIB) * 1024);
/** Processor time used so far: a program that takes the whole processor has been at it for hours. */
// These programs started two minutes ago: a processor share of 100 % cannot add up to more than 120 s.
const cpuSeconds = (p: SimProcess): number => Math.round((p.load?.cpu ?? 0) * 12) / 10;
const minutesSeconds = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** The end of a `ps aux` row, for a process whose consumption is set. */
const loadedAux = (state: TerminalState, p: SimProcess, load: { cpu: number; mem: number }): string =>
  `${load.cpu.toFixed(1).padStart(4)} ${load.mem.toFixed(1).padStart(4)} ${String(residentKb(state, p) * 3).padStart(6)} ${String(residentKb(state, p)).padStart(5)} pts/0    ${load.cpu > 50 ? 'R ' : 'Sl'}   10:03 ${minutesSeconds(cpuSeconds(p)).padStart(6)} ${p.name}`;

/** `00:01:32`: the processor time a process has used. */
function timeOf(p: SimProcess): string {
  const seconds = cpuSeconds(p);
  return p.load ? [seconds / 3600, (seconds % 3600) / 60, seconds % 60].map((n) => String(Math.floor(n)).padStart(2, '0')).join(':') : PS_DETAILS[p.pid]?.time ?? '00:00:00';
}

/** Owner and consumption of a process, as `ps -o` shows them. */
export const processFigures = (p: SimProcess, state: TerminalState): { user: string; pcpu: number; pmem: number; rss: number; tty: string; time: string } => {
  const [, cpu, mem, , rss] = /^\s*([\d.]+)\s+([\d.]+)\s+(\d+)\s+(\d+)/.exec(PS_DETAILS[p.pid]?.aux ?? '') ?? [];
  return {
    user: p.account ?? (p.owner === 'root' ? 'root' : state.user),
    tty: p.owner === 'root' ? '?' : 'pts/0', time: timeOf(p),
    pcpu: p.load?.cpu ?? Number(cpu ?? 0), pmem: p.load?.mem ?? Number(mem ?? 0.1), rss: p.load ? residentKb(state, p) : Number(rss ?? 2048),
  };
};

/** `ps -ef`: every process with its owner, its parent and its start. */
export function psFull(state: TerminalState, command: string): string[] {
  const row = (user: string, pid: number, parent: number, start: string, tty: string, time: string, cmd: string) =>
    `${user.padEnd(8)} ${String(pid).padStart(5)} ${String(parent).padStart(5)} ${'0'.padStart(2)} ${start} ${tty.padEnd(8)} ${time} ${cmd}`;
  return [
    'UID        PID  PPID  C STIME TTY          TIME CMD',
    ...processesOf(state).map((p) => {
      return row(p.account ?? (p.owner === 'root' ? 'root' : state.user), p.pid, p.pid === 1 ? 0 : p.owner === 'root' || p.shell ? 1 : 1234, p.pid === 1 ? '10:00' : '10:03', p.owner === 'root' ? '?' : 'pts/0', timeOf(p), p.command ?? p.name);
    }),
    row(state.user, 5678, 1234, '10:05', 'pts/0', '00:00:00', command),
  ];
}

/** Rows of `top` for the processes whose consumption is set, the busiest first. */
export const loadedTopRows = (state: TerminalState): string[] =>
  processesOf(state)
    .flatMap((p) => (p.load ? [{ p, load: p.load }] : []))
    .sort((a, b) => b.load.cpu - a.load.cpu)
    .map(({ p, load }) => `${String(p.pid).padStart(5)} ${(p.account ?? (p.owner === 'root' ? 'root' : state.user)).padEnd(8)}  20   0 ${String(residentKb(state, p) * 3).padStart(7)} ${String(residentKb(state, p)).padStart(6)}  10000 ${load.cpu > 50 ? 'R' : 'S'} ${load.cpu.toFixed(1).padStart(5)} ${load.mem.toFixed(1).padStart(5)} ${(`${minutesSeconds(cpuSeconds(p))}.00`).padStart(9)} ${p.name}`);

/** Columns `ps aux --sort=` knows here, by the names of procps. */
const SORT_COLUMNS: Record<string, number> = { pid: 1, '%cpu': 2, pcpu: 2, '%mem': 3, pmem: 3, vsz: 4, vsize: 4, rss: 5, rssize: 5 };

/** `--sort=-%mem`: the biggest first; without the minus sign, the smallest first. */
function sortRows(rows: string[], command: string): string[] {
  const [, sign, key] = /--sort[= ]([+-]?)([%\w]+)/.exec(command) ?? [];
  const column = key === undefined ? undefined : SORT_COLUMNS[key.toLowerCase()];
  if (column === undefined) return rows;
  const value = (line: string) => Number(line.trim().split(/\s+/)[column]);
  return [...rows].sort((a, b) => (sign === '-' ? value(b) - value(a) : value(a) - value(b)));
}

/** `T` for a process that `kill -STOP` suspended. */
const suspended = (p: SimProcess, aux: string): string => (p.stopped ? aux.replace(/ [RS](?=\S* +\d+:\d+ )/, ' T') : aux);

/** Rows of `ps` (the listing command itself is the last row, as in a real shell). */
export function psRows(state: TerminalState, long: boolean, command: string, sort = command): string[] {
  const procs = processesOf(state);
  const wide = (user: string, pid: number, rest: string) => `${user.padEnd(8)} ${String(pid).padStart(5)} ${rest}`;
  const rows = sortRows([
    ...procs.map((p) => wide(p.account ?? (p.owner === 'root' ? 'root' : state.user), p.pid, suspended(p, p.load ? loadedAux(state, p, p.load) : PS_DETAILS[p.pid]?.aux ?? (p.account ? ` 0.0  1.2  68420 24576 ?        Ssl  08:12   0:04 ${p.name}` : ` 0.0  0.1  15000  2048 pts/0    S    10:03   0:00 ${p.command ?? p.name}`)))),
    wide(state.user, 5678, ` 0.0  0.1   8000  1024 pts/0    R+   10:05   0:00 ${command}`),
  ], sort);
  if (long) return ['USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND', ...rows];
  const row = (pid: number, tty: string, time: string, cmd: string) => `${String(pid).padStart(5)} ${tty.padEnd(8)} ${time} ${cmd}`;
  return [
    '  PID TTY          TIME CMD',
    ...rows.map((line) => {
      const p = procs.find(({ pid }) => pid === Number(line.split(/\s+/)[1]));
      return p ? row(p.pid, p.owner === 'root' ? '?' : 'pts/0', PS_DETAILS[p.pid]?.time ?? '00:00:00', p.name) : row(5678, 'pts/0', '00:00:00', 'ps');
    }),
  ];
}

// ─── Windows ─────────────────────────────────────────────────────────────────

interface WinProcess { pid: number; name: string; session: boolean; service?: boolean; cpu?: number; kb?: number }

/** The same table seen from Windows: the terminal window, the learner's processes, and the PowerShell that lists them. */
function windowsProcesses(state: TerminalState): WinProcess[] {
  return [
    ...processesOf(state).filter((p) => p.owner !== 'root' || p.account).map((p) => ({ pid: p.pid, name: p.shell ? 'WindowsTerminal' : p.name, session: Boolean(p.shell), service: Boolean(p.account), ...(p.load && { cpu: cpuSeconds(p), kb: residentKb(state, p) }) })),
    { pid: 5678, name: 'pwsh', session: true },
  ];
}

/** `node`, `node.exe`, `n*`: PowerShell names accept wildcards. */
const nameMatches = (name: string, pattern: string): boolean =>
  new RegExp(`^${starSource(pattern.replace(/\.exe$/i, '').replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, STAR))}$`, 'i').test(name);

/** What a process cmdlet targets: `-Id 2048,1234`, `-Name node,pwsh`, or names given without parameter. */
export interface ProcessSelector { ids: string[]; names: string[] }

/** Reads `-Id` / `-Name` (or `/PID`, `/IM` for taskkill) and their comma lists; other switches are skipped. */
export function processSelector(args: string[], bareIs: 'name' | 'id' | 'ignored' = 'name'): ProcessSelector {
  const selector: ProcessSelector = { ids: [], names: [] };
  let into: 'ids' | 'names' | undefined;
  for (const arg of args) {
    const key = arg.toLowerCase();
    if (key === '-id' || key === '/pid') into = 'ids';
    else if (key === '-name' || key === '-processname' || key === '/im') into = 'names';
    else if (/^[-/]/.test(arg)) into = undefined;
    else {
      const values = arg.split(',').map((v) => v.trim()).filter(Boolean);
      const list = into ?? (bareIs === 'id' ? 'ids' : bareIs === 'name' ? 'names' : undefined);
      if (list) selector[list].push(...values);
      into = undefined;
    }
  }
  return selector;
}

const notANumber = (cmdlet: string, id: string): OutputLine => ({ text: `${cmdlet}: Cannot bind parameter 'Id'. Cannot convert value "${id}" to type "System.Int32". Error: "The input string '${id}' was not in a correct format."`, type: 'error' });

/** The processes of `Get-Process`: all of them, or those of the selector. */
export function getProcessRows(state: TerminalState, selector: ProcessSelector = { ids: [], names: [] }): OutputLine[] {
  const all = windowsProcesses(state);
  const errors: OutputLine[] = [];
  let procs = all;
  if (selector.ids.length || selector.names.length) {
    procs = [];
    for (const id of selector.ids) {
      const found = all.filter((p) => String(p.pid) === id);
      if (!/^-?\d+$/.test(id)) return [notANumber('Get-Process', id)];
      if (!found.length) errors.push({ text: `Get-Process: Cannot find a process with the process identifier ${id}.`, type: 'error' });
      procs.push(...found);
    }
    for (const name of selector.names) {
      const found = all.filter((p) => nameMatches(p.name, name));
      // A wildcard that matches nothing is not an error in PowerShell.
      if (!found.length && !name.includes('*')) errors.push({ text: `Get-Process: Cannot find a process with the name "${name}". Verify the process name and call the cmdlet again.`, type: 'error' });
      procs.push(...found);
    }
  }
  if (!procs.length) return errors;
  return [
    ...errors,
    ...[...PROCESS_HEAD, ...procs.map(processRow), ''].map((text) => ({ text, type: 'output' as const })),
  ];
}

/** What Windows counts for a process; `npm`, `pm` and `ws` in kilobytes, `vm` in megabytes, `cpu` in seconds. */
interface ProcessFigures { handles: number; npm: number; pm: number; ws: number; vm: number; cpu: number }

function figuresOf(p: WinProcess): ProcessFigures {
  if (p.cpu !== undefined && p.kb !== undefined) return { handles: 412, npm: 31, pm: p.kb, ws: Math.round(p.kb * 1.2), vm: 640, cpu: p.cpu };
  if (p.name === 'WindowsTerminal') return { handles: 256, npm: 14, pm: 4560, ws: 8192, vm: 120, cpu: 0.047 };
  if (p.name === 'pwsh') return { handles: 32, npm: 4, pm: 1024, ws: 2048, vm: 40, cpu: 0.003 };
  return { handles: 64, npm: 8, pm: 2048, ws: 4096, vm: 80, cpu: 0.016 };
}

/** The table of PowerShell 7 (its format data, read on 7.7): memory in megabytes. 5.1 had `Handles` first and kilobytes. */
const PROCESS_HEAD = [
  '',
  ' NPM(K)    PM(M)      WS(M)     CPU(s)      Id  SI ProcessName',
  ' ------    -----      -----     ------      --  -- -----------',
];

/** `1,234.50`, the `{0:N2}` of the table. */
const twoDecimals = (n: number): string => n.toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',');

function processRow(p: WinProcess): string {
  const { npm, pm, ws, cpu } = figuresOf(p);
  const cells: [string, number][] = [
    [String(npm), 7], [twoDecimals(pm / 1024), 8], [twoDecimals(ws / 1024), 10], [twoDecimals(cpu), 10], [String(p.pid), 7], [p.service ? '0' : '1', 3],
  ];
  return `${cells.map(([text, width]) => text.padStart(width)).join(' ')} ${p.name}`;
}

/** The objects behind the rows Get-Process shows: `(Get-Process node).WorkingSet`. */
export function processRecords(state: TerminalState, shown: string[]): PsRecord[] {
  const rows = new Map(windowsProcesses(state).map((p) => [processRow(p), p]));
  return shown.flatMap((line): PsRecord[] => {
    const p = rows.get(line);
    if (!p) return [];
    const { handles, npm, pm, ws, vm, cpu } = figuresOf(p);
    const row: [string, PsValue][] = [
      ['Name', p.name], ['Id', p.pid], ['CPU', cpu], ['WorkingSet', ws * 1024], ['ProcessName', p.name], ['Handles', handles], ['SI', p.service ? 0 : 1],
      ['WS', ws * 1024], ['WorkingSet64', ws * 1024], ['PM', pm * 1024], ['NPM', npm * 1024], ['VM', vm * 1024 * 1024],
    ];
    return [{ row, look: { head: PROCESS_HEAD, line, text: `System.Diagnostics.Process (${p.name})` } }];
  });
}

/**
 * Stops the processes of a selector. Stop-Process prints nothing on success;
 * taskkill prints its usual sentence.
 */
export function stopProcesses(selector: ProcessSelector, state: TerminalState, tool: 'stop-process' | 'taskkill'): Signalled {
  let next = state;
  const lines: OutputLine[] = [];
  for (const target of [...selector.ids, ...selector.names.map((n) => `name:${n}`)]) {
    const result = stopProcess(target, next, tool);
    next = result.newState;
    lines.push(...result.lines);
  }
  return { lines, newState: next };
}

/** `Stop-Process -WhatIf`: one line for each process it would stop. */
export function whatStops(selector: ProcessSelector, state: TerminalState): OutputLine[] {
  return [...selector.ids, ...selector.names.map((n) => `name:${n}`)].flatMap((target) => {
    const found = windowsProcesses(state).filter((p) => (target.startsWith('name:') ? nameMatches(p.name, target.slice(5)) : String(p.pid) === target));
    if (!found.length) return stopProcess(target, state, 'stop-process').lines;
    return found.map((p): OutputLine => ({ text: `What if: Performing the operation "Stop-Process" on target "${p.name} (${p.pid})".`, type: 'output' }));
  });
}

/** One target: a PID, or `name:<name>`. */
export function stopProcess(target: string, state: TerminalState, tool: 'stop-process' | 'taskkill'): Signalled {
  const byPid = !target.startsWith('name:');
  const shown = byPid ? target : target.slice(5);
  const matches = windowsProcesses(state).filter((p) => (byPid ? String(p.pid) === shown : nameMatches(p.name, shown)));
  if (!matches.length) {
    // A wildcard that matches nothing is not an error in PowerShell.
    if (tool === 'stop-process' && !byPid && shown.includes('*')) return { lines: [], newState: state };
    if (tool === 'stop-process' && byPid && !/^-?\d+$/.test(shown)) return { lines: [notANumber('Stop-Process', shown)], newState: state };
    const text = tool === 'taskkill'
      ? `ERROR: The process "${shown}" not found.`
      : byPid
        ? `Stop-Process: Cannot find a process with the process identifier ${shown}.`
        : `Stop-Process: Cannot find a process with the name "${shown}". Verify the process name and call the cmdlet again.`;
    return { lines: [{ text, type: 'error' }], newState: state };
  }
  const lines: OutputLine[] = [];
  const gone: number[] = [];
  for (const proc of matches) {
    if (proc.session) {
      lines.push({ text: '(simulation : arrêter ce processus fermerait le terminal dans lequel vous tapez, il est conservé ici)', type: 'info' });
    } else if (proc.service) {
      lines.push({ text: tool === 'taskkill' ? `ERROR: The process with PID ${proc.pid} could not be terminated. Reason: Access is denied.` : `Stop-Process: Cannot stop process "${proc.name} (${proc.pid})" because of the following error: Access is denied.`, type: 'error' });
    } else {
      gone.push(proc.pid);
      if (tool === 'taskkill') lines.push({ text: `SUCCESS: The process${byPid ? '' : ` "${proc.name}.exe"`} with PID ${proc.pid} has been terminated.`, type: 'success' });
    }
  }
  return { lines, newState: without(state, gone) };
}

/** Rows of `tasklist` for the learner's session. */
export function tasklistRows(state: TerminalState): Array<{ image: string; pid: string; kb?: number }> {
  return windowsProcesses(state).map((p) => ({ image: `${p.name}.exe`, pid: String(p.pid), kb: processesOf(state).filter((s) => s.pid === p.pid && s.load).map((s) => residentKb(state, s))[0] }));
}
