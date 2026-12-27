import { grepPattern } from './grepPattern';
import { affordsPattern } from './patternWork';
import { affordsText, changeEach, joinedTexts, MAX_PS_LIST, PsError, PsNotSimulated, psList, isPsRecord, psNumberOf, psText, psTruth, type PsValue } from './psValue';

/** The operators of PowerShell on values: `+`, `-eq`, `-like`, `-replace`, `-f`… Texts are compared without case. */

const order = (a: PsValue, b: PsValue, exact: boolean): number => {
  if (a === null || b === null) return a === b ? 0 : a === null ? -1 : 1;
  if (typeof a === 'number' || typeof a === 'boolean') return Math.sign(psNumberOf(a) - psNumberOf(b));
  return psText(a).localeCompare(psText(b), 'en', { sensitivity: exact ? 'variant' : 'accent' });
};

/** `-eq`: two values that cannot be compared are simply different. */
const equal = (a: PsValue, b: PsValue, exact: boolean): boolean => {
  if (a === null || b === null) return a === b;
  if (typeof a === 'boolean') return a === psTruth(b);
  if (typeof a === 'number' && typeof b === 'string' && !/^\s*[-+]?(?:\d[\d,]*(?:\.\d*)?|\.\d+)?\s*$/.test(b)) return false;
  // `$PWD -eq 'C:\\Users'`: an object is not its text; `$PWD.Path` is one.
  if (isPsRecord(a) && a.look && typeof b === 'string') return false;
  return order(a, b, exact) === 0;
};

/** `-like`: `*` and `?` only. */
export function psLike(text: string, pattern: string, exact = false): boolean {
  if (/[[\]`]/.test(pattern)) throw new PsNotSimulated();
  const t = exact ? text : text.toLowerCase();
  const p = exact ? pattern : pattern.toLowerCase();
  // Greedy walk with one way back: no regular expression, so no pattern can make it crawl.
  let i = 0;
  let k = 0;
  let star = -1;
  let from = 0;
  while (i < t.length) {
    if (k < p.length && p[k] === '*') { star = k++; from = i; }
    else if (k < p.length && (p[k] === '?' || p[k] === t[i])) { i++; k++; }
    else if (star >= 0) { k = star + 1; i = ++from; }
    else return false;
  }
  while (p[k] === '*') k++;
  return k === p.length;
}

function afford(source: string, length: number): void {
  if (!affordsPattern(source, length)) throw new PsNotSimulated();
}

function compile(pattern: string, exact: boolean, all: string): RegExp {
  const compiled = grepPattern([pattern], { dialect: 'js', ignoreCase: !exact });
  if (!compiled.ok) throw new PsError(`parsing "${pattern}" - ${compiled.error}`);
  return new RegExp(compiled.source, `${compiled.flags}${all}`);
}

function matches(text: string, pattern: string, exact: boolean): boolean {
  afford(pattern, text.length);
  return compile(pattern, exact, '').test(text);
}

/** `'{0:D3}.txt' -f 7`: a number padded with zeros, or the value as it is. */
function format(text: string, values: PsValue[]): string {
  let size = text.length;
  return text.replace(/\{\{|\}\}|\{(\d+)(?:,(-?\d{1,3}))?(?::([^{}]*))?\}/g, (all, at?: string, width?: string, how?: string) => {
    if (at === undefined) return all[0];
    if (Number(at) >= values.length) throw new PsError('Error formatting a string: Index (zero based) must be greater than or equal to zero and less than the size of the argument list..');
    const shown = formatted(values[Number(at)], how);
    affordsText(size += Math.max(shown.length, Math.abs(Number(width ?? 0))));
    return Number(width) < 0 ? shown.padEnd(-Number(width)) : shown.padStart(Number(width ?? 0));
  });
}

/** `D3`, `000`, `N2`, `F1`: how a number is written; the value as it is without them. */
function formatted(v: PsValue, how?: string): string {
  if (!how) return psText(v);
  const decimals = /^([nf])(\d{1,2})$/i.exec(how);
  if (decimals && typeof v === 'number') {
    const text = v.toFixed(Number(decimals[2]));
    return decimals[1].toLowerCase() === 'f' ? text : text.replace(/^-?\d+/, (whole) => whole.replace(/\B(?=(?:\d{3})+$)/g, ','));
  }
  const zeros = /^(?:d(\d{1,2})|(0+))$/i.exec(how);
  if (!zeros || typeof v !== 'number' || !Number.isInteger(v)) throw new PsNotSimulated();
  return `${v < 0 ? '-' : ''}${String(Math.abs(v)).padStart(zeros[1] ? Number(zeros[1]) : zeros[2].length, '0')}`;
}

const COMPARE: Record<string, (a: PsValue, b: PsValue, exact: boolean) => boolean> = {
  eq: equal,
  ne: (a, b, x) => !equal(a, b, x),
  gt: (a, b, x) => order(a, b, x) > 0,
  ge: (a, b, x) => order(a, b, x) >= 0,
  lt: (a, b, x) => order(a, b, x) < 0,
  le: (a, b, x) => order(a, b, x) <= 0,
  like: (a, b, x) => psLike(psText(a), psText(b), x),
  notlike: (a, b, x) => !psLike(psText(a), psText(b), x),
  match: (a, b, x) => matches(psText(a), psText(b), x),
  notmatch: (a, b, x) => !matches(psText(a), psText(b), x),
};

export const PS_COMPARISONS = new Set([...Object.keys(COMPARE), 'contains', 'notcontains', 'in', 'notin', 'replace', 'split', 'join']);

/** `-eq`, `-like`, `-replace`…; `name` without its dash. A `c` in front respects case. */
export function psCompare(name: string, a: PsValue, b: PsValue): PsValue {
  const exact = !PS_COMPARISONS.has(name) && name[0] === 'c';
  const op = PS_COMPARISONS.has(name) ? name : name.slice(1);
  switch (op) {
    case 'contains': return psList(a).some((v) => equal(v, b, exact));
    case 'notcontains': return !psList(a).some((v) => equal(v, b, exact));
    case 'in': return psList(b).some((v) => equal(v, a, exact));
    case 'notin': return !psList(b).some((v) => equal(v, a, exact));
    case 'join': return joinedTexts(psList(a).map(psText), psText(b));
    case 'split': return changeEach(psList(a), (v) => { afford(psText(b), psText(v).length); const by = compile(psText(b), exact, '');
      // `-split '|'` cuts between every letter: .NET adds an empty text at both ends, JavaScript does not.
      if (by.test('')) throw new PsNotSimulated();
      return psText(v).split(by); });
    case 'replace': {
      const [from, to = ''] = psList(b).map(psText);
      if (/\$(?:[`'+_]|\{(?!\d+\}))/.test(to)) throw new PsNotSimulated();
      const pattern = compile(from ?? '', exact, 'g');
      const groups = new RegExp(`${pattern.source}|`, pattern.flags).exec('')!.length - 1;
      // .NET takes every digit after `$`: `$1443` is group 1443, and stays as it is when there is none. `${1}443` is group 1.
      const by = to.replace(/\$(?:\$|&|(\d+)|\{(\d+)\})|\$/g, (all, plain?: string, bracketed?: string) => {
        const n = plain ?? bracketed;
        if (n === undefined) return all === '$$' || all === '$&' ? all : '$$';
        if (Number(n) > groups) return all.replace(/\$/g, '$$$$');
        return Number(n) === 0 ? '$&' : `$${n.replace(/^0+/, '').padStart(2, '0')}`;
      });
      const parts = by.split(/(\$(?:[$&]|\d\d))/).filter(Boolean);
      const change = (v: PsValue) => {
        const text = psText(v);
        afford(from ?? '', text.length);
        affordsText(text.length);
        let out = '';
        let at = 0;
        const add = (piece: string) => { affordsText(out.length + piece.length); out += piece; };
        for (const m of text.matchAll(pattern)) {
          add(text.slice(at, m.index));
          at = m.index + m[0].length;
          for (const part of parts) add(part === '$$' ? '$' : part === '$&' ? m[0] : /^\$\d\d$/.test(part) ? m[Number(part.slice(1))] ?? '' : part);
        }
        add(text.slice(at));
        return out;
      };
      return Array.isArray(a) ? changeEach(a, change) : change(a);
    }
    // On the left, a list is filtered: `1, 2, 3 -gt 1` gives 2 and 3.
    default: return Array.isArray(a) ? a.filter((v) => COMPARE[op](v, b, exact)) : COMPARE[op](a, b, exact);
  }
}

/** An exact half goes to the even digit, as .NET rounds it: 2.5 is 2, 111.375 is 111.38. */
function rounded(n: number, digits: number): number {
  const exact = n.toFixed(digits + 40);
  const at = exact.length - 40;
  if (!/^50*$/.test(exact.slice(at))) return Number(n.toFixed(digits));
  const down = exact.slice(0, at).replace(/\.$/, '');
  return Number(down[down.length - 1]) % 2 === 0 ? Number(down) : Number(n.toFixed(digits)) === Number(down) ? Number(down) + Math.sign(n) * 10 ** -digits : Number(n.toFixed(digits));
}

/** `[math]::Round(12.345, 2)` and its simplest neighbours. */
export function psMath(name: string, args: PsValue[]): PsValue {
  const [a, b] = args.map((v) => psNumberOf(v, 'System.Double'));
  const one = args.length === 1;
  switch (name.toLowerCase()) {
    case 'round': {
      if (a === undefined || args.length > 2 || (b !== undefined && !(Number.isInteger(b) && b >= 0 && b <= 15)) || Math.abs(a) >= 1e21) throw new PsNotSimulated();
      return rounded(a, b ?? 0) || 0;
    }
    case 'floor': if (one) return Math.floor(a) || 0; break;
    case 'ceiling': if (one) return Math.ceil(a) || 0; break;
    case 'truncate': if (one) return Math.trunc(a) || 0; break;
    case 'abs': if (one) return Math.abs(a); break;
    case 'max': if (args.length === 2) return Math.max(a, b); break;
    case 'min': if (args.length === 2) return Math.min(a, b); break;
  }
  throw new PsNotSimulated();
}

/** `+`, `-`, `*`, `/`, `%`, `..`, `f`: what stands on the left decides (a text is joined, a number added). */
export function psCompute(op: string, a: PsValue, b: PsValue): PsValue {
  if (op === '..') {
    if ([a, b].some((v) => typeof v === 'string' && !/^-?\d+$/.test(v))) throw new PsNotSimulated();
    const [from, to] = [Math.round(psNumberOf(a)), Math.round(psNumberOf(b))];
    if (Math.abs(to - from) >= MAX_PS_LIST) throw new PsNotSimulated();
    return Array.from({ length: Math.abs(to - from) + 1 }, (_, i) => (from <= to ? from + i : from - i));
  }
  if (op === 'f') return format(psText(a), psList(b));
  if (op === '+' && Array.isArray(a)) {
    const joined = [...a, ...(Array.isArray(b) ? b : [b])];
    if (joined.length > MAX_PS_LIST) throw new PsNotSimulated();
    return joined;
  }
  if (op === '+' && a === null) return b;
  if (op === '+' && typeof a !== 'number' && typeof a !== 'boolean') return joinedTexts([psText(a), psText(b)], '');
  if (op === '*' && typeof a === 'string') {
    const times = Math.max(0, Math.round(psNumberOf(b)));
    if (times * a.length > MAX_PS_LIST) throw new PsNotSimulated();
    return a.repeat(times);
  }
  const [x, y] = [psNumberOf(a), psNumberOf(b)];
  if ((op === '/' || op === '%') && y === 0) throw new PsError('Attempted to divide by zero.', 'RuntimeException');
  const result = op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : op === '/' ? x / y : x % y;
  if (!Number.isFinite(result) || Math.abs(result) > Number.MAX_SAFE_INTEGER) throw new PsNotSimulated();
  return result;
}
