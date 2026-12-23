import type { TerminalEnv } from './types';
import { substitutionEnd } from './shellExpand';

/**
 * Compound commands of bash and zsh: `if`, `for`, `while`, `until`, functions and
 * `{ … }`. Pure reading, nothing runs here (see runBlocks.ts). A compound command
 * is one stage of a pipeline: shellSyntax.ts takes it whole, so `done > f`,
 * `done | sort` and `… | while read` need nothing more.
 */

/** Each item is one `a && b | c` list, on a single line, ready for the engine to run. */
export type Commands = string[];

export type Block =
  | { kind: 'if'; branches: Array<{ test: Commands; body: Commands }>; otherwise?: Commands }
  | { kind: 'for'; name: string; /** As typed; undefined: `for f; do`, over `"$@"`. */ words?: string; body: Commands }
  | { kind: 'while'; until: boolean; test: Commands; body: Commands }
  | { kind: 'function'; name: string; body: string }
  | { kind: 'group'; body: Commands };

/** Why a line cannot be read: a mistake, an end that is missing, or a form the simulator does not run. */
export type BlockProblem = { near: string; line: number } | { unfinished: true; line: number } | { unsupported: true };

interface Token {
  k: 'word' | 'key' | 'op';
  /** `((`, or `(` where a command starts, `<<`, `<(`: forms the simulator does not run. */
  refused?: boolean;
  raw: string;
  start: number;
  end: number;
  line: number;
}

const OPENERS = new Set(['if', 'for', 'while', 'until', '{']);
const MIDDLE = new Set(['then', 'elif', 'else', 'do', '!']);
const CLOSERS = new Set(['fi', 'done', '}']);
const UNSUPPORTED = new Set(['case', 'select', 'esac', 'coproc']);
const FUNCTION_HEAD = /^(?:function[ \t]+([A-Za-z_][\w-]*)[ \t]*(?:\([ \t]*\))?|([A-Za-z_][\w-]*)[ \t]*\([ \t]*\))\s*(?=\{)/;
/** Words that start a compound command, for a quick answer before any reading. */
const MAYBE_BLOCK = /(?:^|[\s;|&{])(?:if|for|while|until|case|select|function|then|do|done|fi|elif|else|esac)(?=$|[\s;|&({])|\(\s*\)\s*\{|(?:^|[;|&]\s*)\(|(?:^|[;|&]\s*)[{}](?=$|[\s;|&])/;

/** Loops inside loops: past this, a line is a riddle, not a lesson. */
const MAX_NESTED = 20;

class Problem extends Error {
  constructor(readonly problem: BlockProblem) { super('shell block'); }
}

/** Where the word that starts at `i` ends: quotes, `$(…)` and escaped characters included. */
function wordEnd(src: string, i: number): number {
  let quote = '';
  for (let k = i; k < src.length; k++) {
    const c = src[k];
    if (quote !== "'") {
      const end = c === '$' || c === '`' ? substitutionEnd(src, k) : -1;
      if (end > 0) { k = end; continue; }
      if (c === '\\') { k++; continue; }
    }
    if (quote) { if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (/[\s;|]/.test(c)) return k;
    // `2>&1` and `&>` belong to a redirection, `&&` does not.
    if (c === '&' && src[k - 1] !== '>' && src[k + 1] !== '>') return k;
  }
  return src.length;
}

/** The last texts read: a function called by a loop is read once, not at each turn. */
const read = new Map<string, Token[]>();
const MAX_KEPT = 100;

function lex(src: string): Token[] {
  let tokens = read.get(src);
  if (!tokens) {
    tokens = tokenize(src);
    if (read.size >= MAX_KEPT) read.clear();
    read.set(src, tokens);
  }
  return tokens;
}

/** Words, keywords (only where a command may start) and operators; comments are left out. */
function tokenize(src: string): Token[] {
  const tokens: Token[] = [];
  let line = 1;
  let atCommand = true;
  let i = 0;
  const add = (k: Token['k'], end: number) => {
    const raw = src.slice(i, end);
    tokens.push({ k, raw, start: i, end, line });
    line += raw.split('\n').length - 1;
    i = end;
  };
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    if (c === '\\' && src[i + 1] === '\n') { i += 2; line++; continue; }
    if (c === '#') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '\n' || c === ';' || c === '|' || c === '&') {
      const op = /^(?:;;|&&|\|\||\|&|[\n;|&])/.exec(src.slice(i))![0];
      if (c !== '&' || op === '&&' || src[i + 1] !== '>') { add('op', i + op.length); atCommand = true; continue; }
    }
    if (atCommand) {
      const head = FUNCTION_HEAD.exec(src.slice(i));
      if (head) { add('key', i + head[0].length); continue; }
      if (/^\[\[\s/.test(src.slice(i, i + 3))) {
        // `[[ a && b ]]`: inside, `&&` and `<` are not the shell's operators.
        const close = src.slice(i).search(/\s\]\](?=$|[\s;|&])/);
        if (close > 0) { add('word', i + close + 3); atCommand = false; continue; }
      }
    }
    const end = Math.max(wordEnd(src, i), i + 1);
    const word = src.slice(i, end);
    const key: boolean = atCommand && (OPENERS.has(word) || MIDDLE.has(word) || CLOSERS.has(word) || UNSUPPORTED.has(word));
    const refused = (atCommand && word.startsWith('(')) || /^<[<(]/.test(word);
    add(key ? 'key' : 'word', end);
    if (refused) tokens[tokens.length - 1].refused = true;
    // After `then` or `do` a command starts; after `for` or `done` it does not.
    atCommand = key && word !== 'for' && !CLOSERS.has(word);
  }
  return tokens;
}

const isEnd = (t: Token | undefined): boolean => t?.k === 'op' && (t.raw === ';' || t.raw === '\n');
const isFunction = (t: Token): boolean => t.k === 'key' && FUNCTION_HEAD.test(`${t.raw}{`);

class Reader {
  private readonly tokens: Token[];
  pos = 0;
  private depth = 0;

  /** `loose`: zsh accepts an empty body and `do;`. */
  constructor(private readonly src: string, private readonly loose: boolean) {
    this.tokens = lex(src);
  }

  peek(): Token | undefined { return this.tokens[this.pos]; }

  private fail(t = this.peek()): never {
    if (!t) throw new Problem({ unfinished: true, line: this.src.replace(/\n$/, '').split('\n').length + 1 });
    throw new Problem({ near: t.raw === '\n' ? 'newline' : t.raw, line: t.line });
  }

  private word(): boolean {
    if (this.peek()?.refused) throw new Problem({ unsupported: true });
    return this.peek()?.k === 'word';
  }

  private skipNewlines(): void { while (this.peek()?.raw === '\n') this.pos++; }

  private expect(raw: string): void {
    const t = this.peek();
    if (t?.k !== 'key' || t.raw !== raw) this.fail(t);
    this.pos++;
  }

  /** The tokens from `from` to here, on one line and without comments. */
  private text(from: number): string {
    let out = '';
    for (let i = from; i < this.pos; i++) {
      const t = this.tokens[i];
      const before = this.tokens[i - 1];
      if (i > from) {
        const gap = this.src.slice(before.end, t.start);
        out += /^[ \t]*$/.test(gap) ? gap : ' ';
      }
      if (t.raw !== '\n') { out += t.raw; continue; }
      const opened = i > from && ((before.k === 'key' && !CLOSERS.has(before.raw)) || (before.k === 'op'));
      if (!opened) out += ';';
      out += ' ';
    }
    return out.trim();
  }

  /** One `a | b && c` list, up to the `;` or the line end that closes it. */
  list(): string {
    const from = this.pos;
    for (;;) {
      while (this.peek()?.raw === '!' && this.peek()?.k === 'key') this.pos++;
      const t = this.peek();
      if (!t || t.k === 'op') this.fail(t);
      if (t.k === 'key') {
        this.block();
        // After `done`, only a redirection may follow.
        while (this.word()) {
          if (!/^(?:[012]?[<>]|&>)/.test(this.peek()!.raw)) this.fail();
          const alone = /[<>]$/.test(this.peek()!.raw);
          this.pos++;
          if (alone && this.word()) this.pos++;
        }
      } else while (this.word()) this.pos++;
      const next = this.peek();
      if (!next || isEnd(next)) return this.text(from);
      if (next.k !== 'op') this.fail(next);
      if (next.raw === '&' || next.raw === ';;' || next.raw === '|&') throw new Problem({ unsupported: true });
      this.pos++;
      this.skipNewlines();
    }
  }

  /** Lists up to one of `ends`, which is not taken. */
  private commands(...ends: string[]): Commands {
    const found: Commands = [];
    if (this.loose) while (isEnd(this.peek())) this.pos++;
    else this.skipNewlines();
    for (;;) {
      const t = this.peek();
      if (t?.k === 'key' && ends.includes(t.raw)) {
        if (!found.length && !this.loose) this.fail(t);
        return found;
      }
      if (!t || (t.k === 'key' && (CLOSERS.has(t.raw) || (MIDDLE.has(t.raw) && t.raw !== '!')))) this.fail(t);
      found.push(this.list());
      if (!isEnd(this.peek())) this.fail();
      this.pos++;
      if (this.loose) while (isEnd(this.peek())) this.pos++;
      else this.skipNewlines();
    }
  }

  block(): Block {
    if (++this.depth > MAX_NESTED) throw new Problem({ unsupported: true });
    const read = this.oneBlock();
    this.depth--;
    return read;
  }

  private oneBlock(): Block {
    const t = this.peek();
    if (!t || t.k !== 'key') this.fail(t);
    if (UNSUPPORTED.has(t.raw)) throw new Problem({ unsupported: true });
    if (isFunction(t)) {
      const head = FUNCTION_HEAD.exec(`${t.raw}{`)!;
      this.pos++;
      const from = this.pos;
      this.block();
      return { kind: 'function', name: head[1] ?? head[2], body: this.text(from) };
    }
    if (!OPENERS.has(t.raw)) this.fail(t);
    this.pos++;
    if (t.raw === '{') {
      const body = this.commands('}');
      this.pos++;
      return { kind: 'group', body };
    }
    if (t.raw === 'for') return this.forLoop();
    if (t.raw !== 'if') {
      const test = this.commands('do');
      this.pos++;
      const body = this.commands('done');
      this.pos++;
      return { kind: 'while', until: t.raw === 'until', test, body };
    }
    const branches: Array<{ test: Commands; body: Commands }> = [];
    for (;;) {
      const test = this.commands('then');
      this.pos++;
      branches.push({ test, body: this.commands('elif', 'else', 'fi') });
      const end = this.peek()!.raw;
      this.pos++;
      if (end === 'fi') return { kind: 'if', branches };
      if (end === 'else') {
        const otherwise = this.commands('fi');
        this.pos++;
        return { kind: 'if', branches, otherwise };
      }
    }
  }

  private forLoop(): Block {
    const name = this.peek();
    if (name?.raw.startsWith('((')) throw new Problem({ unsupported: true });
    if (name?.k !== 'word') this.fail(name);
    if (!/^[A-Za-z_]\w*$/.test(name.raw)) throw new Problem({ near: name.raw, line: name.line });
    this.pos++;
    this.skipNewlines();
    let words: string | undefined;
    if (this.peek()?.k === 'word') {
      if (this.peek()!.raw !== 'in') this.fail();
      this.pos++;
      const from = this.pos;
      while (this.peek()?.k === 'word') this.pos++;
      words = this.text(from);
      if (!isEnd(this.peek())) this.fail();
    }
    if (isEnd(this.peek())) this.pos++;
    this.skipNewlines();
    // `for f in a b do`: the `do` was read as one more word, so the next command is the mistake.
    this.expect('do');
    const body = this.commands('done');
    this.pos++;
    return { kind: 'for', name: name.raw, words, body };
  }

  /** Everything up to the next line end, `;` included: what a script runs in one go. */
  scriptLine(): string {
    const from = this.pos;
    for (;;) {
      this.list();
      if (this.peek()?.raw === ';') this.pos++;
      const t = this.peek();
      if (!t || t.raw === '\n') return this.text(from).replace(/(?<!\\);$/, '');
    }
  }
  tokenAt(i: number): Token { return this.tokens[i]; }
  sourceFrom(i: number): string { return this.src.slice(this.tokens[i].start, this.tokens[this.pos - 1].end); }
}

const isLoose = (env: TerminalEnv): boolean => env === 'macos';

function attempt<T>(read: () => T): T | { problem: BlockProblem } {
  try {
    return read();
  } catch (e) {
    if (e instanceof Problem) return { problem: e.problem };
    throw e;
  }
}

/** Whether the text starts with a compound command (`for …`, `f() { … }`). */
export function startsBlock(text: string): boolean {
  if (!MAYBE_BLOCK.test(text)) return false;
  const first = lex(text)[0];
  return first?.k === 'key' && (OPENERS.has(first.raw) || isFunction(first));
}

/** Where the compound command that starts at `i` ends; -1 when none starts there. */
export function blockEnd(line: string, i: number, env: TerminalEnv): number {
  const rest = line.slice(i);
  if (!startsBlock(rest)) return -1;
  const reader = new Reader(rest, isLoose(env));
  const read = attempt(() => reader.block());
  return 'problem' in read ? -1 : i + reader.tokenAt(reader.pos - 1).end;
}

/** What is wrong with the compound commands of a line, or null: they can all run. */
export function blockProblem(line: string, env: TerminalEnv): BlockProblem | null {
  if (!MAYBE_BLOCK.test(line)) return null;
  const tokens = lex(line);
  // Without a keyword where a command starts, the line is not a compound one: its mistakes are read elsewhere.
  if (!tokens.some((t) => t.k === 'key' && t.raw !== '!')) return tokens.some((t) => t.refused && t.raw.startsWith('(')) ? { unsupported: true } : null;
  if (tokens.some((t) => t.refused)) return { unsupported: true };
  const reader = new Reader(line, isLoose(env));
  const read = attempt(() => { while (reader.peek()) reader.scriptLine(); return null; });
  return read && 'problem' in read ? read.problem : null;
}

/** Reads one compound command. The line was checked by `blockProblem` first. */
export function readBlock(text: string, env: TerminalEnv): Block | null {
  const read = attempt(() => new Reader(text, isLoose(env)).block());
  return 'problem' in read ? null : read;
}

export interface ScriptUnit {
  /** The command, on one line. */
  text: string;
  /** Set on the last unit: the shell stops reading there. */
  problem?: BlockProblem;
}

/**
 * The commands of a script in order: one per line, a loop written over ten lines
 * counting as one. Like bash, what precedes a mistake is kept, and runs.
 */
export function scriptUnits(content: string, env: TerminalEnv): ScriptUnit[] {
  // No compound command: each line as written.
  if (!lex(content).some((t) => t.k === 'key' && t.raw !== '!')) return content.split('\n').map((text) => ({ text }));
  const units: ScriptUnit[] = [];
  const reader = new Reader(content, isLoose(env));
  while (reader.peek()) {
    if (isEnd(reader.peek())) { reader.pos++; continue; }
    const from = reader.pos;
    const line = attempt(() => reader.scriptLine());
    if (typeof line !== 'string') return [...units, { text: '', problem: line.problem }];
    const typed = reader.sourceFrom(from);
    units.push({ text: typed.includes('\n') || typed.includes('#') ? line : typed });
  }
  return units;
}
