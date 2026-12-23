/**
 * What a kept look is made of (keptLook.ts). Apart from the engine: signing out
 * erases the look, and the pages that only do that must not load the engine.
 */
export interface TerminalLook {
  /** bash and zsh: `PS1` or `PROMPT`, and the variables it reads. */
  vars?: Record<string, string>;
  /** Starship: the text of its configuration file, empty for its default prompt. */
  starship?: string;
  /** PowerShell: the body of the `prompt` function. */
  prompt?: string;
}

const MAX_TEXT = 8000;
export const MAX_VARS = 20;

const isText = (v: unknown): v is string => typeof v === 'string' && v.length <= MAX_TEXT;

/** A look read back from the browser's storage, which anyone can edit: null unless it has the exact shape. */
export function parseLook(raw: unknown): TerminalLook | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { vars, starship, prompt } = raw as Record<string, unknown>;
  if (isText(prompt)) return { prompt };
  if (isText(starship)) return { starship };
  if (typeof vars !== 'object' || vars === null) return null;
  const entries = Object.entries(vars).filter((e): e is [string, string] => /^[A-Za-z_]\w*$/.test(e[0]) && isText(e[1]));
  return entries.length > 0 && entries.length <= MAX_VARS ? { vars: Object.fromEntries(entries) } : null;
}
