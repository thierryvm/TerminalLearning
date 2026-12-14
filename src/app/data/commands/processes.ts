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
import type { OutputLine, TerminalState } from './types';

export interface SimProcess {
  pid: number;
  /** Command name, as `ps` shows it (`node`). */
  name: string;
  /** Owner: only root may signal a process of another user. */
  owner: 'root' | 'user';
  /** The shell the learner types in: it ignores SIGTERM and cannot be removed. */
  shell?: boolean;
}

/** PID of the `node` process every lesson of the module talks about. */
export const NODE_PID = 2048;

const DEFAULT_PROCESSES: SimProcess[] = [
  { pid: 1, name: 'init', owner: 'root' },
  { pid: 1234, name: 'bash', owner: 'user', shell: true },
  { pid: NODE_PID, name: 'node', owner: 'user' },
];

export const processesOf = (state: TerminalState): SimProcess[] => state.processes ?? DEFAULT_PROCESSES;

/** A process with this name is running. */
export const processRunning = (state: TerminalState, name: string): boolean =>
  processesOf(state).some((p) => p.name === name);

const without = (state: TerminalState, pids: number[]): TerminalState =>
  pids.length ? { ...state, processes: processesOf(state).filter((p) => !pids.includes(p.pid)) } : state;

/** Signals that end a process. The others (`-0`, `-STOP`, `-CONT`, `-HUP`…) leave it in the table. */
const ENDING_SIGNALS = new Set(['', '15', 'term', 'sigterm', '9', 'kill', 'sigkill', '2', 'int', 'sigint', '3', 'quit', 'sigquit']);
const KNOWN_SIGNALS = new Set([...ENDING_SIGNALS, '0', '1', 'hup', 'sighup', '18', 'cont', 'sigcont', '19', 'stop', 'sigstop', '20', 'tstp', 'sigtstp', '10', 'usr1', 'sigusr1', '12', 'usr2', 'sigusr2']);

interface Signalled {
  lines: OutputLine[];
  newState: TerminalState;
}

/** Splits `kill` arguments into the signal (lower case, without dash) and the targets. */
function parseSignal(args: string[]): { signal: string; targets: string[]; invalid?: string } {
  let signal = '';
  const targets: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if ((a === '-s' || a === '-n') && i + 1 < args.length) signal = args[++i].toLowerCase();
    else if (/^-[A-Za-z0-9]+$/.test(a) && !targets.length) signal = a.slice(1).toLowerCase();
    else if (a !== '--') targets.push(a);
  }
  return KNOWN_SIGNALS.has(signal) ? { signal, targets } : { signal, targets, invalid: signal };
}

/** `kill [-signal] pid…` */
export function cmdKill(args: string[], state: TerminalState, asRoot: boolean): Signalled {
  if (args[0] === '-l' || args[0] === '-L') {
    return {
      lines: [{ text: ' 1) SIGHUP\t 2) SIGINT\t 3) SIGQUIT\t 9) SIGKILL\t15) SIGTERM\t18) SIGCONT\t19) SIGSTOP', type: 'output' }],
      newState: state,
    };
  }
  const { signal, targets, invalid } = parseSignal(args);
  if (invalid !== undefined) return { lines: [{ text: `bash: kill: ${invalid}: invalid signal specification`, type: 'error' }], newState: state };
  if (!targets.length) {
    return { lines: [{ text: 'kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]', type: 'error' }], newState: state };
  }
  const lines: OutputLine[] = [];
  const gone: number[] = [];
  for (const target of targets) {
    if (/^%\d*$/.test(target)) {
      // Background jobs are not simulated: no job ever exists, as in a fresh shell.
      lines.push({ text: `bash: kill: ${target}: no such job`, type: 'error' });
      continue;
    }
    if (!/^\d+$/.test(target)) {
      lines.push({ text: `bash: kill: ${target}: arguments must be process or job IDs`, type: 'error' });
      continue;
    }
    const proc = processesOf(state).find((p) => p.pid === Number(target));
    if (!proc) {
      lines.push({ text: `bash: kill: (${target}) - No such process`, type: 'error' });
    } else if (proc.owner === 'root' && !asRoot) {
      lines.push({ text: `bash: kill: (${target}) - Operation not permitted`, type: 'error' });
    } else if (!ENDING_SIGNALS.has(signal)) {
      // Signal delivered, the process lives on: nothing to print, nothing to remove.
    } else if (proc.pid === 1) {
      lines.push({ text: '(simulation : init, le premier processus du système, ignore ce signal)', type: 'info' });
    } else if (proc.shell) {
      // An interactive bash ignores SIGTERM; SIGKILL would close the terminal the learner is typing in.
      if (signal === '9' || signal === 'kill' || signal === 'sigkill') {
        lines.push({ text: '(simulation : ce signal fermerait le terminal dans lequel vous tapez, il est ignoré ici)', type: 'info' });
      }
    } else {
      gone.push(proc.pid);
    }
  }
  return { lines, newState: without(state, gone) };
}

/** `killall [-signal] name…` */
export function cmdKillall(args: string[], state: TerminalState, asRoot: boolean): Signalled {
  const { signal, targets, invalid } = parseSignal(args);
  if (invalid !== undefined) return { lines: [{ text: `${invalid}: unknown signal; killall -l lists signals.`, type: 'error' }], newState: state };
  if (!targets.length) return { lines: [{ text: 'Usage: killall [OPTION]... [--] NAME...', type: 'error' }], newState: state };
  const lines: OutputLine[] = [];
  const gone: number[] = [];
  for (const name of targets) {
    const matches = processesOf(state).filter((p) => p.name === name);
    if (!matches.length) {
      lines.push({ text: `${name}: no process found`, type: 'error' });
      continue;
    }
    for (const proc of matches) {
      if (proc.owner === 'root' && !asRoot) lines.push({ text: `${name}(${proc.pid}): Operation not permitted`, type: 'error' });
      else if (ENDING_SIGNALS.has(signal) && !proc.shell && proc.pid !== 1) gone.push(proc.pid);
    }
  }
  return { lines, newState: without(state, gone) };
}

/** What `ps` and `ps aux` show for the processes every terminal starts with. */
const PS_DETAILS: Record<number, { time: string; aux: string }> = {
  1: { time: '00:00:01', aux: ' 0.0  0.1  22544  1024 ?        Ss   10:00   0:01 /sbin/init' },
  1234: { time: '00:00:00', aux: ' 0.0  0.2  15000  2048 pts/0    Ss   10:01   0:00 bash' },
  [NODE_PID]: { time: '00:00:02', aux: ' 0.1  1.2 450000 12288 pts/0    Sl   10:02   0:02 node' },
};

/** Rows of `ps` (the listing command itself is the last row, as in a real shell). */
export function psRows(state: TerminalState, long: boolean, command: string): string[] {
  const procs = processesOf(state);
  if (long) {
    const row = (user: string, pid: number, rest: string) => `${user.padEnd(8)} ${String(pid).padStart(5)} ${rest}`;
    return [
      'USER       PID %CPU %MEM    VSZ   RSS TTY      STAT START   TIME COMMAND',
      ...procs.map((p) => row(p.owner === 'root' ? 'root' : state.user, p.pid, PS_DETAILS[p.pid]?.aux ?? ` 0.0  0.1  15000  2048 pts/0    S    10:03   0:00 ${p.name}`)),
      row(state.user, 5678, ` 0.0  0.1   8000  1024 pts/0    R+   10:05   0:00 ${command}`),
    ];
  }
  const row = (pid: number, tty: string, time: string, cmd: string) => `${String(pid).padStart(5)} ${tty.padEnd(8)} ${time} ${cmd}`;
  return [
    '  PID TTY          TIME CMD',
    ...procs.map((p) => row(p.pid, p.owner === 'root' ? '?' : 'pts/0', PS_DETAILS[p.pid]?.time ?? '00:00:00', p.name)),
    row(5678, 'pts/0', '00:00:00', 'ps'),
  ];
}

// ─── Windows ─────────────────────────────────────────────────────────────────

interface WinProcess { pid: number; name: string; session: boolean }

/** The same table seen from Windows: the terminal window, the learner's processes, and the PowerShell that lists them. */
function windowsProcesses(state: TerminalState): WinProcess[] {
  return [
    ...processesOf(state).filter((p) => p.owner !== 'root').map((p) => ({ pid: p.pid, name: p.shell ? 'WindowsTerminal' : p.name, session: Boolean(p.shell) })),
    { pid: 5678, name: 'pwsh', session: true },
  ];
}

const sameName = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase().replace(/\.exe$/, '');

/** The processes of `Get-Process`, optionally one name (`Get-Process node`, `-Name node`). */
export function getProcessRows(state: TerminalState, name?: string): OutputLine[] {
  const procs = windowsProcesses(state).filter((p) => !name || sameName(p.name, name));
  if (name && !procs.length) {
    return [{ text: `Get-Process: Cannot find a process with the name "${name}". Verify the process name and call the cmdlet again.`, type: 'error' }];
  }
  const figures = (p: WinProcess) => (p.name === 'WindowsTerminal' ? '    256      14   4560   8192   120    0.047' : p.name === 'pwsh' ? '     32       4   1024   2048    40    0.003' : '     64       8   2048   4096    80    0.016');
  return [
    { text: 'Handles  NPM(K)  PM(K)  WS(K) VM(M)   CPU(s)   Id ProcessName', type: 'output' },
    { text: '-------  ------  -----  ----- -----   ------   -- -----------', type: 'output' },
    ...procs.map((p) => ({ text: `${figures(p)} ${String(p.pid).padStart(4)} ${p.name}`, type: 'output' as const })),
  ];
}

/**
 * `Stop-Process -Id 2048`, `Stop-Process -Name node`, `taskkill /PID 2048`,
 * `taskkill /IM node.exe`. Stop-Process prints nothing on success; taskkill
 * prints its usual sentence.
 */
export function stopProcess(target: string, state: TerminalState, tool: 'stop-process' | 'taskkill'): Signalled {
  const byPid = /^\d+$/.test(target);
  const matches = windowsProcesses(state).filter((p) => (byPid ? p.pid === Number(target) : sameName(p.name, target)));
  if (!matches.length) {
    const text = tool === 'taskkill'
      ? `ERROR: The process "${target}" not found.`
      : byPid
        ? `Stop-Process: Cannot find a process with the process identifier ${target}.`
        : `Stop-Process: Cannot find a process with the name "${target}". Verify the process name and call the cmdlet again.`;
    return { lines: [{ text, type: 'error' }], newState: state };
  }
  const lines: OutputLine[] = [];
  const gone: number[] = [];
  for (const proc of matches) {
    if (proc.session) {
      lines.push({ text: '(simulation : arrêter ce processus fermerait le terminal dans lequel vous tapez, il est conservé ici)', type: 'info' });
    } else {
      gone.push(proc.pid);
      if (tool === 'taskkill') lines.push({ text: `SUCCESS: The process with PID ${proc.pid} has been terminated.`, type: 'success' });
    }
  }
  return { lines, newState: without(state, gone) };
}

/** Rows of `tasklist` for the learner's session. */
export function tasklistRows(state: TerminalState): Array<{ image: string; pid: string }> {
  return windowsProcesses(state).map((p) => ({ image: `${p.name}.exe`, pid: String(p.pid) }));
}
