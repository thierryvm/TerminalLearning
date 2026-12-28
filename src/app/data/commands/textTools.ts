import { compareGeneral, compareVersions, monthOf } from './sortOrders';
import type { OutputLine } from './types';
import type { PsArgs, PsCmdlet } from './psParams';
import { parsePsArgs, psNotSimulated } from './psParams';

/**
 * `sort`, `uniq` and `cut` as GNU coreutils 9.4 runs them on Ubuntu 24.04 in
 * an en_US.UTF-8 locale, and the PowerShell 7.6 cmdlets that do the same jobs
 * (`Sort-Object`, `Get-Unique`, `Select-Object -Unique`, `Group-Object`).
 * Every behaviour here was captured in those real shells on 2 October 2026.
 *
 * macOS ships BSD versions of these three tools; with no Mac to check them on,
 * the macOS terminal shows the GNU behaviour.
 */

export type ReadError = 'missing' | 'directory' | 'denied';
export type ReadText = (path: string) => { content: string } | { error: ReadError };

/** How GNU tools word a failed read (`cut: f: Permission denied`). */
export const readFailure = (why: ReadError): string =>
  why === 'missing' ? 'No such file or directory' : why === 'directory' ? 'Is a directory' : 'Permission denied';

export interface TextToolResult {
  lines: OutputLine[];
  status: number;
  /** The output does not end with a newline (`base64 -d` of `aGk=`): what reads it next must not add one. */
  openEnded?: boolean;
  /** `sort -o file` and `uniq in out` write their result to a file instead of the screen. */
  writeTo?: { path: string; lines: string[] };
}

const out = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));
const err = (...texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'error' }));
// GNU diff prefixes this hint with its name; coreutils tools do not.
const tryHelp = (cmd: string) => `${cmd === 'diff' ? 'diff: ' : ''}Try '${cmd} --help' for more information.`;
export const notSimulated = (cmd: string, option: string): TextToolResult => ({
  lines: [{ text: `L'option ${option} de ${cmd} n'est pas simulée dans ce terminal d'entraînement.`, type: 'info' }],
  status: 0,
});

/** `--help` and `--version`: what a real system prints is long; say where to look instead of faking it. */
export function helpNote(cmd: string, option: 'help' | 'version'): TextToolResult {
  const text = option === 'help'
    ? `Sur un vrai système, ${cmd} --help affiche le mode d'emploi complet de ${cmd}. Ici, la page Référence en donne l'essentiel, avec des exemples à essayer.`
    : `Sur un vrai système, ${cmd} --version affiche sa version et sa licence. Ce terminal d'entraînement imite ${cmd === 'awk' ? 'mawk 1.3.4' : `GNU ${cmd === 'find' || cmd === 'xargs' ? 'findutils 4.9' : cmd === 'grep' ? 'grep 3.11' : cmd === 'diff' ? 'diffutils 3.10' : cmd === 'strings' ? 'binutils 2.42' : cmd === 'sed' ? 'sed 4.9' : 'coreutils 9.4'}`}.`;
  return { lines: [{ text, type: 'info' }], status: 0 };
}

/**
 * With neither a file nor a pipe, the real tool waits for text typed at the
 * keyboard (until Ctrl+D); the practice terminal says what to give it instead.
 */
export function waitsForKeyboard(cmd: string, operands: string[], stdin: string | undefined): TextToolResult | null {
  if (stdin !== undefined || (operands.length && !operands.includes('-'))) return null;
  // grep also needs what to look for.
  const usage = cmd === 'grep' ? 'grep motif' : cmd;
  return {
    lines: [{ text: `${cmd} attend du texte tapé au clavier quand il n'a ni fichier ni pipe. Donnez-lui un fichier (${usage} fichier.txt) ou la sortie d'une autre commande (cat fichier.txt | ${usage}).`, type: 'info' }],
    status: 0,
  };
}

/**
 * The lines of a text as the simulator stores it: files and pipes hold lines
 * joined by "\n" with no final newline, so a trailing "\n" is an empty last line
 * (the convention `cat` and `wc` follow).
 */
/** `push(...items)` hands every item as an argument: past about 100,000 the JavaScript stack overflows. */
export function pushAll<T>(target: T[], items: readonly T[]): void {
  for (const item of items) target.push(item);
}

export function textLines(text: string): string[] {
  return text === '' ? [] : text.split('\n');
}

// ─── Collation ─────────────────────────────────────────────────────────────

const glibcCollator = new Intl.Collator('en', { ignorePunctuation: true });
const utf8 = new TextEncoder();

/** Byte order, the C locale's: uppercase before lowercase, accents last. */
export function compareBytes(a: string, b: string): number {
  const x = utf8.encode(a);
  const y = utf8.encode(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) return x[i] - y[i];
  return x.length - y.length;
}

/**
 * glibc 2.39's order in en_US.UTF-8 and fr_FR.UTF-8 (identical on a list of
 * 69 tricky lines): punctuation, symbols and spaces count only to break ties
 * (`.cache` sorts as "cache", `+7` as "7"), case comes after accents, and two
 * different lines are never equal.
 */
export function compareLocale(a: string, b: string): number {
  const strip = (s: string) => s.replace(/\p{S}/gu, '');
  return glibcCollator.compare(strip(a), strip(b)) || glibcCollator.compare(a, b) || compareBytes(a, b);
}

// ─── Options, GNU style ────────────────────────────────────────────────────

export interface OptionSpec {
  /** Short options that take no value. */
  flags: string;
  /** Short options that take a value (`-k2`, `-k 2`). */
  valued: string;
  /** Real options this simulator does not act on: a note, rather than a wrong result. */
  unsupported: string;
  /** Long name → short letter (or the long name itself) and whether it takes a value. */
  long: Record<string, { key: string; valued: boolean; /** `--check[=WORD]`: a value only after `=`. */ optional?: boolean }>;
  unsupportedLong: string[];
}

type Parsed = { options: Array<{ key: string; value?: string }>; operands: string[] };

/** `--rev` is enough for `--reverse`, as long as only one option starts that way (or all of them do the same thing). */
function longNames(spec: OptionSpec, typed: string): string[] {
  const names = [...Object.keys(spec.long), ...spec.unsupportedLong, 'help', 'version'];
  if (!typed || names.includes(typed)) return [typed];
  const found = names.filter((n) => n.startsWith(typed));
  return new Set(found.map((n) => (Object.prototype.hasOwnProperty.call(spec.long, n) ? spec.long[n].key : n))).size === 1 ? found.slice(0, 1) : found;
}

/** getopt_long as GNU tools use it: grouped flags (`-rn`), values attached or not, options after operands, `--`. */
export function getopt(cmd: string, args: string[], spec: OptionSpec): Parsed | TextToolResult {
  const status = ['sort', 'diff', 'ls', 'grep'].includes(cmd) ? 2 : 1;
  const fail = (...texts: string[]): TextToolResult => ({ lines: err(...texts), status });
  const options: Parsed['options'] = [];
  const operands: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') { operands.push(...args.slice(i + 1)); break; }
    if (arg.startsWith('--')) {
      const [typed, inline] = arg.slice(2).split(/=(.*)/s, 2) as [string, string | undefined];
      const matches = longNames(spec, typed);
      if (matches.length > 1) return fail(`${cmd}: option '${arg}' is ambiguous; possibilities:${matches.map((m) => ` '--${m}'`).join('')}`, tryHelp(cmd));
      const name = matches[0] ?? typed;
      // Own keys only: `--constructor` must not find Object's.
      const known = Object.prototype.hasOwnProperty.call(spec.long, name) ? spec.long[name] : undefined;
      if (!known) {
        if (spec.unsupportedLong.includes(name)) return notSimulated(cmd, `--${name}`);
        if (name === 'help' || name === 'version') return helpNote(cmd, name);
        return fail(`${cmd}: unrecognized option '${arg}'`, tryHelp(cmd));
      }
      if (known.optional) options.push({ key: known.key, value: inline });
      else if (known.valued) {
        const value = inline ?? args[i + 1];
        if (value === undefined) return fail(`${cmd}: option '--${name}' requires an argument`, tryHelp(cmd));
        if (inline === undefined) i++;
        options.push({ key: known.key, value });
      } else options.push({ key: known.key });
      continue;
    }
    if (!arg.startsWith('-') || arg === '-') { operands.push(arg); continue; }
    for (let j = 1; j < arg.length; j++) {
      const c = arg[j];
      if (spec.valued.includes(c)) {
        const value = j + 1 < arg.length ? arg.slice(j + 1) : args[i + 1];
        if (value === undefined) return fail(`${cmd}: option requires an argument -- '${c}'`, tryHelp(cmd));
        if (j + 1 >= arg.length) i++;
        options.push({ key: c, value });
        break;
      }
      if (spec.flags.includes(c)) { options.push({ key: c }); continue; }
      if (spec.unsupported.includes(c)) return notSimulated(cmd, `-${c}`);
      return fail(`${cmd}: invalid option -- '${c}'`, tryHelp(cmd));
    }
  }
  return { options, operands };
}

/** Reads the operands (`-` is standard input), GNU style: every file, or the error of the first one that fails. */
function readInputs(
  operands: string[],
  stdin: string | undefined,
  read: ReadText,
  failure: (path: string, why: ReadError) => string,
): { lines: string[] } | { error: string; path: string } {
  const names = operands.length ? operands : ['-'];
  const lines: string[] = [];
  for (const name of names) {
    if (name === '-') { pushAll(lines, textLines(stdin ?? '')); continue; }
    const file = read(name);
    if ('error' in file) return { error: failure(name, file.error), path: name };
    pushAll(lines, textLines(file.content));
  }
  return { lines };
}

// ─── sort ──────────────────────────────────────────────────────────────────

interface Ordering { blanks: boolean; dictionary: boolean; fold: boolean; numeric: boolean; human: boolean; reverse: boolean; version: boolean; month: boolean; general: boolean }
interface SortKey { startField: number; startChar: number; endField: number; endChar: number; hasEnd: boolean; ordering: Ordering; blanksAtEnd: boolean }

const ORDERING_LETTERS = 'bdfghnrMV';
const noOrdering = (): Ordering => ({ blanks: false, dictionary: false, fold: false, numeric: false, human: false, reverse: false, version: false, month: false, general: false });
const hasOrdering = (o: Ordering) => o.blanks || o.dictionary || o.fold || o.numeric || o.human || o.reverse || o.version || o.month || o.general;

function applyOrdering(o: Ordering, letter: string) {
  if (letter === 'b') o.blanks = true;
  else if (letter === 'd') o.dictionary = true;
  else if (letter === 'f') o.fold = true;
  else if (letter === 'h') o.human = true;
  else if (letter === 'n') o.numeric = true;
  else if (letter === 'r') o.reverse = true;
  else if (letter === 'V') o.version = true;
  else if (letter === 'M') o.month = true;
  else if (letter === 'g') o.general = true;
}

/** `--sort=numeric` and `--check=quiet`: the words, and the letter each one stands for. */
const SORT_WORDS: Record<string, string> = { 'general-numeric': 'g', 'human-numeric': 'h', month: 'M', numeric: 'n', random: 'R', version: 'V' };
const CHECK_WORDS: Record<string, string> = { quiet: 'C', silent: 'C', 'diagnose-first': 'c' };
/** GNU's answer to a word that an option does not have. */
export const wrongWord = (cmd: string, option: string, word: string, words: string[]): OutputLine[] =>
  err(`${cmd}: invalid argument ‘${word}’ for ‘--${option}’`, 'Valid arguments are:', ...words.map((w) => `  - ${w}`), tryHelp(cmd));

/** `-k2`, `-k2,2n`, `-k2.3`: a key, or GNU's message for a malformed one. */
function parseKey(spec: string): SortKey | string {
  const bad = (why: string) => `sort: ${why}: invalid field specification ‘${spec}’`;
  const start = spec.match(/^(\d+)(?:\.(\d+))?([A-Za-z]*)/);
  if (!start) return `sort: invalid number at field start: invalid count at start of ‘${spec}’`;
  const startField = parseInt(start[1], 10);
  if (startField === 0) return bad('field number is zero');
  if (start[2] !== undefined && parseInt(start[2], 10) === 0) return bad('character offset is zero');
  const ordering = noOrdering();
  let blanksAtEnd = false;
  for (const letter of start[3]) {
    if (!ORDERING_LETTERS.includes(letter)) return 'gMRVi'.includes(letter) ? `unsupported:${letter}` : bad('stray character in field spec');
    applyOrdering(ordering, letter);
  }
  let rest = spec.slice(start[0].length);
  let endField = 0;
  let endChar = 0;
  let hasEnd = false;
  if (rest.startsWith(',')) {
    const end = rest.match(/^,(\d+)(?:\.(\d+))?([A-Za-z]*)/);
    if (!end) return bad("invalid number after ','");
    endField = parseInt(end[1], 10);
    if (endField === 0) return bad('field number is zero');
    endChar = end[2] !== undefined ? parseInt(end[2], 10) : 0;
    for (const letter of end[3]) {
      if (!ORDERING_LETTERS.includes(letter)) return 'gMRVi'.includes(letter) ? `unsupported:${letter}` : bad('stray character in field spec');
      if (letter === 'b') blanksAtEnd = true;
      else applyOrdering(ordering, letter);
    }
    hasEnd = true;
    rest = rest.slice(end[0].length);
  }
  if (rest) return bad('stray character in field spec');
  return { startField, startChar: start[2] !== undefined ? parseInt(start[2], 10) : 1, endField, endChar, hasEnd, ordering, blanksAtEnd };
}

const isBlank = (c: string) => c === ' ' || c === '\t';

/** The part of `line` a key covers, as GNU sort's begfield and limfield find it. */
function keyText(line: string, key: SortKey, tab: string | undefined): string {
  const lim = line.length;
  // Start: skip startField - 1 fields, then startChar - 1 characters.
  let p = 0;
  for (let n = key.startField - 1; p < lim && n > 0; n--) {
    if (tab !== undefined) {
      while (p < lim && line[p] !== tab) p++;
      if (p < lim) p++;
    } else {
      while (p < lim && isBlank(line[p])) p++;
      while (p < lim && !isBlank(line[p])) p++;
    }
  }
  if (key.ordering.blanks) while (p < lim && isBlank(line[p])) p++;
  p = Math.min(lim, p + key.startChar - 1);
  if (!key.hasEnd) return line.slice(p);
  // End: past endField fields (the whole field when no character is given).
  let e = 0;
  let words = key.endChar === 0 ? key.endField : key.endField - 1;
  while (e < lim && words-- > 0) {
    if (tab !== undefined) {
      while (e < lim && line[e] !== tab) e++;
      if (e < lim && (words > 0 || key.endChar !== 0)) e++;
    } else {
      while (e < lim && isBlank(line[e])) e++;
      while (e < lim && !isBlank(line[e])) e++;
    }
  }
  if (key.endChar !== 0) {
    if (key.blanksAtEnd) while (e < lim && isBlank(line[e])) e++;
    e = Math.min(lim, e + key.endChar);
  }
  return e <= p ? '' : line.slice(p, e);
}

/** The letters of a key in GNU's order when they cannot go together: `sort -n -V`, `sort -Mn`. */
function clash(o: Ordering): string | null {
  if (Number(o.numeric) + Number(o.general) + Number(o.human) + Number(o.month) + Number(o.version || o.dictionary) < 2) return null;
  return [o.dictionary && 'd', o.fold && 'f', o.general && 'g', o.human && 'h', o.month && 'M', o.numeric && 'n', o.version && 'V'].filter(Boolean).join('');
}

/** A number as `sort -n` reads it: blanks, an optional minus, digits (the thousands comma skipped) and a decimal point. */
function leadingNumber(text: string, byBytes = false): { value: number; rest: string; digits: boolean } {
  // The C locale has no sign between thousands: `1,5` is 1 there.
  const m = text.match(byBytes ? /^[ \t]*(-?)(\d+)?(?:\.(\d*))?/ : /^[ \t]*(-?)(\d(?:\d|,(?=\d))*)?(?:\.(\d*))?/);
  const digits = (m?.[2] ?? '').replace(/,/g, '');
  const decimals = m?.[3] ?? '';
  if (!digits && !decimals) return { value: 0, rest: text, digits: false };
  const value = parseFloat(`${digits || '0'}.${decimals || '0'}`) * (m![1] ? -1 : 1);
  return { value, rest: text.slice(m![0].length), digits: true };
}

const HUMAN_UNITS = 'KMGTPEZYRQ';

function compareKeyText(a: string, b: string, o: Ordering, byBytes: boolean): number {
  if (o.general) return compareGeneral(a, b);
  if (o.month) return monthOf(a) - monthOf(b);
  if (o.numeric || o.human) {
    const x = leadingNumber(a, byBytes);
    const y = leadingNumber(b, byBytes);
    if (o.human) {
      const unit = (n: ReturnType<typeof leadingNumber>) => {
        // No suffix ranks below K: 500 < 1K (indexOf('') would give the rank of K).
        // Without a figure before it, a letter is no unit.
        const suffix = n.digits ? (n.rest[0] ?? '').replace('k', 'K') : '';
        const order = suffix ? HUMAN_UNITS.indexOf(suffix) + 1 : 0;
        return n.value < 0 ? -order : order;
      };
      const diff = unit(x) - unit(y);
      if (diff) return diff;
    }
    return x.value - y.value;
  }
  let x = a;
  let y = b;
  const change = (text: string) => {
    const kept = o.dictionary ? text.replace(byBytes ? /[^A-Za-z0-9 \t]/g : /[^\p{L}\p{N} \t]/gu, '') : text;
    if (!o.fold) return kept;
    return byBytes ? kept.replace(/[a-z]/g, (c) => c.toUpperCase()) : kept.toUpperCase();
  };
  x = change(x);
  y = change(y);
  if (o.version) return compareVersions(x, y);
  return byBytes ? compareBytes(x, y) : compareLocale(x, y);
}

const SORT_SPEC: OptionSpec = {
  flags: 'bdfghnruscCMV',
  valued: 'kto',
  unsupported: 'RzimST',
  long: {
    'ignore-leading-blanks': { key: 'b', valued: false }, 'dictionary-order': { key: 'd', valued: false },
    'ignore-case': { key: 'f', valued: false }, 'human-numeric-sort': { key: 'h', valued: false },
    'numeric-sort': { key: 'n', valued: false }, reverse: { key: 'r', valued: false }, unique: { key: 'u', valued: false },
    stable: { key: 's', valued: false }, key: { key: 'k', valued: true }, 'field-separator': { key: 't', valued: true },
    output: { key: 'o', valued: true }, 'version-sort': { key: 'V', valued: false }, 'month-sort': { key: 'M', valued: false },
    'general-numeric-sort': { key: 'g', valued: false }, sort: { key: 'sort', valued: true }, check: { key: 'check', valued: false, optional: true },
  },
  unsupportedLong: [
    'random-sort', 'zero-terminated', 'ignore-nonprinting',
    'merge', 'parallel', 'buffer-size', 'temporary-directory', 'compress-program', 'files0-from', 'debug', 'random-source',
  ],
};

/** `sort` in GNU coreutils 9.4 (en_US.UTF-8). `stdin` is undefined when nothing is piped in; `byBytes`: the order of `LC_ALL=C`. */
export function runSort(args: string[], stdin: string | undefined, read: ReadText, byBytes = false): TextToolResult {
  const parsed = getopt('sort', args, SORT_SPEC);
  if ('status' in parsed) return parsed;
  const global = noOrdering();
  const keys: SortKey[] = [];
  let tab: string | undefined;
  let unique = false;
  let stable = false;
  let check = '';
  let output: string | undefined;
  for (const { key: typed, value } of parsed.options) {
    let key = typed;
    if (key === 'sort') {
      if (!Object.prototype.hasOwnProperty.call(SORT_WORDS, value!)) return { lines: wrongWord('sort', 'sort', value!, Object.keys(SORT_WORDS).map((w) => `‘${w}’`)), status: 1 };
      key = SORT_WORDS[value!];
      if (key === 'R') return notSimulated('sort', '--sort=random');
    }
    if (key === 'check') {
      if (value !== undefined && !Object.prototype.hasOwnProperty.call(CHECK_WORDS, value)) return { lines: wrongWord('sort', 'check', value, ['‘quiet’, ‘silent’', '‘diagnose-first’']), status: 1 };
      key = value === undefined ? 'c' : CHECK_WORDS[value];
    }
    if (key === 'k') {
      const k = parseKey(value!);
      if (typeof k === 'string') {
        if (k.startsWith('unsupported:')) return notSimulated('sort', `-k…${k.slice(12)}`);
        return { lines: err(k), status: 2 };
      }
      keys.push(k);
    } else if (key === 't') {
      if (value === '') return { lines: err('sort: empty tab'), status: 2 };
      if ([...value!].length > 1) return { lines: err(`sort: multi-character tab ‘${value}’`), status: 2 };
      tab = value;
    } else if (key === 'u') unique = true;
    else if (key === 's') stable = true;
    else if (key === 'c' || key === 'C') {
      if (check && check !== key) return { lines: err("sort: options '-cC' are incompatible"), status: 2 };
      check = key;
    }
    else if (key === 'o') output = value;
    else applyOrdering(global, key);
  }
  // A key with no ordering letters of its own takes the global ones, -r included.
  for (const k of keys) if (!hasOrdering(k.ordering)) k.ordering = { ...global };
  if (check && parsed.operands.length > 1) return { lines: err(`sort: extra operand '${parsed.operands[1]}' not allowed with -${check}`), status: 2 };
  if (!keys.length) keys.push({ startField: 1, startChar: 1, endField: 0, endChar: 0, hasEnd: false, ordering: { ...global }, blanksAtEnd: false });
  for (const k of keys) {
    const together = clash(k.ordering);
    if (together) return { lines: err(`sort: options '-${together}' are incompatible`), status: 2 };
  }
  // Options are checked first: `sort -k x` fails before it would read anything.
  const waiting = waitsForKeyboard('sort', parsed.operands, stdin);
  if (waiting) return waiting;

  const input = readInputs(parsed.operands, stdin, read, (p, why) => why === 'directory'
    ? `sort: read failed: ${p}: Is a directory`
    : `sort: cannot read: ${p}: ${readFailure(why)}`);
  if ('error' in input) return { lines: err(input.error), status: 2 };

  const compareKeys = (a: string, b: string) => {
    for (const k of keys) {
      const diff = compareKeyText(keyText(a, k, tab), keyText(b, k, tab), k.ordering, byBytes);
      if (diff) return k.ordering.reverse ? -diff : diff;
    }
    return 0;
  };
  // With every key equal, the whole lines decide, unless -s or -u; a global -r reverses that too.
  const compare = (a: string, b: string) => {
    const diff = compareKeys(a, b);
    if (diff || stable || unique) return diff;
    const last = byBytes ? compareBytes(a, b) : compareLocale(a, b);
    return global.reverse ? -last : last;
  };

  if (check) {
    const name = parsed.operands[0] ?? '-';
    for (let i = 1; i < input.lines.length; i++) {
      const diff = compare(input.lines[i - 1], input.lines[i]);
      if (diff > 0 || (unique && diff === 0)) return { lines: check === 'C' ? [] : err(`sort: ${name}:${i + 1}: disorder: ${input.lines[i]}`), status: 1 };
    }
    return { lines: [], status: 0 };
  }

  const sorted = [...input.lines].sort(compare);
  const result = unique ? sorted.filter((line, i) => i === 0 || compareKeys(sorted[i - 1], line) !== 0) : sorted;
  if (output !== undefined) return { lines: [], status: 0, writeTo: { path: output, lines: result } };
  return { lines: out(result), status: 0 };
}

// ─── uniq ──────────────────────────────────────────────────────────────────

const UNIQ_SPEC: OptionSpec = {
  flags: 'cdDui',
  valued: 'fsw',
  unsupported: 'z',
  long: {
    count: { key: 'c', valued: false }, repeated: { key: 'd', valued: false }, unique: { key: 'u', valued: false },
    'ignore-case': { key: 'i', valued: false }, 'skip-fields': { key: 'f', valued: true }, 'skip-chars': { key: 's', valued: true }, 'check-chars': { key: 'w', valued: true },
    'all-repeated': { key: 'all-repeated', valued: false, optional: true }, group: { key: 'group', valued: false, optional: true },
  },
  unsupportedLong: ['zero-terminated'],
};

/** `uniq` in GNU coreutils 9.4: neighbouring lines only, compared byte for byte (`-i` folds ASCII letters only). */
export function runUniq(args: string[], stdin: string | undefined, read: ReadText): TextToolResult {
  const parsed = getopt('uniq', args, UNIQ_SPEC);
  if ('status' in parsed) return parsed;
  const waiting = waitsForKeyboard('uniq', parsed.operands.slice(0, 1), stdin);
  if (waiting) return waiting;
  const has = (k: string) => parsed.options.some((o) => o.key === k);
  const valueOf = (k: string) => parsed.options.filter((o) => o.key === k).pop()?.value;
  for (const [k, what] of [['f', 'fields to skip'], ['s', 'bytes to skip'], ['w', 'bytes to compare']]) {
    const value = valueOf(k);
    if (value !== undefined && !/^\d+$/.test(value)) return { lines: err(`uniq: ${value}: invalid number of ${what}`), status: 1 };
  }
  const every = has('D') || has('all-repeated');
  // Where the empty lines go between the groups.
  const words = has('group') ? ['prepend', 'append', 'separate', 'both'] : ['none', 'prepend', 'separate'];
  const blanks = has('group') ? valueOf('group') ?? 'separate' : valueOf('all-repeated') ?? 'none';
  if (!words.includes(blanks)) return { lines: wrongWord('uniq', has('group') ? 'group' : 'all-repeated', blanks, words.map((w) => `‘${w}’`)), status: 1 };
  if (has('group') && (every || has('c') || has('d') || has('u'))) return { lines: err('uniq: --group is mutually exclusive with -c/-d/-D/-u', tryHelp('uniq')), status: 1 };
  if (every && has('c')) return { lines: err('uniq: printing all duplicated lines and repeat counts is meaningless', tryHelp('uniq')), status: 1 };
  if (parsed.operands.length > 2) return { lines: err(`uniq: extra operand ‘${parsed.operands[2]}’`, tryHelp('uniq')), status: 1 };
  const [inputName, outputName] = parsed.operands;
  const input = readInputs(inputName ? [inputName] : [], stdin, read, (p, why) => why === 'directory'
    ? `uniq: error reading '${p}': Is a directory`
    : `uniq: ${p}: ${readFailure(why)}`);
  if ('error' in input) return { lines: err(input.error), status: 1 };

  const fold = (s: string) => (has('i') ? s.replace(/[A-Z]/g, (c) => c.toLowerCase()) : s);
  const [fields, chars, kept] = [Number(valueOf('f') ?? 0), Number(valueOf('s') ?? 0), valueOf('w')];
  const compared = (line: string) => {
    let from = 0;
    for (let n = 0; n < fields && from < line.length; n++) from += /^[ \t]*[^ \t]*/.exec(line.slice(from))![0].length;
    const text = line.slice(from + chars);
    return fold(kept === undefined ? text : text.slice(0, Number(kept)));
  };
  const groups: { lines: string[] }[] = [];
  for (const line of input.lines) {
    const last = groups[groups.length - 1];
    if (last && compared(last.lines[0]) === compared(line)) last.lines.push(line);
    else groups.push({ lines: [line] });
  }
  const repeated = has('d') || every;
  const result: string[] = [];
  for (const g of groups) {
    if (repeated && g.lines.length < 2) continue;
    // `-D -u`: all the repeated lines but the last of each group.
    if (every && has('u')) g.lines.pop();
    else if (has('u') && g.lines.length > 1) continue;
    if (every || has('group')) {
      if (blanks === 'prepend' || blanks === 'both' || (blanks === 'separate' && result.length)) result.push('');
      pushAll(result, g.lines);
      if (blanks === 'append') result.push('');
      continue;
    }
    result.push(has('c') ? `${String(g.lines.length).padStart(7)} ${g.lines[0]}` : g.lines[0]);
  }
  if (blanks === 'both' && result.length) result.push('');
  if (outputName !== undefined && outputName !== '-') {
    return { lines: [], status: 0, writeTo: { path: outputName, lines: result } };
  }
  return { lines: out(result), status: 0 };
}

// ─── cut ───────────────────────────────────────────────────────────────────

const CUT_SPEC: OptionSpec = {
  flags: 'sn',
  valued: 'bcfd',
  unsupported: 'z',
  long: {
    bytes: { key: 'b', valued: true }, characters: { key: 'c', valued: true }, fields: { key: 'f', valued: true },
    delimiter: { key: 'd', valued: true }, 'only-delimited': { key: 's', valued: false },
    complement: { key: 'complement', valued: false }, 'output-delimiter': { key: 'output-delimiter', valued: true },
  },
  unsupportedLong: ['zero-terminated'],
};

type Range = { from: number; to: number };

/** `1,3`, `2-`, `-3`, `2-4`: the ranges, or GNU's message. */
function parseList(list: string, fields: boolean): Range[] | string[] {
  const ranges: Range[] = [];
  for (let i = 0; i < list.length;) {
    const m = list.slice(i).match(/^(\d*)(-?)(\d*)/)!;
    const [whole, a, dash, b] = m;
    const next = list[i + whole.length];
    if (next !== undefined && next !== ',' ) {
      const bad = list.slice(i + whole.length);
      return [`cut: ${fields ? 'invalid field value' : 'invalid byte/character position'} ‘${bad}’`, tryHelp('cut')];
    }
    if (!a && !b) return [dash ? 'cut: invalid range with no endpoint: -' : `cut: ${fields ? 'fields' : 'byte/character positions'} are numbered from 1`, tryHelp('cut')];
    const from = a ? parseInt(a, 10) : 1;
    const to = dash ? (b ? parseInt(b, 10) : Infinity) : from;
    if (from === 0 || to === 0) return [`cut: ${fields ? 'fields' : 'byte/character positions'} are numbered from 1`, tryHelp('cut')];
    if (to < from) return ['cut: invalid decreasing range', tryHelp('cut')];
    ranges.push({ from, to });
    i += whole.length + 1;
  }
  return ranges;
}

const decoder = new TextDecoder();

/** `cut` in GNU coreutils 9.4, where `-c` counts bytes like `-b` (`cut -c1-5` on "Tâches" prints "Tâch"). */
export function runCut(args: string[], stdin: string | undefined, read: ReadText): TextToolResult {
  const parsed = getopt('cut', args, CUT_SPEC);
  if ('status' in parsed) return parsed;
  const fail = (...texts: string[]): TextToolResult => ({ lines: err(...texts), status: 1 });
  const lists = parsed.options.filter((o) => 'bcf'.includes(o.key) && o.key.length === 1);
  if (lists.length > 1) return fail('cut: only one list may be specified', tryHelp('cut'));
  if (!lists.length) return fail('cut: you must specify a list of bytes, characters, or fields', tryHelp('cut'));
  const mode = lists[lists.length - 1].key;
  const fields = mode === 'f';
  const delimiter = parsed.options.filter((o) => o.key === 'd').pop()?.value;
  if (delimiter !== undefined && !fields) return fail('cut: an input delimiter may be specified only when operating on fields', tryHelp('cut'));
  // An empty delimiter (`-d ''`) is the NUL character for GNU cut.
  if (delimiter !== undefined && [...delimiter].length > 1) return fail('cut: the delimiter must be a single character', tryHelp('cut'));
  const ranges = parseList(lists[lists.length - 1].value!, fields);
  if (typeof ranges[0] === 'string') return fail(...(ranges as string[]));
  const complement = parsed.options.some((o) => o.key === 'complement');
  const onlyDelimited = parsed.options.some((o) => o.key === 's');
  const selected = (n: number) => (ranges as Range[]).some((r) => n >= r.from && n <= r.to) !== complement;

  const waiting = waitsForKeyboard('cut', parsed.operands, stdin);
  if (waiting) return waiting;
  const outputDelimiter = parsed.options.filter((o) => o.key === 'output-delimiter').pop()?.value;
  const cutLine = (line: string): string | undefined => {
    if (fields) {
      const sep = delimiter === '' ? '\0' : delimiter ?? '\t';
      if (!line.includes(sep)) return onlyDelimited ? undefined : line;
      return line.split(sep).filter((_, i) => selected(i + 1)).join(outputDelimiter ?? sep);
    }
    const parts: number[][] = [];
    utf8.encode(line).forEach((byte, i) => {
      if (!selected(i + 1)) return;
      const last = parts[parts.length - 1];
      // --output-delimiter goes between ranges that do not touch.
      if (last && (outputDelimiter === undefined || selected(i))) last.push(byte);
      else parts.push([byte]);
    });
    return parts.map((p) => decoder.decode(new Uint8Array(p))).join(outputDelimiter ?? '');
  };

  // Like GNU cut, each file in turn: a missing one is reported and the others still print.
  const lines: OutputLine[] = [];
  let status = 0;
  for (const name of parsed.operands.length ? parsed.operands : ['-']) {
    let text: string;
    if (name === '-') text = stdin ?? '';
    else {
      const file = read(name);
      if ('error' in file) {
        lines.push(...err(`cut: ${name}: ${readFailure(file.error)}`));
        status = 1;
        continue;
      }
      text = file.content;
    }
    for (const line of textLines(text)) {
      const kept = cutLine(line);
      if (kept !== undefined) lines.push({ text: kept, type: 'output' });
    }
  }
  return { lines, status };
}

// ─── wc ────────────────────────────────────────────────────────────────────

const WC_SPEC: OptionSpec = {
  flags: 'lwcmL',
  valued: '',
  unsupported: '',
  long: {
    lines: { key: 'l', valued: false }, words: { key: 'w', valued: false }, bytes: { key: 'c', valued: false },
    chars: { key: 'm', valued: false }, 'max-line-length': { key: 'L', valued: false },
  },
  unsupportedLong: ['files0-from', 'total'],
};

/**
 * The counts of a text as the simulator stores it. A file's content has no
 * final newline here, but stands for a file that ends with one (what an
 * editor writes): `wc` counts that newline, as it did on the captured files.
 */
function wcCounts(text: string, openEnded = false) {
  if (text === '') return { l: 0, w: 0, m: 0, c: 0, L: 0 };
  // `echo -n hi | wc`: no newline to count.
  const newline = openEnded ? 0 : 1;
  const lines = text.split('\n');
  const width = (line: string) => [...line].reduce((col, ch) => (ch === '\t' ? col + 8 - (col % 8) : col + 1), 0);
  return {
    l: lines.length - 1 + newline,
    w: text.split(/\s+/).filter(Boolean).length,
    m: [...text].length + newline,
    c: utf8.encode(text).length + newline,
    L: lines.reduce((max, line) => Math.max(max, width(line)), 0),
  };
}

/**
 * `wc` in GNU coreutils 9.4. Widths follow wc.c: one count of one input is
 * not padded; otherwise every count is as wide as the total size of the files
 * in digits, at least 7 when an input is not a regular file (a pipe, a folder).
 */
export function runWc(args: string[], stdin: string | undefined, read: ReadText, openEnded = false): TextToolResult {
  const parsed = getopt('wc', args, WC_SPEC);
  if ('status' in parsed) return parsed;
  const waiting = waitsForKeyboard('wc', parsed.operands, stdin);
  if (waiting) return waiting;
  const asked = new Set(parsed.options.map((o) => o.key));
  // Printed in this order whatever the order typed; none asked means lines, words, bytes.
  const keys = (['l', 'w', 'm', 'c', 'L'] as const).filter((k) => asked.has(k));
  if (!keys.length) keys.push('l', 'w', 'c');

  type Input = { name?: string; counts?: ReturnType<typeof wcCounts>; error?: string; regular: boolean };
  const inputs: Input[] = (parsed.operands.length ? parsed.operands : ['-']).map((name) => {
    if (name === '-') return { counts: wcCounts(stdin ?? '', openEnded), regular: false, name: parsed.operands.length ? '-' : undefined };
    const file = read(name);
    if ('content' in file) return { name, counts: wcCounts(file.content), regular: true };
    return file.error === 'directory'
      ? { name, error: `wc: ${name}: Is a directory`, counts: wcCounts(''), regular: false }
      : { name, error: `wc: ${name}: ${readFailure(file.error)}`, regular: false };
  });

  // wc.c's compute_number_width: a file that could not be opened counts for nothing.
  let width = 1;
  if (!(keys.length === 1 && inputs.length === 1)) {
    const opened = inputs.filter((i) => i.counts);
    let total = opened.filter((i) => i.regular).reduce((sum, i) => sum + i.counts!.c, 0);
    while (total >= 10) { width++; total = Math.floor(total / 10); }
    // Standard input counts as a pipe here (`wc < file` reads a regular file on a real system).
    if (opened.some((i) => !i.regular)) width = Math.max(width, 7);
  }
  const row = (counts: ReturnType<typeof wcCounts>, name?: string) =>
    [...keys.map((k) => String(counts[k]).padStart(width)), ...(name !== undefined ? [name] : [])].join(' ');

  const lines: OutputLine[] = [];
  const total = { l: 0, w: 0, m: 0, c: 0, L: 0 };
  let status = 0;
  for (const input of inputs) {
    if (input.error) { lines.push(...err(input.error)); status = 1; }
    if (!input.counts) continue;
    lines.push({ text: row(input.counts, input.name), type: 'output' });
    for (const k of ['l', 'w', 'm', 'c'] as const) total[k] += input.counts[k];
    total.L = Math.max(total.L, input.counts.L);
  }
  if (inputs.length > 1) lines.push({ text: row(total, 'total'), type: 'output' });
  return { lines, status };
}

// ─── tee ───────────────────────────────────────────────────────────────────

const TEE_SPEC: OptionSpec = { flags: 'a', valued: '', unsupported: '', long: { append: { key: 'a', valued: false } }, unsupportedLong: [] };

/** The files `tee` writes to, and whether it adds at their end. */
export function teeTargets(args: string[]): { files: string[]; append: boolean } | TextToolResult {
  const parsed = getopt('tee', args, TEE_SPEC);
  return 'status' in parsed ? parsed : { files: parsed.operands, append: parsed.options.length > 0 };
}

// ─── PowerShell ────────────────────────────────────────────────────────────

/** Parameters as PowerShell 7.6 lists them (`(Get-Command Sort-Object).Parameters`, 2 October 2026). */
export const SORT_OBJECT: PsCmdlet = {
  name: 'Sort-Object',
  own: [
    { name: 'Stable' }, { name: 'Descending' }, { name: 'Unique' }, { name: 'Top', type: 'System.Int32' },
    { name: 'Bottom', type: 'System.Int32' }, { name: 'InputObject', type: 'System.Management.Automation.PSObject' },
    { name: 'Property', type: 'System.Object[]' }, { name: 'Culture', type: 'System.String' }, { name: 'CaseSensitive' },
  ],
  positions: ['Property'],
};

export const GET_UNIQUE: PsCmdlet = {
  name: 'Get-Unique',
  own: [
    { name: 'InputObject', type: 'System.Management.Automation.PSObject' }, { name: 'AsString' }, { name: 'OnType' },
    { name: 'CaseInsensitive' },
  ],
  positions: [],
};

export const GROUP_OBJECT: PsCmdlet = {
  name: 'Group-Object',
  own: [
    { name: 'NoElement' }, { name: 'AsHashTable', aliases: ['AHT'] }, { name: 'AsString' },
    { name: 'InputObject', type: 'System.Management.Automation.PSObject' }, { name: 'Property', type: 'System.Object[]' },
    { name: 'Culture', type: 'System.String' }, { name: 'CaseSensitive' },
  ],
  positions: ['Property'],
};

/** .NET's comparison in the en-US culture: punctuation counts, case does not (unless -CaseSensitive). */
const psIgnoreCase = new Intl.Collator('en-US', { sensitivity: 'accent' });
const psCaseSensitive = new Intl.Collator('en-US', { sensitivity: 'variant', caseFirst: 'lower' });

const psFail = (line: OutputLine): TextToolResult => ({ lines: [line], status: 1 });

/**
 * `Sort-Object` on lines of text (`Get-Content f | Sort-Object`). Ties keep
 * their input order: true of PowerShell's sort up to 16 lines, which is all a
 * lesson file holds (beyond that, .NET's introsort may swap lines that differ
 * only by case).
 */
export function psSortLines(args: string[], lines: string[]): TextToolResult {
  const parsed = parsePsArgs(SORT_OBJECT, args);
  if (!('switches' in parsed)) return psFail(parsed);
  // A property of plain text lines (`Sort-Object Length`) is not simulated: say so rather than sort by the text.
  const note = psNotSimulated(SORT_OBJECT, parsed, ['Property', 'Culture', 'InputObject']);
  if (note) return { lines: note, status: 0 };
  const collator = parsed.switches.has('CaseSensitive') ? psCaseSensitive : psIgnoreCase;
  const direction = parsed.switches.has('Descending') ? -1 : 1;
  let sorted = [...lines].sort((a, b) => direction * collator.compare(a, b));
  if (parsed.switches.has('Unique')) sorted = sorted.filter((line, i) => !sorted.slice(0, i).some((s) => collator.compare(s, line) === 0));
  return { lines: out(topOrBottom(parsed, sorted)), status: 0 };
}

function topOrBottom(parsed: PsArgs, rows: string[]): string[] {
  if (parsed.values.Top !== undefined) return rows.slice(0, parseInt(parsed.values.Top, 10) || 0);
  if (parsed.values.Bottom !== undefined) return rows.slice(Math.max(0, rows.length - (parseInt(parsed.values.Bottom, 10) || 0)));
  return rows;
}

/** `Get-Unique`: drops a line equal to the one before it, case included unless -CaseInsensitive. */
export function psGetUnique(args: string[], lines: string[]): TextToolResult {
  const parsed = parsePsArgs(GET_UNIQUE, args);
  if (!('switches' in parsed)) return psFail(parsed);
  const note = psNotSimulated(GET_UNIQUE, parsed, ['InputObject']);
  if (note) return { lines: note, status: 0 };
  // Lines are all of one type: the first stands for them all.
  if (parsed.switches.has('OnType')) return { lines: out(lines.slice(0, 1)), status: 0 };
  const same = parsed.switches.has('CaseInsensitive') ? (a: string, b: string) => psIgnoreCase.compare(a, b) === 0 : (a: string, b: string) => a === b;
  return { lines: out(lines.filter((line, i) => i === 0 || !same(lines[i - 1], line))), status: 0 };
}

/**
 * `Group-Object` on lines of text: one row per distinct line (case ignored),
 * groups in sorted order, formatted as PowerShell 7.6's table.
 */
export function psGroupLines(args: string[], lines: string[]): TextToolResult {
  const parsed = parsePsArgs(GROUP_OBJECT, args);
  if (!('switches' in parsed)) return psFail(parsed);
  const note = psNotSimulated(GROUP_OBJECT, parsed, ['Property', 'AsHashTable', 'Culture', 'InputObject']);
  if (note) return { lines: note, status: 0 };
  const collator = parsed.switches.has('CaseSensitive') ? psCaseSensitive : psIgnoreCase;
  const groups: string[][] = [];
  for (const line of lines) {
    const group = groups.find((g) => collator.compare(g[0], line) === 0);
    if (group) group.push(line);
    else groups.push([line]);
  }
  groups.sort((a, b) => collator.compare(a[0], b[0]));
  if (!groups.length) return { lines: [], status: 0 };
  const name = (s: string) => (s.length > 25 ? `${s.slice(0, 24)}…` : s);
  const rows = parsed.switches.has('NoElement')
    ? ['Count Name', '----- ----', ...groups.map((g) => `${String(g.length).padStart(5)} ${name(g[0])}`)]
    : ['Count Name                      Group', '----- ----                      -----',
      ...groups.map((g) => `${String(g.length).padStart(5)} ${name(g[0]).padEnd(25)} {${g.slice(0, 4).join(', ')}${g.length > 4 ? '…' : ''}}`)]; // $FormatEnumerationLimit is 4
  return { lines: out(['', ...rows, '']), status: 0 };
}

// ─── diff ──────────────────────────────────────────────────────────────────

/**
 * `diff a b` as GNU diffutils 3.10 prints it (normal format), captured on
 * Ubuntu 24.04 on 14 December 2026. Status 0 when the files match, 1 when they
 * differ, 2 on trouble. `-u` and `-c` print modification times, which this
 * terminal cannot show faithfully: they get a note instead of a fake header.
 */
const DIFF_SPEC: OptionSpec = {
  flags: 'qsibw',
  valued: '',
  unsupported: 'ucCUyrNeBatnpd',
  long: {
    brief: { key: 'q', valued: false }, 'report-identical-files': { key: 's', valued: false },
    'ignore-case': { key: 'i', valued: false }, 'ignore-space-change': { key: 'b', valued: false },
    'ignore-all-space': { key: 'w', valued: false },
  },
  unsupportedLong: ['unified', 'context', 'side-by-side', 'recursive', 'new-file', 'color', 'ignore-blank-lines', 'text', 'normal'],
};

/**
 * Which lines of a and b changed, the way GNU diffutils 3.10 decides it, so
 * that the hunks match the real tool line for line: strip the identical
 * prefix and suffix, discard lines that cannot match (analyze.c discard_confusing_lines),
 * split by middle snakes (gnulib diffseq.h compareseq / diag), then slide each
 * run of changes as GNU does (shift_boundaries). The speed heuristics GNU only
 * uses past thousands of lines are left out.
 */
function changedLines(aText: string[], bText: string[]): [boolean[], boolean[]] {
  const classes = new Map<string, number>();
  const classOf = (t: string) => {
    let c = classes.get(t);
    if (c === undefined) { c = classes.size + 1; classes.set(t, c); }
    return c;
  };
  let prefix = 0;
  while (prefix < aText.length && prefix < bText.length && aText[prefix] === bText[prefix]) prefix++;
  let suffix = 0;
  while (suffix < aText.length - prefix && suffix < bText.length - prefix
    && aText[aText.length - 1 - suffix] === bText[bText.length - 1 - suffix]) suffix++;
  const equivs = [aText.slice(prefix, aText.length - suffix).map(classOf), bText.slice(prefix, bText.length - suffix).map(classOf)];
  const lengths = [equivs[0].length, equivs[1].length];
  // changed[f][i + 1] is line i of the middle part; index 0 and the last one are sentinels.
  const changed = [new Array<boolean>(lengths[0] + 2).fill(false), new Array<boolean>(lengths[1] + 2).fill(false)];

  // discard_confusing_lines
  const counts = [new Map<number, number>(), new Map<number, number>()];
  for (let f = 0; f < 2; f++) for (const e of equivs[f]) counts[f].set(e, (counts[f].get(e) ?? 0) + 1);
  const discards = [new Array<number>(lengths[0]).fill(0), new Array<number>(lengths[1]).fill(0)];
  for (let f = 0; f < 2; f++) {
    let many = 5;
    let tem = Math.floor(lengths[f] / 64);
    while ((tem >>= 2) > 0) many *= 2;
    for (let i = 0; i < lengths[f]; i++) {
      const nmatch = counts[1 - f].get(equivs[f][i]) ?? 0;
      if (nmatch === 0) discards[f][i] = 1;
      else if (nmatch > many) discards[f][i] = 2;
    }
  }
  for (let f = 0; f < 2; f++) {
    const d = discards[f];
    const end = lengths[f];
    for (let i = 0; i < end; i++) {
      if (d[i] === 2) { d[i] = 0; continue; }
      if (d[i] === 0) continue;
      let j = i;
      let provisional = 0;
      for (; j < end; j++) { if (d[j] === 0) break; if (d[j] === 2) provisional++; }
      while (j > i && d[j - 1] === 2) { d[--j] = 0; provisional--; }
      const length = j - i;
      if (provisional * 4 > length) {
        while (j > i) if (d[--j] === 2) d[j] = 0;
      } else {
        let minimum = 1;
        let t = length >> 2;
        while (0 < (t >>= 2)) minimum <<= 1;
        minimum++;
        let consec = 0;
        for (j = 0; j < length; j++) {
          if (d[i + j] !== 2) consec = 0;
          else if (minimum === ++consec) j -= consec;
          else if (minimum < consec) d[i + j] = 0;
        }
        consec = 0;
        for (j = 0; j < length; j++) {
          if (j >= 8 && d[i + j] === 1) break;
          if (d[i + j] === 2) { consec = 0; d[i + j] = 0; } else if (d[i + j] === 0) consec = 0; else consec++;
          if (consec === 3) break;
        }
        i += length - 1;
        consec = 0;
        for (j = 0; j < length; j++) {
          if (j >= 8 && d[i - j] === 1) break;
          if (d[i - j] === 2) { consec = 0; d[i - j] = 0; } else if (d[i - j] === 0) consec = 0; else consec++;
          if (consec === 3) break;
        }
      }
    }
  }
  const kept: number[][] = [[], []];
  const realIndex: number[][] = [[], []];
  for (let f = 0; f < 2; f++) {
    for (let i = 0; i < lengths[f]; i++) {
      if (discards[f][i] === 0) { kept[f].push(equivs[f][i]); realIndex[f].push(i); } else changed[f][i + 1] = true;
    }
  }

  // compareseq + diag (gnulib diffseq.h), on the kept lines.
  const xv = kept[0];
  const yv = kept[1];
  const fd = new Map<number, number>();
  const bd = new Map<number, number>();
  const diag = (xoff: number, xlim: number, yoff: number, ylim: number): [number, number] => {
    const dmin = xoff - ylim;
    const dmax = xlim - yoff;
    const fmid = xoff - yoff;
    const bmid = xlim - ylim;
    let fmin = fmid, fmax = fmid, bmin = bmid, bmax = bmid;
    const odd = ((fmid - bmid) & 1) !== 0;
    fd.clear(); bd.clear();
    fd.set(fmid, xoff);
    bd.set(bmid, xlim);
    for (;;) {
      if (fmin > dmin) fd.set(--fmin - 1, -1); else ++fmin;
      if (fmax < dmax) fd.set(++fmax + 1, -1); else --fmax;
      for (let d = fmax; d >= fmin; d -= 2) {
        const tlo = fd.get(d - 1) ?? -1;
        const thi = fd.get(d + 1) ?? -1;
        let x = tlo < thi ? thi : tlo + 1;
        let y = x - d;
        while (x < xlim && y < ylim && xv[x] === yv[y]) { x++; y++; }
        fd.set(d, x);
        if (odd && bmin <= d && d <= bmax && (bd.get(d) ?? Infinity) <= x) return [x, y];
      }
      if (bmin > dmin) bd.set(--bmin - 1, Infinity); else ++bmin;
      if (bmax < dmax) bd.set(++bmax + 1, Infinity); else --bmax;
      for (let d = bmax; d >= bmin; d -= 2) {
        const tlo = bd.get(d - 1) ?? Infinity;
        const thi = bd.get(d + 1) ?? Infinity;
        let x = tlo < thi ? tlo : thi - 1;
        let y = x - d;
        while (xoff < x && yoff < y && xv[x - 1] === yv[y - 1]) { x--; y--; }
        bd.set(d, x);
        if (!odd && fmin <= d && d <= fmax && x <= (fd.get(d) ?? -1)) return [x, y];
      }
    }
  };
  const compareseq = (xoff: number, xlim: number, yoff: number, ylim: number): void => {
    while (xoff < xlim && yoff < ylim && xv[xoff] === yv[yoff]) { xoff++; yoff++; }
    while (xoff < xlim && yoff < ylim && xv[xlim - 1] === yv[ylim - 1]) { xlim--; ylim--; }
    if (xoff === xlim) { while (yoff < ylim) changed[1][realIndex[1][yoff++] + 1] = true; return; }
    if (yoff === ylim) { while (xoff < xlim) changed[0][realIndex[0][xoff++] + 1] = true; return; }
    const [xmid, ymid] = diag(xoff, xlim, yoff, ylim);
    compareseq(xoff, xmid, yoff, ymid);
    compareseq(xmid, xlim, ymid, ylim);
  };
  compareseq(0, xv.length, 0, yv.length);

  // shift_boundaries (analyze.c); +1 on every index for the sentinel at 0.
  for (let f = 0; f < 2; f++) {
    const ch = changed[f];
    const other = changed[1 - f];
    const eq = (k: number) => equivs[f][k];
    const iEnd = lengths[f];
    let i = 0;
    let j = 0;
    for (;;) {
      while (i < iEnd && !ch[i + 1]) { while (other[1 + j++]); i++; }
      if (i === iEnd) break;
      let start = i;
      while (ch[1 + ++i]);
      while (other[1 + j]) j++;
      let runlength: number;
      let corresponding: number;
      do {
        runlength = i - start;
        while (start && eq(start - 1) === eq(i - 1)) {
          ch[1 + --start] = true;
          ch[1 + --i] = false;
          while (ch[1 + start - 1]) start--;
          while (other[1 + --j]);
        }
        corresponding = other[1 + j - 1] ? i : iEnd;
        while (i !== iEnd && eq(start) === eq(i)) {
          ch[1 + start++] = false;
          ch[1 + i++] = true;
          while (ch[1 + i]) i++;
          while (other[1 + ++j]) corresponding = i;
        }
      } while (runlength !== i - start);
      while (corresponding < i) {
        ch[1 + --start] = true;
        ch[1 + --i] = false;
        while (other[1 + --j]);
      }
    }
  }
  const full = (f: number, total: number) => {
    const res = new Array<boolean>(total).fill(false);
    for (let i = 0; i < lengths[f]; i++) res[prefix + i] = changed[f][i + 1];
    return res;
  };
  return [full(0, aText.length), full(1, bText.length)];
}

/** `3`, or `3,5` for several lines. */
function lineRange(from: number, to: number): string {
  return to > from ? `${from},${to}` : String(from);
}

/** The normal-format hunks for two lists of lines, compared through `key`. */
function normalHunks(a: string[], b: string[], key: (line: string) => string): string[] {
  const [ca, cb] = changedLines(a.map(key), b.map(key));
  const result: string[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && !ca[i] && !cb[j]) { i++; j++; continue; }
    const i0 = i;
    const j0 = j;
    while (i < a.length && ca[i]) i++;
    while (j < b.length && cb[j]) j++;
    const removed = a.slice(i0, i);
    const added = b.slice(j0, j);
    if (removed.length && added.length) {
      result.push(`${lineRange(i0 + 1, i)}c${lineRange(j0 + 1, j)}`, ...removed.map((l) => `< ${l}`), '---', ...added.map((l) => `> ${l}`));
    } else if (removed.length) {
      result.push(`${lineRange(i0 + 1, i)}d${j0}`, ...removed.map((l) => `< ${l}`));
    } else if (added.length) {
      result.push(`${i0}a${lineRange(j0 + 1, j)}`, ...added.map((l) => `> ${l}`));
    } else break;
  }
  return result;
}

export function runDiff(args: string[], stdin: string | undefined, read: ReadText, isDirectory: (path: string) => boolean): TextToolResult {
  const parsed = getopt('diff', args, DIFF_SPEC);
  if ('status' in parsed) return parsed;
  const has = (k: string) => parsed.options.some((o) => o.key === k);
  const [first, second, extra] = parsed.operands;
  if (extra !== undefined) return { lines: err(`diff: extra operand '${extra}'`, tryHelp('diff')), status: 2 };
  if (second === undefined) return { lines: err(`diff: missing operand after '${first ?? 'diff'}'`, tryHelp('diff')), status: 2 };
  if (first !== '-' && second !== '-' && isDirectory(first) && isDirectory(second)) {
    return { lines: [{ text: "Comparer deux dossiers avec diff n'est pas simulé dans ce terminal d'entraînement : comparez les fichiers un par un.", type: 'info' }], status: 0 };
  }
  // `diff file dir` compares file with dir/file (and the other way round).
  const base = (p: string) => p.replace(/\/+$/, '').split('/').pop() ?? p;
  const names = [
    first !== '-' && second !== '-' && isDirectory(first) ? `${first.replace(/\/+$/, '')}/${base(second)}` : first,
    first !== '-' && second !== '-' && isDirectory(second) ? `${second.replace(/\/+$/, '')}/${base(first)}` : second,
  ];
  const contents: string[][] = [];
  for (const name of names) {
    if (name === '-') { contents.push(textLines(stdin ?? '')); continue; }
    const file = read(name);
    if ('error' in file) return { lines: err(`diff: ${name}: ${readFailure(file.error)}`), status: 2 };
    contents.push(textLines(file.content));
  }
  const key = (line: string) => {
    let k = line;
    if (has('w')) k = k.replace(/\s+/g, '');
    else if (has('b')) k = k.replace(/\s+/g, ' ').replace(/ $/, '');
    return has('i') ? k.toLowerCase() : k;
  };
  const hunks = normalHunks(contents[0], contents[1], key);
  if (!hunks.length) {
    return { lines: has('s') ? out([`Files ${names[0]} and ${names[1]} are identical`]) : [], status: 0 };
  }
  if (has('q')) return { lines: out([`Files ${names[0]} and ${names[1]} differ`]), status: 1 };
  return { lines: out(hunks), status: 1 };
}
