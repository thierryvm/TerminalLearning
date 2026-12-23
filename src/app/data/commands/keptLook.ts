/**
 * The look a learner keeps for the other lessons (request of @thierry, 23
 * December 2026): what draws their prompt, and nothing else. No alias, no
 * shortcut, no file. The engine draws it over a lesson without ever writing it
 * in the lesson's state, so exercises and the server replay do not see it.
 */
import { LESSON_ACCOUNT } from './account';
import { nodeAt } from './gitTree';
import { MAX_VARS, type TerminalLook } from './lookShape';
import type { PromptPiece } from './promptStyle';
import { omzLoaded, starshipRuns } from './promptTools';
import type { TerminalEnv, TerminalState } from './types';

const own = (of: Record<string, string> | undefined, name: string): string | undefined =>
  of && Object.prototype.hasOwnProperty.call(of, name) ? of[name] : undefined;

/** The variables `$X` and `${X}` name, then those their values name in turn. `usual`: the ones every session has. */
function withVarsRead(vars: Record<string, string>, state: TerminalState, usual: Record<string, string>): Record<string, string> {
  const all = { ...vars };
  const toRead = Object.values(vars);
  while (toRead.length) {
    for (const [, name] of toRead.shift()!.matchAll(/\$\{?([A-Za-z_]\w*)/g)) {
      const value = own(state.shellVars, name) ?? own(state.envVars, name);
      if (value === undefined || value === own(usual, name) || own(all, name) !== undefined || Object.keys(all).length >= MAX_VARS) continue;
      all[name] = value;
      toRead.push(value);
    }
  }
  return all;
}

/** What draws the prompt of this session; null when the learner has none of their own. */
export function readLook(state: TerminalState, env: TerminalEnv, usual: Record<string, string>): TerminalLook | null {
  if (env === 'windows') {
    const prompt = own(state.psFunctions, 'prompt');
    return prompt === undefined ? null : { prompt };
  }
  if (env === 'linux' && starshipRuns(state)) {
    const config = nodeAt(state.root, ['home', LESSON_ACCOUNT, '.config', 'starship.toml']);
    return { starship: config?.type === 'file' ? config.content : '' };
  }
  const names = env === 'macos' ? ['PROMPT', 'PS1'] : ['PS1'];
  const chosen = names.map((n) => own(state.shellVars, n) ?? own(state.envVars, n)).find((v) => v !== undefined);
  if (chosen === undefined) return null;
  const omz = env === 'macos' && omzLoaded(state)
    ? Object.fromEntries(Object.entries(state.shellVars ?? {}).filter(([n]) => n === 'ZSH_CUSTOM' || n.startsWith('ZSH_THEME_GIT_PROMPT_')))
    : {};
  return { vars: withVarsRead({ [names[0]]: chosen, ...omz }, state, usual) };
}

/** The session, for the time of one drawing, with the look in it. */
export const wearing = (state: TerminalState, look: TerminalLook): TerminalState => ({
  ...state,
  shellVars: { ...state.shellVars, ...look.vars },
  ...(look.prompt === undefined ? {} : { psFunctions: { ...state.psFunctions, prompt: look.prompt } }),
});

// ─── Always readable ─────────────────────────────────────────────────────────

type Rgb = [number, number, number];
/** `--github-bg` and `--github-text-primary` (styles/theme.css). */
const SCREEN: Rgb = [13, 17, 23];
const TEXT: Rgb = [201, 209, 217];
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];
/** WCAG AA for text. */
const MIN_CONTRAST = 4.5;
/** Beyond, the prompt would push the line being typed out of a phone's screen. */
const MAX_LINE_BREAKS = 3;

/** One of the colours promptStyle.ts writes: `#rrggbb`, `rgb(…)`, or the screen's own. */
function rgbOf(color: string): Rgb {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (hex) return hex.slice(1).map((h) => parseInt(h, 16)) as Rgb;
  const parts = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color);
  return parts ? (parts.slice(1).map(Number) as Rgb) : SCREEN;
}
function luminance(color: Rgb): number {
  const [r, g, b] = color.map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: Rgb, b: Rgb): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}
/** Contrast between the text of a piece and what stands behind it. */
export const pieceContrast = ({ color, bg }: PromptPiece): number =>
  contrast(color ? rgbOf(color) : TEXT, bg ? rgbOf(bg) : SCREEN);

/** The same tint, moved towards white or black just enough to be read. */
function readable(piece: PromptPiece): PromptPiece {
  if (pieceContrast(piece) >= MIN_CONTRAST) return piece;
  const behind = piece.bg ? rgbOf(piece.bg) : SCREEN;
  const from = piece.color ? rgbOf(piece.color) : TEXT;
  const to = contrast(WHITE, behind) > contrast(BLACK, behind) ? WHITE : BLACK;
  for (let step = 1; step <= 10; step++) {
    const mixed = from.map((v, i) => Math.round(v + ((to[i] - v) * step) / 10)) as Rgb;
    if (contrast(mixed, behind) >= MIN_CONTRAST) return { ...piece, color: `rgb(${mixed.join(', ')})` };
  }
  return { ...piece, color: `rgb(${to.join(', ')})` };
}

/** The edges of a theme's segments: they join two backgrounds, there is nothing to read. */
const ONLY_SHAPES = /^[\s\ue0b0\ue0b4\ue0b6]*$/;
/** Characters that turn the reading direction around, for the command typed after them too. */
const DIRECTION = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;

/** The prompt with colours one can read; null when it shows nothing, or takes the whole screen. */
export function legible(pieces: PromptPiece[]): PromptPiece[] | null {
  const clean = pieces.map((p) => ({ ...p, text: p.text.replace(DIRECTION, '') }));
  const text = clean.map((p) => p.text).join('');
  const shown = clean.some((p) => !ONLY_SHAPES.test(p.text) && /[\p{L}\p{N}\p{P}\p{S}\p{Co}]/u.test(p.text));
  if (!shown || text.split('\n').length - 1 > MAX_LINE_BREAKS) return null;
  return clean.map((p) => (ONLY_SHAPES.test(p.text) ? p : readable(p)));
}
