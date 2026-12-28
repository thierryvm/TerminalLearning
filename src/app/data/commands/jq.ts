import type { ReadText, TextToolResult } from './textTools';
import { readFailure } from './textTools';
import type { OutputLine } from './types';

/**
 * `jq`, the part a learner uses: show a JSON text neatly, follow a path
 * (`.ville.cp`, `.t[0]`, `.[].nom`), count and list the keys. Captured from jq
 * 1.7.1 on 28 December 2026. Anything else says that it is not simulated.
 */
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

class JqError extends Error {
  constructor(message: string, readonly status = 5) { super(message); }
}

const kindOf = (v: Json): string => (v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v);
const own = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
const byCode = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

function field(v: Json, name: string): Json {
  if (v === null) return null;
  if (typeof v !== 'object' || Array.isArray(v)) throw new JqError(`Cannot index ${kindOf(v)} with string "${name}"`);
  return own(v, name) ? v[name] : null;
}

function item(v: Json, at: number): Json {
  if (v === null) return null;
  if (!Array.isArray(v)) throw new JqError(`Cannot index ${kindOf(v)} with number`);
  return v[at < 0 ? v.length + at : at] ?? null;
}

function each(v: Json): Json[] {
  if (v === null || typeof v !== 'object') throw new JqError(`Cannot iterate over ${kindOf(v)} (${JSON.stringify(v)})`);
  return Array.isArray(v) ? v : Object.values(v);
}

function count(v: Json): Json {
  if (v === null) return 0;
  if (typeof v === 'boolean') throw new JqError(`boolean (${v}) has no length`);
  if (typeof v === 'number') return Math.abs(v);
  return typeof v === 'string' ? [...v].length : Array.isArray(v) ? v.length : Object.keys(v).length;
}

function keys(v: Json): Json {
  if (v === null || typeof v !== 'object') throw new JqError(`${kindOf(v)} (${JSON.stringify(v)}) has no keys`);
  return Array.isArray(v) ? v.map((_, i) => i) : Object.keys(v).sort(byCode);
}

type Step = (v: Json) => Json[];
const one = (f: (v: Json) => Json): Step => (v) => [f(v)];

/** One stage between two `|`; null when this terminal does not play it. */
function stage(text: string): Step[] | null {
  if (text === '.') return [];
  if (text === 'length') return [one(count)];
  if (text === 'keys') return [one(keys)];
  const steps: Step[] = [];
  const piece = /^(?:\.([A-Za-z_]\w*)|\."([^"\\]*)"|\.?\["([^"\\]*)"\]|\.?\[(-?\d+)\]|\.?\[\])/;
  let rest = text;
  while (rest) {
    // A path starts with a point: `[0]` alone builds a list in jq.
    const m = rest === text && !text.startsWith('.') ? null : piece.exec(rest);
    if (!m) return null;
    const name = m[1] ?? m[2] ?? m[3];
    steps.push(name !== undefined ? one((v) => field(v, name)) : m[4] !== undefined ? one((v) => item(v, Number(m[4]))) : each);
    rest = rest.slice(m[0].length);
  }
  return steps;
}

const NOT_PLAYED = "Ce filtre de jq n'est pas simulé dans ce terminal d'entraînement. Il connaît . , .nom , .a.b , .[0] , .[] , keys et length, reliés par |.";
const note = (text: string): TextToolResult => ({ lines: [{ text, type: 'info' }], status: 1 });
const fail = (text: string, status: number): TextToolResult => ({ lines: [{ text, type: 'error' }], status });
/** Beyond, JSON.parse and the display would hold the page. */
const MAX_LINES = 5000;
const TOO_LONG = 'Ce résultat est trop long pour ce terminal d\'entraînement.';
const TOO_DEEP = "Ce JSON a trop de niveaux l'un dans l'autre pour ce terminal d'entraînement.";

export function runJq(args: string[], stdin: string | undefined, read: ReadText): TextToolResult {
  let [raw, compact] = [false, false];
  const words: string[] = [];
  for (const a of args) {
    if (a === '--raw-output') raw = true;
    else if (a === '--compact-output') compact = true;
    else if (/^-[a-zA-Z]+$/.test(a)) {
      for (const c of a.slice(1)) {
        if (c === 'r') raw = true;
        else if (c === 'c') compact = true;
        else return note(`L'option -${c} de jq n'est pas simulée dans ce terminal d'entraînement. Il connaît -r et -c.`);
      }
    } else if (a.startsWith('--')) return note(`L'option ${a} de jq n'est pas simulée dans ce terminal d'entraînement. Il connaît -r et -c.`);
    else words.push(a);
  }
  const [filter = '.', file, ...others] = words;
  if (others.length) return note("Ce terminal d'entraînement donne un seul fichier à la fois à jq.");
  if (file === undefined && stdin === undefined) return note("jq attend du JSON : donnez-lui un fichier (jq . data.json) ou la sortie d'une autre commande (curl -s … | jq .).");
  const parts = filter.split('|').map((p) => stage(p.trim()));
  if (parts.some((p) => p === null)) return note(NOT_PLAYED);
  const source = file === undefined ? { content: stdin ?? '' } : read(file);
  if ('error' in source) return fail(`jq: error: Could not open file ${file}: ${readFailure(source.error)}`, 2);
  if (!source.content.trim()) return { lines: [], status: 0 };
  let values: Json[];
  try {
    values = [JSON.parse(source.content) as Json];
  } catch (e) {
    if (e instanceof RangeError) return note(TOO_DEEP);
    return note("jq n'a pas pu lire ce texte : ce n'est pas du JSON valide. Un vrai jq répond « parse error », avec la ligne et la colonne.");
  }
  const lines: OutputLine[] = [];
  try {
    for (const step of parts.flatMap((p) => p ?? [])) values = values.flatMap(step);
  } catch (e) {
    if (!(e instanceof JqError)) throw e;
    return fail(`jq: error (at ${file ?? '<stdin>'}:1): ${e.message}`, e.status);
  }
  for (const v of values) {
    let text: string;
    try {
      text = raw && typeof v === 'string' ? v : JSON.stringify(v, null, compact ? undefined : 2);
    } catch (e) {
      if (e instanceof RangeError) return note(TOO_DEEP);
      throw e;
    }
    for (const line of text.split('\n')) lines.push({ text: line, type: 'output' });
    if (lines.length > MAX_LINES) return note(TOO_LONG);
  }
  return { lines, status: 0 };
}
