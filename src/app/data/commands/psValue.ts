/** Values of PowerShell as the simulator keeps them: texts, numbers, booleans, files, and lists of these. */

export interface PsItem {
  /** `C:\\Users\\user\\notes.txt` */
  path: string;
  name: string;
  /** Where it was in the simulated tree. */
  at: string[];
  folder: boolean;
  length: number;
}
/** What `Measure-Object` gives. */
export interface PsMeasure { property: string | null; count: number; sum: number | null; average: number | null; maximum: number | string | null; minimum: number | string | null; deviation?: number | null }
/** How an object of a cmdlet shows itself: the heading of its table, its line, and the text it becomes. */
export interface PsLook { head: string[]; line: string; text: string }
/** One line of a CSV file: its columns, in order; or an object of psObjects.ts, which has a look of its own. */
export interface PsRecord {
  row: [string, PsValue][];
  look?: PsLook;
  /** Columns that hold a .NET enumeration (`Status`), with the number behind the word: they sort by it, and stand on the right. */
  rank?: Record<string, number>;
}
/** One group of `Group-Object`; `bare` with `-NoElement`. */
export interface PsGroup { groupName: string; members: PsValue[]; bare: boolean }
/** Any other object: what it prints, and nothing else is known of it. `one`: a single object, on one line. */
export interface PsOpaque { shown: string[]; one: boolean }
export type PsValue = null | string | number | boolean | PsItem | PsMeasure | PsRecord | PsGroup | PsOpaque | PsValue[];

/** The learner used something the simulator does not know: a note says so, no made-up result. */
export class PsNotSimulated extends Error {}
/** An error of PowerShell itself, in its own words. */
export class PsError extends Error {
  constructor(message: string, readonly category = 'InvalidOperation') { super(message); }
}

export const isPsOpaque = (v: PsValue): v is PsOpaque => typeof v === 'object' && v !== null && 'shown' in v;

export const MAX_PS_LIST = 10_000;
/** The longest text a variable keeps. */
export const MAX_PS_TEXT = 100_000;
const TOO_LONG = "Ce terminal d'entraînement s'arrête là : la commande produit trop de texte.";
/** All the texts of one list together. */
const MAX_PS_LIST_TEXT = 1_000_000;

/** The size every text of the terminal keeps to. */
export function affordsText(size: number): void {
  if (size > MAX_PS_TEXT) throw new PsNotSimulated(TOO_LONG);
}

export function joinedTexts(texts: string[], by: string): string {
  affordsText(texts.reduce((size, text) => size + text.length, Math.max(0, texts.length - 1) * by.length));
  return texts.join(by);
}

/** The letters a value holds, its columns, its path and its own list included. */
function lettersOf(v: PsValue): number {
  if (typeof v === 'string') return v.length;
  if (Array.isArray(v)) return v.reduce<number>((size, one) => size + lettersOf(one), v.length);
  if (isPsItem(v)) return v.path.length;
  if (isPsRecord(v)) return v.row.reduce((size, [name, cell]) => size + name.length + lettersOf(cell), 0);
  return isPsOpaque(v) ? v.shown.reduce((size, line) => size + line.length, 0) : 0;
}

/** Hands a list on when its values, together, keep to the size of a list. */
export function affordsList(values: PsValue[]): PsValue[] {
  let size = 0;
  for (const v of values) if ((size += lettersOf(v)) > MAX_PS_LIST_TEXT) throw new PsNotSimulated(TOO_LONG);
  return values;
}

/** What each value of a list becomes, one value or several, within the size of a list. */
export function changeEach(list: PsValue[], change: (v: PsValue) => PsValue): PsValue[] {
  const out: PsValue[] = [];
  let size = 0;
  for (const v of list) {
    for (const one of psList(change(v))) {
      size += lettersOf(one);
      if (out.push(one) > MAX_PS_LIST || size > MAX_PS_LIST_TEXT) throw new PsNotSimulated(TOO_LONG);
    }
  }
  return out;
}

export const isPsItem = (v: PsValue): v is PsItem => typeof v === 'object' && v !== null && 'path' in v;
export const isPsMeasure = (v: PsValue): v is PsMeasure => typeof v === 'object' && v !== null && 'count' in v;

export const isPsRecord = (v: PsValue): v is PsRecord => typeof v === 'object' && v !== null && 'row' in v;
export const isPsGroup = (v: PsValue): v is PsGroup => typeof v === 'object' && v !== null && 'groupName' in v;

/** 15 digits, as PowerShell shows them: 0.3, not 0.30000000000000004. */
function numberText(n: number): string {
  if (Number.isInteger(n) && Math.abs(n) <= Number.MAX_SAFE_INTEGER) return String(n);
  return String(Number(n.toPrecision(15))).replace(/e([+-])(\d+)$/, (_, sign: string, digits: string) => `E${sign}${digits.padStart(2, '0')}`);
}

export function psText(v: PsValue): string {
  if (v === null) return '';
  if (Array.isArray(v)) return joinedTexts(v.map((one) => (Array.isArray(one) ? 'System.Object[]' : psText(one))), ' ');
  if (typeof v === 'number') return numberText(v);
  if (isPsOpaque(v)) {
    if (v.shown.length !== 1) throw new PsNotSimulated();
    return v.shown[0];
  }
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (isPsRecord(v)) return v.look ? v.look.text : `@{${v.row.map(([name, value]) => `${name}=${psText(value)}`).join('; ')}}`;
  if (isPsGroup(v)) return 'Microsoft.PowerShell.Commands.GroupInfo';
  return isPsItem(v) ? v.path : isPsMeasure(v) ? 'Microsoft.PowerShell.Commands.GenericMeasureInfo' : String(v);
}

/** The same, for what has no text of its own too. */
export const psShown = (v: PsValue): string => (isPsOpaque(v) ? v.shown.join(' ') : Array.isArray(v) ? v.map(psShown).join(' ') : psText(v));

/** What `if` makes of a value: 0, `$null`, an empty text and an empty list are false. */
export function psTruth(v: PsValue): boolean {
  if (Array.isArray(v)) return v.length > 1 || (v.length === 1 && psTruth(v[0]));
  return Boolean(v);
}

export const psList = (v: PsValue): PsValue[] => (v === null ? [] : Array.isArray(v) ? v : [v]);
/** One value stands for itself, none is `$null`: what a command gives back. */
export const psUnlist = (values: PsValue[]): PsValue => (values.length === 1 ? values[0] : values.length ? values : null);

export function psNumberOf(v: PsValue, type = 'System.Int32'): number {
  if (v === null || v === '') return 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return Number(v);
  if (Array.isArray(v)) throw new PsNotSimulated();
  const text = psText(v).trim();
  if (/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return Number(text);
  // `80,5` is 805: PowerShell takes the comma for the one of `1,234`.
  if (/^[-+]?\d[\d,]*(?:\.\d*)?$/.test(text)) return Number(text.replace(/,/g, ''));
  throw new PsError(`Cannot convert value "${psText(v)}" to type "${type}". Error: "The input string '${psText(v)}' was not in a correct format."`, 'InvalidArgument');
}

const nameParts = (name: string): [string, string] => {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? [name, ''] : [name.slice(0, dot), name.slice(dot)];
};

export function psProperty(v: PsValue, name: string): PsValue {
  if (isPsOpaque(v)) throw new PsNotSimulated();
  const key = name.toLowerCase();
  if (Array.isArray(v)) {
    if (key === 'count' || key === 'length') return v.length;
    // `(Get-ChildItem).Name`: the property of each one.
    return v.map((one) => psProperty(one, name));
  }
  if (isPsItem(v)) {
    const [base, extension] = v.folder ? [v.name, nameParts(v.name)[1]] : nameParts(v.name);
    switch (key) {
      case 'name': return v.name;
      case 'basename': return base;
      case 'extension': return extension;
      case 'fullname': return v.path;
      case 'length': return v.folder ? 1 : v.length;
      case 'directoryname': return v.path.slice(0, -v.name.length - 1);
      case 'psiscontainer': return v.folder;
    }
  }
  if (isPsRecord(v)) {
    const cell = v.row.find(([n]) => n.toLowerCase() === key);
    if (cell) return cell[1];
    // `$p.StartTime`: a real object has it, this terminal does not.
    if (v.look && !/^(?:count|length)$/.test(key)) throw new PsNotSimulated();
  }
  if (isPsGroup(v)) {
    if (key === 'name') return v.groupName;
    if (key === 'count') return v.members.length;
    if (key === 'group') return v.bare ? [] : v.members;
    throw new PsNotSimulated();
  }
  if (key === 'length' && typeof v === 'string') return v.length;
  if (isPsMeasure(v)) { if (key === 'standarddeviation') return v.deviation ?? null; if (key !== 'deviation' && key in v && Object.prototype.hasOwnProperty.call(v, key)) return v[key as keyof PsMeasure] ?? null; throw new PsNotSimulated(); }
  if (key === 'count' || key === 'length') return v === null ? 0 : 1;
  // An unknown property is `$null`: on a file it would be a real one the simulator lacks (LastWriteTime).
  if (v === null || !isPsItem(v)) return null;
  throw new PsNotSimulated();
}

const plainText = (v: PsValue | undefined): string => psText(v ?? null);

/** `.TrimStart('.')`: each of these characters, as long as there is one at that end. */
function strip(text: string, characters: PsValue, atStart: boolean): string {
  const set = psText(characters);
  let [from, to] = [0, text.length];
  while (atStart && from < to && set.includes(text[from])) from++;
  while (!atStart && to > from && set.includes(text[to - 1])) to--;
  return text.slice(from, to);
}

/** `.Replace('a', 'b')`: .NET refuses to look for nothing. */
function replaced(text: string, from: string, to: string): string {
  if (!from) throw new PsError('Exception calling "Replace" with "2" argument(s): "The value cannot be an empty string. (Parameter \'oldValue\')"', 'MethodInvocationException');
  affordsText(text.length);
  const pieces = text.split(from);
  affordsText(text.length + (pieces.length - 1) * (to.length - from.length));
  return pieces.join(to);
}

export function psMethod(v: PsValue, name: string, args: PsValue[]): PsValue {
  if (v === null) throw new PsError('You cannot call a method on a null-valued expression.');
  const key = name.toLowerCase();
  // `(Get-Content f).Replace('a', 'b')`: each line in its turn.
  if (Array.isArray(v) && /^(?:replace|toupper|tolower|trim|trimstart|trimend|substring|split|padleft|padright)$/.test(key)) return changeEach(v, (one) => psMethod(one, name, args));
  if (key === 'tostring' && !args.length) return psText(v);
  if (typeof v !== 'string') throw new PsNotSimulated();
  switch (key) {
    case 'toupper': return v.toUpperCase();
    case 'tolower': return v.toLowerCase();
    case 'trim': return args.length ? strip(strip(v, args[0], true), args[0], false) : v.trim();
    case 'trimstart': return args.length ? strip(v, args[0], true) : v.trimStart();
    case 'trimend': return args.length ? strip(v, args[0], false) : v.trimEnd();
    case 'substring': {
      const [from, length = v.length - from] = args.map((a) => psNumberOf(a));
      if (from === undefined || from < 0 || length < 0 || from + length > v.length) throw new PsNotSimulated();
      return v.slice(from, from + length);
    }
    case 'padright': return v.padEnd(Math.min(psNumberOf(args[0] ?? 0), 1000), plainText(args[1]) || ' ');
    case 'indexof': return v.indexOf(plainText(args[0]));
    case 'replace':
      if (args.length !== 2) throw new PsNotSimulated();
      // A variable never set changes nothing (PowerShell 7.7).
      return args[0] === null ? v : replaced(v, plainText(args[0]), plainText(args[1]));
    case 'split': affordsText(v.length); return changeEach(args.length === 1 && plainText(args[0]) ? v.split(plainText(args[0])) : v.split(/\s/), (one) => one);
    case 'startswith': return v.startsWith(plainText(args[0]));
    case 'endswith': return v.endsWith(plainText(args[0]));
    case 'contains': return v.includes(plainText(args[0]));
    case 'padleft': return v.padStart(Math.min(psNumberOf(args[0] ?? 0), 1000), plainText(args[1]) || ' ');
    default: throw new PsNotSimulated();
  }
}

export function psIndex(v: PsValue, at: PsValue): PsValue {
  if (v === null) throw new PsError('Cannot index into a null array.');
  if (isPsOpaque(v)) throw new PsNotSimulated();
  if (typeof v === 'string') affordsText(v.length);
  const list = typeof v === 'string' ? [...v] : psList(v);
  const pick = (one: PsValue): PsValue => {
    const i = psNumberOf(one);
    return list[i < 0 ? list.length + i : i] ?? null;
  };
  return Array.isArray(at) ? affordsList(at.map(pick)) : pick(at);
}
