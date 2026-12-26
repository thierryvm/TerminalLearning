import { applyChmod, DEFAULT_UMASK, modeOf, permString } from './modeBits';
import type { OutputLine } from './types';

/**
 * `umask`: the rights new files and folders do NOT get. Captured with bash 5.2
 * on 26 December 2026. zsh on macOS prints three digits (`022`).
 */
interface UmaskResult { lines: OutputLine[]; status: number; umask?: number }

const out = (text: string): UmaskResult => ({ lines: [{ text, type: 'output' }], status: 0 });
const letters = (mask: number): string => {
  const p = permString('-', 0o777 & ~mask);
  return (['u', 'g', 'o'] as const).map((who, i) => `${who}=${p.slice(1 + i * 3, 4 + i * 3).replace(/-/g, '')}`).join(',');
};

export function runUmask(args: string[], current: number | undefined, mac: boolean): UmaskResult {
  const mask = current ?? DEFAULT_UMASK;
  const shell = mac ? 'zsh' : 'bash';
  const fail = (why: string, status = 1): UmaskResult => ({ lines: [{ text: `${shell}: umask: ${why}`, type: 'error' }], status });
  const symbolic = args[0] === '-S';
  const [mode] = symbolic ? args.slice(1) : args;
  if (mode === undefined) return out(symbolic ? letters(mask) : mask.toString(8).padStart(mac ? 3 : 4, '0'));
  if (/^\d+$/.test(mode)) {
    if (!/^[0-7]{1,4}$/.test(mode)) return fail(mac ? `bad umask` : `${mode}: octal number out of range`);
    const next = parseInt(mode, 8) & 0o777;
    return { ...(symbolic ? out(letters(next)) : { lines: [], status: 0 }), umask: next };
  }
  if (/^-[^rwxX]/.test(mode)) return fail(mac ? `bad option: ${mode}` : `${mode}: invalid option`, mac ? 1 : 2);
  // Letters say what new files MAY have: the mask is what is left out.
  const kept = applyChmod(permString('-', 0o777 & ~mask), mode, 0);
  if (!kept) return fail(mac ? `bad symbolic mode operator: ${mode}` : `\`${mode}': invalid symbolic mode operator`);
  const next = 0o777 & ~modeOf(kept.perm);
  return { ...(symbolic ? out(letters(next)) : { lines: [], status: 0 }), umask: next };
}

/** The rights a new file (666) or folder (777) gets under this mask. */
export const newMode = (type: '-' | 'd', mask: number | undefined): string =>
  permString(type, (type === 'd' ? 0o777 : 0o666) & ~(mask ?? DEFAULT_UMASK));
