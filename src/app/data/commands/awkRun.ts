import { AwkProblem, type AwkExpr, type AwkRule, type AwkStatement } from './awkSyntax';
import { BYTES, CHARACTERS, awkCompare, awkFormat, awkNumber, awkText, awkTruth, type AwkUnits, type AwkValue } from './awkValue';
import { grepPattern } from './grepPattern';
import { affordsPattern, longestFirst } from './patternWork';

/** Past these, the program is stopped: it runs in the learner's browser. */
const MAX_STEPS = 2_000_000;
const MAX_TEXT = 1_000_000;
const MAX_WRITTEN = 20_000_000;
/** Letters read again and again: `length(s)` in a loop, on a long text. */
const MAX_READ = 20_000_000;

type Jump = 'next' | 'exit' | 'break' | 'continue' | null;
const MATHS: Record<string, (x: number) => number> = { int: Math.trunc, sqrt: Math.sqrt, exp: Math.exp, log: Math.log, sin: Math.sin, cos: Math.cos };

/** Runs a program over lines; what it prints waits in `text`. */
export class AwkRun {
  /** What `print` wrote, line ends included. */
  text = '';
  private readonly vars = new Map<string, AwkValue>([['NR', 0], ['NF', 0], ['FNR', 0], ['FS', ' '], ['OFS', ' '], ['ORS', '\n'], ['SUBSEP', '\x1c'], ['FILENAME', '']]);
  private readonly tables = new Map<string, Map<string, AwkValue>>();
  private readonly patterns = new Map<string, RegExp>();
  private readonly inside = new Set<AwkRule>();
  private line = '';
  private fields: AwkValue[] = [];
  private steps = 0;
  private written = 0;
  private readings = 0;
  ended = false;
  /** What `exit 1` answers to the shell. */
  status = 0;

  private readonly units: AwkUnits;

  constructor(private readonly rules: AwkRule[], private readonly mac: boolean) { this.units = mac ? CHARACTERS : BYTES; }

  /** Whether the program reads its files at all: `BEGIN` alone does not. */
  readonly reads = (): boolean => this.rules.some((r) => r.when !== 'BEGIN');

  setVariable(name: string, value: AwkValue): void {
    // Another way to cut the text into lines.
    if (['RS', 'CONVFMT', 'OFMT', 'RSTART', 'RLENGTH', 'ENVIRON', 'ARGC', 'ARGV'].includes(name)) throw new AwkProblem('unsupported');
    if (this.tables.has(name)) throw new AwkProblem('unsupported');
    if (name === 'NF') { this.setCount(awkNumber(value)); return; }
    this.vars.set(name, value);
  }

  startFile(name: string): void { this.vars.set('FILENAME', name); this.vars.set('FNR', 0); }

  begin(): void { this.special('BEGIN'); }
  end(): void { this.ended = false; this.special('END'); }

  private special(when: 'BEGIN' | 'END'): void {
    for (const r of this.rules) if (r.when === when && r.run && this.run(r.run) === 'exit') { this.ended = true; return; }
  }

  record(line: string): void {
    this.vars.set('NR', awkNumber(this.vars.get('NR')!) + 1);
    this.vars.set('FNR', awkNumber(this.vars.get('FNR')!) + 1);
    this.setLine(line);
    for (const r of this.rules) {
      if (r.when === 'BEGIN' || r.when === 'END' || !this.chosen(r)) continue;
      const jump = r.run ? this.run(r.run) : this.write([{ typed: this.line }]);
      if (jump === 'exit') { this.ended = true; return; }
      if (jump === 'next') return;
    }
  }

  private chosen(r: AwkRule): boolean {
    if (r.when === null || typeof r.when === 'string') return true;
    if (!Array.isArray(r.when)) return awkTruth(this.value(r.when));
    if (!this.inside.has(r)) {
      if (!awkTruth(this.value(r.when[0]))) return false;
      this.inside.add(r);
    }
    if (awkTruth(this.value(r.when[1]))) this.inside.delete(r);
    return true;
  }

  // ─── The line and its fields ───

  private setLine(line: string): void {
    this.spend(line.length);
    this.line = line;
    this.fields = this.cut(line, awkText(this.vars.get('FS')!)).map((typed) => ({ typed }));
    this.vars.set('NF', this.fields.length);
  }

  private join(): void { this.spend(this.fields.length); this.line = this.fields.map(awkText).join(awkText(this.vars.get('OFS')!)); this.vars.set('NF', this.fields.length); }

  private setCount(n: number): void {
    if (n < 0 || n > 10_000) throw new AwkProblem('unsupported');
    this.spend(n);
    this.fields = Array.from({ length: Math.trunc(n) }, (_, i) => this.fields[i] ?? '');
    this.join();
  }

  private cut(text: string, by: string): string[] {
    if (by === ' ') return text.split(/[ \t\n]+/).filter(Boolean);
    if (text === '') return [];
    if (by === '') return [...text];
    if ([...by].length === 1) return text.split(by === '\\' ? '\\' : by);
    const pattern = this.pattern(by, text);
    const parts: string[] = [];
    let from = 0;
    for (const m of text.matchAll(new RegExp(pattern.source, `${pattern.flags}g`))) {
      if (!m[0]) continue;
      parts.push(text.slice(from, m.index));
      from = m.index + m[0].length;
    }
    return [...parts, text.slice(from)];
  }

  private pattern(source: string, text: string): RegExp {
    // mawk has no `\w`, `\s`, `\b` nor `\<`, refuses a lone `*`, and `.` is one byte there: `é` is two.
    const bare = source.replace(/\[\^?\]?[^\]]*\]/g, 'a');
    if (/\\[wWsSbB<>]|(?:^|[(|])[*+?]/.test(bare)) throw new AwkProblem('unsupported');
    if (!this.mac && /[^\x00-\x7f]/.test(text) && /(?<!\\)\.(?![*+])/.test(bare)) throw new AwkProblem('unsupported');
    let known = this.patterns.get(source);
    if (!known) {
      // `/\t/`: awk reads the tab itself, `grep` does not.
      const made = grepPattern([source.replace(/\\([nt])/g, (_, c: string) => (c === 'n' ? '\n' : '\t'))], { dialect: 'extended', mac: this.mac });
      if (!made.ok) throw new AwkProblem('unsupported');
      known = new RegExp(made.source, made.flags);
      if (this.patterns.size < 200) this.patterns.set(source, known);
    }
    if (!affordsPattern(known.source, text.length)) throw new AwkProblem('unsupported');
    return known;
  }

  /** `/a/`, or a text used as a pattern. */
  private patternOf(e: AwkExpr, text: string): RegExp {
    return this.pattern(e.k === 'regex' ? e.source : awkText(this.value(e)), text);
  }

  // ─── Statements ───

  private count(size = 0): void {
    this.written += size;
    if (++this.steps > MAX_STEPS || size > MAX_TEXT || this.written > MAX_WRITTEN) throw new AwkProblem('unsupported', 'long');
  }

  /** What a step reads, when it is more than a few words. */
  private spend(size: number): void {
    if ((this.readings += size) > MAX_READ) throw new AwkProblem('unsupported', 'long');
  }

  private seen(v: AwkValue): AwkValue {
    const text = typeof v === 'string' ? v : v !== null && typeof v === 'object' ? v.typed : '';
    if (text.length > 100) this.spend(text.length);
    return v;
  }

  private write(values: AwkValue[]): null {
    this.add(values.map(awkText).join(awkText(this.vars.get('OFS')!)) + awkText(this.vars.get('ORS')!));
    return null;
  }

  private add(text: string): void {
    this.count(text.length);
    this.text += text;
    if (this.text.length > MAX_TEXT) throw new AwkProblem('unsupported', 'long');
  }

  private run(s: AwkStatement): Jump {
    this.count();
    switch (s.k) {
      case 'expr': this.value(s.value); return null;
      case 'print': return this.write(s.values.length ? s.values.map((v) => this.value(v)) : [{ typed: this.line }]);
      case 'printf': {
        const [shape, ...values] = s.values.map((v) => this.value(v));
        this.add(awkFormat(awkText(shape), values, this.units, 'printf'));
        return null;
      }
      case 'if': return awkTruth(this.value(s.test)) ? this.run(s.yes) : s.no ? this.run(s.no) : null;
      case 'block':
        for (const one of s.body) { const jump = this.run(one); if (jump) return jump; }
        return null;
      case 'while': {
        if (s.doFirst) { const jump = this.turn(s.body); if (jump) return jump === 'break' ? null : jump; }
        while (awkTruth(this.value(s.test))) { const jump = this.turn(s.body); if (jump) return jump === 'break' ? null : jump; }
        return null;
      }
      case 'for':
        if (s.first) this.run(s.first);
        for (; !s.test || awkTruth(this.value(s.test));) {
          const jump = this.turn(s.body);
          if (jump) return jump === 'break' ? null : jump;
          if (s.next) this.run(s.next);
        }
        return null;
      case 'each':
        this.spend(this.table(s.table).size);
        for (const key of [...this.table(s.table).keys()]) {
          this.setVariable(s.name, { typed: key });
          const jump = this.turn(s.body);
          if (jump) return jump === 'break' ? null : jump;
        }
        return null;
      case 'delete':
        if (s.keys) this.table(s.name).delete(this.key(s.keys)); else this.table(s.name).clear();
        return null;
      case 'exit':
        if (s.value) this.status = Math.trunc(awkNumber(this.value(s.value))) & 255;
        return 'exit';
      default: return s.k;
    }
  }

  private turn(body: AwkStatement): Jump { const jump = this.run(body); return jump === 'continue' ? null : jump; }

  // ─── Values ───

  private table(name: string): Map<string, AwkValue> {
    if (this.vars.has(name)) throw new AwkProblem('unsupported');
    let found = this.tables.get(name);
    if (!found) this.tables.set(name, found = new Map());
    return found;
  }

  private key(keys: AwkExpr[]): string { return keys.map((k) => awkText(this.value(k))).join('\x1c'); }

  private field(n: number): AwkValue {
    if (n < 0) throw new AwkProblem('error', this.mac ? `trying to access out of range field ${Math.trunc(n)}` : `negative field index $${Math.trunc(n)}`);
    return Math.trunc(n) === 0 ? { typed: this.line } : this.fields[Math.trunc(n) - 1] ?? null;
  }

  private store(to: AwkExpr, value: AwkValue): AwkValue {
    if (to.k === 'name') this.setVariable(to.name, value);
    else if (to.k === 'item') this.table(to.name).set(this.key(to.keys), value);
    else if (to.k === 'field') {
      const n = Math.trunc(awkNumber(this.value(to.at)));
      if (n < 0 || n > 10_000) throw new AwkProblem('unsupported');
      if (n === 0) this.setLine(awkText(value));
      else {
        while (this.fields.length < n) this.fields.push('');
        this.fields[n - 1] = value;
        this.join();
      }
    } else throw new AwkProblem('unsupported');
    return value;
  }

  private value(e: AwkExpr): AwkValue {
    this.count();
    switch (e.k) {
      case 'number': return e.value;
      case 'text': return this.seen(e.value);
      case 'regex': return this.pattern(e.source, this.line).test(this.line) ? 1 : 0;
      case 'field': return this.seen(this.field(awkNumber(this.value(e.at))));
      case 'name':
        if (this.tables.has(e.name)) throw new AwkProblem('unsupported');
        return this.seen(this.vars.get(e.name) ?? null);
      case 'item': {
        const [table, key] = [this.table(e.name), this.key(e.keys)];
        // Reading an entry creates it: `for (k in t)` finds it afterwards.
        if (!table.has(key)) table.set(key, null);
        return this.seen(table.get(key)!);
      }
      case 'in': return this.table(e.name).has(this.key(e.keys)) ? 1 : 0;
      case 'unary': {
        const v = this.value(e.of);
        return e.op === '()' ? v : e.op === '!' ? Number(!awkTruth(v)) : e.op === '-' ? -awkNumber(v) : awkNumber(v);
      }
      case 'ternary': return this.value(awkTruth(this.value(e.test)) ? e.yes : e.no);
      case 'assign': {
        const value = this.value(e.value);
        return this.store(e.to, e.op ? this.compute(e.op, awkNumber(this.value(e.to)), awkNumber(value)) : value);
      }
      case 'step': {
        const before = awkNumber(this.value(e.of));
        this.store(e.of, before + e.by);
        return e.before ? before + e.by : before;
      }
      case 'binary': return this.binary(e.op, e.a, e.b);
      case 'call': return this.call(e.name, e.args);
    }
  }

  private compute(op: string, a: number, b: number): number {
    if ((op === '/' || op === '%') && b === 0) {
      if (this.mac) throw new AwkProblem('error', op === '/' ? 'division by zero' : 'division by zero in %');
      return op === '/' && a !== 0 ? a / 0 : NaN;
    }
    return op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : op === '/' ? a / b : op === '%' ? a % b : a ** b;
  }

  private binary(op: string, a: AwkExpr, b: AwkExpr): AwkValue {
    if (op === '&&') return awkTruth(this.value(a)) && awkTruth(this.value(b)) ? 1 : 0;
    if (op === '||') return awkTruth(this.value(a)) || awkTruth(this.value(b)) ? 1 : 0;
    const x = this.value(a);
    if (op === '~' || op === '!~') {
      const text = awkText(x);
      return this.patternOf(b, text).test(text) === (op === '~') ? 1 : 0;
    }
    const y = this.value(b);
    if (op === ' ') { const joined = awkText(x) + awkText(y); this.count(joined.length); return joined; }
    if (!/^[<>=!]/.test(op)) return this.compute(op, awkNumber(x), awkNumber(y));
    const c = awkCompare(x, y);
    return Number(op === '==' ? c === 0 : op === '!=' ? c !== 0 : op === '<' ? c < 0 : op === '<=' ? c <= 0 : op === '>' ? c > 0 : c >= 0);
  }

  private call(name: string, args: AwkExpr[]): AwkValue {
    const need = (least: number, most = least) => { if (args.length < least || args.length > most) throw new AwkProblem('unsupported'); };
    const text = (i: number) => awkText(this.value(args[i]));
    const number = (i: number) => awkNumber(this.value(args[i]));
    if (Object.prototype.hasOwnProperty.call(MATHS, name)) { need(1); return MATHS[name](number(0)); }
    switch (name) {
      case 'length': {
        need(0, 1);
        const [of] = args;
        return of?.k === 'name' && this.tables.has(of.name) ? this.tables.get(of.name)!.size : this.units.cut(of ? text(0) : this.line).length;
      }
      case 'toupper': need(1); return this.letters(text(0), (t) => t.toUpperCase());
      case 'tolower': need(1); return this.letters(text(0), (t) => t.toLowerCase());
      case 'index': { need(2); const all = text(0); const at = all.indexOf(text(1)); return at < 0 ? 0 : this.units.cut(all.slice(0, at)).length + 1; }
      case 'atan2': need(2); return Math.atan2(number(0), number(1));
      case 'sprintf': { need(1, 100); const made = awkFormat(text(0), args.slice(1).map((a) => this.value(a)), this.units, 'sprintf'); this.count(made.length); return made; }
      case 'substr': {
        need(2, 3);
        const all = this.units.cut(text(0));
        const from = Math.round(number(1));
        const size = args.length > 2 ? Math.round(number(2)) : Infinity;
        // Before the first letter, mawk goes further than it should: `substr("bonjour", 0, 3)` is `bon`, not `bo`.
        const end = from + (from < 1 && !this.mac ? size + 1 - 2 * from : size);
        const start = Math.max(from, 1);
        return this.units.join(all.slice(start - 1, Math.max(start, end) - 1));
      }
      case 'split': {
        need(2, 3);
        const all = text(0);
        const [, into, by] = args;
        if (into.k !== 'name') throw new AwkProblem('unsupported');
        const parts = this.cut(all, by ? (by.k === 'regex' ? `(${by.source})` : text(2)) : awkText(this.vars.get('FS')!));
        const table = this.table(into.name);
        table.clear();
        parts.forEach((typed, i) => { this.count(typed.length); table.set(String(i + 1), { typed }); });
        return parts.length;
      }
      case 'sub': case 'gsub': return this.replace(name === 'gsub', args);
      default: throw new AwkProblem('unsupported');
    }
  }

  /** mawk changes the letters of ASCII only: `é` stays as it is. */
  private letters(text: string, change: (t: string) => string): string {
    return this.mac ? change(text) : text.replace(/[A-Za-z]+/g, change);
  }

  /** Where the program stands, as mawk adds it to an error. */
  place(): string { return `\tFILENAME="${awkText(this.vars.get('FILENAME')!)}" FNR=${awkText(this.vars.get('FNR')!)} NR=${awkText(this.vars.get('NR')!)}`; }

  /** `sub(/a/, "b")`, in the line or in what the third argument names; how many times it changed. */
  private replace(all: boolean, args: AwkExpr[]): number {
    if (args.length < 2 || args.length > 3) throw new AwkProblem('unsupported');
    const to: AwkExpr = args[2] ?? { k: 'field', at: { k: 'number', value: 0 } };
    const by = awkText(this.value(args[1]));
    const old = awkText(this.value(to));
    const pattern = this.patternOf(args[0], old);
    const source = longestFirst(pattern.source);
    if (source === null) throw new AwkProblem('unsupported');
    let times = 0;
    let end = -1;
    let size = 0;
    const made = old.replace(new RegExp(source, `${pattern.flags}g`), (...m) => {
      const match = m[0] as string;
      const offset = m[m.findIndex((x, i) => i > 0 && typeof x === 'number')] as number;
      if ((match === '' && offset === end) || (times && !all)) return match;
      end = offset + match.length;
      times++;
      // `&` is what was found, `\\&` the character.
      const fresh = by.replace(/\\\\&|\\&|&/g, (x) => (x === '&' ? match : x === '\\&' ? '&' : `\\${match}`));
      if ((size += fresh.length) > MAX_TEXT) throw new AwkProblem('unsupported', 'long');
      return fresh;
    });
    this.count(made.length);
    if (times) this.store(to, made);
    return times;
  }
}
