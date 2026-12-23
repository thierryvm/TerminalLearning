import { currentAccount } from './account';
import type { TerminalEnv, TerminalState } from './types';

/**
 * Accounts live in `/Users` on a Mac, and in `/home` on Linux. The stored state
 * keeps one shape for the three environments (`home` at the root: the lessons,
 * the exercise checks and the server replay read it), so on macOS the engine
 * works on a view of the state where the two names are exchanged. Every command
 * then sees a real Mac tree: `pwd`, `ls /`, `find /`, `$HOME`, git's messages…
 *
 * It is an exchange, not a renaming: typed on a Mac, `/home/user` does not exist,
 * and a folder the learner makes there (with sudo) is not mixed up with `/Users`.
 */
const EXCHANGED: Record<string, string> = { home: 'Users', Users: 'home' };

const LINUX_HOME = '/home/user';
const MAC_HOME = '/Users/user';

/** The path of the home folder, as the shell writes it in `$HOME` (Linux and macOS). */
export const homeOf = (env: TerminalEnv): string => `/${env === 'macos' ? 'Users' : 'home'}/${currentAccount()}`;

/** `['home', 'user']` ↔ `['Users', 'user']`; any other path is unchanged. */
export function exchangeHome(path: string[]): string[] {
  const name = Object.prototype.hasOwnProperty.call(EXCHANGED, path[0] ?? '') ? EXCHANGED[path[0]] : undefined;
  return name === undefined ? path : [name, ...path.slice(1)];
}

/** Exchanged both ways too: a learner who sets HOME=/home/user on a Mac reads it back. */
const exchangeHomeVar = (value: string): string => (value === LINUX_HOME ? MAC_HOME : value === MAC_HOME ? LINUX_HOME : value);

/** Its own inverse. */
function exchangeState(state: TerminalState): TerminalState {
  // No prototype, like every folder of the engine: `constructor` is an ordinary file name.
  const children: TerminalState['root']['children'] = Object.create(null);
  for (const [name, node] of Object.entries(state.root.children)) children[exchangeHome([name])[0]] = node;
  const { previousCwd, git, otherRepos, envVars } = state;
  return {
    ...state,
    root: { ...state.root, children },
    cwd: exchangeHome(state.cwd),
    ...(previousCwd && { previousCwd: exchangeHome(previousCwd) }),
    ...(git?.repoPath && { git: { ...git, repoPath: exchangeHome(git.repoPath) } }),
    ...(otherRepos && { otherRepos: otherRepos.map((g) => (g.repoPath ? { ...g, repoPath: exchangeHome(g.repoPath) } : g)) }),
    ...(envVars.HOME !== undefined && { envVars: { ...envVars, HOME: exchangeHomeVar(envVars.HOME) } }),
  };
}

/** The stored state, as a Mac shows it. */
export const toMacView = (state: TerminalState): TerminalState => exchangeState(state);

/** Back to the stored shape; what the command left alone keeps its identity. */
export function fromMacView(view: TerminalState, before: TerminalState, viewBefore: TerminalState): TerminalState {
  const after = exchangeState(view);
  if (view.root === viewBefore.root) after.root = before.root;
  if (view.git && view.git === viewBefore.git) after.git = before.git;
  if (view.otherRepos === viewBefore.otherRepos) after.otherRepos = before.otherRepos;
  if (view.envVars === viewBefore.envVars) after.envVars = before.envVars;
  return after;
}
