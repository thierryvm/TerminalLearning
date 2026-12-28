import { type Json, JsonError, JsonNumber, readJson, writeJson } from './jsonText';
import type { ReadText, TextToolResult } from './textTools';
import { readFailure } from './textTools';
import type { OutputLine } from './types';

/**
 * `jq`, the part a learner uses: show a JSON text neatly, follow a path
 * (`.ville.cp`, `.t[0]`, `.[].nom`), count and list the keys. Captured from jq
 * 1.7 on 28 December 2026. Anything else says that it is not simulated.
 */
class JqError extends Error {}

const kindOf = (v: Json): string => (v === null ? 'null' : Array.isArray(v) ? 'array' : v instanceof Map ? 'object' : v instanceof JsonNumber ? 'number' : typeof v);
const byCode = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const bytes = (text: string): number => new TextEncoder().encode(text).length;
const numberOf = (n: number): Json => new JsonNumber(String(n));

/** A value inside an error, cut after eleven bytes as jq does. */
function shown(v: Json): string {
  const text = writeJson(v, false);
  if (bytes(text) <= 14) return text;
  let kept = '';
  for (const c of text) { if (bytes(kept + c) > 11) break; kept += c; }
  return `${kept}...`;
}

function field(v: Json, name: string): Json {
  if (v === null) return null;
  if (!(v instanceof Map)) throw new JqError(`Cannot index ${kindOf(v)} with string${bytes(name) < 30 ? ` "${name}"` : ''}`);
  return v.get(name) ?? null;
}

function item(v: Json, at: number): Json {
  if (v === null) return null;
  if (!Array.isArray(v)) throw new JqError(`Cannot index ${kindOf(v)} with number`);
  return v[at < 0 ? v.length + at : at] ?? null;
}

function each(v: Json): Json[] {
  if (Array.isArray(v)) return v;
  if (v instanceof Map) return [...v.values()];
  throw new JqError(`Cannot iterate over ${kindOf(v)}${v === null ? '' : ` (${shown(v)})`}`);
}

function count(v: Json): Json {
  if (typeof v === 'boolean') throw new JqError(`boolean (${v}) has no length`);
  if (v instanceof JsonNumber) return numberOf(Math.abs(Number(v.text)));
  return numberOf(v === null ? 0 : typeof v === 'string' ? [...v].length : v instanceof Map ? v.size : v.length);
}

function keys(v: Json): Json {
  if (Array.isArray(v)) return v.map((_, i) => numberOf(i));
  if (v instanceof Map) return [...v.keys()].sort(byCode);
  throw new JqError(`${kindOf(v)} (${shown(v)}) has no keys`);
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
/** Beyond, the display would hold the page. */
const MAX_LINES = 5000;
const TOO_LONG = "Ce JSON est trop long, ou a trop de niveaux, pour ce terminal d'entraînement.";
const NOT_JSON = "jq n'a pas pu lire ce texte : ce n'est pas du JSON valide. Un vrai jq répond « parse error », avec la ligne et la colonne.";

export function runJq(args: string[], stdin: string | undefined, read: ReadText): TextToolResult {
  let [raw, compact] = [false, false];
  const words: string[] = [];
  for (const a of args) {
    if (a === '--help' || a === '-h') return note("L'aide de jq s'ouvre ici avec : man jq");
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
  const steps = parts.flatMap((p) => p ?? []);
  const lines: OutputLine[] = [];
  const give = (v: Json): void => {
    const text = raw && typeof v === 'string' ? v : writeJson(v, !compact);
    for (const line of text.split('\n')) lines.push({ text: line, type: 'output' });
    if (lines.length > MAX_LINES) throw new RangeError();
  };
  /** One result after the other: those before an error are already on the screen. */
  const follow = (v: Json, at: number): void => (at === steps.length ? give(v) : steps[at](v).forEach((next) => follow(next, at + 1)));
  let status = 0;
  try {
    for (const { value, line } of readJson(source.content)) {
      status = 0;
      try {
        follow(value, 0);
      } catch (e) {
        if (!(e instanceof JqError)) throw e;
        lines.push({ text: `jq: error (at ${file ?? '<stdin>'}:${line}): ${e.message}`, type: 'error' });
        status = 5;
        if (lines.length > MAX_LINES) throw new RangeError();
      }
    }
  } catch (e) {
    // Too many lines, or too many levels for the pile of calls.
    if (e instanceof RangeError) return note(TOO_LONG);
    if (!(e instanceof JsonError)) throw e;
    return { lines: [...lines, ...note(NOT_JSON).lines], status: 5 };
  }
  return { lines, status };
}
