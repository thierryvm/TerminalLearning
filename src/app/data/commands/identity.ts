import { accountsOf, groupsOf, groupLine, memberships, passwdLine } from './accountFiles';
import { macAccounts } from './macAccounts';
import type { OutputLine, TerminalEnv, TerminalState } from './types';

/**
 * `id`, `groups` and `getent`: who the shell runs as, and what the machine
 * knows of an account. Linux: GNU coreutils 9.4 on Ubuntu 24.04, for an account
 * in the `sudo` group (the first account an installer creates is also in other
 * groups such as adm; left out here). macOS (BSD id) is abridged to the two
 * groups that matter: staff and admin.
 */
interface Who { uid: number; name: string; groups: [number, string][] }

function find(state: TerminalState, name: string, env: TerminalEnv): Who | undefined {
  if (env === 'macos') {
    if (name === 'root') return { uid: 0, name, groups: [[0, 'wheel']] };
    const { users, groups } = macAccounts(state);
    const user = users.find((u) => u.name === name);
    return user && { uid: user.id, name, groups: [[20, 'staff'], ...groups.filter((g) => g.members.includes(name)).map((g): [number, string] => [g.id, g.name])] };
  }
  const account = accountsOf(state).find((a) => a.name === name);
  return account && { uid: account.uid, name, groups: memberships(state, name).map((g) => [g.gid, g.name]) };
}

const out = (...texts: string[]): { lines: OutputLine[] } => ({ lines: texts.map((text) => ({ text, type: 'output' as const })) });
const fail = (text: string, status: number) => ({ lines: [{ text, type: 'error' as const }], status });
type Result = { lines: OutputLine[]; status?: number };

/** `asRoot`: under sudo the command runs as root. */
export function runId(args: string[], state: TerminalState, env: TerminalEnv, asRoot: boolean): Result {
  const options = args.filter((a) => a.startsWith('-')).join('').replace(/-/g, '');
  const names = args.filter((a) => !a.startsWith('-'));
  const bad = [...options].find((c) => !'ugGn'.includes(c));
  if (bad) {
    return { lines: [{ text: `id: invalid option -- '${bad}'`, type: 'error' }, { text: "Try 'id --help' for more information.", type: 'error' }], status: 1 };
  }
  const wanted = names[0] ?? (asRoot ? 'root' : state.user);
  const who = find(state, wanted, env);
  if (!who) return fail(`id: ‘${wanted}’: no such user`, 1);
  const named = options.includes('n');
  const [[gid, group]] = who.groups;
  if (options.includes('u')) return out(named ? who.name : String(who.uid));
  if (options.includes('g') && !options.includes('G')) return out(named ? group : String(gid));
  if (options.includes('G')) return out(who.groups.map(([id, name]) => (named ? name : String(id))).join(' '));
  return out(`uid=${who.uid}(${who.name}) gid=${gid}(${group}) groups=${who.groups.map(([id, name]) => `${id}(${name})`).join(',')}`);
}

/** `groups` alone lists; `groups lea` puts the name in front on Linux. */
export function runGroups(args: string[], state: TerminalState, env: TerminalEnv, asRoot: boolean): Result {
  if (!args.length) return runId(['-Gn'], state, env, asRoot);
  const results = args.map((name) => {
    const who = find(state, name, env);
    return who ? out(`${env === 'linux' ? `${name} : ` : ''}${who.groups.map(([, group]) => group).join(' ')}`) : fail(env === 'linux' ? `groups: ‘${name}’: no such user` : `id: ${name}: no such user`, 1);
  });
  return { lines: results.flatMap((r) => r.lines), status: results.some((r) => 'status' in r) ? 1 : 0 };
}

/** `getent passwd lea`, `getent group sudo`: the entry, or nothing and status 2. */
export function runGetent(args: string[], state: TerminalState): Result {
  const [database, ...keys] = args;
  if (!database) return fail('getent: wrong number of arguments', 1);
  if (database !== 'passwd' && database !== 'group') {
    return { lines: [{ text: 'Ici, getent lit deux listes : passwd (les comptes) et group (les groupes).', type: 'info' }], status: 0 };
  }
  const entries = database === 'passwd' ? accountsOf(state).map((a) => ({ name: a.name, id: a.uid, line: passwdLine(a) })) : groupsOf(state).map((g) => ({ name: g.name, id: g.gid, line: groupLine(g) }));
  if (!keys.length) return out(...entries.map((e) => e.line));
  const found = keys.map((k) => entries.find((e) => e.name === k || String(e.id) === k));
  return { ...out(...found.flatMap((e) => (e ? [e.line] : []))), status: found.every(Boolean) ? 0 : 2 };
}
