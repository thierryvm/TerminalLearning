/**
 * The expansions bash and zsh make before they run a command: `{a,b}`,
 * `$(command)`, `$((1 + 2))`, `${VAR:-default}`. Pure text work: running the
 * command inside `$(…)` is the engine's job.
 */

/** An expansion that cannot be done stops the whole line, like in a real shell. */
export class ExpansionError extends Error {
  /** `note`: the simulator's own words (shown as information), not the shell's error. */
  constructor(message: string, readonly note = false) { super(message); }
}

/** zsh refuses a wildcard that matches nothing. A program is then not started, a builtin stops the line. */
export class NoMatchError extends ExpansionError {}

/**
 * Where the `$(…)` or `` `…` `` that starts at `i` ends (index of its last
 * character); -1 when there is none there, or when it is never closed.
 */
export function substitutionEnd(line: string, i: number): number {
  if (line[i] === '`') {
    for (let k = i + 1; k < line.length; k++) {
      if (line[k] === '\\') k++;
      else if (line[k] === '`') return k;
    }
    return -1;
  }
  if (line[i] !== '$' || line[i + 1] !== '(') return -1;
  let depth = 0;
  let quote = '';
  for (let k = i + 1; k < line.length; k++) {
    const c = line[k];
    if (c === '\\' && quote !== "'") { k++; continue; }
    if (quote !== "'" && c === '$' && line[k + 1] === '(' && k > i) {
      const end = substitutionEnd(line, k);
      if (end < 0) return -1;
      k = end;
      continue;
    }
    if (quote) { if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth++;
    else if (c === ')' && --depth === 0) return k;
  }
  return -1;
}

/** The words of a bash line as typed, quotes and `$(…)` kept whole. */
export function rawWords(line: string): string[] {
  const words: string[] = [];
  let word = '';
  let quote = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote !== "'") {
      const end = c === '$' || c === '`' ? substitutionEnd(line, i) : -1;
      if (end > 0) { word += line.slice(i, end + 1); i = end; continue; }
      if (c === '\\' && i + 1 < line.length) { word += c + line[++i]; continue; }
    }
    if (quote) { word += c; if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") { quote = c; word += c; continue; }
    if (c === ' ' || c === '\t') { if (word) words.push(word); word = ''; continue; }
    word += c;
  }
  if (word) words.push(word);
  return words;
}

// ─── Braces ──────────────────────────────────────────────────────────────────

const MAX_BRACE_WORDS = 1000;
const MAX_BRACE_CHARS = 200_000;

/** The items of `{1..5}`, `{01..10}`, `{a..e}`, `{0..10..2}`; null when it is not a sequence. */
function sequence(body: string): string[] | null {
  const num = /^(-?\d+)\.\.(-?\d+)(?:\.\.(-?\d+))?$/.exec(body);
  const chr = num ? null : /^([A-Za-z])\.\.([A-Za-z])(?:\.\.(-?\d+))?$/.exec(body);
  const m = num ?? chr;
  if (!m) return null;
  const [from, to] = num ? [Number(m[1]), Number(m[2])] : [m[1].charCodeAt(0), m[2].charCodeAt(0)];
  const step = Math.abs(Number(m[3] ?? 1)) || 1;
  const count = Math.floor(Math.abs(to - from) / step) + 1;
  if (count > MAX_BRACE_WORDS) throw new ExpansionError(`Ce terminal d'entraînement s'arrête à ${MAX_BRACE_WORDS} éléments pour une liste entre accolades.`, true);
  const width = num && /^-?0\d/.test(m[1] + ' ') || (num && /^-?0\d/.test(m[2])) ? Math.max(m[1].length, m[2].length) : 0;
  return Array.from({ length: count }, (_, k) => {
    const v = from + (to >= from ? k : -k) * step;
    if (!num) return String.fromCharCode(v);
    return v < 0 ? `-${String(-v).padStart(width - 1, '0')}` : String(v).padStart(width, '0');
  });
}

/** One raw word with its braces expanded: `a/{b,c}` gives `a/b` and `a/c`. */
function braceWord(word: string): string[] {
  let quote = '';
  for (let i = 0; i < word.length; i++) {
    const c = word[i];
    if (c === '\\' && quote !== "'") { i++; continue; }
    if (quote !== "'" && (c === '$' || c === '`')) {
      const end = word[i + 1] === '{' ? word.indexOf('}', i) : substitutionEnd(word, i);
      if (end > 0) i = end;
      continue;
    }
    if (quote) { if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c !== '{') continue;
    const parts: string[] = [];
    let depth = 0;
    let start = i + 1;
    let inner = '';
    for (let k = i; k < word.length; k++) {
      const d = word[k];
      if (d === '\\' && inner !== "'") { k++; continue; }
      if (inner) { if (d === inner) inner = ''; continue; }
      if (d === '"' || d === "'") inner = d;
      else if (d === '{') depth++;
      else if (d === ',' && depth === 1) { parts.push(word.slice(start, k)); start = k + 1; }
      else if (d === '}' && --depth === 0) {
        parts.push(word.slice(start, k));
        const items = parts.length > 1 ? parts : sequence(parts[0]);
        // `{}` (find -exec) and `{a}` stay as typed.
        if (!items) break;
        const head = word.slice(0, i);
        const tails = braceWord(word.slice(k + 1));
        const out = items.flatMap((item) => braceWord(item)).flatMap((item) => tails.map((t) => head + item + t));
        if (out.length > MAX_BRACE_WORDS) throw new ExpansionError(`Ce terminal d'entraînement s'arrête à ${MAX_BRACE_WORDS} éléments pour une liste entre accolades.`, true);
        return out;
      }
    }
  }
  return [word];
}

/** The line with its unquoted braces expanded, as bash does before anything else. */
export function expandBraces(line: string): string {
  if (!/\{[^}]*(,|\.\.)/.test(line)) return line;
  const words: string[] = [];
  let size = 0;
  for (const word of rawWords(line)) {
    for (const w of braceWord(word)) {
      size += w.length + 1;
      if (size > MAX_BRACE_CHARS) throw new ExpansionError(`Ce terminal d'entraînement s'arrête à ${MAX_BRACE_WORDS} éléments pour une liste entre accolades.`, true);
      words.push(w);
    }
  }
  return words.join(' ');
}

// ─── Arithmetic ──────────────────────────────────────────────────────────────

const OPERATORS: string[][] = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<=', '>=', '<', '>'], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
const MAX_NESTING = 50;

/** Bitwise operators count on 64 bits in a shell, on 32 in JavaScript. */
const bits = (a: number, b: number, op: (x: bigint, y: bigint) => bigint) => Number(BigInt.asIntN(64, op(BigInt(a), BigInt(b))));

/** The integer value of what `$((…))` holds. `lookup` gives a variable's text; zsh reads `010` as ten, bash as eight. */
export function evalArithmetic(expr: string, lookup: (name: string) => string, zsh = false, depth = 0): number {
  const tokens = expr.match(/\s+|0x[0-9a-fA-F]+|\d+|[A-Za-z_]\w*|\*\*|<<|>>|[<>=!]=|&&|\|\||[-+*/%()<>!~&|^?:=,]|./g)?.filter((t) => t.trim()) ?? [];
  let at = 0;
  let nesting = 0;
  /** Above 0: the part being read is not evaluated (`0 && 1/0`, `1 ? 2 : 1/0`). */
  let skipping = 0;
  const skippedIf = (skip: boolean, read: () => number): number => {
    if (skip) skipping++;
    try { return read(); } finally { if (skip) skipping--; }
  };
  /** Past 2^53 JavaScript rounds, where a shell counts on 64 bits: say it rather than print a wrong figure. */
  const exact = (v: number): number => {
    if (skipping) return 0;
    if (!Number.isSafeInteger(v)) throw new ExpansionError('Ce calcul dépasse les grands nombres que ce terminal d\'entraînement sait traiter.', true);
    return v;
  };
  const syntax = (): never => {
    const rest = tokens.slice(at).join(' ');
    throw new ExpansionError(at >= tokens.length ? `${expr}: syntax error: operand expected (error token is "${tokens[tokens.length - 1] ?? ''}")` : `${expr}: syntax error in expression (error token is "${rest}")`);
  };
  const unary = (): number => {
    if (++nesting > MAX_NESTING) syntax();
    try {
      const t = tokens[at];
      if (t === undefined) return syntax();
      if (t === '-' || t === '+' || t === '!' || t === '~') {
        at++;
        const v = unary();
        return t === '-' ? -v : t === '+' ? v : t === '!' ? Number(v === 0) : exact(-v - 1);
      }
      return primary();
    } finally { nesting--; }
  };
  const primary = (): number => {
    const t = tokens[at++];
    if (t === '(') {
      const v = ternary();
      if (tokens[at++] !== ')') { at--; syntax(); }
      return v;
    }
    if (/^0x/i.test(t ?? '')) return parseInt(t, 16);
    if (!zsh && /^0\d+$/.test(t ?? '')) {
      if (/[89]/.test(t)) throw new ExpansionError(`${expr}: value too great for base (error token is "${t}")`);
      return parseInt(t, 8);
    }
    if (/^\d+$/.test(t ?? '')) return Number(t);
    if (/^[A-Za-z_]/.test(t ?? '')) {
      const value = lookup(t).trim();
      if (value === '') return 0;
      // A variable may hold an expression, or another variable's name.
      if (depth > 10) throw new ExpansionError(`${t}: expression recursion level exceeded`);
      return /^-?\d+$/.test(value) && !/^-?0\d/.test(value) ? Number(value) : evalArithmetic(value, lookup, zsh, depth + 1);
    }
    at--;
    return syntax();
  };
  const power = (): number => {
    // A minus sign binds tighter than `**`: `-2**2` is 4.
    const base = unary();
    if (tokens[at] !== '**') return base;
    at++;
    if (++nesting > MAX_NESTING) syntax();
    const e = power();
    nesting--;
    if (e < 0 && !skipping) throw new ExpansionError(`${expr}: exponent less than 0 (error token is "${tokens[at - 1]}")`);
    return exact(base ** e);
  };
  const binary = (level: number): number => {
    if (level === OPERATORS.length) return power();
    let left = binary(level + 1);
    while (OPERATORS[level].includes(tokens[at])) {
      const op = tokens[at++];
      const value = left;
      const right = skippedIf((op === '&&' && value === 0) || (op === '||' && value !== 0), () => binary(level + 1));
      if (skipping) { left = 0; continue; }
      if ((op === '/' || op === '%') && right === 0) throw new ExpansionError(`${expr}: division by 0 (error token is "${tokens[at - 1]}")`);
      left = exact({
        '||': () => Number(left !== 0 || right !== 0), '&&': () => Number(left !== 0 && right !== 0),
        '|': () => bits(value, right, (x, y) => x | y), '^': () => bits(value, right, (x, y) => x ^ y), '&': () => bits(value, right, (x, y) => x & y),
        '==': () => Number(left === right), '!=': () => Number(left !== right),
        '<=': () => Number(left <= right), '>=': () => Number(left >= right), '<': () => Number(left < right), '>': () => Number(left > right),
        '<<': () => bits(value, right, (x, y) => x << BigInt.asUintN(6, y)), '>>': () => bits(value, right, (x, y) => x >> BigInt.asUintN(6, y)),
        '+': () => left + right, '-': () => left - right, '*': () => left * right,
        '/': () => Math.trunc(left / right), '%': () => left % right,
      }[op]!());
    }
    return left;
  };
  const ternary = (): number => {
    const test = binary(0);
    if (tokens[at] !== '?') return test;
    at++;
    const yes = skippedIf(!test, ternary);
    if (tokens[at++] !== ':') { at--; syntax(); }
    const no = skippedIf(Boolean(test), ternary);
    return test ? yes : no;
  };
  if (!tokens.length) return 0;
  if (/(^|[^<>=!])=([^=]|$)|\+\+|--(?=\s*[A-Za-z_])|,/.test(expr)) {
    throw new ExpansionError("Les affectations dans $((…)) (i++, x=1…) ne sont pas simulées dans ce terminal d'entraînement.", true);
  }
  const value = ternary();
  if (at < tokens.length) syntax();
  return exact(value) === 0 ? 0 : value;
}

// ─── ${…} ────────────────────────────────────────────────────────────────────

/** Removes `before*behind` (or `before` alone when `behind` is null) from the start of a value. */
function cutStart(value: string, before: string, behind: string | null, longest: boolean): string {
  if (!value.startsWith(before)) return value;
  if (behind === null) return value.slice(before.length);
  if (!behind) return longest ? '' : value.slice(before.length);
  const at = longest ? value.lastIndexOf(behind) : value.indexOf(behind, before.length);
  return at < before.length ? value : value.slice(at + behind.length);
}

/** The same from the end. */
function cutEnd(value: string, before: string, behind: string | null, longest: boolean): string {
  if (behind === null) return before && value.endsWith(before) ? value.slice(0, -before.length) : value;
  if (!value.endsWith(behind)) return value;
  const end = value.length - behind.length;
  if (!before) return longest ? '' : value.slice(0, end);
  const at = longest ? value.indexOf(before) : value.lastIndexOf(before, end - before.length);
  return at < 0 || at + before.length > end ? value : value.slice(0, at);
}

const ANSI_ESCAPES: Record<string, string> = { a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v', '\\': '\\', "'": "'", '"': '"', '?': '?' };

/** The text of `$'…'` at `input[i]`; null when the quote is never closed. An escape bash does not know stays as typed. */
export function ansiQuoted(input: string, i: number): { value: string; length: number } | null {
  const m = /^\$'((?:[^'\\]|\\.)*)'/s.exec(input.slice(i));
  if (!m) return null;
  const value = m[1].replace(/\\(?:x([0-9a-fA-F]{1,2})|([0-7]{1,3})|(.))/gs, (whole, hex: string | undefined, octal: string | undefined, c: string | undefined) =>
    hex ? String.fromCharCode(parseInt(hex, 16)) : octal ? String.fromCharCode(parseInt(octal, 8) & 0xff) : ANSI_ESCAPES[c ?? ''] ?? whole);
  return { value, length: m[0].length };
}

/**
 * `${VAR}`, `${#VAR}` (length), `${VAR:-default}` and `${VAR:+other}` at the
 * start of `text`. `word` expands the default, `spend` counts the text a replacement makes. Other forms (`${VAR^^}`) are
 * said to be missing: leaving them as typed would look like a result.
 */
export function bracedVariable(text: string, lookup: (name: string) => string | undefined, word: (raw: string) => string, spend: (size: number) => void = () => {}): { value: string; length: number } | null {
  if (!text.startsWith('${')) return null;
  const end = text.indexOf('}');
  if (end < 0) return null;
  const body = text.slice(2, end);
  const length = end + 1;
  const size = /^#([A-Za-z_]\w*)$/.exec(body);
  if (size) return { value: String([...(lookup(size[1]) ?? '')].length), length };
  // `${PWD##*/}` cuts the start, `${f%.txt}` the end; doubled, the longest piece. One `*` at most here.
  const cut = /^([A-Za-z_]\w*|[1-9])(##?|%%?)([^*?[\]\\$'"`]*)(\*?)([^*?[\]\\$'"`]*)$/s.exec(body);
  if (cut) {
    const [, name, sign, before, star, behind] = cut;
    const value = lookup(name) ?? '';
    return { value: sign[0] === '#' ? cutStart(value, before, star ? behind : null, sign.length > 1) : cutEnd(value, before, star ? behind : null, sign.length > 1), length };
  }
  // `${f/.jpeg/.jpg}`: the first one; `//` all of them, `/#` at the start, `/%` at the end.
  const change = /^([A-Za-z_]\w*|[1-9])\/([/#%]?)([^*?[\]\\$'"`/&]+)(?:\/([^'"`\\&]*))?$/s.exec(body);
  if (change) {
    const [, name, where, from] = change;
    const value = lookup(name) ?? '';
    const by = word(change[4] ?? '');
    const pieces = where === '/' ? value.split(from) : [];
    // Counted before it is made: `${x//a/$x}` in a loop would fill the memory.
    spend(value.length + Math.max(1, pieces.length - 1) * by.length);
    if (where === '/') return { value: pieces.join(by), length };
    const at = where === '#' ? (value.startsWith(from) ? 0 : -1) : where === '%' ? (value.endsWith(from) ? value.length - from.length : -1) : value.indexOf(from);
    return { value: at < 0 ? value : value.slice(0, at) + by + value.slice(at + from.length), length };
  }
  const m = /^([A-Za-z_]\w*|[1-9?#])(?:(:?)([-+])(.*))?$/s.exec(body);
  if (!m) throw new ExpansionError(`L'écriture \${${body}} n'est pas simulée dans ce terminal d'entraînement.`, true);
  const value = lookup(m[1]);
  if (!m[3]) return { value: value ?? '', length };
  const empty = m[2] ? !value : value === undefined;
  if (m[3] === '-') return { value: empty ? word(m[4]) : value ?? '', length };
  return { value: empty ? '' : word(m[4]), length };
}
