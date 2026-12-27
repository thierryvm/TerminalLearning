import type { LocalAccounts } from './localAccounts';
import { strftime } from './dateFormat';
import { nowOf } from './machine';
import type { TextToolResult } from './textTools';
import type { DirectoryNode, OutputLine, TerminalState } from './types';

/**
 * The accounts of a Mac: `sysadminctl` makes and removes them, `dseditgroup`
 * puts them in groups, `dscl` reads the directory they are kept in. Written
 * from Apple's manual pages; the exact wording was not captured on a Mac.
 */
const BASE = (me: string, admin: boolean): LocalAccounts => ({
  users: [{ name: me, about: '', full: me, enabled: true, id: 501 }],
  groups: [{ name: 'admin', about: 'Administrators', members: admin ? ['root', me] : ['root'], id: 80 }, { name: 'staff', about: 'Staff', members: ['root'], id: 20 }],
});
export const macAccounts = (state: TerminalState): LocalAccounts => state.localAccounts ?? BASE(state.user, !state.standardAccount);
const SYSTEM = ['_www', 'daemon', 'nobody', 'root'];

type Result = TextToolResult & { state: TerminalState };
const out = (text: string): OutputLine => ({ text, type: 'output' });
const err = (text: string): OutputLine => ({ text, type: 'error' });
const says = (text: string): OutputLine => ({ text, type: 'info' });

export function runSysadminctl(state: TerminalState, args: string[], asRoot: boolean): Result {
  const only = (status: number, ...lines: OutputLine[]): Result => ({ lines, status, state });
  const stamp = strftime(new Date(nowOf(state)), '%Y-%m-%d %H:%M:%S');
  const log = (text: string): OutputLine => says(`${stamp}.402 sysadminctl[2841:51207] ${text}`);
  const value = (option: string): string | undefined => { const i = args.indexOf(option); return i >= 0 ? args[i + 1] : undefined; };
  const accounts = macAccounts(state);
  const add = value('-addUser');
  const gone = value('-deleteUser');
  if (!add && !gone) return only(0, says('Ici, sysadminctl crée un compte (-addUser nom -fullName "Nom complet" -password -) ou le supprime (-deleteUser nom).'));
  if (!asRoot) return only(1, log('Operation is not permitted without secure token unlock.'));
  if (gone) {
    const user = accounts.users.find((u) => u.name === gone);
    if (!user || gone === state.user) return only(1, log(user ? `Can't delete user ${gone}: it is logged in.` : `User ${gone} does not exist.`));
    const users = state.root.children.Users ?? state.root.children.home;
    const base = state.root.children.Users ? 'Users' : 'home';
    const children = users?.type === 'directory' ? { ...users.children } : {};
    if (!args.includes('-keepHome')) delete children[gone];
    const root = users?.type === 'directory' ? { ...state.root, children: { ...state.root.children, [base]: { ...users, children } } } : state.root;
    return { ...only(0, log(`Killing all processes for UID ${user.id}`), ...(args.includes('-keepHome') ? [] : [log(`Removing ${gone}'s home at /Users/${gone}`)]), log(`Deleting record for ${gone}`)),
      state: { ...state, root, localAccounts: { users: accounts.users.filter((u) => u !== user), groups: accounts.groups.map((g) => ({ ...g, members: g.members.filter((m) => m !== gone) })) } } };
  }
  if (accounts.users.some((u) => u.name === add) || SYSTEM.includes(add!)) return only(1, log(`User ${add} already exists.`));
  if (!/^[a-z][a-z0-9_-]{0,30}$/.test(add!)) return only(1, log(`Invalid user name: ${add}`));
  const id = Math.max(...accounts.users.map((u) => u.id)) + 1;
  const made = { name: add!, about: '', full: value('-fullName') ?? add!, enabled: true, id };
  const admins = accounts.groups.map((g) => (g.name === 'admin' && args.includes('-admin') ? { ...g, members: [...g.members, add!] } : g));
  const base = state.root.children.Users ? 'Users' : 'home';
  const users = state.root.children[base];
  const home: DirectoryNode = { type: 'directory', children: {}, permissions: 'drwxr-x---', owner: add!, group: 'staff' };
  const root = users?.type === 'directory' ? { ...state.root, children: { ...state.root.children, [base]: { ...users, children: { ...users.children, [add!]: home } } } } : state.root;
  return { ...only(0, ...(value('-password') === undefined ? [log('No clear text password or interactive option was specified (adduser, change/reset password will not allow user to use FDE) !')] : []),
    log('----------------------------'), log('Creating user record…'), log(`Assigning UID: ${id}`), log('Creating home directory at /Users/' + add), log('----------------------------')),
  state: { ...state, root, localAccounts: { users: [...accounts.users, made], groups: admins } } };
}

export function runDseditgroup(state: TerminalState, args: string[], asRoot: boolean): Result {
  const only = (status: number, ...lines: OutputLine[]): Result => ({ lines, status, state });
  const value = (option: string): string | undefined => { const i = args.indexOf(option); return i >= 0 ? args[i + 1] : undefined; };
  const valued = new Set(['-o', '-a', '-d', '-t', '-m', '-n', '-r', '-i', '-u']);
  const name = args.filter((a, i) => !a.startsWith('-') && !valued.has(args[i - 1] ?? '')).pop();
  const accounts = macAccounts(state);
  const what = value('-o') ?? 'read';
  const group = accounts.groups.find((g) => g.name === name);
  const known = (who: string) => accounts.users.some((u) => u.name === who) || SYSTEM.includes(who);
  const save = (groups: LocalAccounts['groups'], ...lines: OutputLine[]): Result => ({ lines, status: 0, state: { ...state, localAccounts: { ...accounts, groups } } });
  if (!name) return only(64, err('usage: dseditgroup -o create|delete|edit|checkmember|read [-a member | -d member] [-t user] group'));
  if (what === 'create') {
    if (!asRoot) return only(77, err('You are not allowed to create this group'), err('Error: eDSPermissionError'));
    if (group) return only(73, says('Create called on existing record - do you really want to overwrite, y or n : n'));
    return save([...accounts.groups, { name, about: '', members: [], id: 501 + accounts.groups.length }]);
  }
  if (!group) return only(67, err('Group not found.'));
  const who = value('-a') ?? value('-d') ?? value('-m');
  if (what === 'checkmember') {
    const asked = who ?? state.user;
    if (!known(asked)) return only(67, err('Record not found.'));
    // Every account of the Mac has `staff` as its main group.
    const inside = group.members.includes(asked) || name === 'staff';
    return only(inside ? 0 : 67, out(inside ? `yes ${asked} is a member of ${name}` : `no ${asked} is NOT a member of ${name}`));
  }
  if (what === 'read') return only(0, ...[`dsAttrTypeStandard:GroupMembership -`, ...group.members.map((m) => `\t\t${m}`), `dsAttrTypeStandard:RecordName -`, `\t\t${group.name}`, `dsAttrTypeStandard:PrimaryGroupID -`, `\t\t${group.id}`].map(out));
  if (!asRoot) return only(77, err('You are not allowed to edit this group'));
  if (what === 'delete') return save(accounts.groups.filter((g) => g !== group));
  if (what !== 'edit' || !who) return only(64, says('Ici, dseditgroup connaît -o create, -o delete, -o edit -a compte -t user, -o edit -d compte -t user et -o checkmember -m compte.'));
  if (!known(who)) return only(67, err('Record not found.'));
  const members = group.members.filter((m) => m !== who);
  return save(accounts.groups.map((g) => (g === group ? { ...g, members: value('-a') ? [...members, who] : members } : g)));
}

export function runDscl(state: TerminalState, args: string[]): TextToolResult {
  const words = args.filter((a) => a !== '.' && a !== '/Local/Default').map((a, i) => (i === 0 ? a.replace(/^-/, '') : a));
  const accounts = macAccounts(state);
  const [verb, path = '', ...keys] = words;
  const [, kind, name] = path.split('/');
  if ((verb === 'list' || verb === 'ls') && kind === 'Users') return { lines: [...SYSTEM, ...accounts.users.map((u) => u.name)].sort().map(out), status: 0 };
  if ((verb === 'list' || verb === 'ls') && kind === 'Groups') return { lines: [...accounts.groups.map((g) => g.name), 'wheel', 'everyone'].sort().map(out), status: 0 };
  if (verb === 'read' && name) {
    const user = kind === 'Users' ? accounts.users.find((u) => u.name === name) : undefined;
    const group = kind === 'Groups' ? accounts.groups.find((g) => g.name === name) : undefined;
    const fields: [string, string][] = user
      ? [['NFSHomeDirectory', `/Users/${name}`], ['PrimaryGroupID', '20'], ['RealName', user.full ?? name], ['RecordName', name], ['UniqueID', String(user.id)], ['UserShell', '/bin/zsh']]
      : group ? [['GroupMembership', group.members.join(' ')], ['PrimaryGroupID', String(group.id)], ['RecordName', name]] : [];
    if (!fields.length) return { lines: [err('<dscl_cmd> DS Error: -14136 (eDSRecordNotFound)')], status: 56 };
    return { lines: fields.filter(([k]) => !keys.length || keys.includes(k)).map(([k, v]) => out(`${k}: ${v}`)), status: 0 };
  }
  return { lines: [says('Ici, dscl lit les comptes et les groupes : dscl . -list /Users, dscl . -read /Users/lea, dscl . -read /Groups/staff.')], status: 0 };
}

/** `passwd` on a Mac only changes a password: Apple's has no -l nor -S. */
export function macPasswd(state: TerminalState, args: string[], asRoot: boolean): TextToolResult {
  if (args.some((a) => a.startsWith('-'))) return { lines: [err('usage: passwd [-i infosystem] [-l location] [-u authname] [name]')], status: 1 };
  const name = args[0] ?? (asRoot ? 'root' : state.user);
  if (name !== 'root' && !macAccounts(state).users.some((u) => u.name === name)) return { lines: [err(`passwd: Unknown user name '${name}'.`)], status: 1 };
  if (!asRoot && name !== state.user) return { lines: [err('passwd: Permission denied')], status: 1 };
  return { lines: [`Changing password for ${name}.`, ...(asRoot ? [] : ['Old password:']), 'New password:', 'Retype new password:'].map(says), status: 0 };
}
