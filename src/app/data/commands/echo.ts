import { evalArithmetic } from './shellExpand';
import type { OutputLine, TerminalEnv } from './types';

/**
 * `echo` and `printf` as the shells' builtins run them: bash 5.2 and zsh 5.9 on
 * Ubuntu 24.04, captured on 21 December 2026.
 * bash reads `\n` and `\t` only with `echo -e`; zsh always does, unless `-E`.
 */

export interface TextOutput {
  lines: OutputLine[];
  status: number;
  /** No newline at the end (`echo -n`, `printf "hi"`): `| wc -c` must not count one. */
  openEnded?: boolean;
}

/** A width such as `%99999999d` must not flood the page. */
const MAX_WIDTH = 500;
const MAX_TEXT = 100_000;

const SIMPLE: Record<string, string> = { a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v', '\\': '\\' };

/** Replaces backslash escapes; `stop` is true after `\c`, which ends the output. */
function unescape(text: string, octal: RegExp): { text: string; stop: boolean } {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '\\' || i + 1 >= text.length) { out += text[i]; continue; }
    const rest = text.slice(i + 1);
    if (rest[0] === 'c') return { text: out, stop: true };
    const code = octal.exec(rest) ?? /^x([0-9a-fA-F]{1,2})/.exec(rest) ?? /^u([0-9a-fA-F]{1,4})/.exec(rest) ?? /^U([0-9a-fA-F]{1,8})/.exec(rest);
    if (code) {
      const value = parseInt(code[1] || '0', /^[xuU]/.test(code[0]) ? 16 : 8);
      out += value <= 0x10ffff ? String.fromCodePoint(value) : '';
      i += code[0].length;
    } else if (Object.prototype.hasOwnProperty.call(SIMPLE, rest[0])) {
      out += SIMPLE[rest[0]];
      i++;
    } else out += '\\';
  }
  return { text: out, stop: false };
}

/** Colour codes (`\e[31m`) act on a real terminal; this one does not colour text, and drops them. */
const withoutColours = (text: string) => text.replace(/\x1b\[[0-9;]*m/g, '');

/** Text as the engine's lines: the final newline is implied, its absence is said by `openEnded`. */
function toOutput(text: string): Pick<TextOutput, 'lines' | 'openEnded'> {
  const shown = withoutColours(text);
  if (shown === '') return { lines: [] };
  const ended = shown.endsWith('\n');
  return {
    lines: (ended ? shown.slice(0, -1) : shown).split('\n').map((t) => ({ text: t, type: 'output' })),
    ...(ended ? {} : { openEnded: true }),
  };
}

export function runEcho(args: string[], env: TerminalEnv): TextOutput {
  let newline = true;
  let escapes = env === 'macos';
  let i = 0;
  // `-n`, `-e`, `-ne`… only before the text; anything else (`-x`, `-`) is text.
  for (; i < args.length && /^-[neE]+$/.test(args[i]); i++) {
    for (const c of args[i].slice(1)) {
      if (c === 'n') newline = false;
      else escapes = c === 'e';
    }
  }
  // zsh takes a lone `-` for the end of the options.
  if (env === 'macos' && args[i] === '-') i++;
  let text = args.slice(i).join(' ');
  if (escapes) {
    const r = unescape(text, /^0([0-7]{0,3})/);
    text = r.text;
    if (r.stop) newline = false;
  }
  return { ...toOutput(newline ? `${text}\n` : text), status: 0 };
}

const pad = (text: string, width: number, left: boolean, zero: boolean): string => {
  if (left) return text.padEnd(width);
  if (!zero) return text.padStart(width);
  const sign = /^[+-]/.test(text) ? text[0] : '';
  return sign + text.slice(sign.length).padStart(width - sign.length, '0');
};

/** `%.0f` of 2.5 is 2: C rounds an exact half to the even digit, JavaScript away from zero. */
function fixed(n: number, digits: number): string {
  const rounded = n.toFixed(digits);
  if (rounded.includes('e')) return rounded;
  const whole = n.toFixed(100);
  const cut = whole.length - 100 + digits;
  if (!/^50*$/.test(whole.slice(cut))) return rounded;
  const kept = whole.slice(0, digits ? cut : cut - 1);
  return Number(kept[kept.length - 1]) % 2 === 0 ? kept : rounded;
}

/** `%g`: the shorter of `%f` and `%e`, without its useless zeros. */
function general(n: number, precision: number): string {
  const p = precision || 1;
  if (n === 0) return '0';
  const [mantissa, exponent] = n.toExponential(p - 1).split('e');
  const x = Number(exponent);
  const trim = (t: string) => (t.includes('.') ? t.replace(/\.?0+$/, '') : t);
  if (x >= -4 && x < p) return trim(n.toFixed(Math.max(0, p - 1 - x)));
  return `${trim(mantissa)}e${x < 0 ? '-' : '+'}${String(Math.abs(x)).padStart(2, '0')}`;
}

/** A negative number as its 64 bits: `%x` of -1 is ffffffffffffffff. */
const unsigned = (n: number, base = 10): string => (n < 0 && Number.isSafeInteger(n) ? BigInt.asUintN(64, BigInt(n)).toString(base) : n.toString(base));

const isNumber = (raw: string) => /^\s*[+-]?(?:0x[0-9a-f]+|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)$/i.test(raw);

export function runPrintf(args: string[], env: TerminalEnv): TextOutput {
  const [format, ...values] = args[0] === '--' ? args.slice(1) : args;
  if (format === undefined) {
    const text = env === 'macos' ? 'printf: not enough arguments' : 'printf: usage: printf [-v var] format [arguments]';
    return { lines: [{ text, type: 'error' }], status: env === 'macos' ? 1 : 2 };
  }
  const errors: OutputLine[] = [];
  let next = 0;
  let out = '';
  let stopped = false;
  const invalid = (raw: string) => errors.push({ text: `bash: printf: ${raw}: invalid ${/^[+-]?0\d+$/.test(raw) ? 'octal ' : ''}number`, type: 'error' });
  const number = (raw: string | undefined, integer = false): number => {
    if (raw === undefined || raw === '') return 0;
    // `'A` is the code of the letter.
    if (/^['"]./.test(raw)) return raw.codePointAt(1) ?? 0;
    // zsh reads the value as a calculation (`2+3`), where a word is a variable.
    if (env === 'macos' && !isNumber(raw)) {
      try { return evalArithmetic(raw, () => '', true); } catch { return parseFloat(raw) || 0; }
    }
    const digits = /^\s*([+-]?)(0x[0-9a-f]*|0[0-7]*|[1-9]\d*)/i.exec(raw);
    if (integer && env !== 'macos') {
      // `%d` takes an integer: `3.7`, `1e3` and `09` give what stands before the problem, and an error.
      if (!digits || digits[0].length !== raw.length) invalid(raw);
      if (!digits) return 0;
      const value = /^0\d/.test(digits[2]) ? parseInt(digits[2], 8) : Number(digits[2]);
      return (digits[1] === '-' ? -1 : 1) * (value || 0);
    }
    if (!isNumber(raw)) invalid(raw);
    const value = /^\s*[+-]?0x/i.test(raw) ? Number(raw.trim().replace(/^[+-]/, '')) * (raw.trim().startsWith('-') ? -1 : 1) : parseFloat(raw);
    return Number.isFinite(value) ? value : 0;
  };
  // The format is used again as long as values remain (`printf "%s\n" a b c`).
  do {
    const before = next;
    for (let i = 0; i < format.length && !stopped; i++) {
      if (format[i] === '\\') {
        const chunk = /^\\(?:[0-7]{1,3}|x[0-9a-fA-F]{1,2}|u[0-9a-fA-F]{1,4}|U[0-9a-fA-F]{1,8}|.)/s.exec(format.slice(i))?.[0] ?? '\\';
        const r = unescape(chunk, /^([0-7]{1,3})/);
        out += r.text;
        stopped = r.stop;
        i += chunk.length - 1;
        continue;
      }
      if (format[i] !== '%') { out += format[i]; continue; }
      const m = /^%([-+ 0#]*)(\*|\d*)(?:\.(\*|\d*))?(?:hh?|ll?|[Lqjzt](?=[a-zA-Z]))?([a-zA-Z%])/.exec(format.slice(i));
      if (!m) {
        errors.push({ text: `bash: printf: \`${format.slice(i, i + 2)}': missing format character`, type: 'error' });
        stopped = true;
        break;
      }
      i += m[0].length - 1;
      const kind = m[4];
      if (kind === '%') { out += '%'; continue; }
      const star = (raw: string | undefined) => (raw === '*' ? number(values[next++]) : raw === undefined ? undefined : Number(raw || 0));
      const asked = star(m[2]) ?? 0;
      const left = m[1].includes('-') || asked < 0;
      const width = Math.min(Math.abs(asked), MAX_WIDTH);
      const precision = star(m[3]);
      const digits = precision === undefined ? 6 : Math.min(precision, 50);
      const zero = m[1].includes('0') && !left;
      const sign = (n: number, text: string) => (n < 0 || !/[+ ]/.test(m[1]) ? text : `${m[1].includes('+') ? '+' : ' '}${text}`);
      const raw = values[next++];
      let text: string;
      if (kind === 's' || kind === 'b') {
        const value = kind === 'b' ? unescape(raw ?? '', /^0?([0-7]{1,3})/) : { text: raw ?? '', stop: false };
        text = precision === undefined ? value.text : value.text.slice(0, precision);
        stopped = value.stop;
        out += pad(text, width, left, false);
        continue;
      }
      // `%q`: quoted so that the shell can read it back.
      if (kind === 'q') { out += pad(raw === undefined || raw === '' ? "''" : raw.replace(/[^\w@%+=:,./\-\u0080-\uffff]/g, '\\$&'), width, left, false); continue; }
      if (kind === 'c') { out += pad((raw ?? '').slice(0, 1), width, left, false); continue; }
      if (kind === 'd' || kind === 'i' || kind === 'u') {
        const n = Math.trunc(number(raw, true));
        const shown = kind === 'u' ? unsigned(n) : String(n);
        text = sign(kind === 'u' ? 0 : n, precision !== undefined ? pad(shown, Math.min(precision, MAX_WIDTH) + (n < 0 ? 1 : 0), false, true) : shown);
      } else if (kind === 'x' || kind === 'X' || kind === 'o') {
        const n = Math.trunc(number(raw, true));
        text = (m[1].includes('#') && n ? (kind === 'o' ? '0' : '0x') : '') + unsigned(n, kind === 'o' ? 8 : 16);
        if (kind === 'X') text = text.toUpperCase();
      } else if (kind === 'f' || kind === 'F') { const n = number(raw); text = sign(n, fixed(n, digits)); }
      else if (kind === 'g' || kind === 'G') { const n = number(raw); text = sign(n, general(n, digits)); if (kind === 'G') text = text.toUpperCase(); }
      else if (kind === 'e' || kind === 'E') { const n = number(raw); text = sign(n, n.toExponential(digits).replace(/e([+-])(\d)$/, 'e$10$2')); if (kind === 'E') text = text.toUpperCase(); }
      else {
        const reason = env === 'macos' ? `printf: %${kind}: invalid directive` : `bash: printf: \`${kind}': invalid format character`;
        errors.push({ text: reason, type: 'error' });
        stopped = true;
        break;
      }
      out += pad(text, width, left, zero);
    }
    if (next === before) break;
  } while (next < values.length && !stopped && out.length < MAX_TEXT);
  const shown = toOutput(out);
  return { ...shown, lines: [...errors, ...shown.lines], status: errors.length ? 1 : 0 };
}
