import type { DirectoryNode, FSNode, OutputLine, TerminalState } from './types';
import { withNode } from './gitTree';

/**
 * `icacls`, the Windows tool that reads and changes access lists (ACLs).
 * The simulator keeps Unix modes, so one right is mapped: the write bit of
 * "others" is an explicit `BUILTIN\\Users:(M)` entry, the flaw a tester looks
 * for on a program run by SYSTEM. The other entries are the ones a file
 * inherits. Any other change prints a note instead of a false success.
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
    // Explicit entries come before inherited ones, marked (I).
    ...(usersCanWrite(node) ? ['BUILTIN\\Users:(M)'] : []),
    'NT AUTHORITY\\SYSTEM:(I)(F)',
    'BUILTIN\\Administrators:(I)(F)',
    ...(node.owner === state.user ? [`${state.user}:(I)(M)`] : []),
    'BUILTIN\\Users:(I)(RX)',
  ];
}

/** What `/remove` or `/grant` does to the Users entry: gives write, takes it back, or something not simulated. */
function usersChange(option: string, value: string | undefined): 'write' | 'no-write' | undefined {
  const [name, mode] = option.toLowerCase().split(':');
  if (name === '/remove' && mode !== 'd' && value !== undefined && USERS_ONLY.test(value)) return 'no-write';
  return name === '/grant' && value !== undefined && USERS_GRANT.test(value) ? 'write' : undefined;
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
    return { lines: [{ text: 'Ce terminal d\'entraînement ne simule que les droits du groupe Users : icacls fichier /remove:g Users.', type: 'info' }], status: 0 };
  }
  return {
    lines: [out(`processed file: ${target}`), summary(1, 0)],
    root: withNode(state.root, deps.resolve(target), withUsersWrite(node, change === 'write')),
    status: 0,
  };
}
