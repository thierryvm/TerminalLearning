import { readCsv, writeCsv } from './psCsv';
import { psCmdlet } from './psAliases';
import { psSplit } from './psSyntax';
import { hasColumns, properName, showColumns } from './psTable';
import { isPsGroup, isPsItem, isPsRecord, PsError, PsNotSimulated, psList, psNumberOf, psProperty, psText, type PsGroup, type PsItem, type PsRecord, type PsValue } from './psValue';

/** The commands that work on the columns of a CSV file: `Import-Csv f | Sort-Object prix | Select-Object nom, prix`. */

export interface PsRecordsHost {
  /** Works out a word: `'Liège'`, `$fichier`, `(Get-Date)`. */
  evaluate: (text: string) => PsValue;
  withItem: <T>(value: PsValue, run: () => T) => T;
  /** The text of a file; throws PowerShell's own error when it cannot be read. */
  readFile: (path: string, cmdlet: string) => string;
  filter: (text: string, input: string[]) => string[];
  warn: (text: string, type: 'error' | 'output') => void;
}

/** `Get-Content f.csv | Select-Object nom`: a real PowerShell answers with empty columns, or nothing. */
export const NO_COLUMNS = 'Ce sont des lignes de texte, sans colonnes. `Import-Csv` lit un fichier CSV comme un tableau, avec ses colonnes.';

interface Words { loose: string[]; options: Map<string, string | null> }

/** `-First 2 client, ville`: the words after a cmdlet. `valued` and `flags` are its parameters, in full. */
export function readWords(cmdlet: string, text: string, valued: string[], flags: string[], later: string[] = []): Words {
  // `client, ville` is one word for PowerShell.
  const words: string[] = [];
  for (const word of psSplit(text, ' ').map((w) => w.trim()).filter(Boolean)) {
    const last = words.length - 1;
    if (last >= 0 && (words[last].endsWith(',') || word.startsWith(','))) words[last] += word; else words.push(word);
  }
  const found: Words = { loose: [], options: new Map() };
  for (let i = 0; i < words.length; i++) {
    const name = /^-([A-Za-z]\w*)(?::([\s\S]+))?$/.exec(words[i]);
    if (!name) { found.loose.push(words[i]); continue; }
    const key = name[1].toLowerCase();
    const all = [...valued, ...flags, ...later];
    const matches = all.filter((n) => n.toLowerCase().startsWith(key));
    const known = matches.find((n) => n.toLowerCase() === key) ?? (matches.length === 1 ? matches[0] : undefined);
    if (!known) throw new PsError(matches.length ? `Parameter cannot be processed because the parameter name '${name[1]}' is ambiguous.` : `A parameter cannot be found that matches parameter name '${name[1]}'.`, cmdlet);
    if (later.includes(known)) throw new PsNotSimulated(`Le paramètre -${known} de ${cmdlet} n'est pas simulé dans ce terminal d'entraînement.`);
    if (flags.includes(known)) { found.options.set(known, null); continue; }
    const value = name[2] ?? words[++i];
    if (value === undefined || /^-[A-Za-z]/.test(value)) throw new PsError(`Missing an argument for parameter '${known}'.`, cmdlet);
    found.options.set(known, value);
  }
  return found;
}

/** `'Liège'`, `$x` or a bare word. */
export const wordValue = (word: string, host: PsRecordsHost): string => (/^[$'"(@]/.test(word) ? psText(host.evaluate(word)) : word);
const names = (word: string | null | undefined, host: PsRecordsHost): string[] => (word ? psSplit(word, ',').map((n) => n.trim()).filter(Boolean).map((n) => {
  // `@{ Name = …; Expression = … }`: a column worked out.
  if (/^[@{]/.test(n)) throw new PsNotSimulated();
  return wordValue(n, host);
}) : []);

function delimiter(w: Words, host: PsRecordsHost, cmdlet: string, loose?: string): string {
  const word = w.options.get('Delimiter') ?? loose;
  if (!word) return ',';
  const by = word === '`t' || word === '"`t"' ? '\t' : wordValue(word, host);
  if (by.length !== 1) throw new PsError(`Cannot bind parameter 'Delimiter'. Cannot convert value "${by}" to type "System.Char". Error: "String must be exactly one character long."`, cmdlet);
  return by;
}

function importCsv(rest: string, host: PsRecordsHost): PsValue[] {
  const w = readWords('Import-Csv', rest, ['Path', 'LiteralPath', 'Delimiter', 'Encoding', 'Header'], ['UseCulture'], []);
  if (w.options.has('UseCulture')) throw new PsNotSimulated();
  const path = w.options.get('Path') ?? w.options.get('LiteralPath') ?? w.loose.shift();
  if (!path) throw new PsError('Cannot process command because of one or more missing mandatory parameters: Path.', 'Import-Csv');
  const by = delimiter(w, host, 'Import-Csv', w.loose.shift());
  const header = w.options.has('Header') ? names(w.options.get('Header'), host) : null;
  const paths = /^[$('"]/.test(path) && psSplit(path, ',').length === 1 ? psList(host.evaluate(path)).map(psText) : names(path, host);
  return paths.flatMap((p) => {
    if (/[*?[\]]/.test(p)) throw new PsNotSimulated();
    return readCsv(host.readFile(p, 'Import-Csv'), by, header, 'Import-Csv');
  });
}

function quotesOf(w: Words, cmdlet: string): string {
  const asked = (w.options.get('UseQuotes') ?? 'Always').replace(/['"]/g, '').toLowerCase();
  if (!['always', 'asneeded', 'never'].includes(asked)) throw new PsError(`Cannot bind parameter 'UseQuotes'. Specify one of the following enumerator names and try again: Never, Always, AsNeeded`, cmdlet);
  return asked;
}

const OBSOLETE = "WARNING: Parameter 'NoTypeInformation' is obsolete. This parameter is obsolete and has no effect. The default behavior is to not include type information. Use -IncludeTypeInformation to include type information.";
const LATER_CSV = ['IncludeTypeInformation', 'UseCulture', 'QuoteFields', 'NoClobber', 'NoHeader', 'InputObject'];

function exportCsv(rest: string, input: PsValue[], host: PsRecordsHost): PsValue[] {
  const w = readWords('Export-Csv', rest, ['Path', 'LiteralPath', 'Delimiter', 'Encoding', 'UseQuotes'], ['NoTypeInformation', 'NTI', 'Append', 'Force'], LATER_CSV);
  const path = w.options.get('Path') ?? w.options.get('LiteralPath') ?? w.loose.shift();
  if (!path) throw new PsError('You must specify either the -Path or -LiteralPath parameters, but not both.', 'Export-Csv');
  if (w.options.has('NoTypeInformation') || w.options.has('NTI')) host.warn(OBSOLETE, 'output');
  const [by, quotes] = [delimiter(w, host, 'Export-Csv', w.loose.shift()), quotesOf(w, 'Export-Csv')];
  let lines = writeCsv(input, by, quotes);
  const to = `'${wordValue(path, host).replace(/'/g, "''")}'`;
  let append = w.options.has('Append');
  // Added to a file that has its names already: the lines alone.
  if (append && lines.length) {
    const file = wordValue(path, host);
    let before = '';
    try { before = host.readFile(file, 'Export-Csv'); } catch (e) { if (!(e instanceof PsError)) throw e; append = false; }
    const known = readCsv(before.split('\n').slice(0, 1).concat('x').join('\n'), by, null, 'Export-Csv')[0]?.row.map(([n]) => n) ?? [];
    if (known.length) {
      const missing = known.find((n) => !input.every((v) => isPsRecord(v) && v.row.some(([name]) => name.toLowerCase() === n.toLowerCase())));
      if (missing) throw new PsError(`Cannot append CSV content to the following file: ${file}. The appended object does not have a property that corresponds to the following column: ${missing}. To continue with mismatched properties, add the -Force parameter, and then retry the command.`, 'Export-Csv');
      // The columns go in the order of the file.
      lines = writeCsv(input.map((v): PsRecord => ({ row: known.map((n) => [n, psProperty(v, n)]) })), by, quotes).slice(1);
    }
  }
  host.filter(`Export-Csv ${append ? '-Append ' : ''}${to}`, lines);
  return [];
}

/** What a column of files shows: a folder has no Length, and every date is the one of the listing. */
function itemCell(item: PsItem, name: string): PsValue {
  switch (name.toLowerCase()) {
    case 'length': return item.folder ? null : item.length;
    case 'lastwritetime': return '3/30/2026 10:00:00 AM';
    case 'mode': return item.folder ? (item.name === '.git' ? 'd--h-' : 'd----') : '-a---';
    default: return psProperty(item, name);
  }
}

function select(rest: string, input: PsValue[], host: PsRecordsHost): PsValue[] {
  const w = readWords('Select-Object', rest, ['Property', 'First', 'Last', 'Skip', 'SkipLast', 'Index', 'SkipIndex', 'ExpandProperty', 'ExcludeProperty'], ['Unique', 'Wait', 'CaseInsensitive'], ['InputObject']);
  const size = (name: string) => (w.options.has(name) ? Math.max(0, Math.trunc(psNumberOf(wordValue(w.options.get(name)!, host)))) : undefined);
  const [first, last, skip = 0] = [size('First'), size('Last'), size('Skip')];
  /** `-Index 0, 2`: these places, in the order of the list. */
  const places = (name: string) => (w.options.has(name) ? new Set(names(w.options.get(name), host).map((n) => psNumberOf(n))) : null);
  const [index, without] = [places('Index'), places('SkipIndex')];
  let kept = index || without ? input.filter((_, i) => (index ? index.has(i) : !without!.has(i))) : w.options.has('SkipLast') ? input.slice(skip, Math.max(skip, input.length - size('SkipLast')!)) : first !== undefined && last !== undefined ? input.slice(skip).filter((_, i, all) => i < first || i >= all.length - last) : last !== undefined ? input.slice(0, input.length - skip).slice(last ? -last : input.length) : input.slice(skip, first === undefined ? undefined : skip + first);
  const not = names(w.options.get('ExcludeProperty'), host).map((n) => n.toLowerCase());
  // Left out of nothing: out of every column.
  const asked = names(w.options.get('Property') ?? w.loose.shift() ?? (not.length && kept.every(isPsRecord) ? '*' : ''), host);
  if (w.loose.length) throw new PsError(`A positional parameter cannot be found that accepts argument '${w.loose[0]}'.`, 'Select-Object');
  const expand = w.options.get('ExpandProperty');
  if (expand) {
    if (asked.length) throw new PsNotSimulated();
    const name = wordValue(expand, host);
    kept = kept.flatMap((v) => {
      if (isPsRecord(v) && !v.row.some(([n]) => n.toLowerCase() === name.toLowerCase())) { host.warn(`Select-Object: Property "${name}" cannot be found.`, 'error'); return []; }
      return psList(psProperty(v, name));
    });
  } else if (asked.length) {
    // A text has one property: its length.
    const measured = asked.length === 1 && /^length$/i.test(asked[0]);
    if (!measured && kept.length && kept.every((v) => typeof v === 'string')) throw new PsNotSimulated(NO_COLUMNS);
    if (!kept.every((v) => hasColumns(v) || isPsItem(v) || (measured && typeof v === 'string'))) throw new PsNotSimulated();
    kept = kept.map((v): PsRecord => {
      if (isPsItem(v) && asked.includes('*')) throw new PsNotSimulated();
      const all = isPsRecord(v) ? v.row.map(([n]) => n) : ['Name', 'Count'];
      const wanted = asked.flatMap((n) => { if (n === '*' && isPsRecord(v)) return all; if (/[*?[]/.test(n)) throw new PsNotSimulated(); return [properName(v, n)]; });
      return { row: [...new Set(wanted)].filter((n) => !not.includes(n.toLowerCase())).map((n) => [n, isPsItem(v) ? itemCell(v, n) : psProperty(v, n)]), ...(isPsRecord(v) && v.rank ? { rank: v.rank } : {}) };
    });
  } else if (not.length) throw new PsNotSimulated();
  if (!w.options.has('Unique')) return kept;
  const seen = new Set<string>();
  const same = w.options.has('CaseInsensitive') ? (text: string) => text.toLowerCase() : (text: string) => text;
  return kept.filter((v) => { const key = same(psText(v)); return !seen.has(key) && Boolean(seen.add(key)); });
}

/** What a word of `Sort-Object` or `Group-Object` reads in each record: a column, or a block. */
function reader(word: string, host: PsRecordsHost, cmdlet: string): (v: PsValue) => PsValue {
  const block = /^\{([\s\S]*)\}$/.exec(word.trim());
  // `{ [int]$_ }` on a word: PowerShell says so, and goes on without a value.
  if (block) return (v) => host.withItem(v, () => { try { return host.evaluate(block[1].trim()); } catch (e) { if (!(e instanceof PsError)) throw e; host.warn(`${cmdlet}: ${e.message}`, 'error'); return null; } });
  if (/^@/.test(word)) throw new PsNotSimulated();
  const name = wordValue(word, host);
  return (v) => psProperty(v, name);
}

const compare = (a: PsValue, b: PsValue, exact = false, culture = 'en'): number => {
  if (a === null || b === null) return a === b ? 0 : a === null ? -1 : 1;
  return typeof a === 'number' && typeof b === 'number' ? a - b : psText(a).localeCompare(psText(b), culture, { sensitivity: exact ? 'variant' : 'accent' });
};
const columns = (w: Words): string[] => psSplit(w.options.get('Property') ?? w.loose.shift() ?? '', ',').map((n) => n.trim()).filter(Boolean);

const cultureOf = (name: string, cmdlet: string): string => {
  try { return new Intl.Locale(name).toString(); } catch { throw new PsError(`Culture is not supported. (Parameter 'name')`, cmdlet); }
};
function sort(rest: string, input: PsValue[], host: PsRecordsHost): PsValue[] {
  const w = readWords('Sort-Object', rest, ['Property', 'Top', 'Bottom', 'Culture'], ['Descending', 'Unique', 'Stable', 'CaseSensitive'], ['InputObject']);
  const exact = w.options.has('CaseSensitive');
  const culture = w.options.has('Culture') ? cultureOf(wordValue(w.options.get('Culture')!, host), 'Sort-Object') : 'en';
  const by = columns(w).map((n) => {
    const read = reader(n, host, 'Sort-Object');
    // A folder has no Length: whatever the direction, it comes after the files.
    return (v: PsValue): PsValue | undefined => (isPsItem(v) && v.folder && /^length$/i.test(n) ? undefined : isPsRecord(v) ? Object.entries(v.rank ?? {}).find(([name]) => name.toLowerCase() === n.toLowerCase())?.[1] ?? read(v) : read(v));
  });
  // Nothing named: a text or a number by itself, a file by its name.
  if (!by.length && input.every((v) => isPsItem(v) || typeof v === 'string' || typeof v === 'number')) by.push((v) => (isPsItem(v) ? v.name : v));
  if (!by.length && input.length > 1) throw new PsNotSimulated();
  const down = w.options.has('Descending') ? -1 : 1;
  const rows = input.map((v) => ({ v, keys: by.map((key) => key(v)) }));
  const order = (a: (PsValue | undefined)[], b: (PsValue | undefined)[]) => a.reduce<number>((found, k, i) => found || (k === undefined || b[i] === undefined ? Number(k === undefined) - Number(b[i] === undefined) : down * compare(k, b[i]!, exact, culture)), 0);
  rows.sort((a, b) => order(a.keys, b.keys));
  const kept = w.options.has('Unique') ? rows.filter((r, i) => i === 0 || order(rows[i - 1].keys, r.keys) !== 0) : rows;
  const size = (name: string) => (w.options.has(name) ? psNumberOf(wordValue(w.options.get(name)!, host)) : null);
  const [top, bottom] = [size('Top'), size('Bottom')];
  return (top !== null ? kept.slice(0, top) : bottom !== null ? kept.slice(-bottom || kept.length) : kept).map((r) => r.v);
}

function group(rest: string, input: PsValue[], host: PsRecordsHost): PsValue[] {
  const w = readWords('Group-Object', rest, ['Property', 'Culture'], ['NoElement', 'CaseSensitive', 'AsString'], ['AsHashTable', 'AHT', 'InputObject']);
  if (w.options.has('AsString')) throw new PsError('The command cannot be run because the AsString parameter requires that you specify the AsHashtable parameter.', 'Group-Object');
  const exact = w.options.has('CaseSensitive');
  const by = columns(w).map((n) => reader(n, host, 'Group-Object'));
  // Lines of text are grouped by what they say.
  if (!by.length && input.every((v) => typeof v === 'string')) by.push((v) => v);
  if (!by.length) throw new PsNotSimulated();
  const found = new Map<string, { group: PsGroup; keys: PsValue[] }>();
  for (const v of input) {
    const keys = by.map((key) => key(v));
    const id = keys.map((k) => (exact ? psText(k) : psText(k).toLowerCase())).join('\0');
    const known = found.get(id);
    if (known) known.group.members.push(v);
    else found.set(id, { keys, group: { groupName: keys.map(psText).join(', '), members: [v], bare: w.options.has('NoElement') } });
  }
  return [...found.values()].sort((a, b) => a.keys.reduce<number>((o, k, i) => o || compare(k, b.keys[i], exact), 0)).map((g) => g.group);
}

function format(as: 'table' | 'list', rest: string, input: PsValue[], host: PsRecordsHost): PsValue[] {
  const w = readWords(as === 'table' ? 'Format-Table' : 'Format-List', rest, ['Property'], as === 'table' ? ['AutoSize', 'Wrap'] : [], ['GroupBy', 'View', 'HideTableHeaders', 'RepeatHeader', 'ShowError', 'DisplayError', 'Force', 'Expand', 'InputObject']);
  if (!input.every(hasColumns)) throw new PsNotSimulated();
  const asked = names(w.options.get('Property') ?? w.loose.shift(), host).filter((n) => n !== '*');
  // The whole list of a service names other services this terminal does not follow.
  if (as === 'list' && !asked.length && input.some((v) => isPsRecord(v) && v.look && v.rank)) throw new PsNotSimulated('Ici, donnez les propriétés à lire : Get-Service Spooler | Format-List Name,Status,StartType');
  if (as === 'table' && !asked.length && input.length && isPsGroup(input[0])) return [{ shown: showColumns(input), one: false }];
  return input.length ? [{ shown: showColumns(input, { names: asked, as }), one: false }] : [];
}

/** Commands that read a CSV text by themselves. */
export const READS_CSV = /^(?:import-csv|ipcsv|convertfrom-csv)(?=\s|$)/i;

export function importRecords(text: string, host: PsRecordsHost): PsValue[] {
  // `ConvertFrom-Csv $texte`: read here at the end of a pipeline only.
  if (/^convertfrom/i.test(text)) throw new PsNotSimulated();
  return importCsv(text.replace(/^\S+\s*/, ''), host);
}

/** One stage of a pipeline over records or groups; null when it is not one of these. */
export function recordStage(text: string, input: PsValue[], host: PsRecordsHost): PsValue[] | null {
  const [, name, rest] = /^([\w-]+)\s*([\s\S]*)$/.exec(text) ?? [];
  if (!name) return null;
  const cmdlet = psCmdlet(name);
  if (cmdlet === 'convertfrom-csv') {
    const w = readWords('ConvertFrom-Csv', rest, ['Delimiter', 'Header'], [], ['UseCulture', 'InputObject']);
    return readCsv(input.map(psText).join('\n'), delimiter(w, host, 'ConvertFrom-Csv', w.loose.shift()), w.options.has('Header') ? names(w.options.get('Header'), host) : null, 'ConvertFrom-Csv');
  }
  // Lines of text are picked the same way: `ConvertTo-Csv | Select-Object -Skip 1`.
  if (cmdlet === 'select-object' && input.every((v) => typeof v === 'string' || isPsItem(v))) return select(rest, input, host);
  if (cmdlet === 'group-object' && input.every((v) => typeof v === 'string' || isPsItem(v))) return group(rest, input, host);
  if (cmdlet === 'sort-object' && !input.some(hasColumns)) return sort(rest, input, host);
  if (!input.every(hasColumns)) {
    // `Get-ChildItem | Export-Csv f`: files have more columns than this terminal knows.
    if (/-csv$/.test(cmdlet)) throw new PsNotSimulated();
    return null;
  }
  switch (cmdlet) {
    case 'export-csv': return exportCsv(rest, input, host);
    case 'convertto-csv': {
      const w = readWords('ConvertTo-Csv', rest, ['Delimiter', 'UseQuotes'], ['NoTypeInformation', 'NTI'], LATER_CSV);
      return writeCsv(input, delimiter(w, host, 'ConvertTo-Csv', w.loose.shift()), quotesOf(w, 'ConvertTo-Csv'));
    }
    case 'select-object': return select(rest, input, host);
    case 'sort-object': return sort(rest, input, host);
    case 'group-object': return group(rest, input, host);
    case 'format-table': return format('table', rest, input, host);
    case 'format-list': return format('list', rest, input, host);
    // A file or a text made from what the screen would show.
    case 'out-file': return host.filter(text, input.length ? showColumns(input) : []);
    case 'tee-object': host.filter(text, input.length ? showColumns(input) : []); return input;
    // `| findstr node`, `| more`: a program reads what the screen would show.
    case 'findstr': case 'more': case 'out-string': return host.filter(text, input.length ? showColumns(input) : []);
    case 'out-host': return /\s-p[aging]*(?:\s|$)/i.test(text) ? host.filter(text, input.length ? showColumns(input) : []) : input;
    case 'out-default': return input;
    default: return null;
  }
}
