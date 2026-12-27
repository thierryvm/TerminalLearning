import { isPsGroup, isPsItem, isPsRecord, PsNotSimulated, psProperty, psText, type PsGroup, type PsRecord, type PsValue } from './psValue';

/** How PowerShell shows records and groups, checked against PowerShell 7.7 on a screen of 120 columns. */

/** The last column of the screen stays empty. */
const WIDTH = 119;
const cut = (text: string, width: number): string => ([...text].length > width ? `${[...text].slice(0, width - 1).join('')}…` : text);

function table(names: string[], rows: PsValue[][], rank: Record<string, number> = {}): string[] {
  // A table keeps three decimals, whatever the number: 2.5 is shown 2.500.
  const texts = rows.map((row) => row.map((v) => (typeof v === 'number' && !Number.isInteger(v) ? v.toFixed(3) : psText(v))));
  // Numbers stand on the right; PowerShell looks at the first row alone.
  const right = names.map((name, c) => typeof rows[0]?.[c] === 'number' || rank[name] !== undefined);
  const widths = names.map((name, c) => texts.reduce((most, row) => Math.max(most, [...row[c]].length), [...name].length));
  const used = widths.slice(0, -1).reduce((a, b) => a + b + 1, 0);
  // Too wide: PowerShell drops or squeezes columns by rules this terminal does not follow; one long last column is cut.
  if (used >= WIDTH - 10) throw new PsNotSimulated();
  widths[widths.length - 1] = Math.min(widths[widths.length - 1], WIDTH - used);
  const line = (row: string[]) => row.map((text, c) => {
    const shown = cut(text, widths[c]);
    const gap = ' '.repeat(widths[c] - [...shown].length);
    return right[c] ? gap + shown : c === row.length - 1 ? shown : shown + gap;
  }).join(' ');
  return ['', line(names), line(names.map((n) => '-'.repeat([...n].length))), ...texts.map(line), ''];
}

function list(names: string[], rows: PsValue[][]): string[] {
  const width = Math.max(...names.map((n) => [...n].length));
  return ['', ...rows.flatMap((row) => [...names.map((n, c) => `${n.padEnd(width)} : ${psText(row[c])}`), ''])];
}

/** The rows of `Group-Object`. */
function groupTable(groups: PsGroup[]): string[] {
  const start = (g: PsGroup) => String(g.members.length).padStart(5);
  if (groups[0].bare) return ['', 'Count Name', '----- ----', ...groups.map((g) => `${start(g)} ${g.groupName}`), ''];
  return ['', 'Count Name                      Group', '----- ----                      -----',
    ...groups.map((g) => cut(`${start(g)} ${cut(g.groupName, 25).padEnd(25)} {${g.members.slice(0, 4).map(psText).join(', ')}${g.members.length > 4 ? '…' : ''}}`, WIDTH)), ''];
}

/** Whether a value has a table of its own here. */
export const hasColumns = (v: PsValue): v is PsRecord | PsGroup => isPsRecord(v) || isPsGroup(v);

/** Records in a row, as the screen shows them: a table up to four columns, a list beyond. */
export function showColumns(values: (PsRecord | PsGroup)[], asked?: { names: string[]; as: 'table' | 'list' }): string[] {
  if (!values.length) return [];
  if (!asked && isPsGroup(values[0])) {
    if (!values.every(isPsGroup)) throw new PsNotSimulated();
    return groupTable(values as PsGroup[]);
  }
  const [first] = values;
  // `Format-Table` alone keeps the table the cmdlet has; a property named, or `Format-List`, asks for another.
  const own = !asked || (asked.as === 'table' && !asked.names.length && isPsRecord(first) && !!first.look?.head.length);
  if (own && isPsRecord(first) && first.look) {
    const { head } = first.look;
    if (!values.every((v) => isPsRecord(v) && v.look?.head[1] === head[1])) throw new PsNotSimulated();
    return [...first.look.head, ...values.flatMap((v) => (isPsRecord(v) && v.look ? [v.look.line] : [])), ...(first.look.head[0] === '' ? [''] : [])];
  }
  const names = asked?.names.length ? asked.names.map((n) => properName(first, n)) : isPsRecord(first) ? first.row.map(([name]) => name) : null;
  if (!names?.length) throw new PsNotSimulated();
  const rows = values.map((v) => names.map((n) => psProperty(v, n)));
  if (rows.some((row) => row.some((v) => Array.isArray(v)))) throw new PsNotSimulated();
  return (asked?.as ?? (names.length > 4 ? 'list' : 'table')) === 'list' ? list(names, rows) : table(names, rows, isPsRecord(first) ? first.rank : undefined);
}

/** `CLIENT` is shown as the file writes it: `client`. */
export function properName(v: PsValue, name: string): string {
  const known = isPsRecord(v) ? v.row.map(([n]) => n) : isPsGroup(v) ? ['Name', 'Count', 'Group'] : isPsItem(v) ? ['Name', 'FullName', 'Length', 'Extension', 'BaseName', 'DirectoryName', 'LastWriteTime', 'Mode'] : [];
  return known.find((n) => n.toLowerCase() === name.toLowerCase()) ?? name;
}
