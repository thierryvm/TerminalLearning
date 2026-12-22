import type { FSNode } from './types';
import { decodeBase64, encodeBase64 } from './encoding';
import { fileBytes, markedBytes } from './fileBytes';

/**
 * Archives of the simulator (.tar, .tar.gz, .zip): a file whose content is its
 * size (see fileBytes.ts), its format, then its entries packed in Base64. The
 * entries come back out as they went in; on screen it is the usual gibberish
 * of a binary file.
 */
export type ArchiveKind = 'tar' | 'gz' | 'zip';

export interface Entry {
  /** Name inside the archive, a folder's without its final `/`. */
  name: string;
  /** Text of a file; absent for a folder. */
  content?: string;
  permissions: string;
  owner: string;
  group: string;
}

/** Bytes of an entry's file, 0 for a folder. `newline`: the text has one at its end on Unix. */
export const entryBytes = (e: Entry, newline: boolean): number => (e.content === undefined ? 0 : fileBytes(e.content, newline));

/** What a text of a heavy file would become once compressed: a log melts, a film is already compressed. */
const MELTS = /\.(?:log|txt|csv|sql|json|md|html?|xml)$/i;

/** Extra bits of a match's length and distance in DEFLATE. */
const extra = (n: number, direct: number, perStep: number): number => (n < direct ? 0 : Math.max(0, Math.floor(Math.log2(n)) - perStep));

/**
 * Size of a text once deflated. Real tools pick the best of several codings;
 * this counts the simplest one (fixed codes, RFC 1951), which is theirs for a
 * short text. Past 32 KB the rate of the start is applied to the rest.
 */
export function deflatedBytes(name: string, content: string, newline: boolean): number {
  const heavy = markedBytes(content);
  if (heavy !== undefined) return MELTS.test(name) ? Math.ceil(heavy * 0.08) : heavy;
  const all = new TextEncoder().encode(newline && content ? `${content}\n` : content);
  const bytes = all.subarray(0, 32_768);
  const last = new Map<number, number>();
  let bits = 10;
  let i = 0;
  while (i < bytes.length) {
    let length = 0;
    let distance = 0;
    if (i + 2 < bytes.length) {
      const key = bytes[i] | (bytes[i + 1] << 8) | (bytes[i + 2] << 16);
      const at = last.get(key);
      last.set(key, i);
      if (at !== undefined) {
        while (length < 258 && i + length < bytes.length && bytes[at + length] === bytes[i + length]) length++;
        distance = i - at;
      }
    }
    if (length < 3) { bits += bytes[i] < 144 ? 8 : 9; i++; continue; }
    bits += (length >= 115 ? 8 : 7) + (length === 258 ? 0 : extra(length - 3, 8, 2)) + 5 + extra(distance - 1, 4, 1);
    i += length;
  }
  const packed = Math.ceil(bits / 8);
  return Math.ceil(bytes.length ? packed * (all.length / bytes.length) : 0);
}

const HEAD = /^<<\d{1,13} bytes>>(tar|gz|zip):([A-Za-z0-9+/=]*)$/;

export function pack(kind: ArchiveKind, entries: Entry[], newline: boolean): string {
  const data = encodeBase64(new TextEncoder().encode(JSON.stringify(entries.map((e) => [e.name, e.content ?? null, e.permissions, e.owner, e.group]))));
  let size: number;
  if (kind === 'tar') {
    // Blocks of 512 bytes, in records of 10 KB, two empty blocks at the end.
    const blocks = entries.reduce((sum, e) => sum + 1 + Math.ceil(entryBytes(e, newline) / 512), 2);
    size = Math.ceil(blocks / 20) * 10_240;
  } else {
    const perEntry = kind === 'gz' ? 55 : 140;
    size = entries.reduce((sum, e) => sum + perEntry + e.name.length + (e.content === undefined ? 0 : Math.min(entryBytes(e, newline), deflatedBytes(e.name, e.content, newline))), kind === 'gz' ? 60 : 22);
  }
  return `<<${size} bytes>>${kind}:${data}`;
}

/** The format and entries of an archive, or null for any other file (a text, or an archive someone edited). */
export function unpack(content: string): { kind: ArchiveKind; entries: Entry[] } | null {
  const m = content.startsWith('<<') ? HEAD.exec(content) : null;
  if (!m) return null;
  try {
    const rows: unknown = JSON.parse(new TextDecoder().decode(decodeBase64(m[2]).bytes));
    if (!Array.isArray(rows)) return null;
    const entries: Entry[] = [];
    for (const row of rows) {
      if (!Array.isArray(row) || row.length !== 5) return null;
      const [name, text, permissions, owner, group] = row as unknown[];
      if (typeof name !== 'string' || (text !== null && typeof text !== 'string')) return null;
      if (typeof permissions !== 'string' || !/^[-d][-rwxsStT]{9}$/.test(permissions) || typeof owner !== 'string' || typeof group !== 'string') return null;
      // A name that leaves the folder is never made by these tools: the file was forged.
      if (!name || name.startsWith('/') || name.split('/').includes('..')) return null;
      entries.push({ name, ...(text === null ? {} : { content: text }), permissions, owner, group });
    }
    return { kind: m[1] as ArchiveKind, entries };
  } catch {
    return null;
  }
}

/** A node and, when `deep`, all it contains, named from `name`; `visit` leaves some out. No recursion: a tree can be very deep. */
export function entriesOf(root: FSNode, name: string, deep: boolean, visit: (node: FSNode, name: string) => boolean): Entry[] {
  const entries: Entry[] = [];
  const todo: Array<[FSNode, string]> = [[root, name]];
  for (let next = todo.pop(); next; next = todo.pop()) {
    const [node, at] = next;
    if (!visit(node, at)) continue;
    const { permissions, owner, group } = node;
    if (node.type === 'file') { entries.push({ name: at, content: node.content, permissions, owner, group }); continue; }
    entries.push({ name: at, permissions, owner, group });
    if (deep) for (const [child, n] of Object.entries(node.children).reverse()) todo.push([n, `${at}/${child}`]);
  }
  return entries;
}
