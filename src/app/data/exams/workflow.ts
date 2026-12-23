/**
 * What the grade reads in a GitHub Actions workflow: does it start on each pull
 * request and on nothing else, and does it really run the learner's script?
 * Only the shape taught in the lesson is read; anything that would switch the
 * check off (`if`, `continue-on-error`, a filter on the files) is refused.
 */
import type { TerminalEnv } from '../commands/types';
import { scriptFile } from './trial';

/** Far above a real workflow of this size, and a bound for the patterns below. */
const MAX_LINE = 300;
const MAX_LINES = 200;
interface Line { depth: number; text: string }

function readLines(workflow: string): Line[] | null {
  const lines = workflow.split('\n');
  if (lines.length > MAX_LINES || lines.some((l) => l.length > MAX_LINE || /^ *\t/.test(l))) return null;
  return lines.map((l) => {
    const text = l.trimStart();
    const comment = text.startsWith('#') ? 0 : text.indexOf(' #');
    return { depth: l.length - text.length, text: (comment < 0 ? text : text.slice(0, comment)).trimEnd() };
  }).filter((l) => l.text);
}
/** The lines written further to the right, below the line `at`. */
function below(lines: Line[], at: number): Line[] {
  const end = lines.findIndex((l, i) => i > at && l.depth <= lines[at].depth);
  return lines.slice(at + 1, end < 0 ? undefined : end);
}
const unquoted = (text: string) => text.replace(/^(["'])(.*)\1$/, '$2');

/** `on: pull_request`, `on: [pull_request]`, `on: { pull_request: }`, or a block; a `branches` filter may only keep main. */
function onPullRequestOnly(lines: Line[]): boolean {
  const at = lines.findIndex((l) => l.depth === 0 && /^["']?on["']?:/.test(l.text));
  if (at < 0) return false;
  const inline = lines[at].text.slice(lines[at].text.indexOf(':') + 1).trim();
  if (inline) return /^(?:pull_request|["']pull_request["']|\[ ?["']?pull_request["']? ?\]|\{ ?pull_request: ?\})$/.test(inline);
  const [first, ...rest] = below(lines, at);
  if (!first || !/^(?:- )?pull_request:?$/.test(first.text)) return false;
  return rest.every((l) => l.depth > first.depth && /^(?:branches: ?\[ ?["']?main["']? ?\]|branches:|- ["']?main["']?)$/.test(l.text));
}

/** The commands of each `run`, on its line or in the block below it. */
function commandsOf(steps: Line[]): string[] {
  return steps.flatMap((l, i) => {
    const run = /^(?:- )?run: ?(.*)$/.exec(l.text);
    if (!run) return [];
    return /^[|>][+-]?$/.test(run[1]) ? below(steps, i).map((x) => x.text) : [unquoted(run[1])];
  }).flatMap((l) => l.split('&&').map((c) => c.trim()));
}

/** `executable`: the script may be started by its path alone. */
export function runsOnPullRequest(workflow: string, env: TerminalEnv, executable: boolean): boolean {
  const lines = readLines(workflow);
  if (!lines || !onPullRequestOnly(lines)) return false;
  if (lines.some((l) => /^(?:- )?["']?(?:if|continue-on-error|needs)["']? ?:/.test(l.text) || (/^(?:- )?["']?shell["']? ?:/.test(l.text) && !/: ?(?:bash|sh|pwsh)$/.test(l.text)))) return false;
  const jobs = lines.findIndex((l) => l.depth === 0 && l.text === 'jobs:');
  const [job, ...body] = jobs < 0 ? [] : below(lines, jobs);
  if (!job || !/^[\w-]+:$/.test(job.text)) return false;
  const steps = body.findIndex((l) => l.text === 'steps:');
  const machine = body.find((l) => l.text.startsWith('runs-on: '));
  if (steps < 0 || !machine || body[0].depth <= job.depth || machine.depth !== body[0].depth || body[steps].depth !== body[0].depth) return false;
  // A list may start right below its key, without a further space.
  const list = body.slice(steps + 1);
  const checkout = list.findIndex((l) => /^(?:- )?uses: ?["']?actions\/checkout@\S+$/.test(l.text));
  if (checkout < 0 || !list[0].text.startsWith('- ')) return false;
  const commands = commandsOf(list.slice(checkout));
  const script = scriptFile('verifier', env).replace('.', '\\.');
  const folder = '["\']?(?:\\.[\\\\/])?src[\\\\/]?["\']?';
  const byShell = env === 'windows'
    ? new RegExp(`^pwsh(?: -(?:NoProfile|File|f|Command|c))* ["']?(?:\\.[\\\\/])?${script} ${folder}["']?$`, 'i')
    : new RegExp(`^(?:/usr)?(?:/bin/)?(?:bash|sh)(?: -[a-z]+)* (?:\\./)?${script} ${folder}$`);
  const byPath = new RegExp(`^\\.[\\\\/]${script} ${folder}$`);
  // GitHub's Linux machine starts a step with bash: a .ps1 needs `shell: pwsh`, or a Windows machine.
  const direct = env === 'windows'
    ? machine.text.includes('windows') || list.some((l) => /^(?:- )?shell: pwsh$/.test(l.text))
    : executable || commands.some((c) => /^chmod (?:\+x|u\+x|a\+x|7[0-7]{2}) (?:\.\/)?verifier\.sh$/.test(c));
  return commands.some((c) => byShell.test(c) || (direct && byPath.test(c)));
}
