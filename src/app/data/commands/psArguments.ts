import { psEvaluate, type PsHost } from './psEvaluate';
import { psSplit } from './psSyntax';
import { PsError, PsNotSimulated, psNumberOf, psText, psTruth, type PsValue } from './psValue';

/** One word after the name of a function: a value, `-name`, or `-name:value`. */
export interface PsArg { name?: string; value?: PsValue }

interface Param { name: string; type?: string; byDefault?: string }

function readParams(text: string): Param[] {
  return psSplit(text, ',').map((p) => p.trim()).filter(Boolean).map((p) => {
    const m = /^(?:\[(\w+)\]\s*)?\$([A-Za-z_]\w*)\s*(?:=\s*([\s\S]+))?$/.exec(p);
    // `[Parameter(Mandatory)]` and other attributes.
    if (!m || (m[1] && !/^(?:string|int|double|bool|switch)$/i.test(m[1]))) throw new PsNotSimulated();
    return { type: m[1]?.toLowerCase(), name: m[2].toLowerCase(), byDefault: m[3] };
  });
}

/** A word without quotes: `3` is a number, `Ada` a text. */
export const psWord = (text: string): PsValue => (/^-?\d{1,15}(?:\.\d+)?$/.test(text) ? Number(text) : text);

/** The words the engine has already worked out. */
export const psArgsOf = (args: string[]): PsArg[] => args.map((a) => {
  const m = /^-([A-Za-z_]\w*)(?::(.*))?$/.exec(a);
  return m ? { name: m[1], ...(m[2] === undefined ? {} : { value: psWord(m[2]) }) } : { value: psWord(a) };
});

/**
 * The variables a function or a script starts with: `-nom Ada`, or by position;
 * what is left is `$args`. A shortened name works when one parameter alone has it.
 */
export function bindPsArguments(called: string, params: string, args: PsArg[], host: PsHost): Map<string, PsValue> {
  const known = readParams(params);
  const found = new Map<string, PsValue>();
  const loose: PsValue[] = [];
  const rest: PsValue[] = [];
  const convert = (p: Param, value: PsValue): PsValue => {
    if (p.type === 'string') return psText(value);
    if (p.type === 'bool' || p.type === 'switch') return psTruth(value);
    if (!p.type) return value;
    if (Array.isArray(value)) throw new PsError(`Cannot process argument transformation on parameter '${p.name}'. Cannot convert the "System.Object[]" value of type "System.Object[]" to type "${p.type === 'int' ? 'System.Int32' : 'System.Double'}".`, called);
    try { return p.type === 'int' ? Math.round(psNumberOf(value)) : psNumberOf(value, 'System.Double'); } catch (e) {
      if (!(e instanceof PsError)) throw e;
      throw new PsError(`Cannot process argument transformation on parameter '${p.name}'. ${e.message}`, called);
    }
  };
  for (let i = 0; i < args.length; i++) {
    const { name, value } = args[i];
    const key = name?.toLowerCase();
    const matches = key ? known.filter((p) => p.name.startsWith(key)) : [];
    const p = matches.find((m) => m.name === key) ?? (matches.length === 1 ? matches[0] : undefined);
    if (!p) {
      // `-age 3`, a name the function does not have: both go to `$args`.
      if (name) { rest.push(`-${name}`); if (value !== undefined) rest.push(value); else if (args[i + 1] && !args[i + 1].name) rest.push(args[++i].value ?? null); } else loose.push(value ?? null);
      continue;
    }
    if (p.type === 'switch') found.set(p.name, value === undefined || psTruth(value));
    else if (value === undefined && (i + 1 >= args.length || args[i + 1].name)) throw new PsError(`Missing an argument for parameter '${p.name}'. Specify a parameter of type '${p.type === 'int' ? 'System.Int32' : p.type === 'string' ? 'System.String' : 'System.Object'}' and try again.`, called);
    else found.set(p.name, convert(p, value ?? args[++i].value ?? null));
  }
  for (const p of known) {
    if (found.has(p.name)) continue;
    if (p.type !== 'switch' && loose.length) found.set(p.name, convert(p, loose.shift()!));
    else found.set(p.name, p.byDefault ? psEvaluate(p.byDefault, host) : p.type === 'string' ? '' : p.type === 'int' || p.type === 'double' ? 0 : p.type ? false : null);
  }
  return found.set('args', [...rest, ...loose]);
}
