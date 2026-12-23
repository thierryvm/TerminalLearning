import type { CommandOutput, OutputLine, TerminalState } from './types';
import type { Jump } from './runBlocks';
import { isPsCommand, psEach, psEvaluate, type PsHost } from './psEvaluate';
import { runPsPipeline, type PsPipelineHost } from './psPipeline';
import { psSplit, readPsScript, type PsStatement } from './psSyntax';
import { PsError, PsNotSimulated, isPsItem, isPsMeasure, psList, psNumberOf, psText, psTruth, psUnlist, type PsItem, type PsValue } from './psValue';
import { psCompute } from './psOperators';

/** Functions, loops and brackets one inside the other, past what the simulator follows. */
export class PsTooDeep extends Error {}

/** What the engine lends to run a PowerShell script. */
export interface PsEngine {
  /** Runs one command the usual way. */
  run: (state: TerminalState, text: string) => CommandOutput;
  /** The files `Get-ChildItem *.txt` lists, or the errors it prints. */
  items: (state: TerminalState, text: string) => PsItem[] | OutputLine[];
  /** Files as `Get-ChildItem` shows them. */
  table: (state: TerminalState, items: PsItem[]) => OutputLine[];
  get: (state: TerminalState, name: string) => PsValue | undefined;
  env: (state: TerminalState, name: string) => string | undefined;
  set: (state: TerminalState, name: string, value: PsValue) => TerminalState;
  jump: () => Jump | null;
  setJump: (jump: Jump | null) => void;
  /** Counts one turn; the note to show when the loops have turned too much. */
  turn: () => OutputLine | null;
  /** One more level inside another; false past the simulator's limit. */
  enter: () => boolean;
  leave: () => void;
  /** Gives text to a command that reads what is piped to it (`Set-Content f`, `Measure-Object`). */
  filter: (state: TerminalState, text: string, input: string[]) => CommandOutput;
  append: (screen: OutputLine[], open: boolean, lines: OutputLine[]) => OutputLine[];
}

const ASSIGNMENT = /^\$([A-Za-z_]\w*)\s*(=|\+=|-=|\*=|\/=|%=)(?!=)\s*([\s\S]+)$/;
const STEP = /^(?:\$([A-Za-z_]\w*)(\+\+|--)|(\+\+|--)\$([A-Za-z_]\w*))$/;
/** Words that start an expression: a variable, a text, a number, a bracket, `-not`. */
const EXPRESSION = /^(?:[$"'(![]|@\(|-?\d|-not\b)/i;
const quoted = (text: string): string => `'${text.replace(/'/g, "''")}'`;

/** Runs statements one after the other; what they send out is kept as values until it is shown. */
export class PsRun {
  lines: OutputLine[] = [];
  status = 0;
  /** Set while a `(…)` or an assignment gathers values instead of showing them. */
  private gathered: PsValue[] | null = null;

  constructor(public state: TerminalState, readonly engine: PsEngine) {}

  readonly host: PsHost & PsPipelineHost = {
    variable: (name) => this.engine.get(this.state, name),
    env: (name) => this.engine.env(this.state, name),
    command: (text) => this.values(text),
    items: (text) => {
      const found = this.engine.items(this.state, text);
      if (found.length && 'type' in found[0]) { this.print(found as OutputLine[]); this.status = 1; return []; }
      return found as PsItem[];
    },
    withItem: (value, run) => {
      const before = this.engine.get(this.state, '_') ?? null;
      this.state = this.engine.set(this.state, '_', value);
      try { return run(); } finally { this.state = this.engine.set(this.state, '_', before); }
    },
    evaluate: (text) => psEvaluate(text, this.host),
    filter: (text, input) => {
      const out = this.engine.filter(this.state, this.withWords(text), input);
      this.state = out.newState;
      this.status = out.status ?? 0;
      this.print(out.lines.filter((l) => l.type !== 'output'));
      return out.lines.filter((l) => l.type === 'output').map((l) => l.text);
    },
    turn: () => this.stopped(),
    leaving: () => this.engine.jump() !== null,
  };

  private print(lines: OutputLine[]): void { this.lines = this.engine.append(this.lines, false, lines); }

  /** Sends values out: gathered by who asked for them, or shown. */
  private send(values: PsValue[]): void {
    if (this.gathered) { this.gathered.push(...values); return; }
    for (let i = 0; i < values.length; i++) {
      const v = values[i];
      if (isPsItem(v)) {
        const from = i;
        while (i + 1 < values.length && isPsItem(values[i + 1])) i++;
        this.print(this.engine.table(this.state, values.slice(from, i + 1) as PsItem[]));
      } else if (isPsMeasure(v)) throw new PsNotSimulated();
      else if (Array.isArray(v)) this.send(v);
      else if (v !== null) this.print(psText(v).split('\n').map((text) => ({ text, type: 'output' })));
    }
  }

  /** What `text` sends out, as values. */
  private values(text: string): PsValue[] {
    const outer = this.gathered;
    this.gathered = [];
    try {
      this.all(readPsScript(text), false);
      return this.gathered;
    } finally { this.gathered = outer; }
  }

  /** `caught`: an error is printed and the next statement runs; if not, it stops what asked for the values. */
  all(statements: PsStatement[], caught = true): void {
    if (!this.engine.enter()) throw new PsTooDeep();
    try {
      for (const s of statements) {
        if (caught) this.guarded(() => this.statement(s)); else this.statement(s);
        if (this.engine.jump()) return;
      }
    } finally { this.engine.leave(); }
  }

  /** Runs `run`; an error of PowerShell is printed and the next statement runs. */
  private guarded(run: () => void): void {
    try { run(); } catch (e) {
      if (!(e instanceof PsError)) throw e;
      this.print([{ text: `${e.category}: ${e.message}`, type: 'error' }]);
      this.status = 1;
    }
  }

  private test(text: string): boolean { return text === '' || psTruth(psEvaluate(text, this.host)); }

  private stopped(): boolean {
    const note = this.engine.turn();
    if (note) this.lines = [...this.lines, note];
    return note !== null || (this.engine.jump() !== null && this.engine.jump()?.kind === 'exit');
  }

  /** Runs the body once; whether the loop ends there. */
  private round(body: PsStatement[]): boolean {
    if (this.stopped()) return true;
    this.all(body);
    const jump = this.engine.jump();
    if (!jump) return false;
    if (!('levels' in jump)) return true;
    this.engine.setJump(null);
    return jump.kind === 'break';
  }

  private statement(s: PsStatement): void {
    switch (s.kind) {
      case 'line': return this.line(s.text);
      case 'function':
        this.state = { ...this.state, psFunctions: { ...this.state.psFunctions, [s.name]: s.body } };
        return;
      case 'param': return;
      case 'if': {
        const chosen = s.branches.find((b) => this.test(b.test));
        return this.all(chosen ? chosen.body : s.otherwise ?? []);
      }
      case 'foreach':
        for (const value of psEach(s.source, this.host)) {
          this.state = this.engine.set(this.state, s.name, value);
          if (this.round(s.body)) return;
        }
        return;
      case 'for':
        if (s.first) this.line(s.first);
        while (this.test(s.test) && !this.round(s.body)) if (s.next) this.line(s.next);
        return;
      case 'while':
        while (this.test(s.test) && !this.round(s.body)) { /* the body did the work */ }
        return;
      case 'do':
        do { if (this.round(s.body)) return; } while (this.test(s.test) !== s.until);
    }
  }

  /** One line that is not a block: a jump, an assignment, an expression or a command. */
  private line(text: string): void {
    const jump = /^(break|continue|return|exit)(?:\s+([\s\S]+))?$/i.exec(text);
    if (jump) {
      const kind = jump[1].toLowerCase() as Jump['kind'];
      if (kind === 'return' && jump[2]) this.line(jump[2]);
      if (kind === 'exit') {
        this.status = jump[2] ? psNumberOf(psEvaluate(jump[2], this.host)) : 0;
        this.state = { ...this.state, psVars: { ...this.state.psVars, lastexitcode: this.status } };
      }
      this.engine.setJump(kind === 'break' || kind === 'continue' ? { kind, levels: 1 } : { kind });
      return;
    }
    const step = STEP.exec(text);
    if (step) return this.assign(step[1] ?? step[4], '+=', (step[2] ?? step[3]) === '++' ? 1 : -1);
    const set = ASSIGNMENT.exec(text);
    if (set) return this.assign(set[1], set[2], isPsCommand(set[3]) || psSplit(set[3], '|').length > 1 ? psUnlist(this.values(set[3])) : psEvaluate(set[3], this.host));
    // An unknown form goes to the engine as it is: it may know it, or it says what it does not.
    const known = { lines: this.lines, state: this.state };
    try { if (this.asValues(text)) return; } catch (e) {
      // `('a'..'c').Count`, `$_ -split '|'` start no command: nothing else knows them.
      if (!(e instanceof PsNotSimulated) || /^(?:\$_|[('"\d[])/.test(text)) throw e;
      Object.assign(this, known);
    }
    this.command(text);
  }

  /** Lines whose result is made of values: an expression, a list of files, a pipeline of them. */
  private asValues(text: string): boolean {
    const to = /^([\s\S]*[\w)}\]"'])\s*(>>?)\s*(\S+)$/.exec(text);
    const stages = psSplit(to && psSplit(text, '>').length === to[2].length + 1 ? to[1] : text, '|').map((p) => p.trim());
    if (to && stages.join('|').length < text.replace(/\s*\|\s*/g, '|').length) stages.push(`Out-File ${to[2] === '>>' ? '-Append ' : ''}${to[3]}`);
    if (stages.length > 1) {
      const values = runPsPipeline(stages, this.host, this.gathered !== null);
      if (values) this.send(values);
      return values !== null;
    }
    if (/^(?:get-childitem|gci|ls|dir|get-item|gi)(?=\s|$)/i.test(text) && this.gathered) { this.send(this.host.items(text)); return true; }
    if (!EXPRESSION.test(text)) return false;
    this.send(psList(psEvaluate(text, this.host)));
    return true;
  }

  private assign(name: string, op: string, value: PsValue): void {
    const key = name.toLowerCase();
    const before = this.engine.get(this.state, key) ?? null;
    this.state = this.engine.set(this.state, key, op === '=' ? value : psCompute(op[0], before, value));
  }

  /** `Rename-Item $f ($f.BaseName + '.md')`: variables, texts and brackets among the words of a command are worked out first. */
  private withWords(text: string): string {
    const parts = psSplit(text, ' ');
    return parts.map((word, i) => {
      if (i === 0 || !/^(?:\$[A-Za-z_][\s\S]*|"[\s\S]*"|\(\s*[$"'(\d][\s\S]*)$/.test(word) || /^\$env:/i.test(word)) return word;
      try {
        const values = psList(psEvaluate(word, this.host));
        return values.length ? values.map((v) => quoted(psText(v))).join(',') : "''";
      } catch (e) {
        if (e instanceof PsNotSimulated) return word;
        throw e;
      }
    }).join(' ');
  }

  private command(text: string): void {
    const out = this.engine.run(this.state, this.withWords(text));
    this.state = out.newState;
    this.status = out.status ?? (out.lines.some((l) => l.type === 'error') ? 1 : 0);
    if (out.clear) this.lines = [];
    if (!this.gathered || out.toHost) return this.print(out.lines);
    const isBoolean = /^test-path\s/i.test(text);
    // A function that counts sends numbers out.
    const isNumber = (l: string) => /^-?\d{1,15}(?:\.\d+)?$/.test(l) && Object.prototype.hasOwnProperty.call(this.state.psFunctions ?? {}, text.split(/\s/)[0].toLowerCase());
    this.print(out.lines.filter((l) => l.type !== 'output'));
    if (/^(?:get-content|gc|cat|type)\s[\s\S]*\s-raw\b/i.test(text)) { this.gathered.push(out.lines.filter((l) => l.type === 'output').map((l) => `${l.text}\n`).join('')); return; }
    this.gathered.push(...out.lines.filter((l) => l.type === 'output').map((l) => (isBoolean ? l.text === 'True' : isNumber(l.text) ? Number(l.text) : l.text)));
  }
}
