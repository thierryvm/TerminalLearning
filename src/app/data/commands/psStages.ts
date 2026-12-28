import { psCmdlet } from './psAliases';
import { psClosing, psSplit } from './psSyntax';
import { NO_COLUMNS, readWords, wordValue, type PsRecordsHost } from './psRecords';
import { changeEach, PsError, PsNotSimulated, isPsItem, isPsRecord, psMethod, psNumberOf, psProperty, psText, psTruth, psUnlist, type PsMeasure, type PsRecord, type PsValue } from './psValue';

/**
 * The parameters of the object cmdlets that work on any value: a line of text,
 * a number, a file. `Where-Object Name -in a, b`, `ForEach-Object -Begin { }`,
 * `Measure-Object -AllStats`, as PowerShell 7.7 runs them (27 December 2026).
 */

export interface PsStagesHost extends PsRecordsHost {
  command: (text: string) => PsValue[];
  /** Keeps values in a variable: `Tee-Object -Variable v`. */
  keep: (name: string, values: PsValue[]) => void;
  /** Counts one turn; true when everything must stop. */
  turn: () => boolean;
  leaving: () => boolean;
}

const nameAndRest = (text: string): [string, string] => {
  const [, name = '', rest = ''] = /^([\w%?-]+)\s*([\s\S]*)$/.exec(text) ?? [];
  return [psCmdlet(name), rest];
};
/** The text with its blocks emptied, to look at the words around them. */
const aroundBlocks = (text: string): string => {
  let around = '';
  for (let i = 0; i < text.length; i++) {
    const end = text[i] === '{' ? psClosing(text, i) : -1;
    if (end > i) { around += '{}'; i = end; } else around += text[i];
  }
  return around;
};

/** Whether a stage needs values, not only the text of its lines: `Sort-Object Length`, `Select-Object -SkipLast 1`. */
export function needsValueStage(text: string): boolean {
  const [cmdlet, rest] = nameAndRest(text);
  const around = aroundBlocks(rest);
  const has = (flags: string) => new RegExp(String.raw`(?:^|\s)-(?:${flags})\w*(?=[\s:]|$)`, 'i').test(around);
  switch (cmdlet) {
    case 'sort-object': return has('cul|in') || /\{\}\s*,|,\s*\{\}/.test(around) || /(?:^|\s)(?!-)(?<!-(?:top|bottom)\s+)[a-z]\w*/i.test(around);
    case 'group-object': return has('p|cul|as|ah|in') || /(?:^|\s)(?!-)(?:[a-z]|\{)/i.test(around);
    case 'select-object': return has('skipl|skipi|i|ex') || (has('l') && has('f|s')) || /@\{/.test(rest);
    case 'measure-object': return has('a|s|m|i|p') || /(?:^|\s)(?!-)[a-z]\w*/i.test(around);
    case 'where-object': return !rest.trim() || has('not?|in|notin|cin|cnotin|contains|notcontains|is|isnot|p|v') || (/^[a-z]/i.test(around) && /\s-\w+/.test(around));
    case 'foreach-object': return has('b|e|m|a|i|r|pa|t|u|w|c') || (around.match(/\{\}/g) ?? []).length > 1 || /^[a-z]/i.test(around);
    case 'get-unique': return has('ontype');
    case 'tee-object': return has('v|in') || !around.replace(/(?:^|\s)-a\w*/i, '').trim();
    default: return false;
  }
}

/** `{ $_.Length }` without its brackets; null for another word. */
const blockIn = (word: string): string | null => /^\{([\s\S]*)\}$/.exec(word.trim())?.[1].trim() ?? null;

const COMPARES = ['EQ', 'NE', 'GT', 'LT', 'GE', 'LE', 'Like', 'NotLike', 'Match', 'NotMatch', 'Contains', 'NotContains', 'In', 'NotIn'];
const COMPARISONS = COMPARES.flatMap((name) => [name, `C${name}`, `I${name}`]);
/** `a.txt` is a text and `3` a number; a list keeps its commas. */
const operand = (word: string): string => psSplit(word, ',').map((w) => w.trim()).map((w) => (/^(?:['"$(@]|-?\d+(?:\.\d+)?(?:[KMGT]B)?$)/i.test(w) ? w : `'${w.replace(/'/g, "''")}'`)).join(',');

const missing = (cmdlet: string, names: string) => new PsError(`Cannot process command because of one or more missing mandatory parameters: ${names}.`, cmdlet);

/** `Where-Object Length -gt 100`, `-Property Length -GT -Value 100`, `-Not PSIsContainer`: one comparison, without a block. */
function where(rest: string, input: PsValue[], host: PsStagesHost): PsValue[] | null {
  if (/^(?:-f\w*\s*)?\{/i.test(rest)) return null;
  const w = readWords('Where-Object', rest, ['Property', 'Value'], ['Not', ...COMPARISONS], ['Is', 'IsNot', 'InputObject', 'FilterScript']);
  const property = w.options.get('Property') ?? w.loose.shift();
  if (!property) throw missing('Where-Object', `FilterScript Property ${COMPARES.flatMap((name) => [`Property ${name}`, `Property C${name}`]).slice(1).join(' ')} Property Is Property IsNot Property Not`);
  const asked = COMPARISONS.find((name) => w.options.has(name));
  const value = w.options.get('Value') ?? w.loose.shift();
  if (w.loose.length) throw new PsError(`A positional parameter cannot be found that accepts argument '${w.loose[0]}'.`, 'Where-Object');
  const name = wordValue(property, host);
  if (asked && value === undefined) throw new PsError('The specified operator requires both the -Property and -Value parameters. Provide values for both parameters, and then try the command again.', 'Where-Object');
  if (!asked) return input.filter((v) => psTruth(psProperty(v, name)) !== w.options.has('Not'));
  const test = `$_.${name} -${asked.toLowerCase()} ${operand(value!)}`;
  return input.filter((v) => host.withItem(v, () => psTruth(host.evaluate(test))));
}

const METHODS = /^(?:replace|toupper|tolower|trim|trimstart|trimend|substring|split|startswith|endswith|contains|indexof|padleft|padright|tostring)$/i;

function forEach(rest: string, input: PsValue[], host: PsStagesHost): PsValue[] | null {
  const w = readWords('ForEach-Object', rest, ['Begin', 'Process', 'End', 'MemberName', 'ArgumentList', 'RemainingScripts'], [], ['Parallel', 'ThrottleLimit', 'TimeoutSeconds', 'AsJob', 'UseNewRunspace', 'InputObject', 'WhatIf', 'Confirm']);
  const blocks = w.loose.map(blockIn);
  const [member, ...given] = w.options.has('MemberName') ? [w.options.get('MemberName')!, ...w.loose] : w.loose;
  if (member && blockIn(member) === null) {
    const name = wordValue(member, host);
    const words = [...given, ...psSplit(w.options.get('ArgumentList') ?? '', ',')].map((a) => a.trim()).filter(Boolean);
    const values = words.map((a) => host.evaluate(operand(a)));
    if (METHODS.test(name) && !input.some((v) => isPsItem(v) || isPsRecord(v))) return changeEach(input, (v) => psMethod(v, name, values));
    return input.map((v) => psProperty(v, name));
  }
  if (blocks.some((b) => b === null)) throw new PsNotSimulated();
  // `{ first } { each } { last }`: three blocks, as awk's BEGIN and END; two are the first and each.
  const option = (name: string) => (w.options.has(name) ? blockIn(w.options.get(name)!) ?? '' : undefined);
  const [each, ...others] = option('Process') !== undefined ? [option('Process')!, ...blocks as string[]] : blocks.length > 1 && option('Begin') === undefined ? [blocks[1]!, ...blocks.slice(2) as string[]] : blocks as string[];
  const begin = option('Begin') ?? (option('Process') === undefined && blocks.length > 1 ? blocks[0]! : undefined);
  const end = option('End') ?? (others.length === 1 ? others[0] : undefined);
  if (each === undefined) throw missing('ForEach-Object', 'Process');
  if (others.length > 1) throw new PsNotSimulated();
  const out: PsValue[] = begin ? host.command(begin) : [];
  for (const value of input) {
    if (host.turn()) return out;
    host.withItem(value, () => out.push(...host.command(each)));
    if (host.leaving()) return out;
  }
  if (end) out.push(...host.command(end));
  return out;
}

const STATISTICS = ['Sum', 'Average', 'Maximum', 'Minimum', 'StandardDeviation'] as const;

function measure(rest: string, input: PsValue[], host: PsStagesHost): PsValue[] {
  const w = readWords('Measure-Object', rest, ['Property'], [...STATISTICS, 'AllStats', 'Line', 'Word', 'Character', 'IgnoreWhiteSpace'], ['InputObject']);
  const asked = w.options.get('Property') ?? w.loose.shift();
  if (w.loose.length) throw new PsError(`A positional parameter cannot be found that accepts argument '${w.loose[0]}'.`, 'Measure-Object');
  if (asked && /[{*,]/.test(asked)) throw new PsNotSimulated();
  const property = asked ? wordValue(asked, host) : null;
  if (property && !/^length$/i.test(property) && input.length && input.every((v) => typeof v === 'string')) throw new PsNotSimulated(NO_COLUMNS);
  const wants = (name: string) => w.options.has(name) || w.options.has('AllStats');
  const text = ['Line', 'Word', 'Character'].filter((name) => w.options.has(name));
  if (text.length || w.options.has('IgnoreWhiteSpace')) {
    const lines = input.flatMap((v) => psText(property ? psProperty(v, property) : v).split('\n'));
    const cell = (name: string, value: number): PsValue => (text.includes(name) ? value : null);
    const characters = lines.reduce((sum, l) => sum + [...(w.options.has('IgnoreWhiteSpace') ? l.replace(/\s/g, '') : l)].length, 0);
    return [{ row: [['Lines', cell('Line', lines.filter((l) => l.trim()).length)], ['Words', cell('Word', lines.join(' ').split(/\s+/).filter(Boolean).length)], ['Characters', cell('Character', characters)], ['Property', property]] }];
  }
  // A folder has no Length: it is neither counted nor added.
  const read = input.filter((v) => !(property?.toLowerCase() === 'length' && isPsItem(v) && v.folder)).map((v) => (property ? psProperty(v, property) : v)).filter((v) => v !== null);
  // A property nobody has: PowerShell answers nothing at all.
  if (property && !read.length) return [];
  // `"200"` from a CSV file is compared as a number.
  const sized = read.map((v) => (typeof v === 'string' && /^\s*-?\d+(?:\.\d+)?\s*$/.test(v) ? Number(v) : v));
  const extreme = (sign: number): PsValue => sized.reduce<PsValue>((best, v) => {
    if (best === null) return v;
    const order = typeof v === 'number' && typeof best === 'number' ? v - best : psText(v).localeCompare(psText(best), 'en', { sensitivity: 'accent' });
    return order * sign > 0 ? v : best;
  }, null);
  const counts = wants('Sum') || wants('Average') || wants('StandardDeviation');
  const numbers = read.flatMap((v) => {
    if (!counts) return [];
    try { return [psNumberOf(v, 'System.Double')]; } catch (e) {
      if (!(e instanceof PsError)) throw e;
      host.warn(`Measure-Object: Input object "${psText(v)}" is not numeric.`, 'error');
      return [];
    }
  });
  const sum = numbers.reduce((a, b) => a + b, 0);
  const average = sum / numbers.length;
  const deviation = numbers.length > 1 ? Math.sqrt(numbers.reduce((all, n) => all + (n - average) ** 2, 0) / (numbers.length - 1)) : 0;
  const shown = (name: string, value: PsValue) => (wants(name) && (numbers.length || /^M/.test(name)) ? value : null);
  const result: PsMeasure = {
    property, count: read.length, sum: shown('Sum', sum) as number | null, average: shown('Average', average) as number | null,
    maximum: shown('Maximum', extreme(1)) as number | string | null, minimum: shown('Minimum', extreme(-1)) as number | string | null, deviation: shown('StandardDeviation', deviation) as number | null,
  };
  return [result];
}

/** `@{ Name = 'Ko'; Expression = { $_.Length / 1KB } }`: a column worked out. */
function workedOut(word: string, host: PsStagesHost): { name: string; of: (v: PsValue) => PsValue } {
  const parts = new Map(psSplit(word.replace(/^@\{|\}$/g, ''), ';').map((p) => /^\s*(\w+)\s*=\s*([\s\S]+?)\s*$/.exec(p)).filter((m) => m !== null).map((m) => [m[1].toLowerCase()[0], m[2]]));
  const name = parts.get('n') ?? parts.get('l');
  const block = blockIn(parts.get('e') ?? '');
  if (!name || block === null) throw new PsNotSimulated();
  return { name: psText(host.evaluate(name)), of: (v) => host.withItem(v, () => psUnlist(host.command(block))) };
}

/** `Select-Object Name, @{ … }`; null: psRecords.ts does the others. */
function selectColumns(rest: string, input: PsValue[], host: PsStagesHost): PsValue[] | null {
  if (!/@\{/.test(rest)) return null;
  const w = readWords('Select-Object', rest, ['Property'], [], ['First', 'Last', 'Skip', 'Index', 'ExpandProperty', 'ExcludeProperty', 'Unique', 'Wait', 'SkipLast', 'SkipIndex', 'InputObject', 'CaseInsensitive']);
  const cells = psSplit(w.options.get('Property') ?? w.loose.shift() ?? '', ',').map((c) => c.trim()).map((c) => {
    if (/^@\{/.test(c)) return workedOut(c, host);
    const name = wordValue(c, host);
    return { name, of: (v: PsValue) => (isPsItem(v) && v.folder && name.toLowerCase() === 'length' ? null : psProperty(v, name)) };
  });
  if (w.loose.length || cells.some((c) => /[*?]/.test(c.name))) throw new PsNotSimulated();
  return input.map((v): PsRecord => ({ row: cells.map((c) => [c.name, c.of(v)]) }));
}

/** One stage with such a parameter; null when another file does it. */
export function valueStage(text: string, input: PsValue[], host: PsStagesHost): PsValue[] | null {
  const [cmdlet, rest] = nameAndRest(text);
  if (cmdlet === 'measure-object') return measure(rest, input, host);
  if (!needsValueStage(text)) return null;
  switch (cmdlet) {
    case 'where-object': return where(rest, input, host);
    case 'foreach-object': return forEach(rest, input, host);
    case 'select-object': return selectColumns(rest, input, host);
    case 'tee-object': {
      const w = readWords('Tee-Object', rest, ['Variable'], ['Append'], ['FilePath', 'LiteralPath', 'Encoding', 'InputObject']);
      const name = w.options.get('Variable');
      if (!name) throw missing('Tee-Object', 'FilePath');
      host.keep(wordValue(name, host), input);
      return input;
    }
    case 'get-unique': {
      readWords('Get-Unique', rest, [], ['OnType'], ['InputObject', 'AsString', 'CaseInsensitive']);
      return input.filter((v, i) => i === 0 || typeOf(v) !== typeOf(input[i - 1]));
    }
    default: return null;
  }
}

/** A whole number and one with decimals are two types: Int32 and Double. */
function typeOf(v: PsValue): string {
  if (isPsItem(v)) return v.folder ? 'folder' : 'file';
  return typeof v === 'number' ? (Number.isInteger(v) ? 'whole' : 'decimal') : typeof v;
}
