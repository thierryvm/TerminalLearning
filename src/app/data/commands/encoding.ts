import type { OutputLine } from './types';
import { sha256 } from './sshKeygen';
import { getopt, readFailure, waitsForKeyboard, type OptionSpec, type ReadText, type TextToolResult } from './textTools';

/**
 * `base64` and `sha256sum` as GNU coreutils 9.4 runs them (Ubuntu 24.04),
 * captured in a real bash on 20 December 2026. They serve the Ethical hacking
 * path: a secret "hidden" in base64 is read in one command, and a fingerprint
 * proves a file was not changed.
 *
 * A file in the simulator holds its lines without the final newline, so the
 * bytes on a real disk are the content plus "\n" (the convention `wc -c`
 * follows). Standard input from a pipe follows the same rule (`echo hello`).
 * `openEnded` says a pipe does not end with a newline (`echo -n hello`). Known
 * limit: a FILE written that way (`echo -n hello > f`) is still read with one.
 */

const utf8 = new TextEncoder();
const err = (...texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'error' }));
const out = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));

/** The bytes a real disk or pipe would hold for a simulated text. */
export function storedBytes(text: string, openEnded = false): Uint8Array {
  return text === '' ? new Uint8Array(0) : utf8.encode(openEnded ? text : `${text}\n`);
}

/** Decoded bytes as the terminal shows them: lines, without the final newline. */
function shownLines(bytes: Uint8Array): string[] {
  if (!bytes.length) return [];
  const text = new TextDecoder().decode(bytes);
  return (text.endsWith('\n') ? text.slice(0, -1) : text).split('\n');
}

// ─── base64 ──────────────────────────────────────────────────────────────────

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function encodeBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const [a, b, c] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    s += ALPHABET[a >> 2] + ALPHABET[((a & 3) << 4) | ((b ?? 0) >> 4)];
    s += b === undefined ? '=' : ALPHABET[((b & 15) << 2) | ((c ?? 0) >> 6)];
    s += c === undefined ? '=' : ALPHABET[c & 63];
  }
  return s;
}

/** GNU decodes group by group: what came before a bad character is still printed. */
export function decodeBase64(text: string): { bytes: Uint8Array; valid: boolean } {
  const chars = text.replace(/\n/g, '');
  const bytes: number[] = [];
  const push = (vals: number[]) => {
    if (vals.length >= 2) bytes.push(((vals[0] << 2) | (vals[1] >> 4)) & 255);
    if (vals.length >= 3) bytes.push(((vals[1] << 4) | (vals[2] >> 2)) & 255);
    if (vals.length >= 4) bytes.push(((vals[2] << 6) | vals[3]) & 255);
  };
  for (let i = 0; i < chars.length; i += 4) {
    const group = chars.slice(i, i + 4);
    const vals: number[] = [];
    for (const ch of group.replace(/=+$/, '')) {
      const v = ALPHABET.indexOf(ch);
      if (v < 0) { push(vals); return { bytes: Uint8Array.from(bytes), valid: false }; }
      vals.push(v);
    }
    push(vals);
    // A group padded with '=' may be followed by another one (`QQ==QQ==` decodes as GNU does).
    if (group.length < 4 || vals.length < 2) return { bytes: Uint8Array.from(bytes), valid: false };
  }
  return { bytes: Uint8Array.from(bytes), valid: true };
}

const BASE64_SPEC: OptionSpec = {
  flags: 'd',
  valued: 'w',
  unsupported: 'i',
  long: { decode: { key: 'd', valued: false }, wrap: { key: 'w', valued: true } },
  unsupportedLong: ['ignore-garbage'],
};

export function runBase64(args: string[], stdin: string | undefined, read: ReadText, openEnded = false): TextToolResult {
  const parsed = getopt('base64', args, BASE64_SPEC);
  if ('status' in parsed) return parsed;
  if (parsed.operands.length > 1) {
    return { lines: err(`base64: extra operand '${parsed.operands[1]}'`, "Try 'base64 --help' for more information."), status: 1 };
  }
  const waiting = waitsForKeyboard('base64', parsed.operands, stdin);
  if (waiting) return waiting;
  const decode = parsed.options.some((o) => o.key === 'd');
  const wrapArg = parsed.options.filter((o) => o.key === 'w').pop()?.value;
  const wrap = wrapArg === undefined ? 76 : Number(wrapArg);
  if (wrapArg !== undefined && !/^\d+$/.test(wrapArg)) {
    return { lines: err(`base64: invalid wrap size: '${wrapArg}'`), status: 1 };
  }

  const name = parsed.operands[0] ?? '-';
  let text: string;
  if (name === '-') text = stdin ?? '';
  else {
    const file = read(name);
    if ('error' in file) {
      const why = file.error === 'directory' ? 'base64: read error: Is a directory' : `base64: ${name}: ${readFailure(file.error)}`;
      return { lines: err(why), status: 1 };
    }
    text = file.content;
  }

  if (decode) {
    const { bytes, valid } = decodeBase64(text);
    const lines = out(shownLines(bytes));
    return valid ? { lines, status: 0, ...(bytes.length && bytes[bytes.length - 1] !== 10 ? { openEnded: true } : {}) } : { lines: [...lines, ...err('base64: invalid input')], status: 1 };
  }
  const encoded = encodeBase64(storedBytes(text, name === '-' && openEnded));
  if (!encoded) return { lines: [], status: 0 };
  // Sliced by hand: a RegExp built from -w would throw on a huge width.
  const rows: string[] = [];
  if (wrap === 0) rows.push(encoded);
  else for (let i = 0; i < encoded.length; i += wrap) rows.push(encoded.slice(i, i + wrap));
  return { lines: out(rows), status: 0 };
}

// ─── sha256sum ───────────────────────────────────────────────────────────────

/** SHA-256 in hexadecimal, with the implementation ssh-keygen already uses for fingerprints. */
export function sha256Hex(data: Uint8Array): string {
  return sha256([...data]).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

const SHA_SPEC: OptionSpec = {
  flags: '',
  valued: '',
  unsupported: 'cbt',
  long: {},
  unsupportedLong: ['check', 'binary', 'text', 'tag', 'quiet', 'status', 'strict', 'warn', 'zero', 'ignore-missing'],
};

export function runSha256sum(args: string[], stdin: string | undefined, read: ReadText, openEnded = false): TextToolResult {
  const parsed = getopt('sha256sum', args, SHA_SPEC);
  if ('status' in parsed) return parsed;
  const waiting = waitsForKeyboard('sha256sum', parsed.operands, stdin);
  if (waiting) return waiting;
  const lines: OutputLine[] = [];
  let status = 0;
  for (const name of parsed.operands.length ? parsed.operands : ['-']) {
    if (name === '-') { lines.push({ text: `${sha256Hex(storedBytes(stdin ?? '', openEnded))}  -`, type: 'output' }); continue; }
    const file = read(name);
    if ('error' in file) {
      lines.push(...err(`sha256sum: ${name}: ${readFailure(file.error)}`));
      status = 1;
      continue;
    }
    lines.push({ text: `${sha256Hex(storedBytes(file.content))}  ${name}`, type: 'output' });
  }
  return { lines, status };
}

// ─── shasum ──────────────────────────────────────────────────────────────────

const SHASUM_SPEC: OptionSpec = {
  flags: '',
  valued: 'a',
  unsupported: 'bctUqsw0',
  long: { algorithm: { key: 'a', valued: true } },
  unsupportedLong: ['binary', 'check', 'text', 'tag', 'UNIVERSAL', '01', 'quiet', 'status', 'strict', 'warn', 'ignore-missing'],
};
const SHASUM_ALGORITHMS = ['1', '224', '256', '384', '512', '512224', '512256'];

/**
 * `shasum -a 256`, what a Mac offers for `sha256sum` (perl's shasum 6.04, same
 * lines). Without `-a` it computes SHA-1: not simulated, so a note says so
 * rather than a wrong fingerprint.
 */
export function runShasum(args: string[], stdin: string | undefined, read: ReadText, openEnded = false): TextToolResult {
  const parsed = getopt('shasum', args, SHASUM_SPEC);
  if ('status' in parsed) return parsed;
  const algorithm = parsed.options.filter((o) => o.key === 'a').pop()?.value ?? '1';
  if (!SHASUM_ALGORITHMS.includes(algorithm)) {
    return { lines: err('shasum: Unrecognized algorithm', 'Type shasum -h for help'), status: 1 };
  }
  if (algorithm !== '256') {
    return { lines: [{ text: 'Ce terminal d\'entraînement ne calcule que SHA-256 : tapez shasum -a 256 fichier.', type: 'info' }], status: 0 };
  }
  const waiting = waitsForKeyboard('shasum', parsed.operands, stdin);
  if (waiting) return waiting;
  const lines: OutputLine[] = [];
  let status = 0;
  for (const name of parsed.operands.length ? parsed.operands : ['-']) {
    const file = name === '-' ? { content: stdin ?? '' } : read(name);
    if ('error' in file) {
      lines.push(...err(`shasum: ${name}: ${readFailure(file.error)}`));
      status = 1;
    } else lines.push({ text: `${sha256Hex(storedBytes(file.content, openEnded && name === '-'))}  ${name}`, type: 'output' });
  }
  return { lines, status };
}
