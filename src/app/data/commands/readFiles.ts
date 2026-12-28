import type { OutputLine, TerminalEnv } from './types';
import { getopt, pushAll, readFailure, textLines, waitsForKeyboard, type OptionSpec, type ReadText, type TextToolResult } from './textTools';

/**
 * `cat`, `head` and `tail` as GNU coreutils 9.4 prints them (captured on Ubuntu,
 * 2 October and 21 December 2026), from files or from a pipe. An option they do
 * not know is refused, never ignored.
 */

const line = (text: string): OutputLine => ({ text, type: 'output' });
const error = (text: string): OutputLine => ({ text, type: 'error' });
const flag = (key: string) => ({ key, valued: false });

const utf8 = new TextEncoder();

// ─── cat ─────────────────────────────────────────────────────────────────────

const CAT_SPEC: OptionSpec = {
  flags: 'AbeEnstTuv', valued: '', unsupported: '',
  long: {
    number: flag('n'), 'number-nonblank': flag('b'), 'show-ends': flag('E'), 'show-tabs': flag('T'),
    'show-all': flag('A'), 'squeeze-blank': flag('s'), 'show-nonprinting': flag('v'),
  },
  unsupportedLong: [],
};

/** `cat -v`: a control character as `^X`, a byte of an accented letter as `M-C` or `M-^X`. */
function visible(text: string): string {
  const low = (b: number) => (b < 32 ? `^${String.fromCharCode(b + 64)}` : b === 127 ? '^?' : String.fromCharCode(b));
  return Array.from(utf8.encode(text), (b) => (b === 9 ? '\t' : b < 128 ? low(b) : `M-${low(b - 128)}`)).join('');
}

export function runCat(args: string[], stdin: string | undefined, read: ReadText, stdinOpenEnded = false): TextToolResult {
  const parsed = getopt('cat', args, CAT_SPEC);
  if ('status' in parsed) return parsed;
  const waiting = waitsForKeyboard('cat', parsed.operands, stdin);
  if (waiting) return waiting;
  const on = (keys: string) => parsed.options.some((o) => keys.includes(o.key));
  const ends = on('EAe');
  const tabs = on('TAt');
  const skipBlank = on('b');
  const numbered = skipBlank || on('n');
  const lines: OutputLine[] = [];
  let status = 0;
  let count = 0;
  let previousBlank = false;
  const names = parsed.operands.length ? parsed.operands : ['-'];
  // `printf 'a\nb' | cat -E`: the last line has no end to mark.
  const openEnded = stdinOpenEnded && names[names.length - 1] === '-';
  for (const [i, name] of names.entries()) {
    const file = name === '-' ? { content: stdin ?? '' } : read(name);
    if ('error' in file) { lines.push(error(`cat: ${name}: ${readFailure(file.error)}`)); status = 1; continue; }
    // An empty file prints nothing. `-n` counts on across files, width 6 then a tab.
    const all = textLines(file.content);
    for (const [k, text] of all.entries()) {
      if (on('s') && text === '' && previousBlank) continue;
      previousBlank = text === '';
      const plain = on('vAet') ? visible(text) : text;
      const shown = `${tabs ? plain.replace(/\t/g, '^I') : plain}${ends && !(openEnded && i === names.length - 1 && k === all.length - 1) ? '$' : ''}`;
      lines.push(line(numbered && !(skipBlank && text === '') ? `${String(++count).padStart(6)}\t${shown}` : shown));
    }
  }
  return { lines, status, ...(openEnded ? { openEnded } : {}) };
}

// ─── head, tail ──────────────────────────────────────────────────────────────

const HEAD_SPEC: OptionSpec = {
  flags: 'qv', valued: 'nc', unsupported: 'z',
  long: { lines: { key: 'n', valued: true }, bytes: { key: 'c', valued: true }, quiet: flag('q'), silent: flag('q'), verbose: flag('v') },
  unsupportedLong: ['zero-terminated'],
};
const TAIL_SPEC: OptionSpec = {
  ...HEAD_SPEC, flags: 'qvfF', unsupported: 'sz',
  long: { ...HEAD_SPEC.long, follow: flag('f') },
  unsupportedLong: ['zero-terminated', 'pid', 'retry', 'sleep-interval', 'max-unchanged-stats'],
};

/** Only a Mac turns a file around with `tail`; Linux has `tac`. */
const MAC_TAIL_SPEC: OptionSpec = { ...TAIL_SPEC, flags: 'qvfFr' };

const SUFFIX: Record<string, number> = { '': 1, b: 512, k: 1024, K: 1024, kB: 1000, KB: 1000, M: 1024 ** 2, MB: 1000 ** 2, G: 1024 ** 3 };

/** `-n 3`, `-n3` or the old `-3`; `head -n -3` drops the last 3 lines, `tail -n +3` starts at line 3. */
export function runHeadTail(cmd: 'head' | 'tail', args: string[], stdin: string | undefined, read: ReadText, env: TerminalEnv, stdinOpenEnded = false): TextToolResult {
  const old = args.map((a, i) => (/^-\d+$/.test(a) && !/^-[nc]$/.test(args[i - 1] ?? '') ? `-n${a.slice(1)}`
    : cmd === 'tail' && i === 0 && args.length < 3 && /^\+\d+$/.test(a) ? `-n${a}` : a));
  const parsed = getopt(cmd, old, cmd === 'head' ? HEAD_SPEC : env === 'macos' ? MAC_TAIL_SPEC : TAIL_SPEC);
  if ('status' in parsed) return parsed;
  const backwards = parsed.options.some((o) => o.key === 'r');
  const chosen = parsed.options.filter((o) => o.key === 'n' || o.key === 'c').pop();
  // `tail -r` alone turns the whole file around.
  const m = /^([+-]?)(\d+)(b|[kK]B?|MB?|G)?$/.exec(chosen?.value ?? (backwards ? '+1' : '10'));
  const unit = chosen?.key === 'c' ? 'bytes' : 'lines';
  if (!m) return { lines: [error(`${cmd}: invalid number of ${unit}: ‘${chosen?.value}’`)], status: 1 };
  // BSD head (macOS) has no negative count.
  if (env === 'macos' && cmd === 'head' && m[1] === '-') return { lines: [error(`head: illegal ${unit === 'bytes' ? 'byte' : 'line'} count -- ${chosen?.value}`)], status: 1 };
  const [sign, k] = [m[1], Number(m[2]) * SUFFIX[m[3] ?? '']];
  const pick = <T>(items: { length: number; slice(a?: number, b?: number): T }): T => {
    if (cmd === 'head') return sign === '-' ? items.slice(0, Math.max(0, items.length - k)) : items.slice(0, k);
    if (sign === '+') return items.slice(Math.max(0, k - 1));
    return items.slice(Math.max(0, items.length - k));
  };
  const waiting = waitsForKeyboard(cmd, parsed.operands, stdin);
  if (waiting) return waiting;

  const names = parsed.operands.length ? parsed.operands : ['-'];
  const headerKey = parsed.options.map((o) => o.key).filter((x) => x === 'q' || x === 'v').pop();
  const withHeader = headerKey ? headerKey === 'v' : names.length > 1;
  const lines: OutputLine[] = [];
  let status = 0;
  let headers = 0;
  let openEnded = false;
  const header = (name: string) => {
    if (!withHeader) return;
    if (headers++) lines.push(line(''));
    lines.push(line(`==> ${name === '-' ? 'standard input' : name} <==`));
  };
  for (const name of names) {
    const file = name === '-' ? { content: stdin ?? '' } : read(name);
    if ('error' in file) {
      status = 1;
      if (file.error === 'directory') { header(name); lines.push(error(`${cmd}: error reading '${name}': Is a directory`)); }
      else lines.push(error(`${cmd}: cannot open '${name}' for reading: ${readFailure(file.error)}`));
      continue;
    }
    header(name);
    const open = stdinOpenEnded && name === '-';
    if (unit === 'lines') {
      const all = textLines(file.content);
      const picked = pick(all);
      pushAll(lines, (backwards ? [...picked].reverse() : picked).map(line));
      openEnded = open && picked.length > 0 && (cmd === 'tail' || picked.length === all.length);
      continue;
    }
    // The text on a real disk ends with a newline the simulator does not store.
    const bytes = file.content === '' ? new Uint8Array(0) : utf8.encode(open ? file.content : `${file.content}\n`);
    const text = new TextDecoder().decode(pick<Uint8Array>(bytes));
    openEnded = text !== '' && !text.endsWith('\n');
    if (text) pushAll(lines, (backwards ? (openEnded ? text : text.slice(0, -1)).split('\n').reverse() : (openEnded ? text : text.slice(0, -1)).split('\n')).map(line));
  }
  if (parsed.options.some((o) => o.key === 'f' || o.key === 'F') && status === 0 && stdin === undefined) {
    lines.push({ text: '(Un vrai tail -f reste ouvert et affiche les nouvelles lignes au fur et à mesure ; Ctrl+C pour le quitter. Ici, il rend la main tout de suite.)', type: 'info' });
  }
  return { lines, status, ...(openEnded ? { openEnded } : {}) };
}
