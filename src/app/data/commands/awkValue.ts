import { AwkProblem } from './awkSyntax';

/** What an awk variable holds. `typed`: text that came from the file, a number when it looks like one. */
export type AwkValue = null | number | string | { typed: string };

const NUMBER = /^\s*[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/;
const looksNumeric = (text: string): boolean => new RegExp(`${NUMBER.source}\\s*$`).test(text);

/** `%.6g`: how awk shows a number that is not whole. */
export function general(n: number, digits = 6): string {
  if (Number.isNaN(n)) return 'nan';
  if (!Number.isFinite(n)) return n < 0 ? '-inf' : 'inf';
  if (n === 0) return '0';
  const [mantissa, power] = n.toExponential(Math.max(digits, 1) - 1).split('e');
  const exponent = Number(power);
  const trim = (t: string) => (t.includes('.') ? t.replace(/\.?0+$/, '') : t);
  if (exponent < -4 || exponent >= Math.max(digits, 1)) return `${trim(mantissa)}e${exponent < 0 ? '-' : '+'}${String(Math.abs(exponent)).padStart(2, '0')}`;
  return trim(n.toFixed(Math.max(digits, 1) - 1 - exponent));
}

export function awkText(v: AwkValue): string {
  if (v === null) return '';
  if (typeof v === 'number') return Number.isInteger(v) && Math.abs(v) <= 2 ** 63 ? String(BigInt(v)) : general(v);
  return typeof v === 'string' ? v : v.typed;
}

/** The number a text starts with: `12 kg` is 12, `kg` is 0. */
export function awkNumber(v: AwkValue): number {
  if (v === null) return 0;
  if (typeof v === 'number') return v;
  return Number(NUMBER.exec(typeof v === 'string' ? v : v.typed)?.[0] ?? 0);
}

export function awkTruth(v: AwkValue): boolean {
  if (typeof v === 'object' && v !== null && looksNumeric(v.typed)) return Number(v.typed) !== 0;
  return typeof v === 'number' ? v !== 0 : awkText(v) !== '';
}

/** Two numbers are compared as numbers; as soon as one is a text, both are texts. */
export function awkCompare(a: AwkValue, b: AwkValue): number {
  const numeric = (v: AwkValue) => v === null || typeof v === 'number' || (typeof v === 'object' && looksNumeric(v.typed));
  if (numeric(a) && numeric(b)) return awkNumber(a) - awkNumber(b);
  const [x, y] = [awkText(a), awkText(b)];
  return x === y ? 0 : x < y ? -1 : 1;
}

/** What awk counts in a text: mawk (Ubuntu) counts bytes, so `é` is two; macOS's awk counts characters. */
export interface AwkUnits { cut: (text: string) => string[]; join: (units: string[]) => string }
export const CHARACTERS: AwkUnits = { cut: (text) => [...text], join: (units) => units.join('') };
export const BYTES: AwkUnits = {
  cut: (text) => (/^[\x00-\x7f]*$/.test(text) ? [...text] : [...new TextEncoder().encode(text)].map((b) => String.fromCharCode(b))),
  join: (units) => (units.some((u) => u > '\x7f') ? new TextDecoder().decode(new Uint8Array(units.map((u) => u.charCodeAt(0)))) : units.join('')),
};

/** `printf`: `%s`, `%d`, `%.2f`, `%-10s`, `%05d`… */
export function awkFormat(text: string, values: AwkValue[], units: AwkUnits, called: 'printf' | 'sprintf'): string {
  let next = 0;
  return text.replace(/%([-+ 0#]*)(\d{0,4})(?:\.(\d{0,3}))?([\s\S]|$)/g, (_, flags: string, width: string, precision: string | undefined, kind: string) => {
    if (kind === '%') return '%';
    if (next >= values.length) throw new AwkProblem('error', `not enough arguments passed to ${called}("${text}")`);
    if (!/[dicsfFgGeExXou]/.test(kind) || !kind || flags.includes('#') || (precision !== undefined && /[dicxXou]/.test(kind))) throw new AwkProblem('unsupported');
    const v = values[next++];
    if (/[dicxXou]/.test(kind) && typeof v === 'number' && !Number.isFinite(v)) throw new AwkProblem('unsupported');
    const digits = precision === undefined ? undefined : Number(precision || 0);
    if (digits !== undefined && digits > 60) throw new AwkProblem('unsupported');
    let shown: string;
    if (kind === 's') shown = digits === undefined ? awkText(v) : units.join(units.cut(awkText(v)).slice(0, digits));
    else if (kind === 'c') shown = typeof v === 'number' ? String.fromCodePoint(Math.min(Math.max(0, Math.trunc(v)), 0x10ffff)) : units.join(units.cut(awkText(v)).slice(0, 1));
    else {
      const n = awkNumber(v);
      const whole = Math.trunc(n);
      if (/[di]/.test(kind)) { if (Math.abs(whole) > 2 ** 63) throw new AwkProblem('unsupported'); shown = String(BigInt(whole)); }
      else if (/[xXou]/.test(kind)) { if (whole < 0) throw new AwkProblem('unsupported'); shown = whole.toString(kind === 'o' ? 8 : kind === 'u' ? 10 : 16); if (kind === 'X') shown = shown.toUpperCase(); }
      else if (/f/i.test(kind)) shown = fixed(n, digits ?? 6);
      else if (/g/i.test(kind)) { shown = general(n, digits ?? 6); if (kind === 'G') shown = shown.toUpperCase(); }
      else shown = n.toExponential(digits ?? 6).replace(/e([-+])(\d)$/, 'e$10$2');
      if (flags.includes('+') && n >= 0) shown = `+${shown}`; else if (flags.includes(' ') && n >= 0) shown = ` ${shown}`;
    }
    const size = units.cut(shown).length;
    const missing = Math.max(0, Number(width || 0) - size);
    if (flags.includes('-')) return shown + ' '.repeat(missing);
    if (flags.includes('0') && !/[sc]/.test(kind)) return shown.replace(/^([-+ ]?)/, (sign) => sign + '0'.repeat(missing));
    return ' '.repeat(missing) + shown;
  });
}

/** `2.25` with one digit is `2.2`: C rounds an exact half to the even digit, JavaScript away from zero. */
function fixed(n: number, digits: number): string {
  if (!Number.isFinite(n)) return general(n);
  if (Math.abs(n) >= 1e21) throw new AwkProblem('unsupported');
  const text = n.toFixed(digits);
  if (digits > 30) return text;
  const exact = n.toFixed(Math.min(100, digits + 40));
  const [, tail] = [exact, exact.slice(exact.indexOf('.') + 1 + digits)];
  if (!/^50*$/.test(tail)) return text;
  const down = exact.slice(0, exact.indexOf('.') + 1 + digits).replace(/\.$/, '');
  return Number(down[down.length - 1]) % 2 === 0 ? down : text;
}
