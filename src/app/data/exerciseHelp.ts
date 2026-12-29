/**
 * Progressive help of a lesson exercise (request @thierry, 21/12/2026: copying
 * the command out of the instruction teaches nothing). The instruction says the
 * result to reach; the hint, a lead, can be opened at any time; the answer is
 * unlocked by failed tries, so nobody stays stuck.
 *
 * Looking around is not failing (request @thierry, 25/12/2026: `cd` and `ls`
 * brought a warning at almost every command). It never prints anything by
 * itself, but someone who only looks around for a long time is stuck too:
 * LOOKS_PER_TRY of them bring the help one try closer.
 *
 * The exams have their own, stricter help: exams/fondationsHelp.ts.
 */
import type { EnvId } from './curriculum';
import type { OutputLine, TerminalState } from './commands/types';
import { isOffline } from './commands/activity';
import { psCmdlet } from './commands/psAliases';
import { ELSEWHERE } from './elsewhere';
import { processCommand } from './terminalEngine';

export const HELP_AFTER = {
  /** Failed tries at a step before the terminal prints its hint. */
  hint: 2,
  /** Failed tries at a step before its answer can be opened. */
  answer: 3,
} as const;

const LOOKS_PER_TRY = 4;

/** What a command that did not pass the step was: `none` asks for help or tidies the screen. */
export type AttemptKind = 'none' | 'look' | 'try';

export interface Attempt {
  /** What ran, without its comment. */
  command: string;
  /** The command the theory teaches for this step, when there is one. */
  answer: string | undefined;
  env: EnvId;
  prevState: TerminalState;
  state: TerminalState;
  lines: OutputLine[];
  /** The exercise is a mission: searching the folders is the work asked. */
  mission?: boolean;
}

// `^C` and `^Z`: the keys pressed while a command holds the terminal (commands/jobs.ts).
const NOT_A_TRY = /^(?:\^C|\^Z|help|man|get-help|clear|cls|clear-host|history|get-history)(?:\s|$)/i;

/** Programs that show where one stands and what is there. */
const LOOKING = new Set([
  'cd', 'ls', 'dir', 'pwd', 'cat', 'less', 'more', 'head', 'tail', 'tree', 'file', 'stat', 'whoami', 'which',
  'set-location', 'get-childitem', 'get-location', 'get-content', 'get-command',
]);

/** Checking that the network is really cut: the error is the good news. */
const NETWORK_TESTS = new Set([
  'ping', 'curl', 'wget', 'dig', 'nslookup', 'host', 'traceroute', 'test-connection', 'invoke-webrequest', 'resolve-dnsname', 'get-nettcpconnection',
]);

/** What a command leaves behind without touching the machine. Time goes by in `jobs`; the tasks themselves are in `processes`. */
const NOT_THE_MACHINE = new Set<string>(['cwd', 'previousCwd', 'commandHistory', 'lastStatus', 'sudoAuthenticated', 'python', 'jobs']);

const withoutQuotes = (command: string): string => command.replace(/'[^']*'|"[^"]*"/g, 'x');

/** The programs of a line, one per part of a pipeline or a list, by their full name. */
function programs(command: string, env: EnvId): string[] {
  return withoutQuotes(command)
    .split(/&&|\|\||[|;\n]/)
    .map((part) => part.trim().replace(/^sudo\s+/, '').split(/\s+/)[0])
    .filter(Boolean)
    .map((name) => (env === 'windows' ? psCmdlet(name) : name));
}

/** Files, services, accounts, repositories: everything but where the learner stands. */
function sameMachine(a: TerminalState, b: TerminalState): boolean {
  const keys = new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof TerminalState>;
  return [...keys].every((key) => NOT_THE_MACHINE.has(key) || a[key] === b[key] || JSON.stringify(a[key]) === JSON.stringify(b[key]));
}

/** The answer writes something: reading the same thing on screen first is a good reflex, not a mistake. */
const answerWrites = (answer: string, env: EnvId, state: TerminalState): boolean =>
  withoutQuotes(answer).includes('>') || !sameMachine(state, processCommand(state, answer, env).newState);

export function attemptKind({ command, answer, env, prevState, state, lines, mission }: Attempt): AttemptKind {
  const typed = command.trim();
  if (!typed || NOT_A_TRY.test(typed)) return 'none';
  if (!sameMachine(prevState, state)) {
    // One command out of a chain the step asks for (`a && b && c`) is progress, not a miss.
    const chain = (answer ?? '').split(' && ');
    return chain.length > 1 && chain.includes(typed) && !lines.some((l) => l.type === 'error') ? 'none' : 'try';
  }

  const ran = programs(typed, env);
  const wanted = programs(answer ?? '', env);
  // In `cd projets && ./deploy.sh`, the script is what the exercise is about.
  const distinctive = wanted.some((p) => !LOOKING.has(p)) ? wanted.filter((p) => !LOOKING.has(p)) : wanted;
  const usesAnswer = ran.some((p) => distinctive.includes(p));

  const looksOnly = ran.every((p) => LOOKING.has(p));
  if (looksOnly && !usesAnswer) return 'look';
  if (isOffline(state) && !usesAnswer && ran.every((p) => NETWORK_TESTS.has(p.toLowerCase()))) return 'look';
  // In a mission, a `cd` or an `ls` that works is exploring, even when the answer uses the same program.
  if (mission && looksOnly && !lines.some((l) => l.type === 'error')) return 'look';
  if (lines.some((l) => l.type === 'error')) return ran.every((p) => ELSEWHERE.has(p.toLowerCase())) ? 'look' : 'try';
  if (!usesAnswer) return 'look';
  return answer && answerWrites(answer, env, prevState) ? 'look' : 'try';
}

/** Tries, and the long searches that weigh as one. */
export const effort = (tries: number, looks: number): number => tries + Math.floor(looks / LOOKS_PER_TRY);

/** What going from one effort to the next unlocks, if anything. */
export function unlockedBy(before: number, now: number): 'hint' | 'answer' | null {
  if (before < HELP_AFTER.answer && now >= HELP_AFTER.answer) return 'answer';
  return before < HELP_AFTER.hint && now >= HELP_AFTER.hint ? 'hint' : null;
}
