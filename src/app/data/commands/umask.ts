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
  // `-S` shows letters; bash's `-p` prints a line that can be typed again.
  const known = mac ? /^-S+$/ : /^-[Sp]+$/;
  const first = args.findIndex((a) => !known.test(a));
  const options = (first < 0 ? args : args.slice(0, first)).join('');
  const rest = first < 0 ? [] : args.slice(first);
  const ended = rest[0] === '--';
  const mode = ended ? rest[1] : rest[0];
  const symbolic = options.includes('S');
  if (mode === undefined) {
    const shown = symbolic ? letters(mask) : mask.toString(8).padStart(mac ? 3 : 4, '0');
    return out(options.includes('p') ? `umask ${symbolic ? '-S ' : ''}${shown}` : shown);
  }
  if (/^\d+$/.test(mode)) {
    if (!/^[0-7]{1,4}$/.test(mode)) return fail(mac ? `bad umask` : `${mode}: octal number out of range`);
    const next = parseInt(mode, 8) & 0o777;
    return { ...(symbolic ? out(letters(next)) : { lines: [], status: 0 }), umask: next };
  }
  if (!ended && /^-./.test(mode)) {
    if (mac) return fail(`bad option: ${mode}`);
    const refused = fail(`-${[...mode.slice(1)].find((c) => !'Sp'.includes(c)) ?? '-'}: invalid option`, 2);
    return { ...refused, lines: [...refused.lines, { text: 'umask: usage: umask [-p] [-S] [mode]', type: 'error' }] };
  }
  // Letters say what new files MAY have: the mask is what is left out.
  const kept = applyChmod(permString('-', 0o777 & ~mask), mode, 0);
  if (!kept) return fail(mac ? `bad symbolic mode operator: ${mode}` : `\`${mode}': invalid symbolic mode operator`);
  const next = 0o777 & ~modeOf(kept.perm);
  return { ...(symbolic ? out(letters(next)) : { lines: [], status: 0 }), umask: next };
}

/** The rights a new file (666) or folder (777) gets under this mask. */
export const newMode = (type: '-' | 'd', mask: number | undefined): string =>
  permString(type, (type === 'd' ? 0o777 : 0o666) & ~(mask ?? DEFAULT_UMASK));

const RWX = 'rwxrwxrwx';
/** The rights of a copy: those of the original, less what the mask takes away. The setuid bit stays behind, the sticky bit too except on a folder (GNU cp 9.4). */
export const copiedMode = (permissions: string, mask: number | undefined): string =>
  permissions[0] + [...permissions.slice(1, 10)].map((bit, i) => {
    const held = bit !== '-' && !(i % 3 === 2 && /[ST]/.test(bit));
    if (i === 8 && permissions[0] === 'd' && /[tT]/.test(bit)) return bit === 't' && !((mask ?? DEFAULT_UMASK) & 1) ? 't' : 'T';
    return held && !((mask ?? DEFAULT_UMASK) & (0o400 >> i)) ? RWX[i] : '-';
  }).join('') + permissions.slice(10);
