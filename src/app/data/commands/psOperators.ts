import { grepPattern } from './grepPattern';
import { MAX_PS_LIST, PsError, PsNotSimulated, psList, psNumberOf, psText, type PsValue } from './psValue';

/** The operators of PowerShell on values: `+`, `-eq`, `-like`, `-replace`, `-f`… Texts are compared without case. */

const order = (a: PsValue, b: PsValue, exact: boolean): number => {
  if (typeof a === 'number' || typeof a === 'boolean') return Math.sign(psNumberOf(a) - psNumberOf(b));
  if (a === null || b === null) return a === b ? 0 : a === null ? -1 : 1;
  return psText(a).localeCompare(psText(b), 'en', { sensitivity: exact ? 'variant' : 'accent' });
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

/** The pattern of `-replace` and `-split`: plain text, `\d`, `.`, `^`, `$` and one `+`. */
function simplePattern(source: string, exact: boolean): RegExp {
  if (!/^\^?(?:[^\\()[\]{}*+?|^$]|\\[\\().[\]{}*+?|^$dswDSW-])*\+?(?:[^\\()[\]{}*+?|^$]|\\[\\().[\]{}*+?|^$dswDSW-])*\$?$/.test(source)) throw new PsNotSimulated();
  return new RegExp(source, exact ? 'g' : 'gi');
}

function matches(text: string, pattern: string, exact: boolean): boolean {
  const compiled = grepPattern([pattern], { dialect: 'js', ignoreCase: !exact });
  if (!compiled.ok) throw new PsError(`parsing "${pattern}" - ${compiled.error}`);
  return new RegExp(compiled.source, compiled.flags).test(text);
}

/** `'{0:D3}.txt' -f 7`: a number padded with zeros, or the value as it is. */
function format(text: string, values: PsValue[]): string {
  return text.replace(/\{\{|\}\}|\{(\d+)(?::([^{}]*))?\}/g, (all, at?: string, how?: string) => {
    if (at === undefined) return all[0];
    if (Number(at) >= values.length) throw new PsError('Error formatting a string: Index (zero based) must be greater than or equal to zero and less than the size of the argument list..');
    const v = values[Number(at)];
    if (!how) return psText(v);
    const zeros = /^(?:d(\d{1,2})|(0+))$/i.exec(how);
    if (!zeros || typeof v !== 'number' || !Number.isInteger(v)) throw new PsNotSimulated();
    return `${v < 0 ? '-' : ''}${String(Math.abs(v)).padStart(zeros[1] ? Number(zeros[1]) : zeros[2].length, '0')}`;
  });
}

const COMPARE: Record<string, (a: PsValue, b: PsValue, exact: boolean) => boolean> = {
  eq: (a, b, x) => order(a, b, x) === 0,
  ne: (a, b, x) => order(a, b, x) !== 0,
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
    case 'contains': return psList(a).some((v) => order(v, b, exact) === 0);
    case 'notcontains': return !psList(a).some((v) => order(v, b, exact) === 0);
    case 'in': return psList(b).some((v) => order(v, a, exact) === 0);
    case 'notin': return !psList(b).some((v) => order(v, a, exact) === 0);
    case 'join': return psList(a).map(psText).join(psText(b));
    case 'split': return psList(a).flatMap((v) => psText(v).split(simplePattern(psText(b), exact)));
    case 'replace': {
      const [from, to = ''] = psList(b).map(psText);
      if (/\$[\d{&]/.test(to)) throw new PsNotSimulated();
      const pattern = simplePattern(from ?? '', exact);
      const change = (v: PsValue) => psText(v).replace(pattern, () => to);
      return Array.isArray(a) ? a.map(change) : change(a);
    }
    // On the left, a list is filtered: `1, 2, 3 -gt 1` gives 2 and 3.
    default: return Array.isArray(a) ? a.filter((v) => COMPARE[op](v, b, exact)) : COMPARE[op](a, b, exact);
  }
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
  if (op === '+' && typeof a !== 'number' && typeof a !== 'boolean') return psText(a) + psText(b);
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
