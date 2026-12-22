import type { OutputLine } from './types';
import { storedBytes } from './encoding';
import { parsePsArgs, psList, type PsCmdlet } from './psParams';
import { getopt, notSimulated, readFailure, waitsForKeyboard, type OptionSpec, type ReadText, type TextToolResult } from './textTools';

/**
 * What a file really holds: `strings` (binutils 2.42), `xxd` (2023-10-25) and
 * PowerShell's `Format-Hex` (7.x), captured on 21 December 2026.
 */
const out = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));
const failed = (text: string, status = 1): TextToolResult => ({ lines: [{ text, type: 'error' }], status });

// ─── strings ─────────────────────────────────────────────────────────────────

const STRINGS_SPEC: OptionSpec = {
  flags: 'af0123456789',
  valued: 'nt',
  unsupported: 'dowesTU',
  long: { all: { key: 'a', valued: false }, 'print-file-name': { key: 'f', valued: false }, bytes: { key: 'n', valued: true }, radix: { key: 't', valued: true } },
  unsupportedLong: ['data', 'encoding', 'unicode', 'include-all-whitespace', 'target', 'output-separator'],
};
const RADIX: Record<string, number> = { d: 10, o: 8, x: 16 };

export function runStrings(args: string[], stdin: string | undefined, read: ReadText, openEnded = false): TextToolResult {
  const parsed = getopt('strings', args, STRINGS_SPEC);
  if ('status' in parsed) return parsed;
  const last = (key: string) => parsed.options.filter((o) => o.key === key).pop()?.value;
  const digits = parsed.options.filter((o) => /^\d$/.test(o.key)).map((o) => o.key).join('');
  const asked = last('n') ?? (digits || '4');
  if (!/^\d+$/.test(asked)) return failed(`strings: invalid integer argument ${asked}`);
  const least = Number(asked);
  if (least < 1) return failed(`strings: minimum string length is too small: ${least}`);
  const radix = last('t');
  if (radix !== undefined && !Object.prototype.hasOwnProperty.call(RADIX, radix)) return notSimulated('strings', `-t ${radix}`);
  const waiting = waitsForKeyboard('strings', parsed.operands, stdin);
  if (waiting) return waiting;
  const named = parsed.options.some((o) => o.key === 'f');
  const lines: OutputLine[] = [];
  let status = 0;
  for (const name of parsed.operands.length ? parsed.operands : ['-']) {
    const file = name === '-' ? { content: stdin ?? '' } : read(name);
    if ('error' in file) {
      const why = file.error === 'missing' ? `strings: '${name}': No such file` : file.error === 'directory' ? `strings: Warning: '${name}' is a directory` : `strings: ${name}: ${readFailure(file.error)}`;
      lines.push({ text: why, type: 'error' });
      status = 1;
      continue;
    }
    const bytes = storedBytes(file.content, openEnded && name === '-');
    const prefix = named ? `${name === '-' ? '{standard input}' : name}: ` : '';
    let start = 0;
    for (let i = 0; i <= bytes.length; i++) {
      const readable = i < bytes.length && (bytes[i] === 9 || (bytes[i] >= 32 && bytes[i] < 127));
      if (readable) continue;
      if (i - start >= least) {
        const at = radix === undefined ? '' : `${start.toString(RADIX[radix]).padStart(7)} `;
        lines.push({ text: `${prefix}${at}${new TextDecoder().decode(bytes.subarray(start, i))}`, type: 'output' });
      }
      start = i + 1;
    }
  }
  return { lines, status };
}

// ─── xxd ─────────────────────────────────────────────────────────────────────

const hex = (n: number, width = 2) => n.toString(16).padStart(width, '0');

/** Bytes written in a dump (`xxd -r`) or as plain digits (`xxd -r -p`). */
function fromHex(text: string, plain: boolean): Uint8Array {
  const digits = plain
    ? text.replace(/\s+/g, '')
    // `00000010: 6162 6300  abc.`: what stands between the colon and the two spaces.
    : text.split('\n').map((l) => /^\s*[0-9a-f]+:((?: ?[0-9a-f]+)*)/i.exec(l)?.[1].replace(/ /g, '') ?? '').join('');
  const valid = /^(?:[0-9a-f]{2})*/i.exec(digits)?.[0] ?? '';
  const bytes = new Uint8Array(valid.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(valid.slice(i * 2, i * 2 + 2), 16);
  return bytes;
}

export function runXxd(args: string[], stdin: string | undefined, read: ReadText, openEnded = false): TextToolResult {
  const set = new Set<string>();
  const numbers: Record<'l' | 's' | 'c', number | undefined> = { l: undefined, s: undefined, c: undefined };
  const operands: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-' || !a.startsWith('-')) { operands.push(a); continue; }
    if (/^-(p|ps|plain|postscript)$/.test(a)) { set.add('p'); continue; }
    if (a === '-r' || a === '-u') { set.add(a[1]); continue; }
    const m = /^-([lsc])(.*)$/.exec(a);
    if (m) {
      const text = m[2] || args[++i];
      if (text === undefined) return { lines: [{ text: `xxd ${a} attend un nombre : xxd ${a} 16 fichier`, type: 'info' }], status: 1 };
      const n = /^0x[0-9a-f]+$/i.test(text) ? parseInt(text, 16) : /^\d+$/.test(text) ? Number(text) : undefined;
      if (n === undefined && m[1] !== 'c') return notSimulated('xxd', `${a.slice(0, 2)} ${text}`);
      numbers[m[1] as 'l' | 's' | 'c'] = n;
      continue;
    }
    if (/^-[abCEeghinodRv]/.test(a)) return notSimulated('xxd', a);
    return { lines: [{ text: 'Usage:', type: 'error' }, { text: '       xxd [options] [infile [outfile]]', type: 'error' }], status: 1 };
  }
  if (operands.length > 1) return notSimulated('xxd', 'infile outfile');
  const plain = set.has('p');
  const cols = numbers.c || (plain ? 30 : 16);
  if (cols > 256 && !plain) return failed('xxd: invalid number of columns (max. 256).');
  const waiting = waitsForKeyboard('xxd', operands, stdin);
  if (waiting) return waiting;
  const name = operands[0] ?? '-';
  const file = name === '-' ? { content: stdin ?? '' } : read(name);
  if ('error' in file) {
    return failed(file.error === 'directory' ? 'xxd: Is a directory' : `xxd: ${name}: ${readFailure(file.error)}`, 2);
  }
  if (set.has('r')) {
    const bytes = fromHex(file.content, plain);
    if (!bytes.length) return { lines: [], status: 0 };
    let text: string;
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      // Files hold text here: other bytes would come out changed.
      return { lines: [{ text: "Ces octets ne forment pas du texte. Sur une vraie machine, xxd -r les écrirait tels quels ; ici, les fichiers ne contiennent que du texte.", type: 'info' }], status: 0 };
    }
    const closed = text.endsWith('\n');
    return { lines: out((closed ? text.slice(0, -1) : text).split('\n')), status: 0, ...(closed ? {} : { openEnded: true }) };
  }
  const start = numbers.s ?? 0;
  const bytes = storedBytes(file.content, openEnded && name === '-').subarray(start, numbers.l === undefined ? undefined : start + numbers.l);
  const rows: string[] = [];
  for (let i = 0; i < bytes.length; i += cols) {
    const part = [...bytes.subarray(i, i + cols)];
    const digits = part.map((b) => (set.has('u') ? hex(b).toUpperCase() : hex(b)));
    if (plain) { rows.push(digits.join('')); continue; }
    const pairs = digits.map((d, k) => (k % 2 === 1 && k < digits.length - 1 ? `${d} ` : d)).join('');
    const text = part.map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '.')).join('');
    rows.push(`${hex(start + i, 8)}: ${pairs.padEnd(cols * 2 + Math.ceil(cols / 2) - 1)}  ${text}`);
  }
  return { lines: out(rows), status: 0 };
}

// ─── Format-Hex ──────────────────────────────────────────────────────────────

const FORMAT_HEX: PsCmdlet = {
  name: 'Format-Hex',
  own: [{ name: 'Path', type: 'System.String[]' }, { name: 'LiteralPath', aliases: ['PSPath', 'LP'], type: 'System.String[]' }, { name: 'Count', type: 'System.Int64' }, { name: 'Offset', type: 'System.Int64' }],
  positions: ['Path'],
};

/** What PowerShell writes beside the bytes: Latin-1, `�` for a control character, a space for a zero. */
const shownByte = (b: number) => (b === 0 ? ' ' : b < 32 || (b >= 127 && b < 160) ? '\uFFFD' : String.fromCharCode(b));

export function runFormatHex(args: string[], input: string[] | undefined, read: ReadText, fullPath: (typed: string) => string): { lines: OutputLine[] } {
  const parsed = parsePsArgs(FORMAT_HEX, args);
  if (!('switches' in parsed)) return { lines: [parsed] };
  const number = (text: string | undefined) => (text !== undefined && /^\d+$/.test(text) ? Number(text) : undefined);
  for (const [key, least] of [['Count', 1], ['Offset', 0]] as const) {
    const typed = parsed.values[key];
    if (typed === undefined || (number(typed) ?? -1) >= least) continue;
    return { lines: [{
      text: /^-?\d+$/.test(typed)
        ? `Format-Hex: Cannot validate argument on parameter '${key}'. The ${typed} argument is less than the minimum allowed range of ${least}. Supply an argument that is greater than or equal to ${least} and then try the command again.`
        : `Format-Hex: Cannot bind parameter '${key}'. Cannot convert value "${typed}" to type "System.Int64". Error: "The input string '${typed}' was not in a correct format."`,
      type: 'error',
    }] };
  }
  const offset = number(parsed.values.Offset) ?? 0;
  const count = number(parsed.values.Count);
  const paths = psList(parsed.values.Path ?? parsed.values.LiteralPath);
  if (!paths.length && !input) return { lines: [{ text: 'Indiquez un fichier : Format-Hex documents\\notes.txt', type: 'info' }] };
  const lines: OutputLine[] = [];
  const dump = (label: string, all: Uint8Array) => {
    const bytes = all.subarray(offset, count === undefined ? undefined : offset + count);
    if (!bytes.length) return;
    const lead = ' '.repeat(16);
    lines.push(...out(['', `   Label: ${label}`, '', `${'Offset'.padStart(16)} ${'Bytes'.padEnd(47)} Ascii`, `${lead} 00 01 02 03 04 05 06 07 08 09 0A 0B 0C 0D 0E 0F`, `${'------'.padStart(16)} ${'-'.repeat(47)} -----`]));
    for (let i = 0; i < bytes.length; i += 16) {
      const part = [...bytes.subarray(i, i + 16)];
      lines.push({ text: `${hex(offset + i, 16).toUpperCase()} ${part.map((b) => hex(b).toUpperCase()).join(' ').padEnd(47)} ${part.map(shownByte).join('')}`, type: 'output' });
    }
  };
  for (const path of paths) {
    const file = read(path);
    if ('error' in file) {
      lines.push({ text: file.error === 'missing' ? `Format-Hex: Cannot find path '${fullPath(path)}' because it does not exist.` : `Format-Hex: Access to the path '${fullPath(path)}' is denied.`, type: 'error' });
    } else dump(fullPath(path), storedBytes(file.content));
  }
  // From the pipe, each line is an object: its text, without a line ending.
  if (!paths.length) for (const text of input ?? []) dump('String (System.String)', storedBytes(text, true));
  return { lines: lines.some((l) => l.type === 'output') ? [...lines, { text: '', type: 'output' }] : lines };
}
