/**
 * How many bytes a file of the simulator takes. A text weighs what it weighs.
 * A film of 700 MB cannot be stored for real: its content is a short marker
 * that says its size (`<<734003200 bytes>>`). The size follows the content, so
 * copying, moving or archiving the file keeps it, and overwriting it loses it.
 * An archive starts with the same marker, then its packed entries (archive.ts).
 */
const utf8 = new TextEncoder();
const MARKER = /^<<(\d{1,13}) bytes>>(?:(?:tar|gz|zip):[A-Za-z0-9+/=]*)?$/;

export const heavyContent = (bytes: number): string => `<<${Math.round(bytes)} bytes>>`;

/** The size written in the marker, or undefined for an ordinary text. */
export function markedBytes(content: string): number | undefined {
  const m = content.startsWith('<<') ? MARKER.exec(content) : null;
  return m ? Number(m[1]) : undefined;
}

/** Bytes on disk. The simulator stores a text without its final newline: Unix tools count it, PowerShell's files have none. */
export function fileBytes(content: string, finalNewline = true): number {
  return markedBytes(content) ?? (content === '' ? 0 : utf8.encode(content).length + (finalNewline ? 1 : 0));
}
