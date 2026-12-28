/**
 * PowerShell's jobs: `Start-Job { … }`, `command &`, `Get-Job`, `Receive-Job`,
 * `Wait-Job`, `Stop-Job`, `Remove-Job`. Tables and errors read on PowerShell 7.7
 * (28 December 2026). They follow the clock of `jobs.ts`.
 */
import { jobsOf, LONGEST_PAUSE, MAX_JOBS, withJobs } from './jobs';
import { psCmdlet } from './psAliases';
import { psSplit } from './psSyntax';
import type { PsRecord } from './psValue';
import type { OutputLine, TerminalState } from './types';

export interface PsJob {
  id: number;
  name: string;
  /** The block as typed, its spaces included: the table shows it that way. */
  command: string;
  state: 'Running' | 'Completed' | 'Stopped';
  /** When its pause is over, on the clock of the table. */
  ends: number;
  rest?: string;
  cwd: string[];
  /** What it wrote and nobody has read yet. */
  out: OutputLine[];
}

export const JOB_HEAD = [
  'Id     Name            PSJobTypeName   State         HasMoreData     Location             Command',
  '--     ----            -------------   -----         -----------     --------             -------',
];
const COMMAND_WIDTH = 25;
const JOB_CMDLETS = new Set(['get-job', 'receive-job', 'wait-job', 'stop-job', 'remove-job']);

export const psJobs = (state: TerminalState): PsJob[] => jobsOf(state).ps ?? [];
const hasMore = (job: PsJob): boolean => job.state === 'Running' || job.out.length > 0;

export function jobRow(job: PsJob): string {
  const cells: [string, number][] = [[String(job.id), 7], [job.name, 16], ['BackgroundJob', 16], [job.state, 14], [hasMore(job) ? 'True' : 'False', 16], ['localhost', 21]];
  const command = job.command.length > COMMAND_WIDTH ? `${job.command.slice(0, COMMAND_WIDTH - 1)}…` : job.command;
  return cells.map(([text, width]) => (text.length >= width ? `${text.slice(0, width - 2)}… ` : text.padEnd(width))).join('') + command;
}

const table = (jobs: PsJob[]): OutputLine[] => (jobs.length ? ['', ...JOB_HEAD, ...jobs.map(jobRow), ''].map((text) => ({ text, type: 'output' as const })) : []);

export const jobRecord = (job: PsJob): PsRecord => ({
  row: [['Id', job.id], ['Name', job.name], ['PSJobTypeName', 'BackgroundJob'], ['State', job.state], ['HasMoreData', hasMore(job)], ['Location', 'localhost'], ['Command', job.command]],
  look: { head: ['', ...JOB_HEAD], line: jobRow(job), text: 'System.Management.Automation.PSRemotingJob' },
});

/** The objects behind the rows `Get-Job` shows. */
export const jobRecords = (state: TerminalState, shown: string[]): PsRecord[] => psJobs(state).filter((j) => shown.includes(jobRow(j))).map(jobRecord);

/** What the engine lends: running a block until its pause, and moving the clock on. */
export interface PsJobHost {
  /** Runs `text` until a `Start-Sleep`: what it wrote, what is left, and for how long it waits. */
  run: (state: TerminalState, text: string) => { state: TerminalState; lines: OutputLine[]; seconds: number; rest?: string };
  /** Lets the time go by until `clock`. */
  until: (state: TerminalState, clock: number) => TerminalState;
}

interface Answer { lines: OutputLine[]; newState: TerminalState; status: number; jobs?: PsJob[] }

const failed = (cmdlet: string, text: string, state: TerminalState): Answer => ({ lines: [{ text: `${cmdlet}: ${text}`, type: 'error' }], newState: state, status: 1 });
const PROPER: Record<string, string> = { 'get-job': 'Get-Job', 'receive-job': 'Receive-Job', 'wait-job': 'Wait-Job', 'stop-job': 'Stop-Job', 'remove-job': 'Remove-Job' };
export const setPsJobs = (state: TerminalState, ps: PsJob[]): TerminalState => withJobs(state, { ps });

/** The jobs named on the line: `3`, `1,3`, `-Name copie`, `-State Running`; or an error. */
function chosen(state: TerminalState, cmdlet: string, words: string[]): { jobs: PsJob[]; flags: string[]; named: boolean } | Answer {
  const all = psJobs(state);
  const flags: string[] = [];
  let jobs: PsJob[] = [];
  let named = false;
  for (let i = 0; i < words.length; i++) {
    const option = /^-(\w+)$/.exec(words[i])?.[1].toLowerCase();
    if (option && !/^(?:id|name|state|job)$/.test(option)) {
      const known = ['keep', 'wait', 'autoremovejob', 'force', 'any', 'timeout', 'includechildjob', 'newest'].find((f) => f.startsWith(option));
      if (!known) return failed(cmdlet, `A parameter cannot be found that matches parameter name '${words[i].slice(1)}'.`, state);
      flags.push(known);
      if (known === 'timeout' || known === 'newest') i++;
      continue;
    }
    const value = (option ? words[++i] : words[i])?.replace(/^["']|["']$/g, '');
    if (value === undefined) return failed(cmdlet, `Missing an argument for parameter '${option}'. Specify a parameter of type 'System.Object' and try again.`, state);
    named = true;
    if (option === 'state') { jobs.push(...all.filter((j) => j.state.toLowerCase() === value.toLowerCase())); continue; }
    for (const one of value.split(',').map((v) => v.trim()).filter(Boolean)) {
      const byId = /^\d+$/.test(one) && option !== 'name';
      const found = all.filter((j) => (byId ? j.id === Number(one) : one.endsWith('*') ? j.name.toLowerCase().startsWith(one.slice(0, -1).toLowerCase()) : j.name.toLowerCase() === one.toLowerCase()));
      if (!found.length && !one.endsWith('*')) {
        return failed(cmdlet, byId ? `The command cannot find a job with the job ID ${one}. Verify the value of the Id parameter and then try the command again.`
          : `The command cannot find the job because the job name ${one} was not found. Verify the value of the Name parameter, and then try the command again.`, state);
      }
      jobs.push(...found);
    }
  }
  if (!named && cmdlet === 'Get-Job') jobs = all;
  return { jobs, flags, named };
}

function act(state: TerminalState, name: string, jobs: PsJob[], flags: string[], host: PsJobHost): Answer {
  const ids = new Set(jobs.map((j) => j.id));
  const change = (s: TerminalState, to: (j: PsJob) => PsJob | null) => setPsJobs(s, psJobs(s).flatMap((j) => (ids.has(j.id) ? to(j) ?? [] : [j])));
  const wait = (s: TerminalState): TerminalState => {
    let now = s;
    // Each pass ends one pause; a block has a few of them at most, the line is short.
    for (let turn = 0; turn < 100; turn++) {
      const running = psJobs(now).filter((j) => ids.has(j.id) && j.state === 'Running');
      if (!running.length) break;
      now = host.until(now, Math.max(...running.map((j) => j.ends)));
    }
    return now;
  };
  const same = (s: TerminalState) => psJobs(s).filter((j) => ids.has(j.id));
  switch (name) {
    case 'get-job': return { lines: table(jobs), newState: state, status: 0, jobs };
    case 'wait-job': {
      const done = wait(state);
      return { lines: table(same(done)), newState: done, status: 0, jobs: same(done) };
    }
    case 'receive-job': {
      const now = flags.includes('wait') ? wait(state) : state;
      const lines = same(now).flatMap((j) => j.out);
      const gone = flags.includes('autoremovejob');
      return { lines, newState: change(now, (j) => (gone && j.state !== 'Running' ? null : flags.includes('keep') ? j : { ...j, out: [] })), status: lines.some((l) => l.type === 'error') ? 1 : 0 };
    }
    case 'stop-job': return { lines: [], newState: change(state, (j) => (j.state === 'Running' ? { ...j, state: 'Stopped', rest: undefined } : j)), status: 0 };
    default: {
      const busy = flags.includes('force') ? [] : jobs.filter((j) => j.state === 'Running');
      const errors = busy.map((j): OutputLine => ({ text: `Remove-Job: The command cannot remove the job with the job ID ${j.id} because the job is not finished. To remove the job, first stop the job, or use the Force parameter. (Parameter 'SessionId')`, type: 'error' }));
      return { lines: errors, newState: change(state, (j) => (busy.includes(j) ? j : null)), status: errors.length ? 1 : 0 };
    }
  }
}

/** `Start-Job [-Name n] { … }`: the name and the block; null when it cannot be read that way. */
function readStart(words: string[]): { name?: string; block?: string } | null {
  const out: { name?: string; block?: string } = {};
  for (let i = 0; i < words.length; i++) {
    if (/^-n(?:ame?)?$/i.test(words[i])) out.name = words[++i]?.replace(/^["']|["']$/g, '');
    else if (/^-sc\w*$/i.test(words[i])) continue;
    else if (words[i].startsWith('{') && words[i].endsWith('}') && out.block === undefined) out.block = words[i].slice(1, -1);
    else return null;
  }
  return out;
}

const TOO_MANY: OutputLine = { text: `Ce terminal d'entraînement s'arrête à ${MAX_JOBS} tâches en arrière-plan. Arrêtez-en d'abord.`, type: 'info' };
export const tooManyJobs = (count: number): OutputLine | null => (count >= MAX_JOBS ? TOO_MANY : null);
const ONLY_BLOCK: OutputLine = { text: 'Ce terminal d\'entraînement connaît `Start-Job { … }`, avec `-Name` pour lui donner un nom.', type: 'info' };

function startJob(state: TerminalState, name: string | undefined, command: string, host: PsJobHost): Answer {
  const full = tooManyJobs(psJobs(state).length);
  if (full) return { lines: [full], newState: state, status: 1 };
  // PowerShell gives a number to the job and one to its child: 1, 3, 5…
  const id = (jobsOf(state).psGiven ?? 0) * 2 + 1;
  const ran = host.run(state, command.trim());
  const now = withJobs(ran.state, { psGiven: (jobsOf(state).psGiven ?? 0) + 1 });
  const job: PsJob = { id, name: name || `Job${id}`, command, state: 'Running', ends: jobsOf(now).clock + ran.seconds, cwd: state.cwd, out: ran.lines, ...(ran.rest && { rest: ran.rest }) };
  return { lines: table([job]), newState: setPsJobs(now, [...psJobs(now), job]), status: 0, jobs: [job] };
}

const isJobRecord = (value: unknown): value is PsRecord => typeof value === 'object' && value !== null && 'row' in value && (value as PsRecord).row.some(([n]) => n === 'PSJobTypeName');

/** `$tache` stands for the job it was given: `Stop-Job $tache` is `Stop-Job -Id 3`, `$tache.State` reads the job as it is now. */
function nameJobs(line: string, state: TerminalState): string {
  const held = Object.entries(state.psVars ?? {}).filter(([, v]) => isJobRecord(v));
  if (!held.length) return line;
  return line.replace(/'[^']*'|"[^"]*"|((?<=\s)-job\s+)?\$(\w+)(?!\s*=)(\.\w+)?/gi, (whole, _job: string | undefined, name: string | undefined, property: string | undefined, at: number) => {
    const found = held.find(([n]) => n === name?.toLowerCase());
    if (!found) return whole;
    const id = (found[1] as PsRecord).row[0][1];
    if (property) return `(Get-Job -Id ${id})${property}`;
    return /(?:^|[;=|{(])\s*$/.test(line.slice(0, at)) ? `Get-Job -Id ${id}` : `-Id ${id}`;
  });
}

const MENTIONS = /\b(?:(?:start|get|receive|wait|stop|remove)-job|(?:sa|g|rc|w|sp|r)jb)\b/i;

const BACKGROUND = /^(?!&)([\s\S]*[^&\s;>`])\s*&$/;
/** Whether a statement starts a job or names one of their cmdlets. */
export const mentionsJobs = (statement: string): boolean => BACKGROUND.test(statement.trim()) || MENTIONS.test(statement.replace(/'[^']*'|"[^"]*"/g, ''));

/** The seconds of a `Start-Sleep` alone. */
export function psPause(text: string): number | undefined {
  const m = /^(?:start-sleep|sleep)(?:\s+-(s\w*|m\w*))?\s+(\d+(?:\.\d+)?)$/i.exec(text.trim());
  return m ? Math.min(Number(m[2]), LONGEST_PAUSE) / (/^m/i.test(m[1] ?? '') ? 1000 : 1) : undefined;
}

/**
 * A statement about jobs, alone on its line. Null: not one, or one whose objects go
 * on to another cmdlet (`Get-Job | Where-Object …`), which the usual road runs.
 * `line` comes back with its variables read, for that road.
 */
export function runPsJobs(state: TerminalState, typed: string, host: PsJobHost): { answer: Answer | null; line: string } {
  // `Stop-Job (Get-Job)`: the same as sending the list through the pipe.
  const line = nameJobs(typed, state).replace(/^\s*([\w-]+)\s+\((\s*(?:get-job|gjb)\b[^()|;]*)\)((?:\s+-\w+)*)\s*$/i, (whole, name: string, list: string, flags: string) => (JOB_CMDLETS.has(psCmdlet(name)) ? `${list.trim()} | ${name}${flags}` : whole));
  if (!mentionsJobs(line)) return { answer: null, line };
  const background = BACKGROUND.exec(line)?.[1];
  const kept = /^\$(\w+)\s*=\s*([\s\S]+)$/.exec(background ?? line);
  const stages = psSplit((kept?.[2] ?? background ?? line).trim(), '|').map((s) => s.trim());
  let answer: Answer;
  if (background) answer = startJob(state, undefined, stages.join(' | '), host);
  else {
    const names = stages.map((s) => psCmdlet(s.split(/[\s{]/)[0]));
    if (names[0] !== 'start-job' && !JOB_CMDLETS.has(names[0])) return { answer: null, line };
    if (names.slice(1).some((n) => !JOB_CMDLETS.has(n) && n !== 'out-null')) {
      if (names[0] !== 'start-job') return { answer: null, line };
      return { answer: { lines: [ONLY_BLOCK], newState: state, status: 1 }, line };
    }
    answer = { lines: [], newState: state, status: 0 };
    for (const [i, name] of names.entries()) {
      const words = psSplit(stages[i].replace(/^([\w-]+)\{/, '$1 {'), ' ').map((w) => w.trim()).filter(Boolean).slice(1);
      if (name === 'out-null') { answer = { lines: [], newState: answer.newState, status: 0 }; continue; }
      if (name === 'start-job') {
        const read = i === 0 ? readStart(words) : null;
        if (!read) return { answer: { lines: [ONLY_BLOCK], newState: state, status: 1 }, line };
        if (read.block === undefined) return { answer: failed('Start-Job', 'Cannot process command because of one or more missing mandatory parameters: ScriptBlock.', state), line };
        answer = startJob(state, read.name, read.block, host);
        continue;
      }
      const pick = chosen(answer.newState, PROPER[name], words);
      if (!('flags' in pick)) return { answer: pick, line };
      const jobs = i ? answer.jobs ?? [] : pick.jobs;
      if (!i && !pick.named && name !== 'get-job') return { answer: failed(PROPER[name], `Cannot process command because of one or more missing mandatory parameters: ${name === 'receive-job' ? 'Job' : 'Id'}.`, state), line };
      answer = act(answer.newState, name, jobs, pick.flags, host);
    }
  }
  if (kept && answer.status === 0) {
    const value = answer.jobs ? answer.jobs.map(jobRecord) : answer.lines.map((l) => l.text);
    const one = value.length === 1 ? value[0] : value.length ? value : null;
    answer = { lines: [], newState: { ...answer.newState, psVars: { ...answer.newState.psVars, [kept[1].toLowerCase()]: one } }, status: 0 };
  }
  return { answer, line };
}
