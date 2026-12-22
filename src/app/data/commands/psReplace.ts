/**
 * `(Get-Content file) -replace 'old', 'new'`: PowerShell's search and replace,
 * line by line. The pattern is a regular expression; only the ones without
 * repetition or groups are read, so no pattern can keep the engine busy.
 * Checked against PowerShell 7.7 on 22 December 2026.
 */
const TEXT = String.raw`(?:'(?:[^']|'')*'|"[^"]*")`;
// Each piece takes the spaces after it, never before: one way to read a line, however long.
const STEP = String.raw`-([ci]?)replace\s*(${TEXT})\s*(?:,\s*(${TEXT})\s*)?`;
const LINE = new RegExp(String.raw`^\(\s*(?:get-content|gc|cat|type)\s+(?:-raw\s+)?(?:-path\s+)?('[^']*'|"[^"]*"|[^\s()|;]+)(?:\s+-raw)?\s*\)\s*((?:${STEP})+)$`, 'i');
/** `(Get-Content file) -replace …` that LINE does not read: a text without quotes. */
const ATTEMPT = /^\(\s*(?:get-content|gc|cat|type)\s+[^()|;]+\)\s*-[ci]?replace\b/i;

/** `(Get-Content file).Replace('old', 'new')`: right in PowerShell, not read here. */
const METHOD = /^\(\s*(?:get-content|gc|cat|type)\s+[^()|;]+\)\s*\.\s*replace\s*\(/i;

export type PsReplace =
  /** `grow` hears how many characters each step is about to add, and stops the line when it is too much. */
  | { path: string; apply: (line: string, grow: (size: number) => void) => string }
  | { refused: 'quotes' | 'pattern' | 'method' };

const plain = (quoted: string): string => (quoted[0] === "'" ? quoted.slice(1, -1).replace(/''/g, "'") : quoted.slice(1, -1));

const OPERATORS = /^(?:[ci]?(?:replace|match|notmatch|like|notlike|split|eq|ne|gt|ge|lt|le|contains|notcontains|in|notin)|join|is|isnot|as|f|and|or|xor)$/i;
/** Get-Content's own parameters; PowerShell also takes their first letters. */
const GET_CONTENT = ['path', 'literalpath', 'psPath', 'totalcount', 'first', 'head', 'tail', 'last', 'raw', 'wait', 'encoding', 'delimiter', 'readcount', 'filter', 'include', 'exclude', 'force', 'credential', 'asbytestream', 'stream', 'erroraction', 'ea', 'warningaction', 'verbose', 'debug', 'outvariable'];

/** A mistake PowerShell sees before it runs anything: the file at the end of the pipe stays as it was. */
export function psReadMistake(text: string): string | undefined {
  const bare = text.trim().replace(/'[^']*'|"[^"]*"/g, '""');
  const operator = /^\(\s*(?:get-content|gc|cat|type)\s[^()|;]*\)\s*-(\w+)/i.exec(bare)?.[1];
  if (operator && !OPERATORS.test(operator)) return `ParserError: Unexpected token '-${operator}' in expression or statement.`;
  if (!/^(?:get-content|gc|cat|type)\s/i.test(bare)) return undefined;
  const wrong = [...bare.matchAll(/\s-([a-z]+)/gi)].map((m) => m[1]).find((name) => !GET_CONTENT.some((known) => known.toLowerCase().startsWith(name.toLowerCase())));
  return wrong && `Get-Content: A parameter cannot be found that matches parameter name '${wrong}'.`;
}

/** Null for any other command. */
export function readPsReplace(text: string): PsReplace | null {
  const found = LINE.exec(text.trim());
  if (METHOD.test(text.trim())) return { refused: 'method' };
  if (!found) return ATTEMPT.test(text.trim()) ? { refused: 'quotes' } : null;
  const steps: { pattern: RegExp; by: string }[] = [];
  for (const [, mode, pattern, by] of found[2].matchAll(new RegExp(STEP, 'gi'))) {
    const old = plain(pattern);
    const fresh = by === undefined ? '' : plain(by);
    // Repetitions, groups, and `$1` or a variable: not read here.
    if (/[*+?{}()|]/.test(old.replace(/\\./g, '')) || /\\[^\W_]/.test(old) || fresh.includes('$') || (pattern[0] === '"' && /[$`]/.test(old))) return { refused: 'pattern' };
    try { steps.push({ pattern: new RegExp(old, mode.toLowerCase() === 'c' ? 'g' : 'gi'), by: fresh }); } catch { return { refused: 'pattern' }; }
  }
  return { path: found[1].replace(/^(['"])(.*)\1$/, '$2'), apply: (line, grow) => steps.reduce((l, { pattern, by }) => {
    grow((l.match(pattern)?.length ?? 0) * by.length);
    return l.replace(pattern, () => by);
  }, line) };
}
