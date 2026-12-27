import { currentAccount } from './account';
import type { DirectoryNode, FSNode, OutputLine, TerminalEnv } from './types';
import { fileBytes } from './fileBytes';
import { humanSize } from './lsOptions';
import { getopt, notSimulated, type OptionSpec, type TextToolResult } from './textTools';

/**
 * How full the disk is and what fills it: `du`, `df` (GNU coreutils 9.4,
 * captured on 22 December 2026) and `Get-PSDrive` (PowerShell 7.7, in a window
 * of 80 columns). The disk of the simulator holds the system (a fixed part)
 * plus the learner's files: deleting a large one really frees space.
 *
 * macOS ships BSD versions; with no Mac to capture them, their layout follows
 * Apple's manual pages (columns of `df`, sizes on the left of `du -h`).
 */
const GIB = 1024 ** 3;
const flag = (key: string) => ({ key, valued: false });
const value = (key: string) => ({ key, valued: true });
const out = (text: string): OutputLine => ({ text, type: 'output' });
const err = (text: string): OutputLine => ({ text, type: 'error' });

export interface DiskDeps {
  env: TerminalEnv;
  root: DirectoryNode;
  /** The node at a typed path and its place in the tree, or null. */
  find: (typed: string) => { node: FSNode; path: string[] } | null;
  /** The account cannot open this folder. */
  denied: (node: FSNode) => boolean;
  /** A folder this account may not enter, and a path that goes through one. */
  closed: (node: FSNode) => boolean;
  behind: (typed: string) => boolean;
}

/** What a node takes on disk: whole blocks of 4 KB. A folder takes one on ext4, none on a Mac (APFS). */
const blocksOf = (node: FSNode, env: TerminalEnv): number =>
  node.type === 'directory' ? (env === 'linux' ? 4096 : 0) : Math.ceil(fileBytes(node.content) / 4096) * 4096;

export function treeBytes(node: FSNode, env: TerminalEnv): number {
  let sum = 0;
  const todo: FSNode[] = [node];
  for (let n = todo.pop(); n; n = todo.pop()) {
    sum += blocksOf(n, env);
    if (n.type === 'directory') for (const child of Object.values(n.children)) todo.push(child);
  }
  return sum;
}

/** BSD's humanize_number: rounded to the nearest, four characters wide, `B` below 1024. */
function bsdSize(bytes: number, suffix = ''): string {
  let n = bytes;
  let unit = 0;
  while (n >= 999.5 && unit < 5) { n /= 1024; unit++; }
  if (unit === 0) return `${n}${suffix ? 'Bi' : 'B'}`;
  return `${n < 9.95 ? n.toFixed(1) : Math.round(n)}${'KMGTP'[unit - 1]}${suffix}`;
}

// ─── du ──────────────────────────────────────────────────────────────────────

const DU_SPEC: OptionSpec = {
  flags: 'ashckmbS', valued: 'd', unsupported: 'DHLPXxltB0',
  long: { all: flag('a'), summarize: flag('s'), 'human-readable': flag('h'), total: flag('c'), bytes: flag('b'), 'max-depth': value('d'), 'separate-dirs': flag('S') },
  unsupportedLong: ['apparent-size', 'exclude', 'threshold', 'time', 'time-style', 'si', 'block-size', 'dereference', 'one-file-system', 'count-links', 'inodes', 'files0-from', 'null', 'exclude-from', 'no-dereference', 'dereference-args'],
};

export function runDu(args: string[], deps: DiskDeps): TextToolResult {
  const { env } = deps;
  const parsed = getopt('du', args, DU_SPEC);
  if ('status' in parsed) return parsed;
  const has = (key: string) => parsed.options.some((o) => o.key === key);
  const wrong = (text: string): TextToolResult => ({ lines: [err(`du: ${text}`), err("Try 'du --help' for more information.")], status: 1 });
  if (has('S')) return notSimulated('du', '-S');
  const asked = parsed.options.filter((o) => o.key === 'd').pop()?.value;
  if (asked !== undefined && !/^\d+$/.test(asked)) return wrong(`invalid maximum depth ‘${asked}’`);
  if (has('s') && has('a')) return wrong('cannot both summarize and show all entries');
  if (has('s') && asked !== undefined && Number(asked) > 0) return wrong(`warning: summarizing conflicts with --max-depth=${asked}`);
  const depth = has('s') ? 0 : asked === undefined ? Infinity : Number(asked);
  const unit = parsed.options.filter((o) => 'hkmb'.includes(o.key)).pop()?.key;
  const shown = (bytes: number): string => {
    if (unit === 'h') return env === 'macos' ? bsdSize(bytes).padStart(4) : humanSize(bytes);
    if (unit === 'b') return String(bytes);
    // Without a unit, Linux counts in KB and a Mac in half-KB.
    return String(Math.ceil(bytes / (unit === 'm' ? 1024 ** 2 : unit === 'k' || env === 'linux' ? 1024 : 512)));
  };
  // -b counts the bytes of the files rather than the blocks they take.
  const own = (node: FSNode) => (unit === 'b' ? (node.type === 'file' ? fileBytes(node.content) : 0) : blocksOf(node, env));

  const lines: OutputLine[] = [];
  const seen = new Set<string>();
  let status = 0;
  let total = 0;
  const walk = (node: FSNode, path: string[], name: string, level: number): number => {
    const key = path.join('/');
    // What was already counted is not counted twice (`du Documents .`).
    if (seen.has(key)) return 0;
    seen.add(key);
    let sum = own(node);
    if (node.type === 'directory') {
      if (deps.denied(node)) { lines.push(err(`du: cannot read directory '${name}': Permission denied`)); status = 1; }
      else if (deps.closed(node)) {
        for (const child of Object.keys(node.children)) lines.push(err(`du: cannot access '${name.replace(/\/$/, '')}/${child}': Permission denied`));
        if (Object.keys(node.children).length) status = 1;
      } else for (const [child, n] of Object.entries(node.children)) sum += walk(n, [...path, child], `${name.replace(/\/$/, '')}/${child}`, level + 1);
    }
    if (level === 0 || (level <= depth && (node.type === 'directory' || has('a')))) lines.push(out(`${shown(sum)}\t${name}`));
    return sum;
  };
  for (const typed of parsed.operands.length ? parsed.operands : ['.']) {
    const found = deps.find(typed);
    if (deps.behind(typed)) { lines.push(err(env === 'macos' ? `du: ${typed}: Permission denied` : `du: cannot access '${typed}': Permission denied`)); status = 1; }
    else if (found) total += walk(found.node, found.path, typed, 0);
    else { lines.push(err(env === 'macos' ? `du: ${typed}: No such file or directory` : `du: cannot access '${typed}': No such file or directory`)); status = 1; }
  }
  if (has('c')) lines.push(out(`${shown(total)}\ttotal`));
  return { lines, status };
}

// ─── df ──────────────────────────────────────────────────────────────────────

/** The disk of each simulated machine, and what its system takes before the learner's files. */
const DISKS: Record<TerminalEnv, { total: number; system: number }> = {
  linux: { total: 41_152_736 * 1024, system: 21.4 * GIB },
  macos: { total: 228.27 * GIB, system: 171.2 * GIB },
  windows: { total: 237.3 * GIB, system: 142.6 * GIB },
};

/** What is plugged in: `/media/user/CLE-USB`, `/Volumes/CLE-USB`, `E:\\`. A key of 32 GB, formatted for every system. */
const KEY_TOTAL = 28.9 * GIB;
interface PluggedKey { path: string[]; node: DirectoryNode; used: number }
function pluggedKeys(root: DirectoryNode, env: TerminalEnv): PluggedKey[] {
  const at = env === 'linux' ? ['media', currentAccount()] : env === 'macos' ? ['Volumes'] : [];
  let folder: FSNode | undefined = root;
  for (const name of at) folder = folder?.type === 'directory' ? folder.children[name] : undefined;
  if (folder?.type !== 'directory') return [];
  return Object.entries(folder.children).flatMap(([name, node]) =>
    (node.type === 'directory' && (env !== 'windows' || /^[A-Z]:$/.test(name)) ? [{ path: [...at, name], node, used: treeBytes(node, env) }] : []));
}

function diskOf(root: DirectoryNode, env: TerminalEnv): { total: number; used: number; free: number } {
  const { total, system } = DISKS[env];
  const used = Math.min(total, system + treeBytes(root, env) - pluggedKeys(root, env).reduce((sum, k) => sum + k.used, 0));
  return { total, used, free: total - used };
}

const DF_SPEC: OptionSpec = {
  flags: 'hkT', valued: '', unsupported: 'aBHilmPtxvgI',
  long: { 'human-readable': flag('h'), 'print-type': flag('T') },
  unsupportedLong: ['all', 'block-size', 'si', 'inodes', 'local', 'no-sync', 'output', 'portability', 'sync', 'total', 'type', 'exclude-type'],
};

interface Mount { source: string; type: string; total: number; used: number; free: number; at: string }

export function runDf(args: string[], deps: DiskDeps): TextToolResult {
  const { env } = deps;
  const parsed = getopt('df', args, DF_SPEC);
  if ('status' in parsed) return parsed;
  const has = (key: string) => parsed.options.some((o) => o.key === key);
  if (env === 'macos' && has('T')) return notSimulated('df', '-T');
  const disk = diskOf(deps.root, env);
  const main: Mount = env === 'macos'
    ? { source: '/dev/disk3s5', type: 'apfs', ...disk, at: '/System/Volumes/Data' }
    : { source: '/dev/sda1', type: 'ext4', ...disk, at: '/' };
  const memory = (at: string, total: number, used: number): Mount => ({ source: 'tmpfs', type: 'tmpfs', total, used, free: total - used, at });
  const all: Mount[] = env === 'macos'
    ? [{ source: '/dev/disk3s1s1', type: 'apfs', total: disk.total, used: 10.2 * GIB, free: disk.free, at: '/' }, main]
    : [memory('/run', 400_996 * 1024, 1_108 * 1024), main, memory('/dev/shm', 2_004_976 * 1024, 0)];

  const keys = pluggedKeys(deps.root, env).map((k, i): Mount & { path: string[] } => (
    { source: env === 'macos' ? `/dev/disk${4 + i}s1` : `/dev/sd${'bcdefg'[i] ?? 'h'}1`, type: 'exfat', total: KEY_TOTAL, used: k.used, free: KEY_TOTAL - k.used, at: `/${k.path.join('/')}`, path: k.path }));
  all.push(...keys);

  const errors: OutputLine[] = [];
  let rows = all;
  if (parsed.operands.length) {
    rows = [];
    for (const typed of parsed.operands) {
      const found = deps.find(typed);
      if (found) rows.push(keys.find((k) => k.path.every((name, i) => found.path[i] === name)) ?? main);
      else errors.push(err(env === 'macos' ? `df: ${typed}: No such file or directory` : `df: ${typed}: No such file or directory`));
    }
    if (!rows.length) return { lines: errors, status: 1 };
  }
  const percent = (m: Mount) => `${m.used ? Math.ceil((m.used / (m.used + m.free)) * 100) : 0}%`;
  const human = has('h');
  const table = env === 'macos' ? bsdTable(rows, human, percent) : gnuTable(rows, human, has('T'), percent);
  return { lines: [...errors, ...table.map(out)], status: errors.length ? 1 : 0 };
}

/** GNU's table: each column as wide as its widest cell, with the minimum widths coreutils sets. */
function gnuTable(rows: Mount[], human: boolean, withType: boolean, percent: (m: Mount) => string): string[] {
  const size = (bytes: number) => (human ? (bytes ? humanSize(bytes) : '0') : String(Math.ceil(bytes / 1024)));
  const head = ['Filesystem', 'Type', human ? 'Size' : '1K-blocks', 'Used', human ? 'Avail' : 'Available', 'Use%', 'Mounted on'];
  const cells = [head, ...rows.map((m) => [m.source, m.type, size(m.total), size(m.used), size(m.free), percent(m), m.at])];
  const least = [14, 4, 5, 5, 5, 4, 0];
  const width = head.map((_, i) => Math.max(least[i], ...cells.map((c) => c[i].length)));
  return cells.map((c) => c
    .flatMap((cell, i) => (i === 1 && !withType ? [] : [i < 2 ? cell.padEnd(width[i]) : i === 6 ? cell : cell.padStart(width[i])]))
    .join(' '));
}

function bsdTable(rows: Mount[], human: boolean, percent: (m: Mount) => string): string[] {
  const name = Math.max(10, ...rows.map((m) => m.source.length));
  const width = human ? 7 : 9;
  const size = (bytes: number) => (human ? bsdSize(bytes, 'i') : String(Math.ceil(bytes / 512))).padStart(width);
  const inodes = (m: Mount): string[] => [m.at === '/' ? '404k' : '1.6M', '390M', '0%'];
  return [
    `${'Filesystem'.padEnd(name)} ${(human ? 'Size' : '512-blocks').padStart(width)} ${'Used'.padStart(width)} ${(human ? 'Avail' : 'Available').padStart(width)} Capacity iused ifree %iused  Mounted on`,
    ...rows.map((m) => {
      const [used, free, share] = inodes(m);
      return `${m.source.padEnd(name)} ${size(m.total)} ${size(m.used)} ${size(m.free)} ${percent(m).padStart(6)}   ${used.padStart(5)} ${free.padStart(5)} ${share.padStart(5)}   ${m.at}`;
    }),
  ];
}

// ─── Get-PSDrive ─────────────────────────────────────────────────────────────

/** The drive of the simulated PC; the others (Env, HKLM…) are named, not listed. */
export function runGetPsDrive(root: DirectoryNode, args: string[]): TextToolResult {
  const named = args.filter((a, i) => !a.startsWith('-') && !/^-(psp|scope)/i.test(args[i - 1] ?? ''));
  const option = args.find((a) => a.startsWith('-') && !/^-(n(a(me?)?)?|psp\w*)$/i.test(a));
  if (option) return notSimulated('Get-PSDrive', option);
  const keys = pluggedKeys(root, 'windows').map((k) => ({ letter: k.path[0][0], used: k.used, free: KEY_TOTAL - k.used }));
  const wrong = named.find((n) => !/^c:?$/i.test(n) && !keys.some((k) => k.letter === n[0].toUpperCase() && /^.:?$/.test(n)));
  // A drive is named without its colon: `C`, not `C:`.
  const missing = wrong ?? named.find((n) => n.includes(':'));
  if (missing) {
    return { lines: [err(`Get-PSDrive: Cannot find drive. A drive with the name '${missing}' does not exist.`)], status: 1 };
  }
  const { used, free } = diskOf(root, 'windows');
  const gb = (bytes: number) => (bytes / GIB).toFixed(2).padStart(13);
  return {
    lines: [
      '',
      'Name           Used (GB)     Free (GB) Provider      Root',
      '----           ---------     --------- --------      ----',
      ...[{ letter: 'C', used, free }, ...keys].filter((d) => !named.length || named.some((n) => n.toUpperCase() === d.letter))
        .map((d) => `${d.letter}          ${gb(d.used)} ${gb(d.free)} FileSystem    ${d.letter}:\\`),
      '',
    ].map(out),
    status: 0,
  };
}

/** A number as PowerShell writes a [double]: 15 significant digits, no useless zero. */
export const psNumber = (n: number): string => String(Number(n.toPrecision(15)));
