/**
 * Git repositories of the épreuves: built from a list of commits, with the
 * ids git itself would compute, and found again in the final state.
 */
import { dotGit, syncGit } from '../commands/git';
import { commitId, isAncestor, treeId } from '../commands/gitHistory';
import { ignoredBy, nodeAt, parseIgnore, readTree, type Tree } from '../commands/gitTree';
import type { DirectoryNode, GitCommit, GitState, TerminalEnv, TerminalState } from '../commands/types';
import { HOME, mkDir, mkTree } from './kit';

/** 5 October 2026, 09:00 in Brussels. */
const START = 1791183600;
const HOUR = 3600;

export interface DraftCommit {
  /** The branch it is made on; `from` names the branch a new one starts from. `server`: a colleague's push, not fetched yet. */
  on: string;
  from?: string;
  message: string;
  author?: string;
  /** Files it writes, without their final newline; null deletes one. */
  files: Record<string, string | null>;
}
export interface DraftRepo {
  commits: DraftCommit[];
  /** The last `main` known here was pushed to this address. */
  origin?: string;
  /** Files of the working tree that differ from the last commit of `main`, or that git does not know yet. */
  work?: Record<string, string>;
  /** The branch the learner is on; `main` without it. */
  checkout?: string;
  /** A change set aside: message and files. */
  stash?: { message: string; files: Record<string, string> };
}
export interface BuiltRepo {
  git: GitState;
  folder: DirectoryNode;
  /** Ids of the commits, in the order of the draft. */
  ids: string[];
}

const ended = (files: Record<string, string>): Tree => Object.fromEntries(Object.entries(files).map(([p, c]) => [p, `${c}\n`]));

/** The repository of `~/<path>`. */
export function buildRepo(env: TerminalEnv, path: string, { commits, origin, work = {}, stash, checkout = 'main' }: DraftRepo): BuiltRepo {
  const objects: Record<string, GitCommit> = {};
  const refs: Record<string, string> = {};
  const ids: string[] = [];
  let server: string | undefined;
  commits.forEach(({ on, from, message, author = 'user', files }, i) => {
    const parent = on === 'server' ? refs.main : refs[on] ?? refs[from ?? ''];
    const tree: Tree = { ...objects[parent]?.tree };
    for (const [p, content] of Object.entries(files)) {
      if (content === null) delete tree[p];
      else tree[p] = `${content}\n`;
    }
    const c = { message, author, time: START + i * 5 * HOUR, tz: 120, parents: parent ? [parent] : [] };
    const hash = commitId({ ...c, tree: treeId(tree) });
    objects[hash] = { ...c, hash, tree, date: new Date(c.time * 1000).toISOString().slice(0, 10) };
    ids.push(hash);
    if (on === 'server') server = hash;
    else refs[on] = hash;
  });
  const head = objects[refs[checkout]].tree ?? {};
  const onDisk = Object.fromEntries(Object.entries(head).map(([p, c]) => [p, c.replace(/\n$/, '')]));
  const git = syncGit({
    initialized: true, branch: checkout, branches: [], stagedFiles: [], commits: [], objects, refs,
    index: { ...head },
    modes: Object.fromEntries(Object.keys({ ...head, ...work }).map((p) => [p, '100644'])),
    repoPath: [...HOME, ...path.split('/')],
    remotes: origin ? { origin } : {},
    ...(origin ? { remoteRefs: { 'origin/main': refs.main }, upstream: { main: 'origin/main' } } : {}),
    ...(server ? { remoteServer: { 'origin/main': server } } : {}),
    ...(stash ? { stash: [{ message: stash.message, work: ended(stash.files), newFiles: {}, base: { ...head } }] } : {}),
  });
  return { git, ids, folder: mkDir({ '.git': dotGit(env), ...mkTree({ ...onDisk, ...work }) }) };
}

/** What the checks read in one repository, whichever folder the learner ended in; `branch` is the one they look at. */
export class Repo {
  private readonly git: GitState | undefined;
  constructor(private readonly state: TerminalState, private readonly path: string, private readonly branch = 'main') {
    const place = [...HOME, ...path.split('/')].join('/');
    this.git = [state.git, ...(state.otherRepos ?? [])].find((g) => g?.repoPath?.join('/') === place);
  }
  private get objects(): Record<string, GitCommit> {
    return this.git?.objects ?? {};
  }
  /** The last commit of the branch. */
  get tip(): string {
    return this.git?.refs?.[this.branch] ?? '';
  }
  /** The branch as the server holds it. */
  get published(): string {
    const key = `origin/${this.branch}`;
    return this.git?.remoteServer?.[key] ?? this.git?.remoteRefs?.[key] ?? '';
  }
  get merging(): boolean {
    return Boolean(this.git?.merge);
  }
  /** `main`, or the server's `main`, contains this commit. */
  contains(hash: string, tip = this.tip): boolean {
    return Boolean(tip) && isAncestor(this.objects, hash, tip);
  }
  /** Every file of the last commit, without its final newline. */
  get tree(): Tree {
    return Object.fromEntries(Object.entries(this.objects[this.tip]?.tree ?? {}).map(([p, c]) => [p, c.replace(/\r\n/g, '\n').trimEnd()]));
  }
  /** Every file git follows is on disk as the last commit holds it. */
  get clean(): boolean {
    const disk = readTree(this.state.root, [...HOME, ...this.path.split('/')]);
    return Object.entries(this.tree).every(([p, c]) => disk[p]?.replace(/\r\n/g, '\n').trimEnd() === c);
  }
  /** The file can be started by its path alone. */
  executable(path: string): boolean {
    return nodeAt(this.state.root, [...HOME, ...this.path.split('/'), ...path.split('/')])?.permissions?.[3] === 'x';
  }
  /** A file as the last commit of the branch holds it, without its final newline. */
  file(path: string): string | undefined {
    return this.objects[this.tip]?.tree?.[path]?.replace(/\r\n/g, '\n').trimEnd();
  }
  /** The last commit of `main` ignores this path and does not hold it. */
  ignores(path: string): boolean {
    return ignoredBy(parseIgnore(this.file('.gitignore') ?? ''), path, false) !== null && this.file(path) === undefined;
  }
  /** A commit of `main` holds this path, even an old one. */
  everHeld(path: string): boolean {
    return Object.values(this.objects).some((c) => c.tree?.[path] !== undefined && this.contains(c.hash));
  }
  /** Commits of `main` that changed these files and no other. */
  touching(...paths: string[]): GitCommit[] {
    return Object.values(this.objects).filter((c) => {
      if (!this.contains(c.hash) || (c.parents?.length ?? 0) !== 1) return false;
      const [before, after] = [this.objects[c.parents![0]]?.tree ?? {}, c.tree ?? {}];
      const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((p) => before[p] !== after[p]);
      return changed.length === paths.length && paths.every((p) => changed.includes(p));
    });
  }
}
