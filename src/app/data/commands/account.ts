/**
 * The learner's own account name in the simulated machine (request of
 * @thierry, 22 December 2026): `thierry@terminal-lab`, `/home/thierry`,
 * `C:\Users\thierry`, `whoami`, the owner in `ls -l`…
 *
 * As for the Mac's `/Users` (macHome.ts), the STORED state never changes: its
 * account, home folder and file owners are always `user`. The lessons, the
 * exercise checks, the épreuves and the server replay read it, so the verdict
 * does not depend on the name. A command works on a view of the state where
 * `user` carries the learner's name, and the result is brought back. What a
 * command derives from the name stays as it is: a commit hash, an SSH key, an
 * archive, the text `whoami > f` wrote (a check that reads it uses `accountOf`).
 * Putting the name on `state.user` alone broke the
 * chmod and chown lessons (15 December): the files still belonged to `user`.
 *
 * The name comes from the learner: only `isAccountName` values are accepted,
 * plain `[a-z0-9-]`, so it is inert in a path, a RegExp or a message.
 */
import { namedHost } from './baseSystem';
import type { LocalAccounts } from './localAccounts';
import type { DirectoryNode, FSNode, OutputLine, TerminalEnv, TerminalState } from './types';

const HOST = 'terminal-lab';

/** The account of every stored state. */
export const LESSON_ACCOUNT = 'user';

/** Names the simulated machines already use, or that JavaScript objects carry. */
const TAKEN = new Set([
  'user', 'root', 'alice', 'claire', 'deploy', 'admin', 'www-data', 'nobody', 'nogroup', 'devs', 'staff', 'sudo',
  'wheel', 'shadow', 'daemon', 'public', 'shared', 'default', 'constructor', 'ibernard', 'mdupont', 'compta', 'users', 'administrator', 'guest',
]);

export const MAX_ACCOUNT_LENGTH = 16;
const SHAPE = /^[a-z][a-z0-9-]*$/;

/** A name the terminal can carry: checked again by the server on what the browser sends. */
export const isAccountName = (name: unknown): name is string =>
  typeof name === 'string' && name.length <= MAX_ACCOUNT_LENGTH && SHAPE.test(name) && !name.endsWith('-') && !TAKEN.has(name);

/** The name is well formed but belongs to someone else on the machine. */
export const isTakenName = (name: string): boolean => TAKEN.has(name);

/** The state of a session opened under `name`; an invalid name keeps `user`. */
export const withAccount = (state: TerminalState, name: string | undefined): TerminalState => {
  const machine = namedHost(state);
  return isAccountName(name) ? { ...machine, account: name } : machine;
};

/** The name the shell shows for this state. */
export const accountOf = (state: TerminalState): string => state.account ?? state.user;

/** The prompt in the home folder, as `getPrompt` writes it, without a terminal state (profile page). */
export const homePrompt = (env: TerminalEnv, name: string): string =>
  env === 'windows' ? `PS C:\\Users\\${name}>` : env === 'macos' ? `${name}@${HOST} ~ %` : `${name}@${HOST}:~$`;

/** The account of the command being run: who owns what it creates. */
let current = LESSON_ACCOUNT;
export const currentAccount = (): string => current;

export function runAs<T>(name: string, run: () => T): T {
  const before = current;
  current = name;
  try {
    return run();
  } finally {
    current = before;
  }
}

// ─── Text ────────────────────────────────────────────────────────────────────

/**
 * `from` → `to` wherever the text names the account of this machine: its home
 * folder on the three systems, where Linux mounts its USB keys (`/media/user`), `user@terminal-lab`, its /etc/passwd line. Never
 * the word elsewhere (`user.name`, `1 user`), nor an account of another machine
 * (`user@serveur:/home/user/`, `github.com/user`).
 */
export function renameInText(text: string, from: string, to: string, flags = 'g'): string {
  if (!text.toLowerCase().includes(from)) return text;
  const end = '(?![\\w-])';
  return text
    .replace(new RegExp(`(@[\\w.-]+:)?([/\\\\](?:home|Users|media)[/\\\\]+)${from}${end}`, flags), (whole, remote: string | undefined, root: string) =>
      remote && remote !== `@${HOST}:` ? whole : `${remote ?? ''}${root}${to}`)
    .replace(new RegExp(`(^|[^\\w.-])(?:${from} <)?${from}@${HOST}${end}`, flags), (whole, before: string) =>
      `${before}${whole.includes(' <') ? `${to} <` : ''}${to}@${HOST}`)
    .replace(new RegExp(`^${from}:x:(\\d+):(\\d+):${from}:`, 'gm'), `${to}:x:$1:$2:${to}:`)
    // A line of /etc/shadow.
    .replace(new RegExp(`^${from}:([*!]:\\d+:)`, 'gm'), `${to}:$1`)
    // A line of /etc/group: the account's own group, or one it is a member of.
    .replace(/^([\w-]+):x:(\d+):([\w,-]*)$/gm, (whole, group: string, id: string, members: string) =>
      group !== from && !members.includes(from) ? whole : `${group === from ? to : group}:x:${id}:${members.split(',').map((m) => (m === from ? to : m)).join(',')}`);
}

/** The logins of this machine: `last`, `who`, its journal. A log file of a client is evidence from another machine, left alone. */
const renameLogins = (text: string, from: string, to: string): string =>
  renameInText(text, from, to)
    .replace(new RegExp(`\\b(of user|(?:publickey|password) for) ${from}(?![\\w-])`, 'g'), `$1 ${to}`)
    .replace(new RegExp(`^([ >]?)${from}(?=\\s+(?:pts/|tty|console|rdp-))`, 'gm'), `$1${to}`);

/** The same, plus the places where a command line takes an account: `chown user f`, `id user`, `icacls f /grant "user:(R)"`. */
export function renameInCommand(command: string, from: string, to: string): string {
  if (!command.toLowerCase().includes(from)) return command;
  const end = '(?![\\w.@-])';
  return renameInText(command, from, to, 'gi')
    .replace(new RegExp(`\\b(chown\\s+(?:-\\S+\\s+)*)(["']?)${from}(?=["':\\s]|$)`, 'gi'), `$1$2${to}`)
    .replace(new RegExp(`\\b(chown\\s+(?:-\\S+\\s+)*["']?[\\w-]*:|chgrp\\s+(?:-\\S+\\s+)*)${from}(?=["'\\s]|$)`, 'gi'), `$1${to}`)
    .replace(new RegExp(`\\b((?:id|groups|last|su|sudo\\s+-u)\\s+(?:-\\S*\\s+)*)${from}${end}`, 'gi'), `$1${to}`)
    .replace(new RegExp(`(\\s-(?:user|group)\\s+["']?)${from}${end}`, 'gi'), `$1${to}`)
    .replace(new RegExp(`(["'\\s\\\\])${from}(?=:\\(|:[rwf]\\b)`, 'gi'), `$1${to}`);
}

/**
 * A lesson text for a learner whose account is `name`: what it shows of the
 * machine (paths, prompt, `ls -l`, `whoami`) matches the terminal beside it.
 */
export function showAccount(text: string, name: string | undefined): string {
  if (!isAccountName(name) || !text.includes(LESSON_ACCOUNT)) return text;
  const logins = text.includes('journalctl') || text.startsWith('$ last');
  return text.split('\n').map((line) => showLine(line, name, logins)).join('\n');
}

function showLine(text: string, name: string, logins: boolean): string {
  // On that server the account is really called `user`, home folder included.
  if (!text.includes(LESSON_ACCOUNT) || text.includes('serveur.example.com')) return text;
  const from = LESSON_ACCOUNT;
  const base = logins ? renameLogins(text, from, name) : text;
  return renameInCommand(base, from, name)
    // A line that is only the name (`whoami`), or the name between backticks.
    .replace(/^user$/gm, name)
    // Next to `USER`, it is a word searched with grep.
    .replace(text.includes('`USER`') ? /(?!)/ : /`user`/g, `\`${name}\``)
    .replace(/(→ (?:home|Users) → )user\b/g, `$1${name}`)
    // `ps aux`, `top`, `sudo`, `echo "Bonjour $USER !"`.
    .replace(/^user(?=\s+\d+\s+\d+\.\d)/gm, name)
    .replace(/^(\s*\d+ )user(?=\s+\d+\s+\d)/gm, `$1${name}`)
    .replace(/(password for |Defaults entries for |^User |Bonjour |Hello |─ .{1,30}: )user(?=:| on | may |[ ,]?!|$)/gm, `$1${name}`)
    .replace(/^([-dl][-rwxsStT]{9}[+@.]?\s+\d+\s+)(\S+)(\s+)(\S+)/gm, (_, head: string, owner: string, gap: string, group: string) =>
      `${head}${owner === from ? name : owner}${gap}${group === from ? name : group}`)
    .replace(/^user(?=:\()/gm, name)
    .replace(/\((\s*)user\)/g, `($1${name})`)
    .replace(/\b((?:DESKTOP-ABC|MACHINE|TERMINAL-LAB|poste)\\)user\b/g, `$1${name}`);
}

// ─── State ───────────────────────────────────────────────────────────────────

function renameNode(node: FSNode, from: string, to: string): FSNode {
  const owner = node.owner === from ? to : node.owner;
  const group = node.group === from ? to : node.group;
  if (node.type === 'file') {
    const content = renameInText(node.content, from, to);
    return owner === node.owner && group === node.group && content === node.content
      ? node
      : { ...node, owner, group, content, size: node.size + content.length - node.content.length };
  }
  return { ...node, owner, group, children: renameChildren(node.children, (child) => renameNode(child, from, to)) };
}

/** No prototype, like every folder of the engine: `constructor` is an ordinary file name. */
function renameChildren(
  children: DirectoryNode['children'],
  each: (node: FSNode, name: string) => FSNode,
  key: (name: string) => string = (name) => name,
): DirectoryNode['children'] {
  const out: DirectoryNode['children'] = Object.create(null);
  for (const [name, node] of Object.entries(children)) out[key(name)] = each(node, name);
  return out;
}

/** Fields that hold an account name and nothing else. */
const NAME_FIELDS = new Set(['author', 'user', 'owner']);

/** Every text of `value`, renamed. What does not change keeps its identity. */
function renameDeep<T>(value: T, from: string, to: string, text = renameInText, field = ''): T {
  if (typeof value === 'string') {
    return (NAME_FIELDS.has(field) && value === from ? to : text(value, from, to)) as T;
  }
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    const items = value.map((v) => renameDeep(v, from, to, text, field));
    return (items.some((v, i) => v !== value[i]) ? items : value) as T;
  }
  let changed = false;
  const out = Object.create(Object.getPrototypeOf(value)) as Record<string, unknown>;
  for (const [key, v] of Object.entries(value)) {
    out[key] = renameDeep(v, from, to, text, key);
    if (out[key] !== v) changed = true;
  }
  return changed ? (out as T) : value;
}

/** The accounts Windows and macOS keep beside the files. */
function renamePeople({ users, groups }: LocalAccounts, from: string, to: string): LocalAccounts {
  const other = (name: string) => (name === from ? to : name);
  return {
    users: users.map((u) => (u.name === from ? { ...u, name: to, ...(u.full === from && { full: to }) } : u)),
    groups: groups.map((g) => (g.members.includes(from) ? { ...g, members: g.members.map(other) } : g)),
  };
}

/** `base` is the folder of the accounts: `home`, or `Users` in the macOS view. */
function renameState(state: TerminalState, base: string, from: string, to: string): TerminalState {
  // An exchange: a folder the learner makes under the other name is not mixed up with the home.
  const other = (name: string) => (name === from ? to : name === to ? from : name);
  // Linux mounts a USB key in a folder named after the account: `/media/user/CLE-USB`.
  const personal = (folder: string) => folder === base || folder === 'media';
  const path = (p: string[]) => (personal(p[0]) && p.length > 1 ? [p[0], other(p[1]), ...p.slice(2)] : p);
  const text = (vars: Record<string, string>) => renameDeep(vars, from, to, renameInText);
  const children = renameChildren(state.root.children, (node, name) => {
    const renamed = renameNode(node, from, to);
    if (!personal(name) || renamed.type !== 'directory') return renamed;
    return { ...renamed, children: renameChildren(renamed.children, (child) => child, other) };
  });
  const { previousCwd, git, otherRepos, activity, gitConfig, shellVars, envVars, localAccounts, passwords } = state;
  return {
    ...state,
    user: state.user === from ? to : state.user,
    root: { ...state.root, children },
    cwd: path(state.cwd),
    envVars: { ...text(envVars), ...(envVars.USER === from && { USER: to }) },
    ...(previousCwd && { previousCwd: path(previousCwd) }),
    ...(shellVars && { shellVars: text(shellVars) }),
    ...(gitConfig && { gitConfig: text(gitConfig) }),
    ...(git && { git: { ...renameDeep(git, from, to), ...(git.repoPath && { repoPath: path(git.repoPath) }) } }),
    ...(otherRepos && { otherRepos: otherRepos.map((g) => ({ ...renameDeep(g, from, to), ...(g.repoPath && { repoPath: path(g.repoPath) }) })) }),
    ...(localAccounts && { localAccounts: renamePeople(localAccounts, from, to) }),
    ...(passwords?.[from] && { passwords: Object.fromEntries(Object.entries(passwords).map(([name, lock]) => [name === from ? to : name, lock])) }),
    ...(activity && { activity: renameDeep(activity, from, to, renameLogins) }),
  };
}

/** The state as the learner's own machine shows it. */
export const toAccountView = (state: TerminalState, base: string): TerminalState =>
  state.account ? renameState(state, base, LESSON_ACCOUNT, state.account) : state;

/** Back to the stored shape; what the command left alone keeps its identity. */
export function fromAccountView(view: TerminalState, before: TerminalState, viewBefore: TerminalState, base: string): TerminalState {
  if (!before.account) return view;
  const after = renameState(view, base, before.account, LESSON_ACCOUNT);
  if (view.root === viewBefore.root) after.root = before.root;
  if (view.git && view.git === viewBefore.git) after.git = before.git;
  if (view.otherRepos === viewBefore.otherRepos) after.otherRepos = before.otherRepos;
  if (view.envVars === viewBefore.envVars) after.envVars = before.envVars;
  if (view.activity && view.activity === viewBefore.activity) after.activity = before.activity;
  return after;
}

/** What an exercise judges: the command and its output, as typed and printed under `user`. */
export function asLessonAccount<T extends { command: string; lines: OutputLine[]; state: TerminalState }>(ctx: T): T {
  const name = ctx.state.account;
  if (!name) return ctx;
  // A line that is only the name is the account when the command asks for it; elsewhere it is a word (`sort courses.txt`).
  const asksName = /\b(whoami|id|user|username)\b/i.test(ctx.command);
  const back = (text: string) => {
    if (!text.includes(name)) return text;
    if (asksName && text === name) return LESSON_ACCOUNT;
    return renameLogins(text, name, LESSON_ACCOUNT);
  };
  return {
    ...ctx,
    command: renameInCommand(ctx.command, name, LESSON_ACCOUNT),
    lines: ctx.lines.map((l) => (l.text.includes(name) ? { ...l, text: back(l.text) } : l)),
  };
}
