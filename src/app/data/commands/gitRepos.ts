/**
 * Every folder keeps its own repository: `state.git` is the one around the
 * current directory (or the last one visited), `state.otherRepos` the rest.
 */
import type { GitState, TerminalState } from './types';
import { nodeAt } from './gitTree';

const samePlace = (a: GitState, b: GitState) => a.repoPath?.join('/') === b.repoPath?.join('/');

/** What outlives a sub-shell or a pipe besides the files: the repositories, a removed crontab, the services, the software and the accounts. */
type Kept = Pick<TerminalState, 'git' | 'otherRepos' | 'crontabRemoved' | 'services' | 'activity' | 'packages' | 'passwords'>;
export const keptOf = ({ git, otherRepos, crontabRemoved, services, activity, packages, passwords }: TerminalState): Kept =>
  ({ git, ...(otherRepos ? { otherRepos } : {}), ...(crontabRemoved ? { crontabRemoved } : {}), ...(services ? { services } : {}), ...(activity ? { activity } : {}), ...(packages ? { packages } : {}), ...(passwords ? { passwords } : {}) });

/** The innermost repository around the current directory becomes `state.git`. */
export function activateRepo(state: TerminalState): TerminalState {
  if (!state.otherRepos?.length) return state;
  const all = [...(state.git ? [state.git] : []), ...state.otherRepos];
  const around = all.filter((g) => {
    const path = g.repoPath;
    return path && path.every((name, i) => state.cwd[i] === name) && nodeAt(state.root, [...path, '.git']);
  });
  const best = around.sort((a, b) => b.repoPath!.length - a.repoPath!.length)[0];
  if (!best || best === state.git) return state;
  return { ...state, git: best, otherRepos: all.filter((g) => g !== best) };
}

/**
 * After `git init` or `git clone`: `created` takes its place without erasing the
 * repository that was there. A clone made from outside it waits for its `cd`.
 */
export function keepBoth(state: TerminalState, previous: GitState | undefined, created: GitState, visit: boolean): TerminalState {
  if (!previous?.initialized || !previous.repoPath || samePlace(previous, created)) {
    const others = state.otherRepos?.filter((g) => !samePlace(g, created));
    return others ? { ...state, git: created, otherRepos: others } : { ...state, git: created };
  }
  const others = (state.otherRepos ?? []).filter((g) => !samePlace(g, created) && !samePlace(g, previous));
  return visit ? { ...state, git: created, otherRepos: [...others, previous] } : { ...state, git: previous, otherRepos: [...others, created] };
}
