import { grepPattern } from './grepPattern';

/**
 * Reads a `sed` script: `s`, `d`, `p`, `q`, `=`, `y`, `a`, `i` and `c`, with
 * their addresses. Checked against GNU sed 4.9 (Ubuntu 24.04) on 23 December
 * 2026; the messages of macOS come from the source of BSD sed.
 */

export type SedAddress = { line: number } | { last: true } | { pattern: RegExp };
export interface SedCommand {
  from?: SedAddress;
  to?: SedAddress;
  /** `2!d`: everywhere but there. */
  negated: boolean;
  name: 's' | 'd' | 'p' | 'q' | '=' | 'y' | 'a' | 'i' | 'c' | 'group';
  pattern?: RegExp;
  /** The replacement: texts, and the groups to put back (0 is the whole match). */
  by?: (string | number)[];
  /** Which match of the line changes; `all` for it and those after. */
  nth?: number;
  all?: boolean;
  print?: boolean;
  letters?: Map<string, string>;
  text?: string;
  commands?: SedCommand[];
}

/** What sed answers instead of running. */
export class SedProblem extends Error {
  constructor(readonly kind: 'error' | 'unsupported', message = '') { super(message); }
}

/** Real commands and flags of sed that this terminal does not follow. */
const LATER = 'DGHNPTbghlnrRtwWxeFQvz:';

export interface SedDialect { extended: boolean; mac: boolean }

class Reader {
  private i = 0;
  private nested = 0;
  constructor(private readonly s: string, private readonly at: number, private readonly dialect: SedDialect) {}

  /** `gnu` with its place in the script; macOS names the script and the line. */
  private fail(gnu: string, mac: string, column = this.i): never {
    throw new SedProblem('error', this.dialect.mac ? `sed: 1: "${this.s}": ${mac}` : `sed: -e expression #${this.at}, char ${column}: ${gnu}`);
  }

  private blanks(): void { while (this.s[this.i] === ' ' || this.s[this.i] === '\t') this.i++; }

  all(nested = false): SedCommand[] {
    if (nested && ++this.nested > 200) throw new SedProblem('unsupported');
    const found: SedCommand[] = [];
    for (;;) {
      while (/[\s;]/.test(this.s[this.i] ?? '')) this.i++;
      const c = this.s[this.i];
      if (c === undefined) {
        if (nested) this.fail('unmatched `{\'', 'unexpected EOF (pending }\'s)', 0);
        return found;
      }
      if (c === '}') {
        this.i++;
        if (!nested) this.fail('unexpected `}\'', 'unexpected }');
        return found;
      }
      if (c === '#') { while (this.i < this.s.length && this.s[this.i] !== '\n') this.i++; continue; }
      found.push(this.command());
    }
  }

  private command(): SedCommand {
    const from = this.address();
    this.blanks();
    let to: SedAddress | undefined;
    if (from && this.s[this.i] === ',') {
      this.i++;
      this.blanks();
      to = this.address();
      if (!to) this.fail('unexpected `,\'', 'expected context address', this.i + 1);
      this.blanks();
    }
    const start = { ...(from ? { from } : {}), ...(to ? { to } : {}) };
    const zero = [from, to].find((a) => a && 'line' in a && a.line === 0);
    if (zero === from && zero && !(to && 'pattern' in to)) this.fail('invalid usage of line address 0', 'line 0 is not a valid address', this.i + 1);
    let negated = false;
    while (this.s[this.i] === '!') { negated = true; this.i++; this.blanks(); }
    const name = this.s[this.i++];
    const base = { ...start, negated };
    switch (name) {
      case undefined: case ';': case '\n':
        return this.fail('missing command', 'command expected', Math.min(this.i, this.s.length));
      case 's': return { ...base, name, ...this.substitution() };
      case 'y': return { ...base, name, letters: this.letters() };
      case '{': return { ...base, name: 'group', commands: this.all(true) };
      case 'd': case 'p': case 'q': case '=':
        this.end(name);
        return { ...base, name };
      case 'a': case 'i': case 'c': return { ...base, name, text: this.text(name) };
      default:
        if (LATER.includes(name)) throw new SedProblem('unsupported');
        return this.fail(`unknown command: \`${name}'`, `invalid command code ${name}`);
    }
  }

  /** After a command, only `;`, `}`, a comment or the end. */
  private end(name: string): void {
    this.blanks();
    const next = this.s[this.i];
    if (next !== undefined && !/[;}#\n]/.test(next)) {
      // `10q3`: the code sed ends with.
      if (name === 'q' && /\d/.test(next)) throw new SedProblem('unsupported');
      this.fail(name === 's' ? 'unknown option to `s\'' : 'extra characters after command', name === 's' ? `bad flag in substitute command: '${next}'` : `extra characters at the end of ${name} command`, this.i + 1);
    }
  }

  private address(): SedAddress | undefined {
    const number = /^\d+/.exec(this.s.slice(this.i))?.[0];
    if (number) {
      this.i += number.length;
      if (this.s[this.i] === '~') throw new SedProblem('unsupported');
      return { line: Number(number) };
    }
    const c = this.s[this.i];
    if (c === '+' || c === '~') throw new SedProblem('unsupported');
    if (c === '$') { this.i++; return { last: true }; }
    if (c !== '/' && c !== '\\') return undefined;
    this.i += c === '/' ? 1 : 2;
    const source = this.until(this.s[this.i - 1], 'unterminated address regex', 'unterminated regular expression', true);
    const ignoreCase = this.s[this.i] === 'I';
    if (ignoreCase) this.i++;
    return { pattern: this.compile(source, ignoreCase) };
  }

  /** Up to the next `stop`, which is gone past; `\stop` stands for the character itself, and `[/]` too in a pattern. */
  private until(stop: string, gnu: string, mac: string, pattern: boolean): string {
    let out = '';
    for (; this.i < this.s.length; this.i++) {
      const c = this.s[this.i];
      if (c === stop) { this.i++; return out; }
      if (c === '\\' && this.i + 1 < this.s.length) {
        const next = this.s[++this.i];
        out += next === stop ? next : pattern && next === 'n' ? '\n' : pattern && next === 't' ? '\t' : `\\${next}`;
      } else if (pattern && c === '[') {
        const close = /^\[\^?\]?(?:\[:[a-z]+:\]|[^\]])*\]/.exec(this.s.slice(this.i))?.[0];
        if (!close) break;
        out += close;
        this.i += close.length - 1;
      } else out += c;
    }
    return this.fail(gnu, mac, this.s.length);
  }

  private groups = 0;
  private compile(source: string, ignoreCase: boolean): RegExp {
    if (source === '') throw new SedProblem('unsupported');
    const made = grepPattern([source], { dialect: this.dialect.extended ? 'extended' : 'basic', ignoreCase, mac: this.dialect.mac });
    if (!made.ok) return this.fail(made.error, `RE error: ${made.error}`, this.i);
    this.groups = (made.source.replace(/\\./g, '').replace(/\[[^\]]*\]/g, '').match(/\((?!\?)/g) ?? []).length;
    return new RegExp(made.source, `${made.flags}g`);
  }

  private substitution(): Pick<SedCommand, 'pattern' | 'by' | 'nth' | 'all' | 'print'> {
    const stop = this.s[this.i++];
    if (stop === undefined || stop === '\n' || stop === '\\') return this.fail('unterminated `s\' command', 'unterminated substitute pattern', this.s.length);
    const source = this.until(stop, 'unterminated `s\' command', 'unterminated substitute pattern', true);
    const raw = this.until(stop, 'unterminated `s\' command', 'unterminated substitute in regular expression', false);
    let [nth, all, print, ignoreCase] = [1, false, false, false];
    for (;; this.i++) {
      const flag = /^(?:\d+|[gpiI])/.exec(this.s.slice(this.i))?.[0];
      if (!flag) break;
      if (flag === 'g') { if (all) this.fail('multiple `g\' options to `s\' command', 'more than one number or \'g\' in substitute flags', this.i + 1); all = true; }
      else if (flag === 'p') print = true;
      else if (/\d/.test(flag)) {
        nth = Number(flag);
        if (!nth) this.fail('number option to `s\' command may not be zero', 'more than one number or \'g\' in substitute flags', this.i + 1);
        this.i += flag.length - 1;
      } else ignoreCase = true;
    }
    if (/[emMw]/.test(this.s[this.i] ?? '')) throw new SedProblem('unsupported');
    this.end('s');
    const pattern = this.compile(source, ignoreCase);
    const by = this.replacement(raw);
    return { pattern, by, nth, all, print };
  }

  /** `&` is what was found, `\1` its first group. */
  private replacement(raw: string): (string | number)[] {
    const parts: (string | number)[] = [];
    let text = '';
    for (let i = 0; i < raw.length; i++) {
      const c = raw[i];
      if (c !== '\\' && c !== '&') { text += c; continue; }
      const next = c === '&' ? '0' : raw[++i];
      if (/\d/.test(next)) {
        if (Number(next) > this.groups) this.fail(`invalid reference \\${next} on \`s' command's RHS`, `\\${next} not defined in the RE`, this.i);
        parts.push(text, Number(next));
        text = '';
      } else if (/[ULEul]/.test(next) && !this.dialect.mac) throw new SedProblem('unsupported');
      else text += next === 'n' ? '\n' : next === 't' ? '\t' : next;
    }
    return [...parts, text];
  }

  private letters(): Map<string, string> {
    const stop = this.s[this.i++];
    if (stop === undefined) return this.fail('unterminated `y\' command', 'unterminated transform source string', this.s.length);
    const plain = (t: string) => [...t.replace(/\\(.)/g, '$1')];
    const from = plain(this.until(stop, 'unterminated `y\' command', 'unterminated transform source string', false));
    const to = plain(this.until(stop, 'unterminated `y\' command', 'unterminated transform target string', false));
    if (from.length !== to.length) this.fail('strings for `y\' command are different lengths', 'transform strings are not the same length');
    this.end('y');
    return new Map(from.map((c, i) => [c, to[i]]).reverse() as [string, string][]);
  }

  /** `a text`, `a\` and the text: up to the end of the line. */
  private text(name: string): string {
    this.blanks();
    const rest = this.s.slice(this.i);
    this.i = this.s.length;
    if (!rest) this.fail('expected \\ after `a\', `c\' or `i\'', `command ${name} expects \\ followed by text`, this.s.length);
    const slash = rest.startsWith('\\');
    if (!slash && this.dialect.mac) this.fail('', `command ${name} expects \\ followed by text`);
    const text = slash ? rest.slice(1).replace(/^\s*\n/, '') : rest;
    if (/\\/.test(text) || /\n/.test(text)) throw new SedProblem('unsupported');
    return text;
  }
}

/** `at`: which `-e` this is, for GNU's message. */
export const readSedScript = (script: string, at: number, dialect: SedDialect): SedCommand[] => new Reader(script, at, dialect).all();
