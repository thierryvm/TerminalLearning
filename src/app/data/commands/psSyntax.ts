/**
 * The statements of a PowerShell script: `if`, `foreach`, `for`, `while`, `do`,
 * `function`, `param`. Pure reading, nothing runs here (see psRun.ts). What is
 * not one of them stays a line of text, for psRun.ts or the engine to run.
 */

export type PsStatement =
  | { kind: 'if'; branches: Array<{ test: string; body: PsStatement[] }>; otherwise?: PsStatement[] }
  | { kind: 'foreach'; name: string; source: string; body: PsStatement[] }
  | { kind: 'for'; first: string; test: string; next: string; body: PsStatement[] }
  | { kind: 'while'; test: string; body: PsStatement[] }
  | { kind: 'do'; until: boolean; test: string; body: PsStatement[] }
  | { kind: 'function'; name: string; /** With its `param(…)`, as it is kept. */ body: string }
  | { kind: 'param'; params: string }
  | { kind: 'line'; text: string };

/** A script PowerShell refuses to read, a block that is not closed, or a form the simulator does not run. */
export class PsProblem extends Error {
  constructor(readonly kind: 'mistake' | 'unfinished' | 'unsupported', message = '') { super(message); }
}

const KEYWORDS = new Set(['if', 'foreach', 'for', 'while', 'do', 'function', 'param']);
const UNSUPPORTED = new Set(['switch', 'try', 'catch', 'finally', 'trap', 'class', 'filter', 'begin', 'process', 'end']);
const MAX_NESTED = 20;
const CLOSING: Record<string, string> = { '(': ')', '{': '}', '[': ']' };

/** Where the text that opens at `i` (a quote or a bracket) ends; -1 when it does not. */
export function psClosing(src: string, i: number): number {
  const open = src[i];
  if (open === "'") {
    for (let k = i + 1; k < src.length; k++) if (src[k] === "'") { if (src[k + 1] !== "'") return k; k++; }
    return -1;
  }
  if (open === '"') {
    for (let k = i + 1; k < src.length; k++) {
      if (src[k] === '`') k++;
      else if (src[k] === '$' && src[k + 1] === '(') { k = psClosing(src, k + 1); if (k < 0) return -1; }
      else if (src[k] === '"') { if (src[k + 1] !== '"') return k; k++; }
    }
    return -1;
  }
  // Brackets are counted, not followed one inside the other: a long row of `(` stays cheap.
  const expected: string[] = [CLOSING[open]];
  for (let k = i + 1; k < src.length; k++) {
    const c = src[k];
    if (c === '`') k++;
    else if (c === '"' || c === "'") { k = psClosing(src, k); if (k < 0) return -1; }
    else if (c === '#' && /[\s;{(]/.test(src[k - 1])) { while (k + 1 < src.length && src[k + 1] !== '\n') k++; }
    else if (c in CLOSING) expected.push(CLOSING[c]);
    else if (c === ')' || c === '}' || c === ']') {
      if (expected.pop() !== c) return -1;
      if (!expected.length) return k;
    }
  }
  return -1;
}

/** Cuts `text` at each `separator` that stands outside quotes and brackets. */
export function psSplit(text: string, separator: string): string[] {
  const parts: string[] = [];
  let from = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '`') { i++; continue; }
    if (c === '"' || c === "'" || c in CLOSING) {
      const end = psClosing(text, i);
      if (end < 0) break;
      i = end;
    } else if (c === separator) {
      parts.push(text.slice(from, i));
      from = i + 1;
    }
  }
  return [...parts, text.slice(from)];
}

class Reader {
  private i = 0;
  constructor(private readonly src: string, private readonly depth: number) {
    if (depth > MAX_NESTED) throw new PsProblem('unsupported');
  }

  private skip(lines = true): void {
    for (;;) {
      const rest = this.src.slice(this.i, this.i + 2);
      if (/^[ \t\r]/.test(rest) || (lines && /^[\n;]/.test(rest))) this.i++;
      else if (rest === '<#') {
        const end = this.src.indexOf('#>', this.i);
        this.i = end < 0 ? this.src.length : end + 2;
      } else if (rest[0] === '#') {
        while (this.i < this.src.length && this.src[this.i] !== '\n') this.i++;
      } else return;
    }
  }

  private word(): string { return /^[a-z]+(?=[\s({;]|$)/i.exec(this.src.slice(this.i, this.i + 12))?.[0].toLowerCase() ?? ''; }

  /** Spaces, line ends and comments, but no `;`. */
  private gap(): void {
    for (;;) {
      this.skip(false);
      if (this.src[this.i] !== '\n') return;
      this.i++;
    }
  }

  /** What stands between the bracket that must come next and the one that closes it. */
  private inside(open: '(' | '{', after: string): string {
    this.gap();
    if (this.src[this.i] !== open) {
      if (this.i >= this.src.length) throw new PsProblem('unfinished');
      throw new PsProblem('mistake', open === '(' ? `Missing '(' after '${after}' in ${after} statement.` : `Missing statement block after ${after}.`);
    }
    const end = psClosing(this.src, this.i);
    if (end < 0) throw new PsProblem('unfinished');
    const text = this.src.slice(this.i + 1, end);
    this.i = end + 1;
    return text;
  }

  private body(after: string): PsStatement[] { return new Reader(this.inside('{', after), this.depth + 1).all(); }

  all(): PsStatement[] {
    const found: PsStatement[] = [];
    for (;;) {
      this.skip();
      if (this.i >= this.src.length) return found;
      if (/[)}\]]/.test(this.src[this.i])) throw new PsProblem('mistake', `Unexpected token '${this.src[this.i]}' in expression or statement.`);
      found.push(this.one());
    }
  }

  private one(): PsStatement {
    const word = this.word();
    if (UNSUPPORTED.has(word)) throw new PsProblem('unsupported');
    if (word === 'else' || word === 'elseif') throw new PsProblem('mistake', `Unexpected token '${word}' in expression or statement.`);
    if (!KEYWORDS.has(word)) return { kind: 'line', text: this.line() };
    this.i += word.length;
    switch (word) {
      case 'if': return this.conditions();
      case 'foreach': {
        const head = this.inside('(', 'foreach');
        const m = /^\s*\$([A-Za-z_]\w*)\s+in(?=[\s($@'"])\s*([\s\S]*)$/i.exec(head);
        if (!m || !m[2].trim()) throw new PsProblem('mistake', 'Missing expression in foreach loop.');
        return { kind: 'foreach', name: m[1].toLowerCase(), source: m[2].trim(), body: this.body('foreach') };
      }
      case 'for': {
        const parts = psSplit(this.inside('(', 'for'), ';').map((p) => p.trim());
        if (parts.length > 3) throw new PsProblem('mistake', "Missing closing ')' after expression in 'for' statement.");
        return { kind: 'for', first: parts[0] ?? '', test: parts[1] ?? '', next: parts[2] ?? '', body: this.body('for') };
      }
      case 'while': return { kind: 'while', test: this.inside('(', 'while').trim(), body: this.body('while') };
      case 'do': {
        const body = this.body('do');
        this.gap();
        const end = this.word();
        if (!end && this.i >= this.src.length) throw new PsProblem('unfinished');
        if (end !== 'while' && end !== 'until') throw new PsProblem('mistake', 'Missing while or until keyword in do loop.');
        this.i += end.length;
        return { kind: 'do', until: end === 'until', body, test: this.inside('(', end).trim() };
      }
      case 'param': return { kind: 'param', params: this.inside('(', 'param') };
      default: {
        this.skip(false);
        const name = /^[A-Za-z_][\w-]*/.exec(this.src.slice(this.i))?.[0];
        if (!name) throw new PsProblem('mistake', "Missing name after function keyword.");
        this.i += name.length;
        this.gap();
        const params = this.src[this.i] === '(' ? this.inside('(', name) : null;
        const text = this.inside('{', `function ${name}`);
        // Read now, so that a mistake in it is told now.
        new Reader(text, this.depth + 1).all();
        return { kind: 'function', name: name.toLowerCase(), body: params?.trim() ? `param(${params}); ${text.trim()}` : text.trim() };
      }
    }
  }

  private conditions(): PsStatement {
    const branches: Array<{ test: string; body: PsStatement[] }> = [];
    const add = (word: string) => {
      const test = this.inside('(', word).trim();
      if (!test) throw new PsProblem('mistake', `Missing condition in if statement after '${word} ('.`);
      branches.push({ test, body: this.body(word) });
    };
    add('if');
    for (;;) {
      const here = this.i;
      this.gap();
      const word = this.word();
      if (word === 'elseif') { this.i += 6; add('elseif'); continue; }
      if (word === 'else') { this.i += 4; return { kind: 'if', branches, otherwise: this.body('else') }; }
      this.i = here;
      return { kind: 'if', branches };
    }
  }

  /** An ordinary command, to the end of its line; `|`, `,` and a backtick carry on to the next one. */
  private line(): string {
    const from = this.i;
    let text = '';
    let start = from;
    while (this.i < this.src.length) {
      const c = this.src[this.i];
      if (c === '`') {
        if (/^`\r?\n/.test(this.src.slice(this.i, this.i + 3))) { text += `${this.src.slice(start, this.i)} `; this.i = this.src.indexOf('\n', this.i) + 1; start = this.i; } else this.i += 2;
        continue;
      }
      if (c === '"' || c === "'" || c in CLOSING) {
        const end = psClosing(this.src, this.i);
        if (end < 0) throw new PsProblem('unfinished');
        this.i = end + 1;
        continue;
      }
      if (c === ';' || c === '}' || c === ')') break;
      if (c === '#' && /\s/.test(this.src[this.i - 1] ?? ' ')) break;
      if (c === '\n' && !/[|,]\s*$/.test(this.src.slice(start, this.i))) break;
      this.i++;
    }
    return (text + this.src.slice(start, this.i)).trim();
  }
}

const read = new Map<string, PsStatement[]>();
const MAX_KEPT = 100;

/** The statements of a line or of a whole script; throws a `PsProblem`. */
export function readPsScript(src: string): PsStatement[] {
  let found = read.get(src);
  if (!found) {
    found = new Reader(src, 0).all();
    if (read.size >= MAX_KEPT) read.clear();
    read.set(src, found);
  }
  return found;
}
