/**
 * `(Get-Content file) -replace 'old', 'new'`: PowerShell's search and replace,
 * line by line. The pattern is a regular expression; only the ones without
 * repetition or groups are read, so no pattern can keep the engine busy.
 * Checked against PowerShell 7.7 on 22 December 2026.
 */
const TEXT = String.raw`(?:'(?:[^']|'')*'|"[^"]*")`;
const STEP = String.raw`\s*-([ci]?)replace\s*(${TEXT})\s*(?:,\s*(${TEXT})\s*)?`;
const LINE = new RegExp(String.raw`^\(\s*(?:get-content|gc|cat|type)\s+(?:-path\s+)?('[^']*'|"[^"]*"|[^\s()|;]+)\s*\)((?:${STEP})+)$`, 'i');
/** `(Get-Content file) -replace …` that LINE does not read: a text without quotes. */
const ATTEMPT = /^\(\s*(?:get-content|gc|cat|type)\s+[^()|;]+\)\s*-[ci]?replace\b/i;

export type PsReplace =
  | { path: string; apply: (line: string) => string }
  | { refused: 'quotes' | 'pattern' };

const plain = (quoted: string): string => (quoted[0] === "'" ? quoted.slice(1, -1).replace(/''/g, "'") : quoted.slice(1, -1));

/** Null for any other command. */
export function readPsReplace(text: string): PsReplace | null {
  const found = LINE.exec(text.trim());
  if (!found) return ATTEMPT.test(text.trim()) ? { refused: 'quotes' } : null;
  const steps: { pattern: RegExp; by: string }[] = [];
  for (const [, mode, pattern, by] of found[2].matchAll(new RegExp(STEP, 'gi'))) {
    const old = plain(pattern);
    const fresh = by === undefined ? '' : plain(by);
    // Repetitions, groups, and `$1` or a variable: not read here.
    if (/[*+?{}()|]/.test(old.replace(/\\./g, '')) || /\\[^\W_]/.test(old) || fresh.includes('$') || (pattern[0] === '"' && /[$`]/.test(old))) return { refused: 'pattern' };
    try { steps.push({ pattern: new RegExp(old, mode.toLowerCase() === 'c' ? 'g' : 'gi'), by: fresh }); } catch { return { refused: 'pattern' }; }
  }
  return { path: found[1].replace(/^(['"])(.*)\1$/, '$2'), apply: (line) => steps.reduce((l, { pattern, by }) => l.replace(pattern, () => by), line) };
}
