/**
 * Runs the learner's own script on files they have never seen. The grade of a
 * level 3 épreuve does it on a copy of the terminal: nothing the script does
 * stays, and a script that only repeats an answer fails.
 */
import { createInitialState, processCommand } from '../terminalEngine';
import type { TerminalEnv, TerminalState } from '../commands/types';
import { HOME, Site, dirAt, fileAt, mkDir, mkFile, withChild } from './kit';

export interface Trial {
  /** What it printed, errors left out. */
  lines: string[];
  /** The errors it raised itself: `Write-Error`, `throw`. */
  raised: string[];
  code: number;
  /** The work folder once the script has run. */
  site: Site;
}

/** `rapport` is `rapport.sh`, or `rapport.ps1` on Windows. */
export const scriptFile = (name: string, env: TerminalEnv): string => `${name}.${env === 'windows' ? 'ps1' : 'sh'}`;

/** The lessons start a script with `bash`, on macOS too; zsh runs the one whose first line asks for it. */
const shellOf = (content: string): string => (/^#!.*\bzsh\b/.test(content) ? 'zsh' : 'bash');

/** A new Windows PC refuses every script: the épreuve is about writing one, not about that setting. */
export const scriptsAllowed = (state: TerminalState, env: TerminalEnv): TerminalState => (env === 'windows' ? { ...state, executionPolicy: 'RemoteSigned' } : state);

/** The grade may ask for the same trial several times: one state is tried once. */
const done = new WeakMap<TerminalState, Map<string, Trial | null>>();

/** Runs `<name> <argument>` in the work folder, with these files added to it (`lot-2/a.jpeg`); null when there is no such script, or when a file stands where a folder goes. */
export function tryScript(state: TerminalState, env: TerminalEnv, site: string, name: string, argument: string, added: Record<string, string>): Trial | null {
  const known = done.get(state) ?? new Map<string, Trial | null>();
  done.set(state, known);
  const key = JSON.stringify([env, site, name, argument, added]);
  const before = known.get(key);
  if (before !== undefined) return before;
  const trial = runTrial(state, env, site, name, argument, added);
  known.set(key, trial);
  return trial;
}

function runTrial(state: TerminalState, env: TerminalEnv, site: string, name: string, argument: string, added: Record<string, string>): Trial | null {
  const folder = [...HOME, ...site.split('/')];
  const file = scriptFile(name, env);
  if (!dirAt(state.root, folder) || !fileAt(state.root, [...folder, file])?.content.trim()) return null;
  let root = state.root;
  for (const [path, content] of Object.entries(added)) {
    const parts = path.split('/');
    parts.slice(0, -1).forEach((part, i) => {
      const parent = [...folder, ...parts.slice(0, i)];
      if (!dirAt(root, [...parent, part])) root = withChild(root, parent, part, mkDir({}));
    });
    root = withChild(root, [...folder, ...parts.slice(0, -1)], parts[parts.length - 1], mkFile(content));
  }
  // A shell opened for the occasion: no variable, function or shortcut typed by hand helps the script.
  const fresh: TerminalState = { ...scriptsAllowed(state, env), root, cwd: folder, shellVars: undefined, shellFunctions: undefined, psFunctions: undefined, psVars: undefined, aliases: undefined, envVars: createInitialState(env).envVars, lastStatus: 0 };
  try {
    const result = processCommand(fresh, env === 'windows' ? `./${file} ${argument}` : `${shellOf(fileAt(state.root, [...folder, file])!.content)} ${file} ${argument}`, env);
    const raised = result.lines.filter((l) => l.type === 'error' && /^(?:Write-Error|Exception): \S/.test(l.text)).map((l) => l.text);
    // A script that ends on `throw` gives 1 to whoever started it.
    const stopped = raised.some((l) => l.startsWith('Exception'));
    const code = env === 'windows' ? Number(result.newState.psVars?.lastexitcode ?? 0) || Number(stopped) : result.newState.lastStatus ?? 0;
    return { lines: result.lines.filter((l) => l.type !== 'error').flatMap((l) => l.text.split('\n')).filter((l) => l.trim()), raised, code, site: new Site(result.newState, site) };
  } catch {
    // A fault of the simulator refuses the task, it must not take the page down.
    return null;
  }
}
