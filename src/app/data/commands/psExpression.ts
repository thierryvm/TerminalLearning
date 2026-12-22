import type { OutputLine } from './types';
import { parsePsArgs } from './psParams';
import { SORT_OBJECT } from './textTools';

/**
 * Script blocks that read one value from a line of text, as PowerShell 7.7.1
 * runs them (captured on 21 December 2026): `ForEach-Object { $_.Split(',')[0] }`
 * to keep a column, `Sort-Object { [int]$_ }` to sort by number. Anything
 * richer gets a note instead of a made-up result.
 */

/** What a block gives for one line: nothing (`$null`), one value, several, or a failed conversion. */
type Value = string | number | null;
type Evaluate = (line: string) => { values: Value[] } | { error: string };

type Access = (value: Value | string[]) => Value | string[];

const QUOTED = String.raw`(?:'([^']*)'|"([^"$\`]*)")`;
const SPLIT = new RegExp(String.raw`^\.Split\(\s*${QUOTED}\s*\)`, 'i');
const SPLIT_OPERATOR = new RegExp(String.raw`^\(\s*\$_(?:\.Line)?\s+-split\s+${QUOTED}\s*\)`, 'i');
const METHODS: Record<string, (s: string) => string> = {
  trim: (s) => s.trim(),
  toupper: (s) => s.toUpperCase(),
  tolower: (s) => s.toLowerCase(),
};

const onText = (f: (s: string) => Value | string[]): Access => (v) => (typeof v === 'string' ? f(v) : v);
/** `.Split('')` leaves the text whole. */
const splitOn = (separator: string): Access => onText((s) => (separator === '' ? [s] : s.split(separator)));
const item = (index: number): Access => (v) => (Array.isArray(v) ? (v[index < 0 ? v.length + index : index] ?? null) : v);

/** `[int]` rounds halves to the even number, and an empty text is 0. */
function toNumber(text: string, type: 'int' | 'double'): number | null {
  const trimmed = text.trim();
  if (trimmed === '') return 0;
  const hex = /^0x[\da-f]{1,8}$/i.test(trimmed);
  if (!hex && !/^[-+]?(?:\d[\d,]*(?:\.\d*)?|\.\d+)(?:e[-+]?\d+)?$/i.test(trimmed)) return null;
  // PowerShell ignores the thousands commas: `1,000` is 1000.
  const n = Number(trimmed.replace(/,/g, ''));
  if (type === 'double') return n;
  const floor = Math.floor(n);
  const rounded = n - floor === 0.5 ? floor + (floor % 2 === 0 ? 0 : 1) : Math.round(n);
  return rounded;
}

/** The inside of a block (`$_.Split(',')[0]`, `[int]$_`), or null when it is not one of the forms above. */
function parseExpression(source: string): Evaluate | null {
  let rest = source.trim();
  const cast = /^\[(int|double)\]\s*/i.exec(rest);
  if (cast) rest = rest.slice(cast[0].length);
  const steps: { apply: Access; method: boolean }[] = [];
  const add = (apply: Access, isMethod: boolean) => steps.push({ apply, method: isMethod });

  const operator = SPLIT_OPERATOR.exec(rest);
  if (operator) {
    const separator = operator[1] ?? operator[2];
    // -split takes a regular expression: only a separator that means itself is simulated.
    if (!/^[\s,;:=#/_-]$/.test(separator)) return null;
    add(splitOn(separator), false);
    rest = rest.slice(operator[0].length);
  } else if (/^\$_(?!\w)/.test(rest)) rest = rest.replace(/^\$_(?:\.Line(?!\w))?/i, ''); // .Line: the text of a Select-String match
  else return null;

  let isList = Boolean(operator);
  while (rest !== '') {
    const split = SPLIT.exec(rest);
    const index = /^\[\s*(-?\d{1,4})\s*\]/.exec(rest);
    const method = /^\.(Trim|ToUpper|ToLower)\(\)/i.exec(rest);
    if (split && !isList) { add(splitOn(split[1] ?? split[2]), true); isList = true; }
    else if (index && isList) { add(item(Number(index[1])), false); isList = false; }
    else if (method && !isList) add(onText(METHODS[method[1].toLowerCase()]), true);
    else if (/^\.Length$/i.test(rest) && !isList) add(onText((s) => s.length), false);
    else return null;
    rest = rest.slice((split ?? index ?? method)?.[0].length ?? rest.length);
  }
  // A cast of a whole list is not simulated.
  if (cast && isList) return null;

  const type = cast?.[1].toLowerCase() as 'int' | 'double' | undefined;
  return (line) => {
    let value: Value | string[] = line;
    for (const { apply, method } of steps) {
      if (value === null && method) return { error: 'You cannot call a method on a null-valued expression.' };
      value = apply(value);
    }
    if (Array.isArray(value)) return { values: value };
    if (!type || typeof value === 'number') return { values: [value] };
    const n = toNumber(value ?? '', type);
    const tooBig = n !== null && type === 'int' && (n > 2147483647 || n < -2147483648);
    if (n !== null && !tooBig) return { values: [n] };
    const reason = tooBig ? 'Value was either too large or too small for an Int32.' : `The input string '${value}' was not in a correct format.`;
    return { error: `Cannot convert value "${value}" to type "System.${type === 'int' ? 'Int32' : 'Double'}". Error: "${reason}"` };
  };
}

/** Splits `-Descending { [int]$_ } -Top 2` into the block's expression and what stands around it, without the name of the parameter that takes the block. */
function blockIn(rest: string, parameter: 'Process' | 'Property'): { evaluate: Evaluate | null; around: string } | null {
  const m = /\{((?:'[^']*'|"[^"]*"|[^'"{}])*)\}/.exec(rest);
  if (!m) return null;
  return { evaluate: parseExpression(m[1]), around: `${rest.slice(0, m.index).replace(new RegExp(`(^|\\s)-${parameter}\\s*$`, 'i'), ' ')} ${rest.slice(m.index + m[0].length)}`.trim() };
}

const note = (text: string): OutputLine[] => [{ text, type: 'info' }];

/** `… | ForEach-Object { $_.Split(',')[0] }`: `rest` is the text after the cmdlet's name. */
export function psForEachObject(rest: string, input: string[], isTable: boolean): { lines: OutputLine[]; status: number } {
  if (rest.trim() === '') {
    return { lines: [{ text: 'ForEach-Object: Cannot process command because of one or more missing mandatory parameters: Process.', type: 'error' }], status: 1 };
  }
  const block = blockIn(rest, 'Process');
  const evaluate = block?.around === '' ? block.evaluate : null;
  if (isTable || !evaluate) {
    return { lines: note("Ce terminal d'entraînement simule ForEach-Object sur des lignes de texte, avec une seule valeur par bloc : { $_.Split(',')[0] }, { $_.Trim() }, { $_.ToUpper() } ou { $_.Length }."), status: 0 };
  }
  // A number would stay a number down the pipe; here only text travels, and `Sort-Object` would then sort it as text.
  if (/\{\s*\[/.test(rest)) {
    return { lines: note("Convertir en nombre dans ForEach-Object n'est pas simulé dans ce terminal d'entraînement. Convertissez au moment de trier : Sort-Object { [int]$_ }."), status: 0 };
  }
  const lines: OutputLine[] = [];
  for (const line of input) {
    const result = evaluate(line);
    if ('error' in result) { lines.push({ text: `InvalidOperation: ${result.error}`, type: 'error' }); continue; }
    for (const v of result.values) if (v !== null) lines.push({ text: String(v), type: 'output' });
  }
  return { lines, status: lines.some((l) => l.type === 'error') ? 1 : 0 };
}

const collator = new Intl.Collator('en-US', { sensitivity: 'accent' });

/** `$null` comes first, then numbers by value and texts without case. */
function compareKeys(a: Value, b: Value): number {
  if (a === null || b === null) return Number(a !== null) - Number(b !== null);
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return collator.compare(String(a), String(b));
}

/**
 * `… | Sort-Object { [int]$_ } -Descending`: whole lines, sorted by what the
 * block gives. Null when `rest` has no script block, so that the caller sorts
 * as usual.
 */
export function psSortByBlock(rest: string, input: string[], isTable: boolean): { lines: OutputLine[]; status: number } | null {
  const block = blockIn(rest, 'Property');
  if (!block) return null;
  const parsed = parsePsArgs(SORT_OBJECT, block.around.split(/\s+/).filter(Boolean));
  if (!('switches' in parsed)) return { lines: [parsed], status: 1 };
  const others = ['Property', 'InputObject', 'Culture'].some((p) => parsed.values[p] !== undefined);
  if (isTable || !block.evaluate || others || parsed.switches.has('CaseSensitive')) {
    return { lines: note("Ce terminal d'entraînement simule Sort-Object avec un bloc simple, sur des lignes de texte : { [int]$_ }, { $_.Length } ou { [int]$_.Split(',')[1] }."), status: 0 };
  }
  const lines: OutputLine[] = [];
  const keyed = input.map((line) => {
    const result = block.evaluate!(line);
    if ('error' in result) lines.push({ text: `Sort-Object: ${result.error}`, type: 'error' });
    return { line, key: 'error' in result ? null : (result.values[0] ?? null) };
  });
  const direction = parsed.switches.has('Descending') ? -1 : 1;
  let sorted = [...keyed].sort((a, b) => direction * compareKeys(a.key, b.key));
  if (parsed.switches.has('Unique')) sorted = sorted.filter((row, i) => i === 0 || compareKeys(sorted[i - 1].key, row.key) !== 0);
  if (parsed.values.Top !== undefined) sorted = sorted.slice(0, parseInt(parsed.values.Top, 10) || 0);
  else if (parsed.values.Bottom !== undefined) sorted = sorted.slice(Math.max(0, sorted.length - (parseInt(parsed.values.Bottom, 10) || 0)));
  return { lines: [...lines, ...sorted.map(({ line }) => ({ text: line, type: 'output' as const }))], status: lines.length ? 1 : 0 };
}
