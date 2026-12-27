import type { PsHost } from './psEvaluate';
import { knowsEachBlock } from './psExpression';
import { knowsWhereBlock } from './psFilters';
import { psClosing } from './psSyntax';
import { NO_COLUMNS, READS_CSV, importRecords, recordStage, type PsRecordsHost } from './psRecords';
import { matchesOf, readsObjects, ACCOUNT_STAGE, SERVICE_STAGE } from './psObjects';
import { hasColumns } from './psTable';
import { affordsList, PsError, PsNotSimulated, isPsItem, isPsOpaque, isPsRecord, psNumberOf, psProperty, psText, psTruth, psUnlist, type PsItem, type PsValue } from './psValue';

export interface PsPipelineHost extends PsHost, PsRecordsHost {
  /** The files `Get-ChildItem` lists, or their names with `-Name`. */
  items: (text: string) => PsValue[];
  /** The path of a file seen from the current folder: `copies\\adam.txt`. */
  near: (item: PsItem) => string;
  /** Counts one turn; true when everything must stop. */
  turn: () => boolean;
  leaving: () => boolean;
}

/** `Get-ChildItem env:` lists variables, not files: the engine's own affair. */
export const LISTING = /^(?:get-childitem|gci|ls|dir|get-item|gi)(?=\s|$)(?!\s+(?:-path\s+)?env:)/i;
const TEXTS = /^(?:[$"'(@\d]|(?:get-content|gc|cat|type|select-string|sls|write-output|echo)(?=\s))/i;
/** `Select-Object FullName`, `Sort-Object Length`: a property of files. */
const ITEM_PROPERTY = /^(?:select-object|select)\s+(?:-(?:first|last|skip)\s+\d+\s+)*(?:-(?:prop\w*|exp\w*)\s+)?[a-z]\w*|^(?:sort-object|sort)\s+(?:-prop\w*\s+)?(?:length|extension|fullname|basename)\b/i;
const SEARCHES = /^(?:select-string|sls)\s/i;
const CSV_STAGE = /^(?:convertfrom-csv|convertto-csv|export-csv|epcsv)(?=\s|$)/i;
const BLOCK_STAGE = /^(foreach-object|foreach|%|where-object|where|\?)\s*(?:-process\s*|-filterscript\s*)?(?=\{)/i;
const FILE_STAGE = /^(rename-item|rni|ren|move-item|mi|mv|move|copy-item|cpi|cp|copy|remove-item|ri|rm|del|erase|get-content|gc|cat|type)(?=\s|$)([\s\S]*)$/i;

/** `Where-Object { $_.prix > 10 }`: `>` writes a file named 10, and `=` stores; neither compares. */
const NOT_A_TEST = /\$_(?:\.\w+)?\s*(?:[<>]=?|={1,3}|!=)(?![<>=])/;
const COMPARING = 'PowerShell compare avec `-gt` (plus grand), `-lt` (plus petit) et `-eq` (égal). `>` écrit dans un fichier, et `=` range une valeur.';
const FROM_PIPE = '`Import-Csv` attend le nom d\'un fichier. Pour du texte qui arrive par `|`, prenez `ConvertFrom-Csv`.';
/** Reads the file it is about to empty: `Import-Csv f | … | Export-Csv f`, `Get-Content f | … > f`. */
function losesItsFile(stages: string[]): boolean {
  const from = /^(?:get-content|gc|cat|type|import-csv|ipcsv)\s+(?:-path\s+)?(['"]?)([^\s'"]+)\1/i.exec(stages[0]);
  const to = /^(?:out-file|export-csv|epcsv)\s+(?!.*-append)(?:-path\s+)?(['"]?)([^\s'"]+)\1/i.exec(stages[stages.length - 1]);
  const bare = (name: string) => name.replace(/^\.[\\/]/, '').toLowerCase();
  return Boolean(from && to && bare(from[2]) === bare(to[2]));
}

/** `Get-ChildItem … | Out-File liste.txt`: the new file is there before the listing, which finds it too. */
export function writtenBy(last: string): string | null {
  const to = /^(?:out-file|set-content)\s+(?:-append\s+)?(?:-path\s+|-filepath\s+)?(?:'([^']+)'|"([^"$]+)"|([^\s'"$(-][^\s'"$(]*))$/i.exec(last);
  return to ? to[1] ?? to[2] ?? to[3] : null;
}

function opensFirst(name: string | null, host: PsPipelineHost): void {
  if (name === null) return;
  try { host.readFile(name, 'Out-File'); } catch (e) {
    if (!(e instanceof PsError)) throw e;
    if (e.message.startsWith('Could not find file')) host.filter(`Out-File '${name.replace(/'/g, "''")}'`, []);
  }
}

/** `{ … }` alone after the name of the stage; null when something else follows. */
function blockOf(rest: string): string | null {
  const text = rest.trim();
  return psClosing(text, 0) === text.length - 1 ? text.slice(1, -1).trim() : null;
}

/** `-NewName { … }`: its block, worked out for each file. */
function forItem(rest: string, item: PsItem, host: PsPipelineHost): string {
  const at = rest.indexOf('{');
  const end = at < 0 ? -1 : psClosing(rest, at);
  const words = end < 0 ? rest : `${rest.slice(0, at)}'${psText(psUnlist(host.command(rest.slice(at + 1, end)))).replace(/'/g, "''")}'${rest.slice(end + 1)}`;
  return `'${item.path.replace(/'/g, "''")}' ${words.trim()}`;
}

/** `Name -Descending`, `First 3`: what follows the name of a stage, as words. */
const words = (rest: string): string[] => rest.trim().split(/\s+/).filter(Boolean);

function sorted(values: PsValue[], rest: string): PsValue[] | null {
  const given = words(rest);
  const down = given.some((w) => /^-des\w*$/i.test(w));
  const names = given.filter((w) => !/^-(?:des\w*|property|unique)$/i.test(w));
  if (names.length > 1 || names.some((n) => !/^\w+$/.test(n))) return null;
  const key = (v: PsValue): PsValue => (names[0] ? psProperty(v, names[0]) : isPsItem(v) ? v.name : v);
  const rows = values.map((v) => ({ v, k: key(v) }));
  const compare = (a: PsValue, b: PsValue) => (typeof a === 'number' && typeof b === 'number' ? a - b : psText(a).localeCompare(psText(b), 'en', { sensitivity: 'accent' }));
  rows.sort((a, b) => (down ? compare(b.k, a.k) : compare(a.k, b.k)));
  const once = given.some((w) => /^-unique$/i.test(w));
  return rows.filter((r, i) => !once || i === 0 || compare(rows[i - 1].k, r.k) !== 0).map((r) => r.v);
}

/** `Measure-Object -Line`: a table of its own. */
export const COUNTS_LINES = /^measure(?:-object)?\s+-l(?:i(?:ne?)?)?$/i;
export const MEASURE = /^measure(?:-object)?(?:\s+(?:-property\s+)?([A-Za-z]\w*))?((?:\s+-(?:sum|average|maximum|minimum))*)$/i;

function measure(given: PsValue[], property: string | undefined, asked: string, host: PsPipelineHost): PsValue {
  // A folder has no Length: it is neither counted nor added.
  const input = property?.toLowerCase() === 'length' ? given.filter((v) => !isPsItem(v) || !v.folder) : given;
  const wants = (name: string) => new RegExp(`-${name}\\b`, 'i').test(asked);
  const values = asked ? input.flatMap((v) => {
    const cell = property ? psProperty(v, property) : v;
    try { return [psNumberOf(cell, 'System.Double')]; } catch (e) {
      if (!(e instanceof PsError)) throw e;
      host.warn(`Measure-Object: Input object "${psText(cell)}" is not numeric.`, 'error');
      return [];
    }
  }) : [];
  const sum = values.length ? values.reduce((a, b) => a + b, 0) : null;
  return {
    property: property ?? null, count: input.length, sum: wants('sum') ? sum : null, average: sum === null || !wants('average') ? null : sum / values.length,
    maximum: values.length && wants('maximum') ? values.reduce((a, b) => Math.max(a, b)) : null, minimum: values.length && wants('minimum') ? values.reduce((a, b) => Math.min(a, b)) : null,
  };
}

/** Runs one stage on the values that come in; null when it is not one of those known here. */
function stage(text: string, input: PsValue[], host: PsPipelineHost): PsValue[] | null {
  const block = BLOCK_STAGE.exec(text);
  if (block) {
    const inner = blockOf(text.slice(block[0].length));
    if (inner === null) throw new PsNotSimulated();
    const filters = /^(?:w|\?)/i.test(block[1]);
    if (filters && NOT_A_TEST.test(inner.replace(/'[^']*'|"[^"]*"/g, "''"))) throw new PsNotSimulated(COMPARING);
    const out: PsValue[] = [];
    for (const value of input) {
      if (host.turn()) break;
      host.withItem(value, () => {
        if (!filters) out.push(...host.command(inner));
        else if (psTruth(host.evaluate(inner))) out.push(value);
      });
      if (host.leaving()) break;
    }
    return out;
  }
  const member = /^(?:foreach-object|foreach|%)\s+(?:-membername\s+)?([A-Za-z]\w*)$/i.exec(text);
  if (member) return input.map((v) => psProperty(v, member[1]));
  // `Where-Object ville`: the lines that have something there.
  const filled = /^(?:where-object|where|\?)\s+(\w+)$/i.exec(text);
  if (filled) return input.filter((v) => psTruth(psProperty(v, filled[1])));
  // `Where-Object Length -gt 100`: the short form.
  const short = /^(?:where-object|where|\?)\s+(\w+)\s+(-\w+\s+[\s\S]+)$/i.exec(text);
  if (short) {
    const value = /^(-\w+)\s+([^\s'"$(\d][^\s]*)$/.exec(short[2]);
    const test = `$_.${short[1]} ${value ? `${value[1]} '${value[2]}'` : short[2]}`;
    return input.filter((v) => host.withItem(v, () => psTruth(host.evaluate(test))));
  }
  if (/^(?:where-object|where|\?)\s+\w+\s*(?:[<>]=?|={1,3}|!=)/i.test(text)) throw new PsNotSimulated(COMPARING);
  if (/^(?:import-csv|ipcsv)(?=\s|$)/i.test(text)) throw new PsNotSimulated(FROM_PIPE);
  // Nothing came in: nothing to sort, to group or to show.
  if (!input.length && /^(?:select|sort|group|format)-object?(?=\s)|^(?:select|sort|group|ft|fl|format-table|format-list)(?=\s|$)/i.test(text)) return [];
  const file = FILE_STAGE.exec(text);
  if (file && input.every(isPsItem)) {
    return input.flatMap((item) => host.withItem(item, () => host.command(`${file[1]} ${forItem(file[2], item, host)}`)));
  }
  // `Get-Item projet | Compress-Archive -DestinationPath projet.zip`: all of them in one archive.
  if (/^compress-archive\s/i.test(text) && input.length && input.every(isPsItem)) {
    return host.command(`Compress-Archive -Path ${input.map((v) => `'${v.path.replace(/'/g, "''")}'`).join(',')} ${text.replace(/^\S+\s+/, '')}`);
  }
  // `Get-Process node | Stop-Process`: each one by its number.
  if (/^(?:stop-process|spps|kill)(?=\s|$)/i.test(text) && input.every((v) => isPsRecord(v) && psProperty(v, 'Id') !== null)) {
    return input.flatMap((v) => host.command(`${text} -Id ${psText(psProperty(v, 'Id'))}`));
  }
  // `Get-Service Spooler | Start-Service`: each one by its name.
  if (SERVICE_STAGE.test(text) && input.every((v) => isPsRecord(v) && psProperty(v, 'StartType') !== null)) {
    return input.flatMap((v) => host.command(`${text} -Name ${psText(psProperty(v, 'Name'))}`));
  }
  if (ACCOUNT_STAGE.test(text) && input.every((v) => isPsRecord(v) && psProperty(v, 'SID') !== null)) {
    return input.flatMap((v) => host.command(`${text} -Name '${psText(psProperty(v, 'Name')).replace(/'/g, "''")}'`));
  }
  // Files, not texts: Select-String reads what they hold.
  if (SEARCHES.test(text) && input.length && input.every(isPsItem)) {
    const files = input.filter((v) => !v.folder).map((v) => `'${host.near(v).replace(/'/g, "''")}'`);
    return files.length ? host.command(`${text} -Path ${files.join(',')}`) : [];
  }
  if (SEARCHES.test(text) && /\s-q\w*(?=\s|$)/i.test(text)) return host.filter(text, input.map(psText)).map((l) => l === 'True');
  if (SEARCHES.test(text)) return matchesOf(host.filter(text, input.map(psText)));
  if (input.some(hasColumns) || CSV_STAGE.test(text) || (/^(?:select-object|select|group-object|group)(?=\s|$)/i.test(text) && input.every((v) => typeof v === 'string' || isPsItem(v)))) {
    const done = recordStage(text, input, host);
    if (done) return done;
  }
  const select = /^(?:select-object|select)\s+-(first|last|expandproperty)\s+(\w+)$/i.exec(text);
  if (select) {
    const n = Number(select[2]);
    if (/^e/i.test(select[1])) return input.map((v) => psProperty(v, select[2]));
    return /^f/i.test(select[1]) ? input.slice(0, n) : n ? input.slice(-n) : [];
  }
  if (/^(?:select-object|select)\s+-unique$/i.test(text) && !input.some(isPsItem)) return input.filter((v, i) => input.findIndex((o) => psText(o) === psText(v)) === i);
  const sort = /^(?:sort-object|sort)(?=\s|$)([\s\S]*)$/i.exec(text);
  if (sort) return sorted(input, sort[1]);
  if (/^out-null$/i.test(text)) return [];
  const wrong = /^measure(?:-object)?\s/i.test(text) && [...text.matchAll(/\s-([a-z]+)/gi)].map((m) => m[1]).find((n) => !['property', 'sum', 'average', 'maximum', 'minimum', 'line', 'word', 'character', 'allstats', 'standarddeviation', 'ignorewhitespace', 'inputobject'].some((k) => k.startsWith(n.toLowerCase())));
  if (wrong) throw new PsError(`A parameter cannot be found that matches parameter name '${wrong}'.`, 'Measure-Object');
  if (COUNTS_LINES.test(text)) return [{ row: [['Lines', input.flatMap((v) => psText(v).split('\n')).filter((l) => l.trim()).length], ['Words', null], ['Characters', null], ['Property', null]] }];
  const measured = MEASURE.exec(text);
  if (measured) {
    if (measured[1] && input.length && input.every((v) => typeof v === 'string')) throw new PsNotSimulated(NO_COLUMNS);
    if (measured[1] && input.length && /-m/i.test(measured[2]) && input.some((v) => typeof psProperty(v, measured[1]) === 'string' && !/^\s*[-+]?[\d.,]+\s*$/.test(psText(psProperty(v, measured[1]))))) throw new PsNotSimulated();
    // A column nobody has: PowerShell answers nothing at all.
    if (measured[1] && input.every((v) => hasColumns(v) && psProperty(v, measured[1]) === null)) return [];
    return [measure(input, measured[1], measured[2], host)];
  }
  // `Set-Content f`, `Out-File f`, `Select-String x`: texts are all they need.
  return /^(?:set-content|sc|add-content|ac|out-file|get-unique|gu|tee-object|tee)(?=\s)/i.test(text) ? host.filter(text, input.map(psText)) : null;
}

/** Whether a pipeline hands on values the text pipeline of the engine cannot carry: files, or a rich block. */
export function needsPsPipeline(stages: string[]): boolean {
  const [first, ...rest] = stages;
  if (!rest.length) return false;
  if (READS_CSV.test(first) || rest.some((s) => CSV_STAGE.test(s))) return true;
  if (rest.slice(0, -1).some((s) => MEASURE.test(s) || COUNTS_LINES.test(s))) return true;
  if (/^(?:get-content|gc|cat|type)\s/i.test(first) && rest.some((s) => MEASURE.exec(s)?.[1] || /^(?:select-object|select)\s+(?:-property\s+)?[a-z]\w*/i.test(s) || /^(?:import-csv|ipcsv)(?=\s|$)/i.test(s))) return true;
  if (rest.some((s) => /^(?:select-object|select)\s+-in?d?e?x?\s/i.test(s)) && /^(?:get-content|gc|cat|type)\s/i.test(first)) return true;
  if (LISTING.test(first) && rest.some((s) => SEARCHES.test(s))) return true;
  if (LISTING.test(first)) return rest.some((s) => ITEM_PROPERTY.test(s) || /\{/.test(s) || /^(?:where-object|where|\?|foreach-object|foreach|%)\s/i.test(s)) || FILE_STAGE.test(rest[0]) || /^compress-archive\s/i.test(rest[rest.length - 1]);
  if (readsObjects(first, rest)) return true;
  if (!TEXTS.test(first)) return false;
  if (/^[(]?-?\d+\s*\.\./.test(first)) return true;
  return rest.some((s) => { const block = BLOCK_STAGE.exec(s); return block && !(/^(?:w|\?)/i.test(block[1]) ? knowsWhereBlock(s) : knowsEachBlock(s)); });
}

/** `Get-ChildItem *.txt | ForEach-Object { … } | …`; null: the engine's own pipeline does it. */
export function runPsPipeline(stages: string[], host: PsPipelineHost, forced: boolean): PsValue[] | null {
  if (!needsPsPipeline(stages) && !forced) return null;
  const [first, ...rest] = stages;
  if (losesItsFile(stages)) host.filter(`Out-File ${/^\S+\s+(?:-path\s+)?(\S+)/i.exec(stages[stages.length - 1])![1]}`, []);
  if (LISTING.test(first)) opensFirst(writtenBy(stages[stages.length - 1]), host);
  let values: PsValue[] = LISTING.test(first) ? host.items(first) : READS_CSV.test(first) ? importRecords(first, host) : host.command(first);
  if (values.some((v) => isPsOpaque(v) && !v.one)) throw new PsNotSimulated();
  for (const text of rest) {
    const next = stage(text, values, host);
    if (!next) throw new PsNotSimulated();
    values = affordsList(next);
  }
  return values;
}
