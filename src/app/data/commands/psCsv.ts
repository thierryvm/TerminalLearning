import { isPsRecord, PsError, PsNotSimulated, psText, type PsRecord, type PsValue } from './psValue';

/** `Import-Csv`, `Export-Csv` and their twins on text, as PowerShell 7.7 runs them (23 December 2026). */

const MAX_COLUMNS = 200;

/** The lines of a CSV text as lists of values: quotes may hold a delimiter, a doubled quote or a line end. */
function cells(text: string, by: string): (string | null)[][] {
  const rows: (string | null)[][] = [];
  let row: (string | null)[] = [];
  let i = 0;
  while (i <= text.length) {
    let value = '';
    // `Pain, 2.50`: the space after the comma is not part of the value.
    while (text[i] !== by && (text[i] === ' ' || text[i] === '\t')) i++;
    if (text[i] === '"') {
      for (i++; i < text.length; i++) {
        if (text[i] !== '"') { value += text[i]; continue; }
        if (text[i + 1] !== '"') break;
        value += '"';
        i++;
      }
      i++;
    }
    while (i < text.length && text[i] !== by && text[i] !== '\n') value += text[i++];
    row.push(value);
    if (row.length > MAX_COLUMNS) throw new PsNotSimulated();
    if (text[i] === by) { i++; continue; }
    // An empty line is no row.
    if (row.length > 1 || row[0] !== '') rows.push(row);
    row = [];
    i++;
  }
  return rows;
}

/** One record per line; the first line gives the names, unless `-Header` does. */
export function readCsv(text: string, by: string, header: string[] | null, cmdlet: string): PsRecord[] {
  const rows = cells(text.replace(/\r\n/g, '\n'), by);
  const names = header ?? (rows.shift() ?? []).map((n, i) => n || `H${i + 1}`);
  const seen = new Set<string>();
  for (const name of names) {
    if (seen.has(name.toLowerCase())) throw new PsError(`The member "${name}" is already present.`, cmdlet);
    seen.add(name.toLowerCase());
  }
  return rows.map((row) => ({ row: names.map((name, i) => [name, row[i] ?? null]) }));
}

/** `quotes`: `Always`, `AsNeeded` or `Never`. */
export function writeCsv(records: PsValue[], by: string, quotes: string): string[] {
  if (!records.length) return [];
  if (!records.every(isPsRecord)) throw new PsNotSimulated();
  const names = (records[0] as PsRecord).row.map(([name]) => name);
  const cell = (v: PsValue): string => {
    if (v === null) return '';
    const text = psText(v);
    if (quotes === 'never' || (quotes === 'asneeded' && !text.includes(by) && !/["\n]/.test(text))) return text;
    return `"${text.replace(/"/g, '""')}"`;
  };
  const line = (values: PsValue[]) => values.map(cell).join(by);
  return [line(names), ...(records as PsRecord[]).map((r) => line(names.map((n) => r.row.find(([name]) => name === n)?.[1] ?? null)))];
}
