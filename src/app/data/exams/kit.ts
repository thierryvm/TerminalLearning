/**
 * What every épreuve is built with: a seeded draw, a work folder placed in
 * the learner's home, and readers of the final state that do not care about
 * the tool used (line endings, quotes of a CSV export, a path before a name).
 * Pure and synchronous: the browser and the server's replay both run it.
 */
import { unpack } from '../commands/archivePack';
import { childOf, readTree } from '../commands/gitTree';
import type { DirectoryNode, FSNode, FileNode, TerminalEnv, TerminalState } from '../commands/types';

// ─── Seeded randomness ───────────────────────────────────────────────────────

/** FNV-1a 32 bits: a seed string becomes a number. */
export function hash32(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** mulberry32: small, fast, and the same in every JavaScript engine. */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The draws of one attempt, always in the same order for the same seed. */
export interface Draw {
  int: (min: number, max: number) => number;
  pick: <T>(list: readonly T[]) => T;
  /** `n` different items, in random order. */
  some: <T>(list: readonly T[], n: number) => T[];
  shuffle: <T>(list: readonly T[]) => T[];
  /** Four letters or digits that tell a work folder from another. */
  code: () => string;
}

export function drawFrom(seed: string): Draw {
  const r = rng(hash32(seed));
  const int = (min: number, max: number) => min + Math.floor(r() * (max - min + 1));
  const pick = <T,>(list: readonly T[]) => list[Math.floor(r() * list.length)];
  const shuffle = <T,>(list: readonly T[]) => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  return {
    int,
    pick,
    shuffle,
    some: (list, n) => shuffle(list).slice(0, n),
    code: () => Array.from({ length: 4 }, () => pick([...'abcdefghjkmnpqrstuvwxyz23456789'])).join(''),
  };
}

// ─── The work folder ─────────────────────────────────────────────────────────

export const HOME = ['home', 'user'];

export const mkFile = (content: string, permissions = '-rw-r--r--'): FileNode => ({
  type: 'file',
  content,
  permissions,
  owner: 'user',
  group: 'user',
  size: new TextEncoder().encode(content).length,
});
export const mkDir = (children: Record<string, FSNode>): DirectoryNode => ({
  type: 'directory',
  children,
  permissions: 'drwxr-xr-x',
  owner: 'user',
  group: 'user',
});
/** A folder and its sub-folders, from the paths of its files: `{ 'images/a.jpg': '…' }`. */
export function mkTree(files: Record<string, string>): Record<string, FSNode> {
  const root = mkDir({});
  for (const [path, content] of Object.entries(files)) {
    const parts = path.split('/');
    let dir = root;
    for (const part of parts.slice(0, -1)) {
      const next = dir.children[part];
      if (next?.type === 'directory') dir = next;
      else dir = (dir.children[part] = mkDir({})) as DirectoryNode;
    }
    dir.children[parts[parts.length - 1]] = mkFile(content);
  }
  return root.children;
}

/** A Mac's files belong to the group `staff`. */
function ownedOn(env: TerminalEnv, node: FSNode): FSNode {
  if (env !== 'macos') return node;
  if (node.type === 'file') return { ...node, group: 'staff' };
  return { ...node, group: 'staff', children: Object.fromEntries(Object.entries(node.children).map(([n, c]) => [n, ownedOn(env, c)])) };
}

/** The terminal of an épreuve: the folder `site` in the home, where the learner starts. */
export function withSite(base: TerminalState, env: TerminalEnv, site: string, content: Record<string, FSNode>): TerminalState {
  if (!dirAt(base.root, HOME)) throw new Error('home directory missing');
  return { ...base, root: withChild(base.root, HOME, site, ownedOn(env, mkDir(content))), cwd: [...HOME] };
}

export function dirAt(root: DirectoryNode, path: readonly string[]): DirectoryNode | null {
  let node: FSNode = root;
  for (const part of path) {
    if (node.type !== 'directory') return null;
    const next = childOf(node, part);
    if (!next) return null;
    node = next;
  }
  return node.type === 'directory' ? node : null;
}

export function withChild(root: DirectoryNode, path: readonly string[], name: string, child: FSNode): DirectoryNode {
  if (path.length === 0) return { ...root, children: { ...root.children, [name]: child } };
  const [head, ...rest] = path;
  const next = root.children[head];
  if (!next || next.type !== 'directory') throw new Error(`missing directory ${head}`);
  return { ...root, children: { ...root.children, [head]: withChild(next, rest, name, child) } };
}

export function fileAt(root: DirectoryNode, path: readonly string[]): FileNode | null {
  const dir = dirAt(root, path.slice(0, -1));
  const node = dir ? childOf(dir, path[path.length - 1]) : undefined;
  return node?.type === 'file' ? node : null;
}

// ─── Readers of the final state ──────────────────────────────────────────────

/** Line endings and trailing spaces do not count: PowerShell and bash end lines differently. */
export const norm = (text: string): string =>
  text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .trim();

/** What the checks of one épreuve read, below its work folder; paths are written `livraison/total.txt`. */
export class Site {
  constructor(private readonly state: TerminalState, private readonly name: string) {}

  private at(path: string): string[] {
    return [...HOME, ...this.name.split('/'), ...path.split('/').filter(Boolean)];
  }
  hasDir(path: string): boolean {
    return dirAt(this.state.root, this.at(path)) !== null;
  }
  /** Names in a folder; none when it does not exist. */
  names(path: string): string[] {
    return Object.keys(dirAt(this.state.root, this.at(path))?.children ?? {});
  }
  text(path: string): string | undefined {
    const file = fileAt(this.state.root, this.at(path));
    return file ? norm(file.content) : undefined;
  }
  has(path: string): boolean {
    return this.text(path) !== undefined;
  }
  /** The file exists with exactly this content. */
  holds(path: string, content: string): boolean {
    return this.text(path) === norm(content);
  }
  /** Lines of a file, blank ones left out, without what a tool adds: Export-Csv's quotes, Select-String's `journal.log:12:`. */
  lines(path: string): string[] {
    return (this.text(path) ?? '').split('\n').filter((l) => l.trim()).map((l) => l.replace(/"/g, '').replace(/^\S+\.(?:log|txt|csv):\d+:/, ''));
  }
  /** Every file below a folder: `images/a.jpg` → its content. */
  tree(path: string): Record<string, string> {
    const dir = dirAt(this.state.root, this.at(path));
    return dir ? Object.fromEntries(Object.entries(readTree(dir, [])).map(([name, content]) => [name, norm(content)])) : {};
  }
  /** The folder holds exactly these files, whatever empty folders sit beside them. */
  sameTree(path: string, files: Record<string, string>): boolean {
    const found = this.tree(path);
    return sameSet(Object.keys(found), Object.keys(files)) && Object.entries(files).every(([name, content]) => found[name] === norm(content));
  }
  /** A list of values, one per line, without the titles PowerShell puts above a table. */
  column(path: string): string[] {
    return untitled(this.lines(path)).map((l) => l.trim());
  }
  /** Lines that are names: `photos/a.jpg`, `.\a.jpg` and `photos/` count as `a.jpg` and `photos`; a line of `ls -l` stays whole. */
  bare(path: string): string[] {
    return this.column(path).map((l) => (/\s/.test(l) ? l : l.replace(/[\\/]+$/, '').split(/[\\/]/).pop() ?? ''));
  }
  /** The archive is of the kind its name says, and holds these files and no other, whatever the folder in front of them. */
  packs(path: string, files: Record<string, string>): boolean {
    const file = fileAt(this.state.root, this.at(path));
    const archive = file ? unpack(file.content) : null;
    if (archive?.kind !== (path.endsWith('.zip') ? 'zip' : 'gz')) return false;
    const entries = archive.entries.filter((e) => e.content !== undefined);
    return entries.length === Object.keys(files).length && Object.entries(files).every(([name, content]) =>
      entries.some((e) => `/${e.name.replace(/\\/g, '/')}`.endsWith(`/${name}`) && norm(e.content ?? '') === norm(content)));
  }
}

export const sameList = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((v, i) => v === b[i]);
/** The same items, in any order. */
export const sameSet = (a: readonly string[], b: readonly string[]): boolean => sameList([...a].sort(), [...b].sort());

/** Without the two lines of titles above a PowerShell table: `InputObject`, then `-----------`. */
export const untitled = (lines: readonly string[]): string[] => (/^\s*-{2,}(?:\s+-{2,})*\s*$/.test(lines[1] ?? '') ? lines.slice(2) : [...lines]);

/** The lines taken from `source`, whatever `grep -n` or `grep -H` wrote in front of them. */
export const quoted = (lines: readonly string[], source: readonly string[]): string[] =>
  lines.map((l) => source.find((s) => l.endsWith(s) && /^(?:[^\s:]+:)?(?:\d+:)?$/.test(l.slice(0, l.length - s.length))) ?? l);

/** Lines of a settings file, runs of spaces made one: patterns read them in linear time. Longer lines are no setting of ours. */
export const settingLines = (text: string): string[] =>
  text.split('\n').filter((l) => l.length <= 1000).map((l) => l.replace(/[ \t]+/g, ' ').trim());

/** Rows of a table of `;` columns, without its headings and whatever separator Export-Csv used. */
export function rowsOf(lines: readonly string[], heading: string): string[] {
  const rows = lines.map((l) => (l.includes(';') ? l : l.replace(/,/g, ';')));
  return rows[0] === heading ? rows.slice(1) : rows;
}

/**
 * Each name on a line of its own with its own number, in this order: `12 stylo`,
 * `stylo;12`, `1. Stylo : 12`, or a PowerShell table. A line with two of the
 * possible `names`, or two numbers, answers nothing.
 */
export function ranked(lines: readonly string[], wanted: ReadonlyArray<readonly [string, number]>, names: readonly string[]): boolean {
  const rows = untitled(lines).filter((l, i) => i > 0 || !/^\W*(?:Count\W+Name|Name\W+Count)\b/i.test(l));
  return rows.length === wanted.length && rows.every((row, i) => {
    // PowerShell shows the group itself after the name; a learner may number the ranking.
    const words = row.replace(/\{.*$/, '').replace(new RegExp(`^\\s*${i + 1}[.)]\\s+`), '').toLowerCase().split(/[^\p{L}\p{N}]+/u);
    const [found, numbers] = [words.filter((w) => names.includes(w)), words.filter((w) => /^\d+$/.test(w))];
    return sameList(found, [wanted[i][0]]) && sameList(numbers, [String(wanted[i][1])]);
  });
}
