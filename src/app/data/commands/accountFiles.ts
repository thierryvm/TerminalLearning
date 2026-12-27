import { lookUp, withSystemFile } from './fsEdit';
import type { DirectoryNode, TerminalState } from './types';

/**
 * The accounts of a Linux machine, read from and written to /etc/passwd and
 * /etc/group, so that `cat`, `grep`, `id` and `getent` all tell the same story.
 * A machine without these files has Ubuntu's usual accounts.
 */
export interface Account { name: string; uid: number; gid: number; about: string; home: string; shell: string }
export interface Group { name: string; gid: number; members: string[] }

const PASSWD = ['etc', 'passwd'];
const GROUP = ['etc', 'group'];
const SHADOW = ['etc', 'shadow'];
const NOLOGIN = '/usr/sbin/nologin';
export const passwdText = (user: string): string => [
  'root:x:0:0:root:/root:/bin/bash', `daemon:x:1:1:daemon:/usr/sbin:${NOLOGIN}`, `www-data:x:33:33:www-data:/var/www:${NOLOGIN}`,
  `nobody:x:65534:65534:nobody:/nonexistent:${NOLOGIN}`, `sshd:x:110:65534::/run/sshd:${NOLOGIN}`, `${user}:x:1000:1000:${user}:/home/${user}:/bin/bash`,
].join('\n');
const SYSTEM_GROUPS = ['root:x:0:', 'daemon:x:1:', 'adm:x:4:', 'sudo:x:27:USER', 'www-data:x:33:', 'shadow:x:42:', 'users:x:100:', 'nogroup:x:65534:'];

const textOf = (root: DirectoryNode, path: string[]): string | undefined => { const node = lookUp(root, path); return node?.type === 'file' ? node.content : undefined; };

export function accountsOf(state: TerminalState): Account[] {
  return (textOf(state.root, PASSWD) ?? passwdText(state.user)).split('\n').flatMap((line) => {
    const [name, , uid, gid, about = '', home = '', shell = ''] = line.split(':');
    return name && /^\d+$/.test(uid ?? '') && /^\d+$/.test(gid ?? '') ? [{ name, uid: Number(uid), gid: Number(gid), about, home, shell }] : [];
  });
}

/** An /etc/passwd without its /etc/group (some lessons): each account has a group of its own name. */
export function groupsOf(state: TerminalState): Group[] {
  const text = textOf(state.root, GROUP);
  const lines = text !== undefined ? text.split('\n') : [
    ...SYSTEM_GROUPS.map((l) => l.replace('USER', state.standardAccount ? '' : state.user)),
    ...accountsOf(state).filter((a) => a.gid >= 1000 && a.gid < 60000).map((a) => `${a.name}:x:${a.gid}:`),
  ];
  return lines.flatMap((line) => {
    const [name, , gid, members = ''] = line.split(':');
    return name && /^\d+$/.test(gid ?? '') ? [{ name, gid: Number(gid), members: members.split(',').filter(Boolean) }] : [];
  });
}

/** Its own group first, then the others in the order of /etc/group, as `id` prints them. */
export function memberships(state: TerminalState, name: string): Group[] {
  const account = accountsOf(state).find((a) => a.name === name);
  const groups = groupsOf(state);
  const own = groups.find((g) => g.gid === account?.gid);
  const others = groups.filter((g) => g !== own && g.members.includes(name)).sort((a, b) => a.gid - b.gid);
  return account ? [own ?? { name: String(account.gid), gid: account.gid, members: [] }, ...others] : [];
}
export const inGroup = (state: TerminalState, user: string, group: string): boolean => memberships(state, user).some((g) => g.name === group);

export const passwdLine = (a: Account): string => `${a.name}:x:${a.uid}:${a.gid}:${a.about}:${a.home}:${a.shell}`;
export const groupLine = (g: Group): string => `${g.name}:x:${g.gid}:${g.members.join(',')}`;

export function withAccounts(state: TerminalState, accounts: Account[], groups: Group[]): TerminalState {
  const root = withSystemFile(withSystemFile(state.root, PASSWD, accounts.map(passwdLine).join('\n')), GROUP, groups.map(groupLine).join('\n'));
  return { ...state, root: withShadow(root, accounts) };
}

/** /etc/shadow, where the machine has one, lists the same accounts; a new one has no password yet (`!`). */
function withShadow(root: DirectoryNode, accounts: Account[]): DirectoryNode {
  const old = textOf(root, SHADOW);
  if (old === undefined) return root;
  const lines = new Map(old.split('\n').map((line) => [line.split(':')[0], line]));
  return withSystemFile(root, SHADOW, accounts.map((a) => lines.get(a.name) ?? `${a.name}:!:19800:0:99999:7:::`).join('\n'));
}

/** The first number free for both an account and its group. */
export function freeId(accounts: Account[], groups: Group[], from = 1000): number {
  const taken = new Set([...accounts.map((a) => a.uid), ...groups.map((g) => g.gid)]);
  let id = from;
  while (taken.has(id)) id += 1;
  return id;
}

/** A password was set or not, the account locked or not, or past its last day (`usermod -e 1`); nothing about the password itself is kept. */
export interface Lock { set: boolean; locked: boolean; expired?: boolean }
export const lockOf = (state: TerminalState, name: string): Lock =>
  state.passwords?.[name] ?? (name === state.user ? { set: true, locked: false } : { set: accountsOf(state).some((a) => a.name === name && a.uid >= 1000 && a.uid < 60000), locked: false });
export const withLock = (state: TerminalState, name: string, lock: Lock): TerminalState => ({ ...state, passwords: { ...state.passwords, [name]: lock } });
