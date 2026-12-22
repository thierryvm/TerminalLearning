/**
 * What a Git exercise checks once its instruction only states the result to
 * reach: the right branch, the right commit, the right version of a file.
 * A command that merely looks right does not count.
 */
import type { ExerciseCheckContext } from './curriculum';
import type { TerminalState } from './commands/types';
import { isAncestor } from './commands/gitHistory';
import { nodeAt } from './commands/gitTree';
import { COLLEAGUE_HASH } from './lessonSetup';
import { branchContains, inHomeDir, onServer, printed, printedError, repoFile } from './exerciseSteps';

type Tree = Record<string, string> | undefined;

/** `file` holds `word`, whatever its case, in the working tree, the index or a commit. */
const holds = (text: string | null | undefined, word: string): boolean => (text ?? '').toLowerCase().includes(word.toLowerCase());
const treeHolds = (tree: Tree, file: string, word: string): boolean => holds(tree?.[file], word);

/** The page exists with its word: in the working tree, or already committed. */
export const pageWritten = (state: TerminalState, file: string, word: string): boolean =>
  holds(repoFile(state, file), word) || pageCommitted(state, file, word);

/** The next commit records the page with its word (or the last one did). */
export const pageStaged = (state: TerminalState, file: string, word: string): boolean =>
  treeHolds(state.git?.index, file, word) || pageCommitted(state, file, word);

/** The last commit of the current branch holds the page with its word. */
export const pageCommitted = (state: TerminalState, file: string, word: string): boolean => treeHolds(state.git?.head, file, word);

/** The version of index.html that `branch` brings to a merge. */
export function versionOf(state: TerminalState, branch: string, file: string): string | undefined {
  const git = state.git;
  return git?.objects?.[git.refs?.[branch] ?? '']?.tree?.[file];
}

/** The learner is still in the repository of the exercise, not in one cloned or created since. */
export const inTeamRepo = (state: TerminalState): boolean => Boolean(state.git?.objects?.[COLLEAGUE_HASH]);

/** The colleague's commit is part of `main` here. */
export const hasColleagueCommit = (state: TerminalState): boolean => branchContains(state, 'main', COLLEAGUE_HASH);

/** GitHub lost the colleague's commit: a forced push replaced it. */
export function colleagueErased(state: TerminalState): boolean {
  const server = onServer(state, 'origin/main');
  return inTeamRepo(state) && Boolean(server) && !isAncestor(state.git?.objects ?? {}, COLLEAGUE_HASH, server!);
}

/** git log, diff or show displayed the colleague's commit or the lines it adds. */
export const showsColleagueCommit = ({ command, lines }: ExerciseCheckContext): boolean =>
  /^git\s+(log|diff|show)\b/.test(command.trim()) && !printedError(lines) && /e5d1a8c|Installation/.test(printed(lines));

/** `origin` leads to user/mon-projet on GitHub, over HTTPS or SSH. */
export const originIsProject = (state: TerminalState): boolean =>
  /^(https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)user\/mon-projet(\.git)?\/?$/.test(state.git?.remotes.origin ?? '');

/** The folder `name` was made here, somewhere else than in the home folder. */
export const madeElsewhere = (state: TerminalState, name: string): boolean =>
  !inHomeDir(state) && !inHomeDir(state, name)
  && (state.cwd[state.cwd.length - 1] === name || nodeAt(state.root, [...state.cwd, name])?.type === 'directory');
