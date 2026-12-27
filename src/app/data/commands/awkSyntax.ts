/**
 * Reads an `awk` program: patterns and actions, fields, variables, tables,
 * `if`, loops, `print` and `printf`. Checked against mawk 1.3.4, the awk of
 * Ubuntu 24.04, on 23 December 2026.
 */

export type AwkExpr =
  | { k: 'number'; value: number }
  | { k: 'text'; value: string }
  | { k: 'regex'; source: string }
  | { k: 'field'; at: AwkExpr }
  | { k: 'name'; name: string }
  | { k: 'item'; name: string; keys: AwkExpr[] }
  | { k: 'in'; name: string; keys: AwkExpr[] }
  | { k: 'unary'; op: string; of: AwkExpr }
  | { k: 'binary'; op: string; a: AwkExpr; b: AwkExpr }
  | { k: 'ternary'; test: AwkExpr; yes: AwkExpr; no: AwkExpr }
  | { k: 'assign'; op: string; to: AwkExpr; value: AwkExpr }
  | { k: 'step'; by: 1 | -1; before: boolean; of: AwkExpr }
  | { k: 'call'; name: string; args: AwkExpr[] };

export type AwkStatement =
  | { k: 'expr'; value: AwkExpr }
  | { k: 'print' | 'printf'; values: AwkExpr[] }
  | { k: 'if'; test: AwkExpr; yes: AwkStatement; no?: AwkStatement }
  | { k: 'while'; test: AwkExpr; body: AwkStatement; doFirst: boolean }
  | { k: 'for'; first?: AwkStatement; test?: AwkExpr; next?: AwkStatement; body: AwkStatement }
  | { k: 'each'; name: string; table: string; body: AwkStatement }
  | { k: 'block'; body: AwkStatement[] }
  | { k: 'delete'; name: string; keys?: AwkExpr[] }
  | { k: 'exit'; value?: AwkExpr }
  | { k: 'next' | 'break' | 'continue' };

export interface AwkRule { when: 'BEGIN' | 'END' | AwkExpr | [AwkExpr, AwkExpr] | null; run: AwkStatement | null }

export class AwkProblem extends Error {
  constructor(readonly kind: 'syntax' | 'unsupported' | 'error', message = '', readonly line = 1) { super(message); }
}

type Token = { k: 'number' | 'text' | 'regex' | 'name' | 'call' | 'word' | 'op' | 'line' | 'end'; v: string; line: number };

const WORDS = new Set(['BEGIN', 'END', 'if', 'else', 'while', 'for', 'do', 'in', 'print', 'printf', 'next', 'exit', 'break', 'continue', 'delete', 'getline', 'function', 'func', 'return', 'nextfile']);
export const AWK_FUNCTIONS = new Set(['length', 'substr', 'index', 'split', 'sub', 'gsub', 'toupper', 'tolower', 'int', 'sprintf', 'match', 'sqrt', 'exp', 'log', 'sin', 'cos', 'atan2', 'rand', 'srand', 'system', 'close', 'fflush']);
const LATER = new Set(['getline', 'function', 'func', 'return', 'nextfile', 'match', 'rand', 'srand', 'system', 'close', 'fflush']);
const OPS = /^(?:\*\*=|\*\*|&&|\|\||\+\+|--|[-+*/%^]=|[<>=!]=|!~|>>|[-+*/%^<>=!~?:,;(){}[\]$|])/;

function escaped(text: string): string {
  // `\x41`, `\303`: a letter by its number.
  if (/(?<!\\)(?:\\\\)*\\[x0-7]/.test(text)) throw new AwkProblem('unsupported');
  return text.replace(/\\(.)/gs, (all, c: string) => ({ n: '\n', t: '\t', r: '\r', '"': '"', '\\': '\\', '/': '/' } as Record<string, string>)[c] ?? all);
}

/** `sum($4)`, `t($2) += 1`: awk has no such function, and a table takes square brackets. */
function notAFunction(program: string, open: number, name: string, line: number, mac: boolean, before: Token[]): AwkProblem {
  if (/\bfunc(?:tion)?\b/.test(program) || before.some((t) => t.k === 'name' && t.v === name)) return new AwkProblem('unsupported');
  const after = /^\([^()]*\)\s*([-+*/%^]?=(?!=)|\+\+|--)/.exec(program.slice(open))?.[1];
  if (after) return new AwkProblem('syntax', `syntax error at or near ${after}`, line);
  return mac ? new AwkProblem('error', `calling undefined function ${name}`) : new AwkProblem('syntax', `function ${name} never defined`, program.split('\n').length + 1);
}

/** Past this, reading `1+1+1…` would fill the stack. */
const MAX_TOKENS = 2000;

function tokens(program: string, mac: boolean): Token[] {
  const found: Token[] = [];
  let line = 1;
  let i = 0;
  const add = (k: Token['k'], v: string, size: number) => { found.push({ k, v, line }); i += size; };
  while (i < program.length) {
    const rest = program.slice(i, i + 400);
    const c = program[i];
    if (c === '\n') { add('line', '\n', 1); line++; continue; }
    if (/\s/.test(c)) { i++; continue; }
    if (rest.startsWith('\\\n')) { i += 2; line++; continue; }
    if (c === '#') { while (i < program.length && program[i] !== '\n') i++; continue; }
    const before = found[found.length - 1];
    const divides = before && (['number', 'text', 'name'].includes(before.k) || (before.k === 'op' && [')', ']', '$', '++', '--'].includes(before.v)));
    if (c === '"' || (c === '/' && !divides)) {
      let end = i + 1;
      for (let inside = false; end < program.length && (program[end] !== c || inside) && program[end] !== '\n'; end++) {
        if (program[end] === '\\') end++;
        else if (c === '/' && program[end] === '[') inside = /^\[\^?\]?[^\]\n]*\]/.test(program.slice(end));
        else if (program[end] === ']') inside = false;
      }
      if (program[end] !== c) throw new AwkProblem('syntax', `runaway ${c === '"' ? 'string constant' : 'regular expression'} ${program.slice(i, i + 20)} ...`, line);
      const body = program.slice(i + 1, end);
      add(c === '"' ? 'text' : 'regex', c === '"' ? escaped(body) : body.replace(/\\\//g, '/'), end + 1 - i);
      continue;
    }
    const number = /^(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/.exec(rest)?.[0];
    if (number) { add('number', number, number.length); continue; }
    const name = /^[A-Za-z_]\w*/.exec(rest)?.[0];
    if (name) {
      if (LATER.has(name)) throw new AwkProblem('unsupported');
      const k = WORDS.has(name) ? 'word' : AWK_FUNCTIONS.has(name) ? 'call' : 'name';
      if (k === 'name' && program[i + name.length] === '(') throw notAFunction(program, i + name.length, name, line, mac, found);
      add(k, name, name.length);
      continue;
    }
    const op = OPS.exec(rest)?.[0];
    if (!op) throw new AwkProblem('syntax', `unexpected character '${c}'`, line);
    // `2 ** 3`: macOS's awk knows it, mawk does not.
    if (op.startsWith('**') && !mac) throw new AwkProblem('syntax', 'syntax error at or near *', line);
    add('op', op === '**' ? '^' : op === '**=' ? '^=' : op, op.length);
  }
  found.push({ k: 'end', v: '', line });
  if (found.length > MAX_TOKENS) throw new AwkProblem('unsupported');
  return found;
}

const COMPARE = ['<', '<=', '!=', '==', '>=', '>'];
const MAX_DEPTH = 100;

class Parser {
  private i = 0;
  private depth = 0;
  constructor(private readonly all: Token[]) {}

  private get now(): Token { return this.all[this.i]; }
  private fail(how = 'syntax error at or'): never { throw new AwkProblem('syntax', `${how} near ${this.now.v.trim() || 'end of line'}`, this.now.line); }
  private is(...ops: string[]): boolean { return (this.now.k === 'op' || this.now.k === 'word') && ops.includes(this.now.v); }
  private take(...ops: string[]): string | null { return this.is(...ops) ? this.all[this.i++].v : null; }
  private need(op: string): void { if (!this.take(op)) this.fail(op === ')' && this.now.k !== 'end' ? 'missing )' : undefined); }
  private lines(): void { while (this.now.k === 'line') this.i++; }
  private ends(): void { while (this.now.k === 'line' || this.is(';')) this.i++; }

  program(): AwkRule[] {
    const rules: AwkRule[] = [];
    for (this.ends(); this.now.k !== 'end'; this.ends()) {
      if (this.is('}')) throw new AwkProblem('syntax', "extra '}'", this.now.line);
      let when: AwkRule['when'] = null;
      const special = this.take('BEGIN', 'END') as 'BEGIN' | 'END' | null;
      if (special) { when = special; if (!this.is('{')) this.fail(); } else if (!this.is('{')) {
        const from = this.expr();
        if (this.take(',')) { this.lines(); when = [from, this.expr()]; } else when = from;
      }
      rules.push({ when, run: this.is('{') ? this.block() : null });
      // Two patterns side by side need a `;` or a line between them; a block does not.
      if (rules[rules.length - 1].run === null && !this.atEnd()) this.fail();
    }
    return rules;
  }

  private block(): AwkStatement {
    this.need('{');
    const body: AwkStatement[] = [];
    for (this.ends(); !this.is('}'); this.ends()) {
      if (this.now.k === 'end') throw new AwkProblem('syntax', 'missing } near end of file', this.now.line + 1);
      body.push(this.statement());
    }
    this.i++;
    return { k: 'block', body };
  }

  /** The end of a simple statement: `;`, a line, or the `}` that follows. */
  private close(): void {
    if (this.take(';')) return;
    if (this.now.k === 'line') { this.i++; return; }
    if (this.is(')')) throw new AwkProblem('syntax', "extra ')'", this.now.line);
    // `{print $1`: the block says that its `}` is missing.
    if (!this.is('}') && this.now.k !== 'end') this.fail(this.is('END', 'BEGIN') ? 'missing }' : undefined);
  }

  private statement(): AwkStatement {
    if (++this.depth > MAX_DEPTH) throw new AwkProblem('unsupported');
    try {
      if (this.is('{')) return this.block();
      if (this.take(';')) return { k: 'block', body: [] };
      const word = this.now.k === 'word' ? this.now.v : '';
      if (word === 'if') {
        const test = this.test();
        const yes = this.body();
        const back = this.i;
        this.ends();
        if (this.take('else')) return { k: 'if', test, yes, no: this.body() };
        this.i = back;
        return { k: 'if', test, yes };
      }
      if (word === 'while') { const test = this.test(); return { k: 'while', test, body: this.body(), doFirst: false }; }
      if (word === 'do') {
        this.i++;
        const body = this.body();
        this.ends();
        if (!this.is('while')) this.fail();
        const test = this.test();
        this.close();
        return { k: 'while', test, body, doFirst: true };
      }
      if (word === 'for') return this.loop();
      const simple = this.simple();
      this.close();
      return simple;
    } finally { this.depth--; }
  }

  private body(): AwkStatement { this.lines(); return this.statement(); }
  private test(): AwkExpr { this.i++; this.need('('); const e = this.expr(); this.need(')'); return e; }

  private loop(): AwkStatement {
    this.i++;
    this.need('(');
    const [name, , table] = this.all.slice(this.i, this.i + 3);
    if (name.k === 'name' && this.all[this.i + 1].v === 'in' && table?.k === 'name' && this.all[this.i + 3]?.v === ')') {
      this.i += 4;
      return { k: 'each', name: name.v, table: table.v, body: this.body() };
    }
    const first = this.is(';') ? undefined : this.simple();
    this.need(';');
    const test = this.is(';') ? undefined : this.expr();
    this.need(';');
    const next = this.is(')') ? undefined : this.simple();
    this.need(')');
    return { k: 'for', first, test, next, body: this.body() };
  }

  private simple(): AwkStatement {
    const word = this.take('print', 'printf', 'next', 'exit', 'break', 'continue', 'delete');
    switch (word) {
      case 'next': case 'break': case 'continue': return { k: word };
      case 'exit':
        return this.is(';', '}') || this.now.k === 'line' || this.now.k === 'end' ? { k: 'exit' } : { k: 'exit', value: this.expr() };
      case 'delete': {
        const name = this.now;
        if (name.k !== 'name') this.fail();
        this.i++;
        return this.take('[') ? { k: 'delete', name: name.v, keys: this.list(']') } : { k: 'delete', name: name.v };
      }
      case 'print': case 'printf': {
        const values = this.printed();
        // `print > "file"`, `print | "sort"`: awk opens files and programs itself.
        if (this.is('>', '>>', '|')) throw new AwkProblem('unsupported');
        if (word === 'printf' && !values.length) this.fail();
        return { k: word, values };
      }
      default: return { k: 'expr', value: this.expr() };
    }
  }

  private atEnd(): boolean { return this.is(';', '}', '>', '>>', '|') || this.now.k === 'line' || this.now.k === 'end'; }

  private printed(): AwkExpr[] {
    if (this.atEnd()) return [];
    // `print("a", b)`: brackets around the whole list.
    if (this.is('(')) {
      const back = this.i++;
      const inside = this.list(')');
      if (this.atEnd()) return inside;
      this.i = back;
    }
    this.plain = false;
    try {
      const values = [this.expr()];
      while (this.take(',')) { this.lines(); values.push(this.expr()); }
      return values;
    } finally { this.plain = true; }
  }

  private list(close: string): AwkExpr[] {
    const before = this.plain;
    this.plain = true;
    const values: AwkExpr[] = [];
    if (!this.is(close)) do { this.lines(); values.push(this.expr()); this.lines(); } while (this.take(','));
    this.need(close);
    this.plain = before;
    return values;
  }

  /** Off right after `print`, where `>` would name a file. */
  private plain = true;

  private expr(): AwkExpr {
    if (++this.depth > MAX_DEPTH) throw new AwkProblem('unsupported');
    try {
      const test = this.or();
      if (this.take('?')) {
        this.lines();
        const yes = this.expr();
        this.lines();
        this.need(':');
        this.lines();
        return { k: 'ternary', test, yes, no: this.expr() };
      }
      const op = this.now.k === 'op' && /^[-+*/%^]?=$/.test(this.now.v) ? this.now.v : null;
      if (!op) return test;
      if (!['field', 'name', 'item'].includes(test.k)) {
        // `$2 == "x" && n = 1`, `!x = y`: rare, and read differently from one awk to the next.
        if (test.k === 'binary' || test.k === 'unary') throw new AwkProblem('unsupported', op === '=' ? 'equal' : '');
        this.fail();
      }
      this.i++;
      this.lines();
      return { k: 'assign', op: op.slice(0, -1), to: test, value: this.expr() };
    } finally { this.depth--; }
  }

  private or(): AwkExpr {
    let a = this.and();
    while (this.take('||')) { this.lines(); a = { k: 'binary', op: '||', a, b: this.and() }; }
    return a;
  }

  private and(): AwkExpr {
    let a = this.member();
    while (this.take('&&')) { this.lines(); a = { k: 'binary', op: '&&', a, b: this.member() }; }
    return a;
  }

  private member(): AwkExpr {
    let a = this.matching();
    while (this.is('in')) {
      this.i++;
      if (this.now.k !== 'name') this.fail();
      a = { k: 'in', name: this.all[this.i++].v, keys: [a] };
    }
    return a;
  }

  private matching(): AwkExpr {
    let a = this.comparison();
    for (let op = this.take('~', '!~'); op; op = this.take('~', '!~')) a = { k: 'binary', op, a, b: this.comparison() };
    return a;
  }

  private comparison(): AwkExpr {
    const a = this.joined();
    const op = this.is('>') && !this.plain ? null : this.take(...COMPARE);
    return op ? { k: 'binary', op, a, b: this.joined() } : a;
  }

  private joined(): AwkExpr {
    let a = this.sum();
    while (['number', 'text', 'name', 'call'].includes(this.now.k) || this.is('$', '!', '(', '-', '+', '++', '--')) {
      if (this.is('!')) break;
      a = { k: 'binary', op: ' ', a, b: this.sum() };
    }
    return a;
  }

  private sum(): AwkExpr {
    let a = this.product();
    for (let op = this.take('+', '-'); op; op = this.take('+', '-')) a = { k: 'binary', op, a, b: this.product() };
    return a;
  }

  private product(): AwkExpr {
    let a = this.unary();
    for (let op = this.take('*', '/', '%'); op; op = this.take('*', '/', '%')) a = { k: 'binary', op, a, b: this.unary() };
    return a;
  }

  private unary(): AwkExpr {
    if (++this.depth > MAX_DEPTH) throw new AwkProblem('unsupported');
    try {
      const op = this.take('!', '-', '+');
      return op ? { k: 'unary', op, of: this.unary() } : this.power();
    } finally { this.depth--; }
  }

  private power(): AwkExpr {
    const a = this.stepped();
    return this.take('^') ? { k: 'binary', op: '^', a, b: this.is('-', '+', '!') ? this.unary() : this.power() } : a;
  }

  private stepped(): AwkExpr {
    const before = this.take('++', '--');
    if (before) return { k: 'step', by: before === '++' ? 1 : -1, before: true, of: this.primary() };
    const of = this.primary();
    const after = ['field', 'name', 'item'].includes(of.k) ? this.take('++', '--') : null;
    return after ? { k: 'step', by: after === '++' ? 1 : -1, before: false, of } : of;
  }

  private primary(): AwkExpr {
    const t = this.now;
    if (t.k === 'number') { this.i++; return { k: 'number', value: Number(t.v) }; }
    if (t.k === 'text') { this.i++; return { k: 'text', value: t.v }; }
    if (t.k === 'regex') { this.i++; return { k: 'regex', source: t.v }; }
    if (t.k === 'name') {
      this.i++;
      return this.take('[') ? { k: 'item', name: t.v, keys: this.list(']') } : { k: 'name', name: t.v };
    }
    if (t.k === 'call') {
      this.i++;
      if (this.take('(')) return { k: 'call', name: t.v, args: this.list(')') };
      // `length` alone is the length of the line.
      if (t.v !== 'length') this.fail();
      return { k: 'call', name: t.v, args: [] };
    }
    if (this.take('$')) {
      if (++this.depth > MAX_DEPTH) throw new AwkProblem('unsupported');
      const at = this.is('-') ? this.unary() : this.take('++', '--') ? this.unsure() : this.primary();
      this.depth--;
      return { k: 'field', at };
    }
    if (this.take('(')) {
      const inside = this.list(')');
      if (inside.length === 1) return inside[0].k === 'binary' ? { k: 'unary', op: '()', of: inside[0] } : inside[0];
      if (!inside.length || !this.take('in')) this.fail();
      if (this.now.k !== 'name') this.fail();
      return { k: 'in', name: this.all[this.i++].v, keys: inside };
    }
    return this.fail();
  }

  private unsure(): never { throw new AwkProblem('unsupported'); }
}

export function readAwk(program: string, mac: boolean): AwkRule[] {
  return new Parser(tokens(program, mac)).program();
}
