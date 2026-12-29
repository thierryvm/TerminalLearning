/**
 * JSON as `jq` keeps it: the keys in the order of the text (JavaScript puts the
 * numeric ones first), the numbers as they were written (`1.0`), several values
 * one after the other. Compared with jq 1.7 on 28 December 2026.
 */
export class JsonNumber { constructor(readonly text: string) {} }
export type Json = null | boolean | JsonNumber | string | Json[] | Map<string, Json>;

export class JsonError extends Error {}

const SPACE = /[ \t\r\n]*/y;
const STRING = /"(?:[^"\\\u0000-\u001f]|\\.)*"/y;
const NUMBER = /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
const WORD = /true|false|null/y;

/** `1e3` is written `1E+3` and `0.1e-7`, `1E-8`: the rule of the decimal numbers of jq. */
function numberText(typed: string): string {
  const [, sign, whole, part = '', power = '0'] = /^(-?)(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(typed) ?? [];
  const digits = (whole + part).replace(/^0+(?=\d)/, '');
  const exponent = Number(power) - part.length;
  const size = exponent + digits.length - 1;
  if (exponent <= 0 && size >= -6) return Number(power) ? sign + plain(digits, -exponent) : typed;
  return `${sign}${digits[0]}${digits.length > 1 ? `.${digits.slice(1)}` : ''}E${size < 0 ? '-' : '+'}${Math.abs(size)}`;
}
function plain(digits: string, after: number): string {
  if (!after) return digits;
  const full = digits.padStart(after + 1, '0');
  return `${full.slice(0, -after)}.${full.slice(-after)}`;
}

/** The values of a text, with the number of its lines read when each one ends. Throws a JsonError where it stops being JSON. */
export function* readJson(text: string): Generator<{ value: Json; line: number }> {
  let at = 0;
  const take = (what: RegExp): string => {
    what.lastIndex = at;
    const found = what.exec(text)?.[0] ?? '';
    at += found.length;
    return found;
  };
  /** The next sign of the text, spaces aside. */
  const sign = (): string => { take(SPACE); return text[at] ?? ''; };
  const string = (): string => {
    const typed = take(STRING);
    if (!typed) throw new JsonError();
    try {
      return JSON.parse(typed) as string;
    } catch {
      throw new JsonError();
    }
  };
  /** What stands between two brackets, `one` by one. */
  const list = (end: string, one: () => void): void => {
    at++;
    if (sign() === end) { at++; return; }
    for (;;) {
      one();
      const next = sign();
      at++;
      if (next === end) return;
      if (next !== ',') throw new JsonError();
    }
  };
  const value = (): Json => {
    const first = sign();
    if (first === '[') { const items: Json[] = []; list(']', () => items.push(value())); return items; }
    if (first === '{') {
      const fields = new Map<string, Json>();
      list('}', () => {
        sign();
        const name = string();
        if (sign() !== ':') throw new JsonError();
        at++;
        fields.set(name, value());
      });
      return fields;
    }
    if (first === '"') return string();
    const word = take(WORD);
    const number = word ? '' : take(NUMBER);
    if ((!word && !number) || /[\w.]/.test(text[at] ?? '')) throw new JsonError();
    return number ? new JsonNumber(numberText(number)) : word === 'null' ? null : word === 'true';
  };
  let [line, counted] = [0, 0];
  while (sign()) {
    const read = value();
    // The line where the value ends was read whole. The files here do not keep their last line end: it counts.
    while (counted < at) { const next = text.indexOf('\n', counted); line++; counted = next < 0 ? text.length : next + 1; }
    yield { value: read, line };
  }
}

/** What one line may write in this terminal: each level is indented again. */
const MAX_CHARS = 512_000;

/** `indent`: two spaces a level, as `jq .`; without, one line, as `jq -c`. Throws a RangeError past the limit. */
export function writeJson(whole: Json, indent: boolean): string {
  const pieces: string[] = [];
  let size = 0;
  const put = (piece: string): void => {
    size += piece.length;
    if (size > MAX_CHARS) throw new RangeError('too long');
    pieces.push(piece);
  };
  const quoted = (text: string): string => JSON.stringify(text).replace(/\u007f/g, '\\u007f');
  const write = (v: Json, margin: string): void => {
    if (typeof v === 'string') return put(quoted(v));
    if (v instanceof JsonNumber) return put(v.text);
    if (v === null || typeof v === 'boolean') return put(String(v));
    const [open, close] = Array.isArray(v) ? '[]' : '{}';
    const inside = `${margin}  `;
    let first = true;
    put(open);
    for (const [name, child] of v.entries()) {
      put(`${first ? '' : ','}${indent ? `\n${inside}` : ''}${typeof name === 'string' ? `${quoted(name)}:${indent ? ' ' : ''}` : ''}`);
      write(child, inside);
      first = false;
    }
    put(first || !indent ? close : `\n${margin}${close}`);
  };
  write(whole, '');
  return pieces.join('');
}
