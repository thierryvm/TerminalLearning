import type { CommandOutput, OutputLine, TerminalState } from './types';
import type { Jump } from './runBlocks';
import { isPsCommand, psEach, psEvaluate, type PsHost } from './psEvaluate';
import { psCmdlet } from './psAliases';
import { fullNames } from './psNames';
import { bindPsArguments, psWord, type PsArg } from './psArguments';
import { compareLines, compareTable } from './psFilters';
import { comparedRows, psObjectsOf } from './psObjects';
import { computerInfo, uptimeRecord } from './machine';
import { accountRecords } from './localAccounts';
import { serviceRecords } from './services';
import { processRecords } from './processes';
import { startsValue, usesPsValues } from './psDetect';
import { MEASURE, runPsPipeline, type PsPipelineHost } from './psPipeline';
import { jobRecords } from './psJobs';
import { READS_CSV, importRecords } from './psRecords';
import { hasColumns, showColumns } from './psTable';
import { PsProblem, psSplit, readPsScript, type PsStatement } from './psSyntax';
import { affordsList, PsError, PsNotSimulated, isPsItem, isPsMeasure, isPsOpaque, isPsRecord, psList, psNumberOf, psText, psTruth, psUnlist, type PsItem, type PsMeasure, type PsValue } from './psValue';
import { psCompute } from './psOperators';

/** Functions, loops and brackets one inside the other, past what the simulator follows. */
export class PsTooDeep extends Error {}

/** What the engine lends to run a PowerShell script. */
export interface PsEngine {
  /** Runs a function of the learner or a `.ps1` in `run`, with values as arguments; false when the name is neither, or may not run. */
  call: (run: PsRun, name: string, args: PsArg[]) => boolean;
  /** Whether the name is such a function or script. */
  calls: (state: TerminalState, name: string) => boolean;
  /** Runs one command the usual way. */
  run: (state: TerminalState, text: string) => CommandOutput;
  /** The files `Get-ChildItem *.txt` lists, or the errors it prints. */
  items: (state: TerminalState, text: string) => Array<PsItem | OutputLine>;
  /** The text of a file, or the end of PowerShell's message. */
  read: (state: TerminalState, path: string) => { text: string } | { error: string };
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

const ASSIGNMENT = /^(?:\[(int|string|double|bool)\]\s*)?\$([A-Za-z_]\w*)\s*(=|\+=|-=|\*=|\/=|%=)(?!=)\s*([\s\S]+)$/;
const STEP = /^(?:\$([A-Za-z_]\w*)(\+\+|--)|(\+\+|--)\$([A-Za-z_]\w*))$/;
/** Words that start an expression: a variable, a text, a number, a bracket, `-not`. */
/** Cmdlets that send texts out, line by line; any other sends objects of which only the display is known here. */
const TEXT_CMDLETS = /^(?:get-content|join-path|split-path|out-string|read-host|get-unique|sort-object|convertto-\w+)$/;
/** Words that name what a command gives, though nothing is shown here. */
const MAKERS = /^(?:new-item|mkdir)$/;
const EXPRESSION = /^(?:[$"'(![]|@\(|-?\d|-not\b)/i;
const quoted = (text: string): string => `'${text.replace(/'/g, "''")}'`;

const measureTable = (m: PsMeasure): OutputLine[] => [
  '',
  ...([['Count', m.count], ['Average', m.average], ['Sum', m.sum], ['Maximum', m.maximum], ['Minimum', m.minimum], ['StandardDeviation', m.deviation ?? null], ['Property', m.property]] as [string, PsValue][])
    .map(([name, value]) => `${name.padEnd(17)} : ${psText(value)}`),
  '',
].map((text) => ({ text, type: 'output' }));

/** What stands in `$( )` or in a block; when it cannot be read there, the whole line is not. */
function readNested(text: string): PsStatement[] {
  try { return readPsScript(text); } catch (e) { throw e instanceof PsProblem ? new PsNotSimulated() : e; }
}

const isPlain = (v: PsValue): boolean => !isPsItem(v) && !hasColumns(v) && !isPsMeasure(v) && !isPsOpaque(v) && !Array.isArray(v);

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
    items: (typed) => {
      // `Get-ChildItem absent, a 2>&1 | …`: the errors go into the pipe, in their place.
      const text = typed.replace(/\s2>&1$/, '');
      const found = this.engine.items(this.state, /[$(]/.test(text) ? this.withWords(text) : text);
      if (text !== typed) return found.map((f) => ('type' in f ? f.text : f));
      // `Get-Item absent, a.txt`: the error, and the file all the same.
      const errors = found.filter((f): f is OutputLine => 'type' in f);
      if (errors.length) { this.print(errors); this.status = 1; }
      const files = found.filter((f): f is PsItem => !('type' in f));
      return /\s-name(?=\s|$)/i.test(text) ? files.map((f) => f.name) : files;
    },
    withItem: (value, run) => {
      const before = this.engine.get(this.state, '_') ?? null;
      this.state = this.engine.set(this.state, '_', value);
      // A block has an `$args` of its own, always empty: the one of the script is not seen from inside.
      const outer = psList(this.engine.get(this.state, 'args') ?? null);
      if (outer.length) this.state = this.engine.set(this.state, 'args', []);
      try { return run(); } finally {
        this.state = this.engine.set(this.state, '_', before);
        if (outer.length) this.state = this.engine.set(this.state, 'args', outer);
      }
    },
    evaluate: (text) => psEvaluate(text, this.host),
    filter: (text, input) => {
      const out = this.engine.filter(this.state, this.withWords(text), input);
      this.state = out.newState;
      this.status = out.status ?? 0;
      this.print(out.lines.filter((l) => l.type !== 'output'));
      return out.lines.filter((l) => l.type === 'output').map((l) => l.text);
    },
    readFile: (path, cmdlet) => {
      const file = this.engine.read(this.state, path);
      if ('error' in file) throw new PsError(file.error, cmdlet);
      return file.text;
    },
    warn: (text, type) => { this.print([{ text, type }]); if (type === 'error') this.status = 1; },
    near: ({ at, path }) => {
      const here = this.state.cwd;
      return at.length > here.length && here.every((part, i) => at[i] === part) ? at.slice(here.length).join('\\') : path;
    },
    keep: (name, values) => { this.state = this.engine.set(this.state, name.toLowerCase(), psUnlist(values)); },
    turn: () => this.stopped(),
    leaving: () => this.engine.jump() !== null,
  };

  private print(lines: OutputLine[]): void { this.lines = this.engine.append(this.lines, false, lines); }

  /** Sends values out: gathered by who asked for them, or shown. */
  private send(values: PsValue[]): void {
    affordsList(values);
    if (this.gathered) { this.gathered.push(...values); return; }
    for (let i = 0; i < values.length; i++) {
      const v = values[i];
      if (isPsItem(v)) {
        const from = i;
        while (i + 1 < values.length && isPsItem(values[i + 1])) i++;
        this.print(this.engine.table(this.state, values.slice(from, i + 1) as PsItem[]));
      } else if (hasColumns(v)) {
        const from = i;
        while (i + 1 < values.length && hasColumns(values[i + 1])) i++;
        this.print(showColumns(values.slice(from, i + 1).filter(hasColumns)).map((text) => ({ text, type: 'output' })));
      } else if (isPsMeasure(v)) this.print(measureTable(v));
      else if (isPsOpaque(v)) this.print(v.shown.map((text) => ({ text, type: 'output' })));
      else if (Array.isArray(v)) this.send(v);
      else {
        // Texts in a row are added at once: one at a time, a long list would be copied at every line.
        const texts: string[] = [];
        for (; i < values.length && isPlain(values[i]); i++) if (values[i] !== null) texts.push(...psText(values[i]).split('\n'));
        i--;
        if (texts.length) this.print(texts.map((text) => ({ text, type: 'output' })));
      }
    }
  }

  /** What `text` sends out, as values. */
  private values(text: string): PsValue[] {
    const outer = this.gathered;
    this.gathered = [];
    try {
      this.all(readNested(text), false);
      return affordsList(this.gathered);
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

  /** The body of a function or a script, once its parameters are known. */
  body(statements: PsStatement[], called: string, args: PsArg[]): void {
    const [first] = statements;
    for (const [name, value] of bindPsArguments(called, first?.kind === 'param' ? first.params : '', args, this.host)) this.state = this.engine.set(this.state, name, value);
    this.all(statements);
  }

  /** Runs `run`; an error of PowerShell is printed and the next statement runs. */
  private guarded(run: () => void): void {
    try { run(); } catch (e) {
      if (!(e instanceof PsError)) throw e;
      if (e.message) this.print([{ text: `${e.category}: ${e.message}`, type: 'error' }]);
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
  private line(typed: string): void {
    const text = fullNames(typed);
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
    // `throw 'non'`: the message, then the whole script stops there.
    const thrown = /^throw(?:\s+([\s\S]+))?$/i.exec(text);
    if (thrown) {
      this.print([{ text: `Exception: ${thrown[1] ? psText(psEvaluate(thrown[1], this.host)) : 'ScriptHalted'}`, type: 'error' }]);
      this.status = 1;
      this.engine.setJump({ kind: 'exit' });
      return;
    }
    if (step) return this.assign(step[1] ?? step[4], '+=', (step[2] ?? step[3]) === '++' ? 1 : -1);
    const set = ASSIGNMENT.exec(text);
    if (set) {
      const [, cast, name, op, source] = set;
      // `$null = mkdir a`: run, and shown nowhere.
      if (name.toLowerCase() === 'null') { this.values(source); return; }
      // `[int]$n = '5'`
      if (cast) return this.assign(name, op, psEvaluate(`[${cast}](${source})`, this.host));
      if (!isPsCommand(source) && psSplit(source, '|').length === 1) return this.assign(name, op, psEvaluate(source, this.host));
      const values = this.values(source);
      // `$x = Inconnue`: the message is there, and the variable keeps what it had.
      if (!values.length && this.status === 127) return;
      return this.assign(name, op, psUnlist(values));
    }
    // An unknown form goes to the engine as it is: it may know it, or it says what it does not.
    const known = { lines: this.lines, state: this.state };
    try { if (this.asValues(text)) return; } catch (e) {
      // `('a'..'c').Count`, `$l | Format-Wide`: nothing else knows them.
      if (!(e instanceof PsNotSimulated) || startsValue(text) || READS_CSV.test(text) || psSplit(text, '|').length > 1) throw e;
      Object.assign(this, known);
    }
    if (startsValue(text)) throw new PsNotSimulated();
    this.command(text);
  }

  /** Lines whose result is made of values: an expression, a list of files, a pipeline of them. */
  private asValues(typed: string): boolean {
    // `'a' *> f`: a value has no errors to add.
    const text = startsValue(typed) && psSplit(typed, '|').length === 1 ? typed.replace(/\s\*(>>?\s*(?:"[^"]*"|'[^']*'|[^\s"']+))$/, ' $1') : typed;
    const to = /^([\s\S]*?[\w)}\]"'])\s*(?<!(?:^|\s)[\d*])(>>?)\s*("[^"]*"|'[^']*'|\S+)$/.exec(text);
    const stages = psSplit(to && psSplit(text, '>').length === to[2].length + 1 ? to[1] : text, '|').map((p) => p.trim());
    if (to && stages.join('|').length < text.replace(/\s*\|\s*/g, '|').length) stages.push(to[3].toLowerCase() === '$null' ? 'Out-Null' : `Out-File ${to[2] === '>>' ? '-Append ' : ''}${to[3]}`);
    // `echo a, b > f`, `echo (gc f).Count > g`: one line for each value.
    if (to && stages.length === 2 && /^Out-File /.test(stages[1]) && psCmdlet(stages[0].split(/\s/)[0]) === 'write-output') {
      this.host.filter(`Out-File ${to[2] === '>>' ? '-Append ' : ''}${to[3]}`, this.values(stages[0]).flatMap((v) => psList(v)).flatMap((v) => (isPsRecord(v) && v.look?.head.length ? showColumns([v]) : psText(v).split('\n'))));
      return true;
    }
    // `New-Item f -Value x | Out-Null`, `… > $null`: done, and shown nowhere.
    if (stages.length === 2 && psCmdlet(stages[1]) === 'out-null') { this.values(stages[0]); return true; }
    if (stages.length > 1) {
      const [first] = stages;
      const forced = startsValue(first) && (!/^["'](?!-)/.test(first) || psSplit(first, ',').length > 1 || (to !== null && stages.length === 2))
        || /^(?:echo|write-output)\s[\s\S]*,/i.test(first) || this.usesValues(first) || this.engine.calls(this.state, first.split(/\s/)[0])
        // `$c = … | Measure-Object`: kept, it is a count, not the table it would show.
        || (this.gathered !== null && MEASURE.test(stages[stages.length - 1]));
      const values = runPsPipeline(stages, this.host, forced);
      if (values) this.send(values);
      return values !== null;
    }
    if (/^(?:get-childitem|gci|ls|dir|get-item|gi)(?=\s|$)(?!\s+(?:-path\s+)?env:)/i.test(text) && this.gathered) { this.send(this.host.items(text)); return true; }
    if (READS_CSV.test(text)) { this.send(importRecords(text, this.host)); return true; }
    if (!EXPRESSION.test(text)) return false;
    this.send(psList(psEvaluate(text, this.host)));
    return true;
  }

  private usesValues(text: string): boolean {
    return usesPsValues(text, (name) => { const v = this.engine.get(this.state, name) ?? null; return typeof v === 'object' && v !== null; });
  }

  private assign(name: string, op: string, value: PsValue): void {
    const key = name.toLowerCase();
    const before = this.engine.get(this.state, key) ?? null;
    this.state = this.engine.set(this.state, key, op === '=' ? value : psCompute(op[0], before, value));
  }

  /** `Rename-Item $f ($f.BaseName + '.md')`: variables, texts and brackets among the words of a command are worked out first. */
  private withWords(text: string): string {
    const parts = psSplit(text, ' ');
    const between = psCmdlet(parts[0]) === 'write-host' ? ' ' : ',';
    return parts.map((word, i) => {
      // `classe\\$_`, `semaine-$_`: a word without quotes is read like a text between double quotes.
      if (i > 0 && !/^-\w+:/.test(word) && /^[^$"'(){}@`;|<>]+\$[A-Za-z_]\w*(?!:)/.test(word) && !/["`(){}]/.test(word)) return quoted(psText(psEvaluate(`"${word}"`, this.host)));
      // `> $null` stays what it is.
      if (i === 0 || (/>$/.test(parts[i - 1]) && /^\$null$/i.test(word)) || !(between === ' ' && word[0] === '(' ? /^\(/ : /^(?:\$[A-Za-z_][\s\S]*|"[\s\S]*"|\(\s*[$"'(\dA-Za-z][\s\S]*)$/).test(word) || /^\$env:/i.test(word)) return word;
      try {
        const values = psList(psEvaluate(word, this.host));
        if (values.length || word[0] !== '(') return values.length ? values.map((v) => quoted(psText(v))).join(between) : "''";
        // `Get-ChildItem (Inconnue x)`: the message is there, and the whole line stops.
        if (this.status === 127) throw new PsError('');
        // Brackets that gave nothing, where a path is expected.
        const cmdlet = psCmdlet(parts[0]);
        if (cmdlet === 'get-childitem') return '';
        if (/^(?:get-content|copy-item|move-item|remove-item|rename-item|get-item)$/.test(cmdlet)) throw new PsError("Cannot bind argument to parameter 'Path' because it is null.", cmdlet.replace(/(?:^|-)[a-z]/g, (c) => c.toUpperCase()));
        return "''";
      } catch (e) {
        if (e instanceof PsNotSimulated) return word;
        throw e;
      }
    }).join(' ');
  }

  /** The words after a name, as values: `F 1,2,3 (Get-Item a.txt) -fort`. */
  private args(words: string[]): PsArg[] {
    // `1, 2` is one word for PowerShell.
    const whole: string[] = [];
    for (const word of words) {
      const last = whole.length - 1;
      if (last >= 0 && (whole[last].endsWith(',') || word.startsWith(','))) whole[last] += word; else whole.push(word);
    }
    return whole.map((word) => {
      const m = /^-([A-Za-z_]\w*)(?::([\s\S]+))?$/.exec(word);
      return m ? { name: m[1], ...(m[2] ? { value: this.word(m[2]) } : {}) } : { value: this.word(word) };
    });
  }

  private word(text: string): PsValue {
    const parts = psSplit(text, ',');
    if (parts.length > 1) return parts.map((p) => this.word(p));
    if (/^[$("'@[!]/.test(text)) return psEvaluate(text, this.host);
    if (/[{}<>`&|]/.test(text)) throw new PsNotSimulated();
    // `postes/$nom`, `postes/$($f.Name)`: read like a text between double quotes.
    if (/\$[A-Za-z_(]/.test(text) && !text.includes('"')) return psEvaluate(`"${text}"`, this.host);
    return psWord(text);
  }

  /** `Set-Content f 'a', 'b'`, `New-Item f -Value (…)`: each value is one line of the file. False: the engine's own road does it. */
  private writesValues(cmdlet: string, words: string[]): boolean {
    if (!/^(?:set-content|add-content|new-item)$/.test(cmdlet)) return false;
    const given = this.args(words);
    const named = (name: string): PsArg | undefined => given.find((a, i) => a.name === undefined && i > 0 && given[i - 1].name !== undefined && name.startsWith(given[i - 1].name!.toLowerCase()));
    const loose = given.filter((a, i) => a.name === undefined && (i === 0 || given[i - 1].name === undefined || /^(?:f(?:orce)?|nonewline|passthru|whatif)$/i.test(given[i - 1].name!)));
    const known = given.every((a) => a.name === undefined || /^(?:path|literalpath|value|force|encoding|nonewline|itemtype|name|passthru|whatif)$/i.test(a.name));
    const [type, name] = [named('itemtype')?.value, named('name')?.value];
    if (type !== undefined && (typeof type !== 'string' || type.toLowerCase() !== 'file')) return false;
    const folder = named('path') ?? named('literalpath') ?? (typeof name === 'string' ? undefined : loose.shift());
    const path = typeof name !== 'string' ? folder : { value: typeof folder?.value === 'string' ? `${folder.value}/${name}` : name };
    const value = named('value') ?? (cmdlet === 'new-item' ? undefined : loose.shift());
    if (cmdlet === 'new-item' && given.some((a) => /^(?:whatif|passthru)$/i.test(a.name ?? ''))) return false;
    if (!known || !path || value?.value === undefined || loose.length || typeof path.value !== 'string') return false;
    if (cmdlet === 'new-item') {
      const before = this.lines.length;
      const made = this.engine.run(this.state, `New-Item ${quoted(path.value)}`);
      this.state = made.newState;
      if (!this.gathered || made.lines.some((l) => l.type === 'error')) this.print(made.lines);
      if (this.lines.slice(before).some((l) => l.type === 'error')) { this.status = 1; return true; }
    }
    // New-Item takes a single text; a list is written by the name of its type.
    const texts = cmdlet === 'new-item' && Array.isArray(value.value) ? ['System.Object[]'] : psList(value.value).map(psText);
    const has = (name: string) => given.some((a) => a.name?.toLowerCase() === name);
    // `-PassThru` gives each value back, joined or not in the file.
    const joinsLater = has('nonewline') && has('passthru') && !texts.some((t) => t.includes('\n'));
    const lines = (has('nonewline') && !joinsLater ? [texts.join('')] : texts).flatMap((t) => t.split('\n'));
    const options = `${has('literalpath') ? ' -LiteralPath' : ''} ${quoted(path.value)}${has('passthru') ? ' -PassThru' : ''}${joinsLater ? ' -NoNewline' : ''}${has('whatif') ? ' -WhatIf' : ''}`;
    this.send(this.host.filter(`${cmdlet === 'add-content' ? 'Add-Content' : 'Set-Content'}${options}`, lines));
    return true;
  }

  /** `Compare-Object $a $b`, `Compare-Object (gc f) (gc g)`: lists of lines. False: the engine's own road does it. */
  private comparesValues(cmdlet: string, words: string[]): boolean {
    if (cmdlet !== 'compare-object' || !words.some((w) => /^(?:\$[A-Za-z_]|\()/.test(w)) || words.some((w) => /^\d?>/.test(w))) return false;
    const lists: Record<string, string[]> = {};
    const asked = new Set<string>();
    let into: string | null = null;
    for (const { name, value } of this.args(words)) {
      if (name !== undefined) {
        const full = ['referenceobject', 'differenceobject', 'includeequal', 'excludedifferent', 'casesensitive'].filter((n) => n.startsWith(name.toLowerCase()));
        if (full.length !== 1) throw new PsNotSimulated();
        if (full[0].endsWith('object')) into = full[0]; else asked.add(full[0]);
        continue;
      }
      const at = into ?? (lists.referenceobject ? 'differenceobject' : 'referenceobject');
      const texts = psList(value ?? null).map(psText);
      if (!texts.length) throw new PsError(`Cannot bind argument to parameter '${at === 'referenceobject' ? 'ReferenceObject' : 'DifferenceObject'}' because it is null.`, 'Compare-Object');
      lists[at] = texts;
      into = null;
    }
    if (!lists.referenceobject || !lists.differenceobject) throw new PsNotSimulated();
    const rows = compareLines(lists.referenceobject, lists.differenceobject, asked.has('casesensitive'))
      .filter((r) => (r.side === '==' ? asked.has('includeequal') || asked.has('excludedifferent') : !asked.has('excludedifferent')));
    const shown = compareTable(rows);
    this.status = 0;
    if (this.gathered) this.gathered.push(...comparedRows(shown)); else this.print(shown.map((line) => ({ text: line, type: 'output' })));
    return true;
  }

  private command(text: string): void {
    const [name, ...words] = psSplit(text, ' ').map((w) => w.trim()).filter(Boolean);
    if (this.engine.calls(this.state, name)) {
      const before = this.lines.length;
      if (this.engine.call(this, name, this.args(words))) { this.status = this.lines.slice(before).some((l) => l.type === 'error') ? 1 : this.status; return; }
    }
    const stages = psSplit(text, '|').map((p) => p.trim());
    // What comes out is what the last command of a pipeline sends.
    const [last, ...options] = stages[stages.length - 1].split(/\s+/);
    const cmdlet = psCmdlet(last);
    // `Test-Path a.txt -and Test-Path b.txt`, without brackets.
    const operator = /^(?!where|get-winevent)[a-z]+-[a-z]+$/.test(cmdlet) ? words.find((w) => /^-(?:and|or|eq|ne|gt|ge|lt|le|like|match)$/i.test(w)) : undefined;
    if (operator && stages.length === 1) throw new PsError(`A parameter cannot be found that matches parameter name '${operator.slice(1)}'.`, name);
    // `Test-Path $args[0]` in a script started without an argument: an error is shown, and nothing comes out.
    if (cmdlet === 'test-path' && stages.length === 1 && this.args(words).some(({ name: option, value }) => !option && value === null)) {
      this.print([{ text: "Test-Path: Value cannot be null. (Parameter 'The provided Path argument was null or an empty collection.')", type: 'error' }]);
      this.status = 1;
      return;
    }
    if (stages.length === 1 && (this.writesValues(cmdlet, words) || this.comparesValues(cmdlet, words))) return;
    if (cmdlet === 'write-error' && stages.length === 1 && words.length) {
      const said = this.args(words).filter(({ name: option }) => !option || /^m/i.test(option)).map(({ value }) => value).find((v) => v !== undefined);
      this.print([{ text: `Write-Error: ${psText(said ?? null)}`, type: 'error' }]);
      this.status = 1;
      return;
    }
    const redirects = words.some((w) => /^\d?>/.test(w));
    if (cmdlet === 'write-output' && stages.length === 1 && !redirects && words.length && !words.some((w) => /^-/.test(w))) {
      this.status = 0;
      return this.send(this.args(words).flatMap(({ value }) => (Array.isArray(value) ? value : [value ?? null])));
    }
    if (cmdlet === 'read-host' || /-csv$/.test(cmdlet)) throw new PsNotSimulated();
    const out = this.engine.run(this.state, this.withWords(text));
    this.state = out.newState;
    this.status = out.status ?? (out.lines.some((l) => l.type === 'error') ? 1 : 0);
    if (out.clear) this.lines = [];
    if (!this.gathered || out.toHost) return this.print(out.lines);
    // The note under `Get-ComputerInfo` is about its whole list, not about one property of it.
    this.print(out.lines.filter((l) => l.type !== 'output' && !(cmdlet === 'get-computerinfo' && l.type === 'info')));
    // `(Get-Content f | Select-Object -Skip 1).Count`: lines of text from one end to the other.
    if (stages.length > 1 && TEXT_CMDLETS.test(psCmdlet(stages[0].split(/\s/)[0])) && /^(?:select|where|foreach)-object$/.test(cmdlet)) {
      this.gathered.push(...out.lines.filter((l) => l.type === 'output').map((l) => l.text));
      return;
    }
    if (cmdlet === 'get-computerinfo' && stages.length === 1) {
      const info = computerInfo(this.state, this.args(words).flatMap(({ name: option, value }) => [...(option ? [`-${option}`] : []), ...(value === undefined ? [] : [psList(value).map(psText).join(',')])]));
      if ('record' in info && info.record.row.length) this.gathered.push(info.record);
      return;
    }
    if (cmdlet === 'get-uptime' && !words.length) { this.gathered.push(uptimeRecord(this.state)); return; }
    if (/^get-local(?:user|group|groupmember)$/.test(cmdlet)) {
      this.gathered.push(...accountRecords(this.state, cmdlet, out.lines.map((l) => l.text)));
      return;
    }
    if (cmdlet === 'get-process') {
      this.gathered.push(...processRecords(this.state, out.lines.map((l) => l.text)));
      return;
    }
    if (cmdlet === 'get-job' || cmdlet === 'start-job' || cmdlet === 'wait-job') {
      this.gathered.push(...jobRecords(this.state, out.lines.map((l) => l.text)));
      return;
    }
    if (cmdlet === 'get-service') {
      this.gathered.push(...serviceRecords(this.state, out.lines.map((l) => l.text)));
      return;
    }
    this.gathered.push(...sentBy(cmdlet, options, out.lines.filter((l) => l.type === 'output').map((l) => l.text), this.status));
  }
}

/** What a command of the engine sent out, as values. */
function sentBy(cmdlet: string, words: string[], shown: string[], status: number): PsValue[] {
  const objects = psObjectsOf(cmdlet, shown, words);
  if (objects) return objects;
  if (cmdlet === 'test-path' || (cmdlet === 'select-string' && words.some((w) => /^-q/i.test(w)))) return shown.map((l) => l === 'True');
  if (cmdlet === 'get-content' && words.some((w) => /^-raw$/i.test(w))) return [shown.map((l) => `${l}\n`).join('')];
  if (cmdlet === 'get-random') return shown.map(psWord);
  if (TEXT_CMDLETS.test(cmdlet) || (cmdlet === 'get-date' && words.some((w) => /^-(?:u?f)/i.test(w)))) return shown;
  // Programs (`git`, `node`) write lines of text.
  if (!/^[a-z]+-[a-z]+$/.test(cmdlet) && !MAKERS.test(cmdlet)) return shown;
  if (!shown.length && !(MAKERS.test(cmdlet) && status === 0)) return [];
  return [{ shown, one: false }];
}
