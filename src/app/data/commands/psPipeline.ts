import type { PsHost } from './psEvaluate';
import { knowsEachBlock } from './psExpression';
import { knowsWhereBlock } from './psFilters';
import { psClosing } from './psSyntax';
import { READS_CSV, importRecords, recordStage, type PsRecordsHost } from './psRecords';
import { hasColumns } from './psTable';
import { PsError, PsNotSimulated, isPsItem, isPsOpaque, psNumberOf, psProperty, psText, psTruth, psUnlist, type PsItem, type PsValue } from './psValue';

export interface PsPipelineHost extends PsHost, PsRecordsHost {
  /** The files `Get-ChildItem` lists, or their names with `-Name`. */
  items: (text: string) => PsValue[];
  /** Counts one turn; true when everything must stop. */
  turn: () => boolean;
  leaving: () => boolean;
}

const LISTING = /^(?:get-childitem|gci|ls|dir|get-item|gi)(?=\s|$)/i;
const TEXTS = /^(?:[$"'(@\d]|(?:get-content|gc|cat|type|select-string|sls|write-output|echo)(?=\s))/i;
const CSV_STAGE = /^(?:convertfrom-csv|convertto-csv|export-csv|epcsv)(?=\s|$)/i;
const BLOCK_STAGE = /^(foreach-object|foreach|%|where-object|where|\?)\s*(?:-process\s*|-filterscript\s*)?(?=\{)/i;
const FILE_STAGE = /^(rename-item|rni|ren|move-item|mi|mv|move|copy-item|cpi|cp|copy|remove-item|ri|rm|del|erase|get-content|gc|cat|type)(?=\s|$)([\s\S]*)$/i;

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

export const MEASURE = /^measure(?:-object)?(?:\s+(?:-property\s+)?([A-Za-z]\w*))?((?:\s+-(?:sum|average|maximum|minimum))*)$/i;

function measure(input: PsValue[], property: string | undefined, asked: string, host: PsPipelineHost): PsValue {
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
  const file = FILE_STAGE.exec(text);
  if (file && input.every(isPsItem)) {
    return input.flatMap((item) => host.withItem(item, () => host.command(`${file[1]} ${forItem(file[2], item, host)}`)));
  }
  if (input.some(hasColumns) || CSV_STAGE.test(text) || (/^(?:select-object|select)\s/i.test(text) && input.every((v) => typeof v === 'string'))) {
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
  const measured = MEASURE.exec(text);
  if (measured) {
    // A column nobody has: PowerShell answers nothing at all.
    if (measured[1] && input.every((v) => hasColumns(v) && psProperty(v, measured[1]) === null)) return [];
    return [measure(input, measured[1], measured[2], host)];
  }
  // `Set-Content f`, `Out-File f`, `Select-String x`: texts are all they need.
  return /^(?:set-content|sc|add-content|ac|out-file|select-string|sls|get-unique|gu|tee-object|tee)(?=\s)/i.test(text) ? host.filter(text, input.map(psText)) : null;
}

/** Whether a pipeline hands on values the text pipeline of the engine cannot carry: files, or a rich block. */
export function needsPsPipeline(stages: string[]): boolean {
  const [first, ...rest] = stages;
  if (!rest.length) return false;
  if (READS_CSV.test(first) || rest.some((s) => CSV_STAGE.test(s))) return true;
  if (rest.slice(0, -1).some((s) => MEASURE.test(s))) return true;
  if (rest.some((s) => /^(?:select-object|select)\s+-in?d?e?x?\s/i.test(s)) && /^(?:get-content|gc|cat|type)\s/i.test(first)) return true;
  if (LISTING.test(first)) return rest.some((s) => /\{/.test(s) || /^(?:where-object|where|\?|foreach-object|foreach|%)\s/i.test(s)) || FILE_STAGE.test(rest[0]);
  // Tables (`Get-Process`) are texts here: their columns are not values.
  if (!TEXTS.test(first)) return false;
  if (/^[(]?-?\d+\s*\.\./.test(first)) return true;
  return rest.some((s) => { const block = BLOCK_STAGE.exec(s); return block && !(/^(?:w|\?)/i.test(block[1]) ? knowsWhereBlock(s) : knowsEachBlock(s)); });
}

/** `Get-ChildItem *.txt | ForEach-Object { … } | …`; null: the engine's own pipeline does it. */
export function runPsPipeline(stages: string[], host: PsPipelineHost, forced: boolean): PsValue[] | null {
  if (!needsPsPipeline(stages) && !forced) return null;
  const [first, ...rest] = stages;
  let values: PsValue[] = LISTING.test(first) ? host.items(first) : READS_CSV.test(first) ? importRecords(first, host) : host.command(first);
  if (values.some((v) => isPsOpaque(v) && !v.one)) throw new PsNotSimulated();
  for (const text of rest) {
    const next = stage(text, values, host);
    if (!next) throw new PsNotSimulated();
    values = next;
  }
  return values;
}
