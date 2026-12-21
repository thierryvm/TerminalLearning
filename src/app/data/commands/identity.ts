/**
 * `id` — who the shell runs as. Linux values come from GNU coreutils 9.4 on
 * Ubuntu 24.04 for an account in the `sudo` group (the first account an
 * installer creates is also in other groups such as adm; left out here).
 * macOS (BSD id) is abridged to the two groups that matter: staff and admin.
 */
import type { OutputLine, TerminalEnv } from './types';

interface Account { uid: number; name: string; gid: number; group: string; groups: [number, string][] }

/** Accounts of /etc/passwd (`name:x:uid:gid:…`), each with its own group of the same name, as Ubuntu creates them. */
function passwdAccounts(passwd: string | undefined): Account[] {
  return (passwd ?? '').split('\n').flatMap((line) => {
    const [name, , uid, gid] = line.split(':');
    if (!name || !/^\d+$/.test(uid ?? '') || !/^\d+$/.test(gid ?? '')) return [];
    const group = gid === '65534' ? 'nogroup' : name;
    return [{ uid: Number(uid), name, gid: Number(gid), group, groups: [[Number(gid), group]] as [number, string][] }];
  });
}

function accounts(user: string, env: TerminalEnv, passwd?: string): Account[] {
  const me: Account = env === 'macos'
    ? { uid: 501, name: user, gid: 20, group: 'staff', groups: [[20, 'staff'], [80, 'admin']] }
    : { uid: 1000, name: user, gid: 1000, group: user, groups: [[1000, user], [27, 'sudo']] };
  const root: Account = env === 'macos'
    ? { uid: 0, name: 'root', gid: 0, group: 'wheel', groups: [[0, 'wheel']] }
    : { uid: 0, name: 'root', gid: 0, group: 'root', groups: [[0, 'root']] };
  const www: Account = { uid: 33, name: 'www-data', gid: 33, group: 'www-data', groups: [[33, 'www-data']] };
  const known = env === 'macos' ? [me, root] : [me, root, www];
  // The built-in accounts win: the learner's own groups (sudo) are not in /etc/passwd.
  return [...known, ...passwdAccounts(env === 'macos' ? undefined : passwd).filter((a) => !known.some((k) => k.name === a.name))];
}

const out = (...texts: string[]): { lines: OutputLine[] } => ({ lines: texts.map((text) => ({ text, type: 'output' as const })) });
const fail = (text: string, status: number) => ({ lines: [{ text, type: 'error' as const }], status });

/** `asRoot`: under sudo the command runs as root. `passwd`: the text of /etc/passwd, when the machine has one. */
export function runId(args: string[], user: string, env: TerminalEnv, asRoot: boolean, passwd?: string): { lines: OutputLine[]; status?: number } {
  const options = args.filter((a) => a.startsWith('-')).join('').replace(/-/g, '');
  const names = args.filter((a) => !a.startsWith('-'));
  const bad = [...options].find((c) => !'ugGn'.includes(c));
  if (bad) {
    return { lines: [{ text: `id: invalid option -- '${bad}'`, type: 'error' }, { text: "Try 'id --help' for more information.", type: 'error' }], status: 1 };
  }
  const list = accounts(user, env, passwd);
  const wanted = names[0] ?? (asRoot ? 'root' : user);
  const account = list.find((a) => a.name === wanted);
  if (!account) return fail(`id: ‘${wanted}’: no such user`, 1);
  const named = options.includes('n');
  if (options.includes('u')) return out(named ? account.name : String(account.uid));
  if (options.includes('g') && !options.includes('G')) return out(named ? account.group : String(account.gid));
  if (options.includes('G')) return out(account.groups.map(([id, name]) => (named ? name : String(id))).join(' '));
  const groups = account.groups.map(([id, name]) => `${id}(${name})`).join(',');
  return out(`uid=${account.uid}(${account.name}) gid=${account.gid}(${account.group}) groups=${groups}`);
}
