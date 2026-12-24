import { STAR, starSource } from './starPattern';
import type { OutputLine } from './types';

/**
 * `Where-Object` and `Compare-Object` on lines of text (`Get-Content`), as
 * PowerShell 7.7 runs them, checked on 14 December 2026. Objects with
 * properties (the tables of `Get-ChildItem`, `Get-Process`) are not filtered
 * here: the terminal says so instead of passing every row through.
 */

const out = (texts: string[]): OutputLine[] => texts.map((text) => ({ text, type: 'output' }));
const note = (text: string): OutputLine[] => [{ text, type: 'info' }];

/** PowerShell's -like wildcards (`*`, `?`, `[abc]`, backtick escape) as a whole-string regex. */
function wildcardRegex(pattern: string, caseSensitive: boolean): RegExp {
  let re = '';
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '`' && i + 1 < pattern.length) re += pattern[++i].replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
    else if (c === '*') re += STAR;
    else if (c === '?') re += '.';
    else if (c === '[') {
      const close = pattern.indexOf(']', i + 1);
      if (close < 0) re += '\\[';
      else { re += `[${pattern.slice(i + 1, close).replace(/\\/g, '\\\\')}]`; i = close; }
    } else re += c.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  }
  return new RegExp(`^${starSource(re)}$`, caseSensitive ? 's' : 'is');
}

const COMPARISONS = ['eq', 'ne', 'gt', 'ge', 'lt', 'le', 'like', 'notlike', 'match', 'notmatch'] as const;
type Comparison = (typeof COMPARISONS)[number];

interface Condition { length: boolean; op: Comparison; caseSensitive: boolean; value: string }

/**
 * `{ $_ -match 'x' }`, `{ $_.Length -gt 3 }` or the short form `Length -gt 3`.
 * Anything richer (`-and`, other properties, methods) returns null.
 */
function parseCondition(rest: string): Condition | null {
  const value = String.raw`(?:'((?:[^']|'')*)'|"([^"]*)"|([^\s'"{}]+))`;
  const block = new RegExp(String.raw`^\{\s*\$_(\.Length)?\s+-([a-z]+)\s+${value}\s*\}$`, 'i').exec(rest.trim());
  const short = block ? null : new RegExp(String.raw`^(?:-Property\s+)?(Length)\s+-([a-z]+)\s+${value}$`, 'i').exec(rest.trim());
  const m = block ?? short;
  if (!m) return null;
  let op = m[2].toLowerCase();
  let caseSensitive = false;
  if (/^c/.test(op) && (COMPARISONS as readonly string[]).includes(op.slice(1))) { caseSensitive = true; op = op.slice(1); }
  else if (/^i/.test(op) && (COMPARISONS as readonly string[]).includes(op.slice(1))) op = op.slice(1);
  if (!(COMPARISONS as readonly string[]).includes(op)) return null;
  const text = m[3] !== undefined ? m[3].replace(/''/g, "'") : (m[4] ?? m[5] ?? '');
  return { length: Boolean(m[1]) || Boolean(short), op: op as Comparison, caseSensitive, value: text };
}

/** Whether one comparison is all `Where-Object { … }` holds; psRun.ts does the others. */
export const knowsWhereBlock = (stage: string): boolean => parseCondition(stage.replace(/^\S+?(?=\s|\{)/, '')) !== null;

/** PowerShell compares strings without case by default, in the invariant culture. */
function compareText(a: string, b: string, caseSensitive: boolean): number {
  return caseSensitive ? a.localeCompare(b, 'en', { sensitivity: 'variant' }) : a.localeCompare(b, 'en', { sensitivity: 'accent' });
}

function test(line: string, c: Condition): boolean | { error: string } {
  if (c.op === 'match' || c.op === 'notmatch') {
    let re: RegExp;
    try { re = new RegExp(c.value, c.caseSensitive ? '' : 'i'); } catch { return { error: `OperationStopped: Invalid pattern '${c.value}'.` }; }
    const hit = re.test(c.length ? String(line.length) : line);
    return c.op === 'match' ? hit : !hit;
  }
  if (c.op === 'like' || c.op === 'notlike') {
    let re: RegExp;
    try { re = wildcardRegex(c.value, c.caseSensitive); } catch { return { error: `WildcardPatternException: The specified wildcard character pattern is not valid: ${c.value}` }; }
    const hit = re.test(c.length ? String(line.length) : line);
    return c.op === 'like' ? hit : !hit;
  }
  let order: number;
  if (c.length) {
    const n = Number(c.value);
    if (Number.isNaN(n)) return false;
    order = Math.sign(line.length - n);
  } else {
    order = Math.sign(compareText(line, c.value, c.caseSensitive));
  }
  switch (c.op) {
    case 'eq': return order === 0;
    case 'ne': return order !== 0;
    case 'gt': return order > 0;
    case 'ge': return order >= 0;
    case 'lt': return order < 0;
    default: return order <= 0;
  }
}

/**
 * `Get-NetTCPConnection | Where-Object State -eq Listen` (or `{ $_.State -eq 'Listen' }`):
 * one comparison on one column; null for any other table or condition.
 */
function whereConnection(rest: string, input: string[]): string[] | null {
  const header = input.findIndex((l) => l.startsWith('LocalAddress'));
  const m = /^\s*(?:\{\s*\$_\.(\w+)|(\w+))\s+-(eq|ne|like)\s+(['"]?)([\w.:*]+)\4\s*\}?\s*$/i.exec(rest);
  if (header < 0 || !m) return null;
  const column = new RegExp(`(?<!\\S)${m[1] ?? m[2]}(?!\\S)`, 'i').exec(input[header]);
  if (!column) return null;
  const hit = (line: string) => {
    const value = line.slice(column.index).split(/\s/)[0];
    const equal = m[3].toLowerCase() === 'like' ? wildcardRegex(m[5], false).test(value) : value.toLowerCase() === m[5].toLowerCase();
    return equal !== (m[3].toLowerCase() === 'ne');
  };
  return input.filter((line, i) => i <= header + 1 || line === '' || hit(line));
}

/** `… | Where-Object { $_ -match 'erreur' }`: `rest` is the text after the cmdlet's name. */
export function psWhereObject(rest: string, input: string[], isTable: boolean): { lines: OutputLine[]; status: number } {
  if (input.every((l) => l === '')) return { lines: [], status: 0 };
  if (isTable) {
    const rows = whereConnection(rest, input);
    if (rows) return { lines: out(rows), status: 0 };
    return { lines: note("Ce terminal d'entraînement simule Where-Object sur des textes, des nombres et des fichiers (Get-ChildItem), pas sur ces objets-là."), status: 0 };
  }
  const condition = parseCondition(rest);
  if (!condition) {
    return { lines: note("Ce terminal d'entraînement ne simule pas cette condition de Where-Object. Il connaît -match, -like, -eq, -ne, -gt, -lt, reliés par -and ou -or."), status: 0 };
  }
  const kept: string[] = [];
  for (const line of input) {
    const result = test(line, condition);
    if (typeof result === 'object') {
      return { lines: [{ text: result.error, type: 'error' }], status: 1 };
    }
    if (result) kept.push(line);
  }
  return { lines: out(kept), status: 0 };
}

/**
 * Compare-Object's walk (PowerShell's CompareObjectCommand.Process, SyncWindow
 * left at its default, which is unlimited). For each line of the difference
 * list, take the next reference line: equal lines match at once; otherwise the
 * difference line is looked for among the unmatched reference lines, and the
 * reference line among the unmatched difference lines (oldest first). What is
 * left at the end comes out as `=>` (only in the difference list), then `<=`.
 */
export function compareLines(reference: string[], difference: string[], caseSensitive: boolean): { text: string; side: '==' | '=>' | '<=' }[] {
  const same = (a: string, b: string) => compareText(a, b, caseSensitive) === 0;
  const take = (list: string[], line: string | undefined) => {
    if (line === undefined) return undefined;
    const i = list.findIndex((x) => same(x, line));
    return i < 0 ? undefined : list.splice(i, 1)[0];
  };
  const result: { text: string; side: '==' | '=>' | '<=' }[] = [];
  const refBacklog: string[] = [];
  const diffBacklog: string[] = [];
  let refIndex = 0;
  const step = (diffLine: string | undefined) => {
    let refLine = refIndex < reference.length ? reference[refIndex++] : undefined;
    if (refLine !== undefined && diffLine !== undefined && same(refLine, diffLine)) {
      result.push({ text: refLine, side: '==' });
      return;
    }
    const matched = take(refBacklog, diffLine);
    if (matched !== undefined) { result.push({ text: matched, side: '==' }); diffLine = undefined; }
    if (refLine !== undefined && take(diffBacklog, refLine) !== undefined) { result.push({ text: refLine, side: '==' }); refLine = undefined; }
    if (diffLine !== undefined) diffBacklog.push(diffLine);
    if (refLine !== undefined) refBacklog.push(refLine);
  };
  for (const line of difference) step(line);
  while (refIndex < reference.length) step(undefined);
  result.push(...diffBacklog.map((text) => ({ text, side: '=>' as const })));
  result.push(...refBacklog.map((text) => ({ text, side: '<=' as const })));
  return result;
}

/** The InputObject / SideIndicator table, framed by blank lines as the console prints it. */
export function compareTable(rows: { text: string; side: string }[]): string[] {
  if (!rows.length) return [];
  const width = Math.max('InputObject'.length, ...rows.map((r) => r.text.length));
  return [
    '',
    `${'InputObject'.padEnd(width)} SideIndicator`,
    `${'-----------'.padEnd(width)} -------------`,
    ...rows.map((r) => `${r.text.padEnd(width)} ${r.side}`),
    '',
  ];
}
