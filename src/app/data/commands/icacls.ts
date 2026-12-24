import type { DirectoryNode, FSNode, OutputLine, TerminalState } from './types';
import { withNode } from './gitTree';
import { same, windowsAccounts } from './localAccounts';

/**
 * `icacls`, the Windows tool that reads and changes access lists (ACLs).
 * The simulator keeps Unix modes, so one right is mapped: the write bit of
 * "others" is an explicit `BUILTIN\\Users:(M)` entry, the flaw a tester looks
 * for on a program run by SYSTEM. The other entries are the ones a file
 * inherits. `/grant`, `/remove` and `/inheritance` on the accounts and groups
 * of the machine are kept beside the file; nothing else reads them. `/reset` drops them. Any other
 * change prints a note instead of a false success.
 */

interface IcaclsDeps {
  /** Path in the simulated tree, and the node it names. */
  resolve: (path: string) => string[];
  node: (path: string) => FSNode | null;
}

interface IcaclsResult {
  lines: OutputLine[];
  root?: DirectoryNode;
  status: number;
}

const out = (text: string): OutputLine => ({ text, type: 'output' });
const summary = (ok: number, failed: number): OutputLine =>
  out(`Successfully processed ${ok} files; Failed processing ${failed} files`);

/** The built-in group of every account: by name, or by its SID (the only form that works in every language). */
const USERS = String.raw`(?:BUILTIN\\)?Users|\*S-1-5-32-545`;
const USERS_ONLY = new RegExp(`^(?:${USERS})$`, 'i');
const USERS_GRANT = new RegExp(String.raw`^(?:${USERS}):\(?(M)\)?$`, 'i');

const usersCanWrite = (node: FSNode): boolean => node.permissions[8] === 'w';

function withUsersWrite(node: FSNode, write: boolean): FSNode {
  const p = node.permissions;
  return { ...node, permissions: `${p.slice(0, 8)}${write ? 'w' : '-'}${p.slice(9)}` };
}

/** The entries `icacls` and `Get-Acl` list for a file. */
export function aclEntries(state: TerminalState, node: FSNode): string[] {
  return [
    ...(node.acl ?? []),
    // Explicit entries come before inherited ones, marked (I).
    ...(usersCanWrite(node) ? ['BUILTIN\\Users:(M)'] : []),
    ...(node.noInherit ? [] : [
      'NT AUTHORITY\\SYSTEM:(I)(F)',
      'BUILTIN\\Administrators:(I)(F)',
      ...(node.owner === state.user ? [`${state.user}:(I)(M)`] : []),
      'BUILTIN\\Users:(I)(RX)',
    ]),
  ];
}

/** What `/remove` or `/grant` does to the Users entry: gives write, takes it back, or something not simulated. */
function usersChange(option: string, value: string | undefined): 'write' | 'no-write' | undefined {
  const [name, mode] = option.toLowerCase().split(':');
  if (name === '/remove' && mode !== 'd' && value !== undefined && USERS_ONLY.test(value)) return 'no-write';
  return name === '/grant' && value !== undefined && USERS_GRANT.test(value) ? 'write' : undefined;
}

/** The full name `icacls` shows for an account or a group, or nothing when the machine does not know it. */
function principal(state: TerminalState, typed: string): string | undefined {
  const name = typed.replace(/^(?:\.|TERMINAL-LAB|BUILTIN|NT AUTHORITY)\\/i, '');
  if (same(name, 'SYSTEM')) return 'NT AUTHORITY\\SYSTEM';
  if (same(name, 'Everyone')) return 'Everyone';
  const { users, groups } = windowsAccounts(state);
  const group = groups.find((g) => same(g.name, name));
  if (group) return `${group.id < 1000 ? 'BUILTIN' : 'TERMINAL-LAB'}\\${group.name}`;
  const user = users.find((u) => same(u.name, name));
  return user && `TERMINAL-LAB\\${user.name}`;
}

type Change = Pick<FSNode, 'acl' | 'noInherit'>;
const RIGHT = /^((?:\((?:OI|CI|IO|NP)\))*)\(?(F|M|RX|R|W)\)?$/i;
const whose = (entry: string): string => entry.slice(0, entry.indexOf(':'));

/** `/inheritance:r /grant "compta:(OI)(CI)M" /remove lea`: the new entries, the name nobody bears, or nothing when it is not simulated. */
function entriesAfter(state: TerminalState, node: FSNode, options: string[]): Change | { unknown: string } | undefined {
  let acl = node.acl ?? [];
  let noInherit = node.noInherit;
  for (let i = 0; i < options.length; i++) {
    const option = options[i].toLowerCase();
    // Back to what the folder above gives, and nothing else.
    if (option === '/reset') { acl = []; noInherit = undefined; continue; }
    if (option === '/inheritance:r') { noInherit = true; continue; }
    if (option === '/inheritance:e') { noInherit = undefined; continue; }
    // Recursion and silence change nothing here: only the named folder is shown.
    if (/^\/[tcq]$/.test(option)) continue;
    const replaces = option === '/grant:r';
    const grants = replaces || option === '/grant';
    if (!grants && option !== '/remove' && option !== '/remove:g') return undefined;
    let used = 0;
    while (options[i + 1] && !options[i + 1].startsWith('/')) {
      const typed = options[++i];
      used++;
      const colon = typed.indexOf(':');
      const name = grants ? typed.slice(0, colon) : typed;
      const right = grants ? RIGHT.exec(typed.slice(colon + 1)) : null;
      if (grants && (colon < 1 || !right)) return undefined;
      const who = principal(state, name);
      if (!who) return { unknown: name };
      if (right) acl = [...acl.filter((e) => whose(e) !== who), `${who}:${right[1].toUpperCase()}(${right[2].toUpperCase()})`];
      else acl = acl.filter((e) => whose(e) !== who);
    }
    if (!used) return undefined;
  }
  return { acl: acl.length ? acl : undefined, noInherit };
}

export function runIcacls(state: TerminalState, args: string[], deps: IcaclsDeps): IcaclsResult {
  const target = args[0];
  const node = deps.node(target);
  if (!node) {
    return { lines: [{ text: `${target}: The system cannot find the file specified.`, type: 'error' }, summary(0, 1)], status: 2 };
  }
  if (args.length === 1) {
    const indent = ' '.repeat(target.length);
    return {
      lines: [...aclEntries(state, node).map((entry, i) => out(`${i ? indent : target} ${entry}`)), out(''), summary(1, 0)],
      status: 0,
    };
  }
  const change = usersChange(args[1], args[2]);
  if (!change || args.length > 3) {
    const after = entriesAfter(state, node, args.slice(1));
    if (!after) {
      return { lines: [{ text: 'Ici, icacls donne un droit (/grant "groupe:(OI)(CI)M"), le retire (/remove groupe) ou coupe l\'héritage (/inheritance:r).', type: 'info' }], status: 0 };
    }
    if ('unknown' in after) {
      return { lines: [{ text: `${after.unknown}: No mapping between account names and security IDs was done.`, type: 'error' }, summary(0, 1)], status: 1332 };
    }
    const base = args.some((a) => a.toLowerCase() === '/reset') ? withUsersWrite(node, false) : node;
    return { lines: [out(`processed file: ${target}`), summary(1, 0)], root: withNode(state.root, deps.resolve(target), { ...base, ...after }), status: 0 };
  }
  return {
    lines: [out(`processed file: ${target}`), summary(1, 0)],
    root: withNode(state.root, deps.resolve(target), withUsersWrite(node, change === 'write')),
    status: 0,
  };
}
