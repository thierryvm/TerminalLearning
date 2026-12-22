/**
 * A theme file of Oh My Posh the learner made: one of the three exported by
 * `oh-my-posh config export`, with other colours. Only its colours are read;
 * its segments are drawn by promptThemes.ts. Checked against Oh My Posh 33.4.4
 * on 22 December 2026 (src/test/fixtures/ownThemes.json).
 */
import { POSH_FILES } from './poshFiles';

/** Every colour of a theme file, in the order of the file. */
const HEX = /#[0-9a-f]{6}\b/gi;
/** What may stand in the place of a colour: a code, or the name of one. */
const ANY_COLOR = '(#?[\\w-]*)';

function texts(value: unknown, found: string[] = []): string[] {
  if (typeof value === 'string') found.push(value);
  else if (typeof value === 'object' && value !== null) for (const [k, v] of Object.entries(value)) if (k !== '$schema') texts(v, found);
  return found;
}

const originals = Object.entries(POSH_FILES).map(([name, file]) => ({ name, texts: texts(JSON.parse(file)) }));

export type PoshFile =
  | { kind: 'theme'; name: string; colors: string[] }
  /** Not JSON: Oh My Posh draws its base theme with « CONFIG PARSE ERROR ». */
  | { kind: 'broken' }
  /** A real theme file, but none of the three. */
  | { kind: 'other' };

export function readPoshFile(file: string): PoshFile {
  let parsed: unknown;
  try { parsed = JSON.parse(file); } catch { return { kind: 'broken' }; }
  const mine = texts(parsed);
  for (const { name, texts: usual } of originals) {
    if (usual.length !== mine.length) continue;
    const colors: string[] = [];
    let same = 0;
    usual.forEach((text, i) => {
      const count = text.match(HEX)?.length ?? 0;
      if (!count) { if (text === mine[i]) same++; return; }
      const pattern = text.split(HEX).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(ANY_COLOR);
      const found = new RegExp(`^${pattern}$`).exec(mine[i]);
      colors.push(...(found ? found.slice(1) : text.match(HEX) ?? []));
    });
    // The same segments in the same places: a text or two may have changed.
    if (same * 2 > usual.length - colors.length) return { kind: 'theme', name, colors };
  }
  return { kind: 'other' };
}

/** The file of a theme with these colours, for a new export. */
export function poshFile(name: string, colors: readonly string[] = []): string | undefined {
  if (!Object.prototype.hasOwnProperty.call(POSH_FILES, name)) return undefined;
  let i = 0;
  return POSH_FILES[name].replace(HEX, (usual) => colors[i++] ?? usual);
}

const NAMES = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'];

/** The colour as a code; null for a name Oh My Posh does not know, which gives no colour. */
export function poshCode(color: string, behind: boolean): string | null {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (hex) return `${behind ? 48 : 38};2;${hex.slice(1).map((h) => parseInt(h, 16)).join(';')}`;
  if (/^\d{1,3}$/.test(color) && Number(color) < 256) return `${behind ? 48 : 38};5;${color}`;
  const light = color.startsWith('light');
  const n = color === 'darkGray' ? 0 : color === 'default' ? 9 : NAMES.indexOf(light ? color.slice(5).toLowerCase() : color);
  return n < 0 ? null : String(n + (light || color === 'darkGray' ? 90 : 30) + (behind ? 10 : 0));
}
