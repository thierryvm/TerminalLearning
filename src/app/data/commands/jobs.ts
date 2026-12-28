/**
 * Background tasks of bash and zsh: `command &`, `jobs`, `fg`, `bg`, `wait`.
 * The words of each shell come from bash 5.2 and zsh 5.9, captured on 28 December 2026.
 *
 * The simulator has no clock (the server plays the same lines again): each line
 * typed is worth LINE_SECONDS, and `sleep` adds its own. A task is a process of
 * the machine like the others (`commands/processes.ts`), so `ps` lists it and
 * `kill` ends it; this table only adds its number and what is left to run.
 * PowerShell's own jobs are in `psJobs.ts`, on the same clock.
 */
import { processesOf, type SimProcess } from './processes';
import type { PsJob } from './psJobs';
import type { OutputLine, TerminalEnv, TerminalState } from './types';

export interface SimJob {
  /** `%1`; 0 for a command in the foreground that was never a task. */
  id: number;
  pid: number;
  command: string;
  /** When its pause is over, on the clock of the table. */
  ends: number;
  /** What it still has to run after the pause. */
  rest?: string;
  /** The folder it was started in. */
  cwd: string[];
  /** The status it will end with. */
  exit?: number;
  /** Its exit status, once over by itself. */
  status?: number;
  /** The signal that ended it. */
  signal?: number;
  /** It ended during the line itself: bash only says so after the next one. */
  late?: boolean;
}

export interface JobTable {
  clock: number;
  list: SimJob[];
  /** The last process number given. */
  lastPid?: number;
  /** `$!`: the process of the last task sent to the background. */
  bang?: number;
  /** The command that holds the terminal, until Ctrl+C or Ctrl+Z. */
  foreground?: SimJob;
  /** PowerShell's jobs, and how many numbers it gave. */
  ps?: PsJob[];
  psGiven?: number;
}

/** What a typed line, or Enter alone, is worth. */
export const LINE_SECONDS = 5;
/** Past this, a pause in the foreground holds the terminal; below, it is over at once. */
export const SHORT_PAUSE = 20;
export const MAX_JOBS = 20;
/** Longer than any lesson, and still a number: past 300 digits a duration would be Infinity, and the clock would never catch up. */
export const LONGEST_PAUSE = 1e9;
const FIRST_PID = 4101;
const NO_JOBS: JobTable = { clock: 0, list: [] };

export const jobsOf = (state: TerminalState): JobTable => state.jobs ?? NO_JOBS;
export const withJobs = (state: TerminalState, change: Partial<JobTable>): TerminalState => ({ ...state, jobs: { ...jobsOf(state), ...change } });
/** Whether Enter alone has something to move on: a task that runs, or news to give. */
export const hasJobs = (state: TerminalState): boolean => state.jobs?.foreground !== undefined || jobsOf(state).list.length > 0 || Boolean(state.jobs?.ps?.some((j) => j.state === 'Running'));
export const foregroundOf = (state: TerminalState): SimJob | undefined => state.jobs?.foreground;

const UNITS: Record<string, number> = { '': 1, s: 1, m: 60, h: 3600, d: 86400 };

/** Seconds of `sleep 1m 30`; undefined when a word is not a duration. */
export function sleepSeconds(args: string[]): number | undefined {
  if (!args.length) return undefined;
  if (/^inf(?:inity)?$/i.test(args[0]) && args.length === 1) return LONGEST_PAUSE;
  let total = 0;
  for (const arg of args) {
    const m = /^(\d+(?:\.\d+)?|\.\d+)([smhd]?)$/.exec(arg);
    if (!m) return undefined;
    total += Number(m[1]) * UNITS[m[2]];
  }
  return Math.min(total, LONGEST_PAUSE);
}

/** The seconds of a command that is a `sleep` and nothing else. */
export function pauseOf(text: string): number | undefined {
  const words = text.trim().split(/\s+/);
  return words[0] === 'sleep' ? sleepSeconds(words.slice(1)) : undefined;
}

/** The mistakes of `sleep`; null when its words are right. */
export function sleepMistake(args: string[], env: TerminalEnv): OutputLine[] | null {
  if (sleepSeconds(args) !== undefined) return null;
  const error = (text: string): OutputLine => ({ text, type: 'error' });
  if (env === 'macos') return [error('usage: sleep number[unit] [...]')];
  const wrong = args.find((a) => sleepSeconds([a]) === undefined);
  return [error(wrong === undefined ? 'sleep: missing operand' : `sleep: invalid time interval ‘${wrong}’`), error("Try 'sleep --help' for more information.")];
}

/** Time goes by: a suspended task does not move on. */
export function passTime(state: TerminalState, seconds: number): TerminalState {
  if (!state.jobs || seconds <= 0) return state;
  const table = state.jobs;
  return withJobs(state, { clock: table.clock + seconds, list: table.list.map((j) => (processOf(state, j)?.stopped ? { ...j, ends: j.ends + seconds } : j)) });
}

export const processOf = (state: TerminalState, job: SimJob): SimProcess | undefined => processesOf(state).find((p) => p.pid === job.pid);
export const isOver = (job: SimJob): boolean => job.status !== undefined || job.signal !== undefined;
export const isStopped = (state: TerminalState, job: SimJob): boolean => !isOver(job) && Boolean(processOf(state, job)?.stopped);
export const isRunning = (state: TerminalState, job: SimJob): boolean => !isOver(job) && !processOf(state, job)?.stopped;

/** The next free process number, and the state that remembers it. */
function nextPid(state: TerminalState): number {
  const used = new Set(processesOf(state).map((p) => p.pid));
  let pid = Math.max(FIRST_PID - 7, jobsOf(state).lastPid ?? 0) + 7;
  while (used.has(pid)) pid++;
  return pid;
}

/** bash counts on from the highest number, zsh takes the first free one. */
function nextId(list: SimJob[], env: TerminalEnv): number {
  if (env !== 'macos') return Math.max(0, ...list.map((j) => j.id)) + 1;
  let id = 1;
  while (list.some((j) => j.id === id)) id++;
  return id;
}

/** What `ps` calls it: `sleep`, `sauvegarde.sh`, or the shell for several commands in a row. */
const programName = (command: string, env: TerminalEnv): string =>
  /[;&|]/.test(command.replace(/"[^"]*"|'[^']*'|[12&]?>+&?\S*/g, '')) ? (env === 'macos' ? 'zsh' : 'bash') : (command.trim().split(/\s+/)[0].split('/').pop() || 'bash');

/** A new process for `command`, not yet in the table. */
export function newJob(state: TerminalState, command: string, env: TerminalEnv): { state: TerminalState; job: SimJob } {
  const job: SimJob = { id: nextId(jobsOf(state).list, env), pid: nextPid(state), command, ends: jobsOf(state).clock, cwd: state.cwd };
  const process: SimProcess = { pid: job.pid, name: programName(command, env), command, owner: 'user' };
  return { state: { ...withJobs(state, { lastPid: job.pid }), processes: [...processesOf(state), process] }, job };
}

/** Ends the process of a task that finished by itself. */
export function endProcess(state: TerminalState, pid: number): TerminalState {
  return { ...state, processes: processesOf(state).filter((p) => p.pid !== pid) };
}

export const setStopped = (state: TerminalState, pid: number, stopped: boolean): TerminalState =>
  ({ ...state, processes: processesOf(state).map((p) => (p.pid === pid ? { ...p, stopped } : p)) });

export const changeJob = (state: TerminalState, pid: number, change: Partial<SimJob>): TerminalState =>
  withJobs(state, { list: jobsOf(state).list.map((j) => (j.pid === pid ? { ...j, ...change } : j)) });

/** The task `fg` takes without a number (+), then the next one (-): a suspended one first, then the newest. */
function marked(state: TerminalState): SimJob[] {
  const list = [...jobsOf(state).list].sort((a, b) => b.pid - a.pid);
  return [...list.filter((j) => isStopped(state, j)), ...list.filter((j) => !isStopped(state, j))].slice(0, 2);
}

function markOf(state: TerminalState, job: SimJob): string {
  const at = marked(state).findIndex((j) => j.pid === job.pid);
  return at === 0 ? '+' : at === 1 ? '-' : ' ';
}

const SIGNAL_WORDS: Record<number, string> = { 1: 'Hangup', 2: 'Interrupt', 3: 'Quit', 9: 'Killed', 15: 'Terminated' };

/** One line about a task, in the words of the shell. */
export function jobLine(state: TerminalState, job: SimJob, env: TerminalEnv, options: { pid?: boolean; word?: string } = {}): OutputLine {
  const running = isRunning(state, job);
  const signal = SIGNAL_WORDS[job.signal ?? 0] ?? `Signal ${job.signal}`;
  const word = options.word ?? (running ? 'Running' : isStopped(state, job) ? (env === 'macos' ? 'suspended' : 'Stopped') : job.signal !== undefined ? signal : job.status ? `Exit ${job.status}` : 'Done');
  const pid = options.pid ? `${job.pid} ` : '';
  const text = env === 'macos'
    ? `[${job.id}]  ${markOf(state, job)} ${pid}${word.toLowerCase().padEnd(9)}  ${job.command}`
    : `[${job.id}]${markOf(state, job)}  ${pid}${word.padEnd(24)}${job.command}${running ? ' &' : ''}`;
  return { text, type: 'output', stderr: true };
}

/** `%1`, `%+`, `%sleep`, `%?texte`; undefined when no task answers to it. */
export function findJob(state: TerminalState, spec: string): SimJob | undefined {
  const { list } = jobsOf(state);
  const name = spec.replace(/^%/, '');
  if (/^\d+$/.test(name)) return list.find((j) => j.id === Number(name));
  if (name === '' || name === '%' || name === '+') return marked(state)[0];
  if (name === '-') return marked(state)[1] ?? marked(state)[0];
  return list.find((j) => (name[0] === '?' ? j.command.includes(name.slice(1)) : j.command.startsWith(name)));
}

/** Tasks whose process went away inside a pipe (`pgrep sleep | xargs kill`): they were ended too. */
export function reapJobs(state: TerminalState): TerminalState {
  const { list } = jobsOf(state);
  const lost = (j: SimJob) => !isOver(j) && !processOf(state, j);
  return list.some(lost) ? withJobs(state, { list: list.map((j) => (lost(j) ? { ...j, signal: 15, late: true } : j)) }) : state;
}

/** The news at the end of a line, and the table without the tasks that are over. */
export function tellJobs(state: TerminalState, env: TerminalEnv): { state: TerminalState; lines: OutputLine[] } {
  const { list } = jobsOf(state);
  const told = list.filter((j) => isOver(j) && (env === 'macos' || !j.late));
  if (!told.length && !list.some((j) => j.late)) return { state, lines: [] };
  const lines = told.map((j) => jobLine(state, j, env));
  return { state: withJobs(state, { list: list.filter((j) => !told.includes(j)).map(({ late: _late, ...j }) => j) }), lines };
}

interface Answer { lines: OutputLine[]; newState: TerminalState; status?: number }

/** `jobs [-l] [-p] [-r] [-s] [%n]` */
export function cmdJobs(state: TerminalState, args: string[], env: TerminalEnv): Answer {
  const flags = args.filter((a) => /^-./.test(a)).join('').replace(/-/g, '');
  const unknown = /[^lprsn]/.exec(flags)?.[0];
  if (unknown) {
    return { lines: (env === 'macos' ? [`jobs: bad option: -${unknown}`] : [`bash: jobs: -${unknown}: invalid option`, 'jobs: usage: jobs [-lnprs] [jobspec ...] or jobs -x command [args]']).map((text) => ({ text, type: 'error' as const })), newState: state, status: env === 'macos' ? 1 : 2 };
  }
  const errors: OutputLine[] = [];
  const asked = args.filter((a) => !/^-./.test(a));
  let list = asked.length ? asked.flatMap((spec) => {
    const job = findJob(state, spec);
    if (!job) errors.push(noSuchJob('jobs', spec, env));
    return job ? [job] : [];
  }) : [...jobsOf(state).list].sort((a, b) => a.id - b.id);
  if (flags.includes('r')) list = list.filter((j) => isRunning(state, j));
  if (flags.includes('s')) list = list.filter((j) => isStopped(state, j));
  const lines = list.map((j): OutputLine => (flags.includes('p') && env !== 'macos' ? { text: String(j.pid), type: 'output' } : { text: jobLine(state, j, env, { pid: /[lp]/.test(flags) }).text, type: 'output' }));
  // Said here, not a second time under the line.
  const seen = new Set(list.filter(isOver).map((j) => j.pid));
  return { lines: [...errors, ...lines], newState: seen.size ? withJobs(state, { list: jobsOf(state).list.filter((j) => !seen.has(j.pid)) }) : state, status: errors.length ? 1 : 0 };
}

export function noSuchJob(cmd: string, spec: string | undefined, env: TerminalEnv): OutputLine {
  const text = env !== 'macos' ? `bash: ${cmd}: ${spec ?? 'current'}: no such job`
    : spec === undefined ? `${cmd}: no current job`
    : /^%?[\d+%-]*$/.test(spec) ? `${cmd}: ${spec}: no such job` : `${cmd}: job not found: ${spec.replace(/^%/, '')}`;
  return { text, type: 'error' };
}

/** `bg [%n]`: a suspended task moves on, without the terminal. */
export function cmdBg(state: TerminalState, args: string[], env: TerminalEnv): Answer {
  const job = findJob(state, args[0] ?? '%+');
  if (!job || isOver(job)) return { lines: [noSuchJob('bg', args[0], env)], newState: state, status: 1 };
  if (!isStopped(state, job)) return { lines: [{ text: env === 'macos' ? 'bg: job already in background' : `bash: bg: job ${job.id} already in background`, type: 'error' }], newState: state, status: env === 'macos' ? 1 : 0 };
  const newState = setStopped(state, job.pid, false);
  const text = env === 'macos' ? jobLine(newState, job, env, { word: 'continued' }).text : `[${job.id}]${markOf(state, job)} ${job.command} &`;
  return { lines: [{ text, type: 'output' }], newState, status: 0 };
}

/** Takes a task into the foreground: what `fg` writes, and the task it took. */
export function takeJob(state: TerminalState, args: string[], env: TerminalEnv): Answer & { job?: SimJob } {
  const job = findJob(state, args[0] ?? '%+');
  if (!job || isOver(job)) return { lines: [noSuchJob('fg', args[0], env)], newState: state, status: 1 };
  const text = env === 'macos' ? jobLine(state, job, env, { word: isStopped(state, job) ? 'continued' : 'running' }).text : job.command;
  const resumed = setStopped(state, job.pid, false);
  return { lines: [{ text, type: 'output' }], newState: withJobs(resumed, { list: jobsOf(resumed).list.filter((j) => j.pid !== job.pid) }), job, status: 0 };
}

const HELD: Record<TerminalEnv, (command: string) => string> = {
  linux: (c) => `(Le terminal est occupé par « ${c} ». Ctrl+C l'arrête, Ctrl+Z la suspend.)`,
  macos: (c) => `(Le terminal est occupé par « ${c} ». Ctrl+C l'arrête, Ctrl+Z la suspend.)`,
  windows: (c) => `(Le terminal est occupé par « ${c} ». Ctrl+C l'arrête.)`,
};
export const heldNote = (job: SimJob, env: TerminalEnv): OutputLine => ({ text: HELD[env](job.command), type: 'info' });

/** The keys the page sends as a line while a command holds the terminal. */
export const CTRL_C = '^C';
export const CTRL_Z = '^Z';

export const isHeldKey = (typed: string, env: TerminalEnv): boolean => typed === CTRL_C || (typed === CTRL_Z && env !== 'windows');

/**
 * Ctrl+C or Ctrl+Z while a command holds the terminal. What followed it on its line is given up;
 * a task taken by `fg` keeps its own, it is one command. (bash still runs what follows a `;` on Ctrl+Z: not played.)
 */
export function pressWhileHeld(state: TerminalState, job: SimJob, typed: string, env: TerminalEnv): Answer {
  const table: JobTable = { ...jobsOf(state), foreground: undefined };
  const free: TerminalState = { ...state, jobs: table };
  if (typed === CTRL_C) return { lines: [{ text: CTRL_C, type: 'output' }], newState: { ...endProcess(free, job.pid), lastStatus: 130 }, status: 130 };
  const kept: SimJob = { ...job, id: job.id || nextId(table.list, env), rest: job.id ? job.rest : undefined };
  const newState = { ...setStopped(withJobs(free, { list: [...table.list, kept] }), job.pid, true), lastStatus: 148 };
  const text = env === 'macos' ? `zsh: suspended  ${job.command}` : jobLine(newState, kept, env).text;
  return { lines: [{ text: CTRL_Z, type: 'output' }, { text, type: 'output' }], newState, status: 148 };
}
