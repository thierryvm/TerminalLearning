// Shared types for the terminal engine and command modules.
// terminalEngine.ts re-exports all of these for backward compatibility.

import type { Session } from '../editor/types';
import type { ManualPage } from '../manual/types';

export type TerminalEnv = 'linux' | 'macos' | 'windows';

export interface FileNode {
  type: 'file';
  content: string;
  permissions: string;
  owner: string;
  group: string;
  size: number;
  acl?: string[];
  noInherit?: boolean;
}

export interface DirectoryNode {
  type: 'directory';
  children: Record<string, FSNode>;
  permissions: string;
  owner: string;
  group: string;
  /** Windows: what `icacls /grant` added, such as `TERMINAL-LAB\\compta:(OI)(CI)(M)`. */
  acl?: string[];
  /** Windows: `icacls /inheritance:r` took away what the folder above gives. */
  noInherit?: boolean;
}

export type FSNode = FileNode | DirectoryNode;

export interface GitCommit {
  /** 40 hex digits (7 in states written by hand); git shows the first 7. */
  hash: string;
  message: string;
  author: string;
  date: string;
  /** Files recorded by the commit (path relative to the repository → content). */
  tree?: Record<string, string>;
  /** Parent commits: none for the first commit, two for a merge. */
  parents?: string[];
  /** Author date: seconds since the epoch, and the UTC offset in minutes. */
  time?: number;
  tz?: number;
  /** Committer date, when it differs from the author date (a cherry-pick keeps the author's). */
  committed?: number;
}

/** A merge that stopped on conflicts, until `git commit` or `git merge --abort`. */
export interface GitMergeState {
  /** The commit being merged (MERGE_HEAD) and the name the learner typed. */
  head: string;
  name: string;
  /** The message `git commit` proposes: `Merge branch 'x'`. */
  message: string;
  /** Unresolved paths, with the version of each side (null = absent). */
  conflicts: Record<string, { base: string | null; ours: string | null; theirs: string | null }>;
}

/** A `git stash` entry: tracked files as they were (null = deleted) and the files that were newly staged. */
export interface GitStashEntry {
  message: string;
  work: Record<string, string | null>;
  newFiles: Record<string, string>;
  /** Files of HEAD when the entry was made: `pop` applies only what differs from them. */
  base?: Record<string, string>;
}

/**
 * In-memory git state for the terminal simulator.
 * Tracks repo initialization, branches, staging area, history, and remotes.
 * Intentionally simplified — models the concepts taught in Modules 9 & 10.
 */
/** A pull request of the simulated GitHub (commands/gh.ts). */
export interface PullRequest {
  /** `owner/name`: a clone whose `origin` changes no longer sees them. */
  repo: string;
  number: number;
  title: string;
  body: string;
  author: string;
  branch: string;
  base: string;
  /** As gh says it: `about 1 day ago`. */
  opened: string;
  reviews: { author: string; state: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED'; body: string }[];
}

export interface GitState {
  initialized: boolean;
  /** The branch HEAD points to. */
  branch: string;
  /** Branch names, sorted as `git branch` lists them. Kept in sync with `refs`. */
  branches: string[];
  /** Paths a commit would record: where the index differs from HEAD. Kept in sync with `index`. */
  stagedFiles: string[];
  /** History of HEAD in `git log` order. Kept in sync with `objects` and `refs`. */
  commits: GitCommit[];
  /** Every commit, by hash. */
  objects?: Record<string, GitCommit>;
  /** Each branch and the commit it points to. A branch without commits has no entry. */
  refs?: Record<string, string>;
  /** Tags and the commit each one names. */
  tags?: Record<string, string>;
  /** Remote-tracking branches (`origin/main`) and their commit, as the last push or fetch left them. */
  remoteRefs?: Record<string, string>;
  /**
   * The branches the remote itself holds, keyed like `remoteRefs`, once someone
   * else pushed there (a colleague's commit this repository has not fetched yet).
   * Absent: the remote holds exactly what `remoteRefs` says.
   */
  remoteServer?: Record<string, string>;
  /** The branch each local branch tracks (`main` → `origin/main`), set by `push -u`, `clone`, `branch -u`. */
  upstream?: Record<string, string>;
  /** Each remote's default branch, as `clone` records it (`origin/HEAD -> origin/main`). */
  remoteHead?: Record<string, string>;
  /** Annotated tags: their message, date and object id (`git tag -a`). */
  tagNotes?: Record<string, { message: string; time: number; tz: number; id: string }>;
  /** The branch before the last switch, for `git switch -`. */
  previousBranch?: string;
  merge?: GitMergeState;
  remotes: Record<string, string>;
  /** Absolute path of the working tree, where `git init` ran. */
  repoPath?: string[];
  /** Files of the last commit (path relative to the repository → content). */
  head?: Record<string, string>;
  /** The index (staging area): what the next commit will record. */
  index?: Record<string, string>;
  /** Git file mode of each path ever staged (`100755` for an executable), kept for its deletion. */
  modes?: Record<string, string>;
  stash?: GitStashEntry[];
  /** The open pull requests of the remote. */
  pulls?: PullRequest[];
}

/** The two settings of a Windows firewall profile the simulator acts on. */
export interface FirewallProfile {
  enabled: boolean;
  logBlocked: boolean;
}

export interface TerminalState {
  root: DirectoryNode;
  cwd: string[];
  /** Directory before the last `cd` ($OLDPWD), for `cd -`. */
  previousCwd?: string[];
  commandHistory: string[];
  /** sudo already asked for the password in this session (its credential cache). */
  sudoAuthenticated?: boolean;
  /** An ordinary account: `sudo` refuses it, and Windows keeps it out of what belongs to the administrators. */
  standardAccount?: boolean;
  user: string;
  /** The name the learner's session shows instead of `user` (`commands/account.ts`); absent for a guest. */
  account?: string;
  hostname: string;
  /** Set by `umask` (absent = 022, `commands/modeBits.ts`). */
  umask?: number;
  envVars: Record<string, string>;
  /** Variables set without `export` (`X=5`, PowerShell's `$x = 5`): this shell sees them, not the programs it starts. */
  shellVars?: Record<string, string>;
  /** Exit status of the last command, what `$?` shows (absent = 0). */
  lastStatus?: number;
  /** `alias ll='ls -la'`: the short names this shell knows. */
  aliases?: Record<string, string>;
  /** PowerShell functions (`function gs { git status }`): lower-case name → body. `prompt` draws the prompt. */
  psFunctions?: Record<string, string>;
  /** What PowerShell's variables hold when it is more than a text: numbers, files, lists (`commands/psRun.ts`). */
  psVars?: Record<string, import('./psValue').PsValue>;
  /** Functions of bash and zsh (`f() { … }`): name → body, with its braces. */
  shellFunctions?: Record<string, string>;
  /** The last Python program that ran, for the checks of a lesson: its text, what it printed, the last line of its error. */
  python?: { shown: string; code: string; status: number; out: string; error: string };
  git?: GitState;
  /** `crontab -r` was run: `crontab -l` has nothing left to list, nor has `Get-ScheduledTask`. */
  crontabRemoved?: boolean;
  /** The repositories of other folders (see gitRepos.ts). */
  otherRepos?: GitState[];
  /** Running processes, once one was stopped (absent = the default table of `commands/processes.ts`). */
  processes?: import('./processes').SimProcess[];
  /** Tasks in the background, the command that holds the terminal, and their clock (`commands/jobs.ts`). */
  jobs?: import('./jobs').JobTable;
  /** Set for one line by the on-screen `ssh-keygen` questions: the learner answered « y » to the overwrite. */
  keygenOverwrite?: boolean;
  /** PowerShell execution policy set by Set-ExecutionPolicy (absent = Windows default, Restricted). */
  executionPolicy?: string;
  /** The `-Scope` it was set for (absent = LocalMachine, its default). */
  executionPolicyScope?: string;
  /** Services of the machine, once one changed or a lesson set them (absent = the default ones of `commands/services.ts`). */
  services?: import('./services').SimService[];
  /** Software installed or removed since the start (absent = the usual machine of `commands/packages.ts`). */
  packages?: import('./packages').PackageState;
  /** Accounts and groups of a Windows or a Mac, once one changed (`commands/localAccounts.ts`, `commands/macAccounts.ts`). */
  localAccounts?: import('./localAccounts').LocalAccounts;
  /** Accounts whose password was set or locked: never the password itself. */
  passwords?: Record<string, import('./accountFiles').Lock>;
  /** Windows firewall profiles that differ from the default (`commands/firewall.ts`). */
  firewall?: Record<string, FirewallProfile>;
  /** Rules of the Windows firewall a lesson or the learner added (`commands/firewallRules.ts`). */
  firewallRules?: import('./firewallRules').FirewallRule[];
  /** `ufw` on Linux (absent = installed, switched off, no rule). */
  ufw?: import('./ufw').UfwState;
  /** The application firewall of macOS (absent = off). */
  macFirewall?: import('./macFirewall').MacFirewall;
  /** Logins, open ports and logs of the machine (absent = the default ones of `commands/activity.ts`). */
  activity?: import('./activity').MachineActivity;
  /** `git config` values the learner set (`user.name`, `core.editor`…), on top of the simulator's defaults. */
  gitConfig?: Record<string, string>;
}

export interface CommandOutput {
  lines: OutputLine[];
  clear?: boolean;
  newState: TerminalState;
  /**
   * Exit code, for commands that can fail without printing an error
   * (`grep` without a match exits 1). When absent, a command fails if it
   * printed an error line.
   */
  status?: number;
  /**
   * PowerShell `Write-Host` writes to the host (information stream), never to
   * the success stream: `>` and `|` do not capture it, it always reaches the
   * screen (PowerShell 7: the file is created empty, the text is shown).
   */
  toHost?: boolean;
  /** The output does not end with a newline (`echo -n`, `printf "hi"`): the next command of the pipe must not see one. */
  openEnded?: boolean;
  /** A full-screen editor is open: the page shows it, then runs the line again with the keys pressed (editor/keys.ts). */
  editor?: Session;
  /** Manuals opened by the line, one after the other: the page shows them, then prints the rest (commands/manualCommand.ts). */
  manuals?: ManualPage[];
  /** The line stopped at a Python program: the page runs it, then runs the line again with the result (commands/python.ts). */
  python?: import('@/lib/python/types').PythonRequest;
}

/**
 * A piece of a line that a real terminal colours: `ls` shows folders in bold
 * blue and executables in bold green, PowerShell 7 puts folder names on a blue
 * background. Display only: the pieces always join back into `text`.
 */
export interface OutputPart {
  text: string;
  style?: 'directory' | 'executable';
}

export interface OutputLine {
  text: string;
  /** `removed` is standard output that git shows in red (a deleted line in a diff, a change not staged yet). */
  type: 'output' | 'error' | 'success' | 'info' | 'removed';
  /** Read in `less` or `more`, which leave nothing behind on the screen: the exercise judges it, the terminal does not print it. */
  paged?: true;
  /** Coloured pieces of `text`, only for output that reaches the screen (never into a pipe or a file). */
  parts?: OutputPart[];
  /** A note the real program writes to its error stream: `2>` moves it like an error, without the red. */
  stderr?: true;
}
