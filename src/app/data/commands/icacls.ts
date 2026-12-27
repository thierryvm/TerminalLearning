import type { DirectoryNode, FSNode, OutputLine, TerminalState } from './types';
import { nodeAt, withNode } from './gitTree';
import { same, windowsAccounts } from './localAccounts';

/**
 * `icacls`, the Windows tool that reads and changes access lists (ACLs).
 * The simulator keeps Unix modes, so one right is mapped: the write bit of
 * "others" is an explicit `BUILTIN\\Users:(M)` entry, the flaw a tester looks
 * for on a program run by SYSTEM. The other entries are the ones a file
 * inherits: in a profile (`C:\\Users\\name`), SYSTEM, the administrators and the
 * account itself; elsewhere on the disk, every account may read too.
 * `/grant`, `/deny`, `/remove` and `/inheritance` on the accounts and groups of the machine
 * are kept beside the file, and what it contains inherits them. `/reset` drops them. Any other
 * change prints a note instead of a false success. How rights add up and in what
 * order they are listed was captured on Windows 11, 26 December 2026.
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
const USERS_WRITE = 'BUILTIN\\Users:(M)';

const usersCanWrite = (node: FSNode): boolean => node.permissions[8] === 'w';

function withUsersWrite(node: FSNode, write: boolean): FSNode {
  const p = node.permissions;
  return { ...node, permissions: `${p.slice(0, 8)}${write ? 'w' : '-'}${p.slice(9)}` };
}

/**
 * What the folders above give: `(OI)` entries go down to files, `(CI)` ones to
 * folders, up to the first folder that stopped inheriting (captured on
 * Windows 11, 26 December 2026). `cut` says that such a folder was met.
 */
function fromAbove(state: TerminalState, node: FSNode, path: string[]): { entries: string[]; cut: boolean } {
  const entries: string[] = [];
  if (node.noInherit) return { entries, cut: true };
  for (let i = path.length - 1; i > 0; i--) {
    const folder = nodeAt(state.root, path.slice(0, i));
    for (const entry of folder?.acl ?? []) {
      const [, who, flags, right] = /^([^:]+):((?:\((?:OI|CI|IO|NP)\))*)(.+)$/.exec(entry) ?? [];
      if (flags?.includes(node.type === 'directory' ? '(CI)' : '(OI)')) entries.push(`${who}:(I)${node.type === 'directory' ? flags : ''}${right}`);
    }
    if (folder?.noInherit) return { entries, cut: true };
  }
  return { entries, cut: false };
}

/** The entries of the file itself, `Users:(M)` included, kept as the write bit of « others ». */
const ownEntries = (node: FSNode): string[] => [...(node.acl ?? []), ...(usersCanWrite(node) ? [USERS_WRITE] : [])];

const denialsFirst = (entries: string[]): string[] => {
  const denied = (e: string) => e.includes('(DENY)');
  return [...entries.filter(denied), ...entries.filter((e) => !denied(e))];
};

/** The entries `icacls` and `Get-Acl` list for the file or folder at `path`. */
export function aclEntries(state: TerminalState, node: FSNode, path: string[]): string[] {
  const { entries, cut } = fromAbove(state, node, path);
  const mark = node.type === 'directory' ? '(I)(OI)(CI)' : '(I)';
  const inProfile = path[0] === 'home' && path.length > 1;
  const base = inProfile
    ? [`TERMINAL-LAB\\${path[1]}:${mark}(F)`]
    : [...(node.owner === state.user ? [`TERMINAL-LAB\\${state.user}:${mark}(M)`] : []), `BUILTIN\\Users:${mark}(RX)`];
  return [
    // Refusals first, then the entries of the file, then the inherited ones, marked (I).
    ...denialsFirst(ownEntries(node)),
    ...denialsFirst(entries),
    ...(cut ? [] : [`NT AUTHORITY\\SYSTEM:${mark}(F)`, `BUILTIN\\Administrators:${mark}(F)`, ...base]),
  ];
}

/** The full name `icacls` shows for an account or a group, or nothing when the machine does not know it. */
function principal(state: TerminalState, typed: string): string | undefined {
  const name = typed.replace(/^(?:\.|TERMINAL-LAB|BUILTIN|NT AUTHORITY)\\/i, '');
  if (same(name, 'SYSTEM')) return 'NT AUTHORITY\\SYSTEM';
  if (same(name, 'Everyone')) return 'Everyone';
  if (USERS_ONLY.test(name)) return 'BUILTIN\\Users';
  const { users, groups } = windowsAccounts(state);
  const group = groups.find((g) => same(g.name, name));
  if (group) return `${group.id < 1000 ? 'BUILTIN' : 'TERMINAL-LAB'}\\${group.name}`;
  const user = users.find((u) => same(u.name, name));
  return user && `TERMINAL-LAB\\${user.name}`;
}

type Change = Pick<FSNode, 'acl' | 'noInherit'>;
const RIGHT = /^((?:\((?:OI|CI|IO|NP)\))*)\(?((?:F|M|RX|R|W|D)(?:,(?:F|M|RX|R|W|D))*)\)?$/i;
/** What each letter holds: read, execute, write, delete, and the control that only (F) gives. */
const HOLDS: Record<string, string> = { R: 'r', RX: 'rx', W: 'w', D: 'd', M: 'rxwd', F: 'rxwdc' };
const held = (right: string): Set<string> => new Set(right.split(',').flatMap((l) => [...HOLDS[l]]));
function named(has: Set<string>): string | undefined {
  if (has.has('c')) return 'F';
  if ([...HOLDS.M].every((h) => has.has(h))) return 'M';
  const parts = [has.has('x') ? 'RX' : has.has('r') ? 'R' : '', has.has('w') ? 'W' : '', has.has('d') ? 'D' : ''].filter(Boolean);
  return parts.length ? parts.join(',') : undefined;
}
interface Entry { who: string; flags: string; deny: boolean; right: string }
const entryOf = (text: string): Entry => {
  const [, who, flags, deny, right] = /^([^:]+):((?:\((?:OI|CI|IO|NP)\))*)(\(DENY\))?\(([^)]*)\)$/.exec(text) ?? [text, text, '', '', ''];
  return { who, flags, deny: Boolean(deny), right };
};
const written = (e: Entry): string => `${e.who}:${e.flags}${e.deny ? '(DENY)' : ''}(${e.right})`;

/** Rights add up with those the account has for the same extent; a refusal takes them out of its grants. */
function withEntry(acl: string[], added: Entry): string[] {
  const entries = acl.map(entryOf);
  const twin = entries.find((e) => e.who === added.who && e.flags === added.flags && e.deny === added.deny);
  const right = named(new Set([...held(added.right), ...(twin ? held(twin.right) : [])])) ?? added.right;
  const others = entries.filter((e) => e !== twin).flatMap((e) => {
    if (e.who !== added.who || e.flags !== added.flags || e.deny === added.deny || e.right === 'F') return [e];
    const left = named(new Set([...held(e.right)].filter((h) => !held(added.right).has(h))));
    return left ? [{ ...e, right: left }] : [];
  });
  const place = twin ? entries.filter((e) => others.includes(e) || e === twin).indexOf(twin) : others.length;
  return [...others.slice(0, place), { ...added, right }, ...others.slice(place)].map(written);
}

/** `/inheritance:r /grant "compta:(OI)(CI)M" /remove lea`: the new entries, the name nobody bears, or nothing when it is not simulated. */
function entriesAfter(state: TerminalState, node: FSNode, options: string[]): Change | { unknown: string } | undefined {
  let acl = ownEntries(node);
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
    const deny = option === '/deny';
    const gives = replaces || deny || option === '/grant';
    if (!gives && !/^\/remove(?::[gd])?$/.test(option)) return undefined;
    // `/remove` takes both kinds of entry, `:g` the grants only, `:d` the refusals only.
    const removed = (e: Entry): boolean => (option.endsWith(':g') ? !e.deny : option.endsWith(':d') ? e.deny : true);
    let used = 0;
    while (options[i + 1] && !options[i + 1].startsWith('/')) {
      const typed = options[++i];
      used++;
      const colon = typed.indexOf(':');
      const name = gives ? typed.slice(0, colon) : typed;
      const right = gives ? RIGHT.exec(typed.slice(colon + 1)) : null;
      if (gives && (colon < 1 || !right)) return undefined;
      const who = principal(state, name);
      if (!who) return { unknown: name };
      if (!right) acl = acl.filter((e) => entryOf(e).who !== who || !removed(entryOf(e)));
      else {
        if (replaces) acl = acl.filter((e) => entryOf(e).who !== who || entryOf(e).deny);
        acl = withEntry(acl, { who, flags: right[1].toUpperCase(), deny, right: named(held(right[2].toUpperCase())) ?? right[2].toUpperCase() });
      }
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
    const entries = aclEntries(state, node, deps.resolve(target));
    return {
      // An empty list still prints the name: nobody has any right left.
      lines: [...(entries.length ? entries : ['']).map((entry, i) => out(`${i ? indent : target} ${entry}`)), out(''), summary(1, 0)],
      status: 0,
    };
  }
  // The rights of a file belong to its owner and to the administrators.
  if (state.standardAccount && node.owner !== state.user) return { lines: [{ text: `${target}: Access is denied.`, type: 'error' }, summary(0, 1)], status: 5 };
  const after = entriesAfter(state, node, args.slice(1));
  if (!after) {
    return { lines: [{ text: 'Ici, icacls donne un droit (/grant "groupe:(OI)(CI)M"), le refuse (/deny), retire un compte (/remove groupe) ou coupe l\'héritage (/inheritance:r).', type: 'info' }], status: 0 };
  }
  if ('unknown' in after) {
    return { lines: [{ text: `${after.unknown}: No mapping between account names and security IDs was done.`, type: 'error' }, summary(0, 1)], status: 1332 };
  }
  const write = after.acl?.includes(USERS_WRITE) ?? false;
  const acl = after.acl?.filter((e) => e !== USERS_WRITE);
  const changed: FSNode = { ...withUsersWrite(node, write), acl: acl?.length ? acl : undefined, noInherit: after.noInherit };
  return { lines: [out(`processed file: ${target}`), summary(1, 0)], root: withNode(state.root, deps.resolve(target), changed), status: 0 };
}
