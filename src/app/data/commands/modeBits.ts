/**
 * File modes with their special bits, as GNU coreutils 9.4 (`chmod`, `ls -l`)
 * and GNU findutils 4.9.0 (`find -perm`) handle them on Ubuntu 24.04.
 * Every rule below was captured in a real shell on 20 December 2026.
 *
 * A node keeps its mode as the string `ls -l` prints (`-rwsr-xr-x`): the
 * special bits live in the execute slots, `s`/`S` for setuid and setgid,
 * `t`/`T` for the sticky bit (lower case when the execute bit is also set).
 */

const SUID = 0o4000;
const SGID = 0o2000;
const STICKY = 0o1000;
const SPECIAL = SUID | SGID;

/** The default umask of a login shell (`umask` prints 0022). */
export const DEFAULT_UMASK = 0o022;

/** The 12 mode bits of an `ls -l` permission string. */
export function modeOf(perm: string): number {
  let mode = 0;
  const p = perm.slice(1);
  const bit = (i: number, value: number) => (p[i] !== '-' && p[i] !== undefined ? value : 0);
  mode |= bit(0, 0o400) | bit(1, 0o200) | bit(3, 0o040) | bit(4, 0o020) | bit(6, 0o004) | bit(7, 0o002);
  // Execute slots: x, s, t mean executable; S and T mean the special bit alone.
  if ('xst'.includes(p[2])) mode |= 0o100;
  if ('xst'.includes(p[5])) mode |= 0o010;
  if ('xst'.includes(p[8])) mode |= 0o001;
  if ('sS'.includes(p[2])) mode |= SUID;
  if ('sS'.includes(p[5])) mode |= SGID;
  if ('tT'.includes(p[8])) mode |= STICKY;
  return mode;
}

/** The permission string `ls -l` prints for a type character and 12 mode bits. */
export function permString(type: string, mode: number): string {
  const slot = (shift: number, special: number, on: string) => {
    const bits = (mode >> shift) & 7;
    const x = bits & 1;
    const last = mode & special ? (x ? on : on.toUpperCase()) : x ? 'x' : '-';
    return (bits & 4 ? 'r' : '-') + (bits & 2 ? 'w' : '-') + last;
  };
  return type + slot(6, SUID, 's') + slot(3, SGID, 's') + slot(0, STICKY, 't');
}

/** True when the owner may run the file: `x`, or `s` (setuid with execute). */
export function ownerCanExecute(perm: string): boolean {
  return (modeOf(perm) & 0o100) !== 0;
}

/** Bits a class letter selects in a symbolic mode: `t` counts for `o` only (`u+t` and `g+t` do nothing). */
const VALUE_MASK: Record<string, number> = { u: 0o4700, g: 0o2070, o: 0o1007 };
/** Bits `=` clears for a class: the class's rwx and its special bit. */
const CLEAR_MASK: Record<string, number> = { u: 0o4700, g: 0o2070, o: 0o1007 };

interface Change { mode: number; umaskHit: boolean }

/**
 * Applies a symbolic mode (`u+s`, `go-w`, `+t`, `a=rx,u+w`) to `mode`.
 * Returns null when GNU chmod would answer "invalid mode".
 * Without a class letter, the umask protects its bits (`chmod +w` gives
 * `rw-r--r--`); `umaskHit` reports when that changed the result.
 */
function applySymbolic(mode: number, spec: string, isDir: boolean, umask: number): Change | null {
  let umaskHit = false;
  for (const clause of spec.split(',')) {
    const m = clause.match(/^([ugoa]*)((?:[+\-=](?:[ugo]|[rwxXst]*))+)$/);
    if (!m) return null;
    const who = m[1].replace(/a/g, 'ugo');
    let value = 0;
    let clear = 0;
    if (who) {
      for (const w of new Set(who)) { value |= VALUE_MASK[w]; clear |= CLEAR_MASK[w]; }
    } else {
      value = 0o7777;
      clear = 0o7777;
    }
    // A directory keeps its setuid and setgid bits through `=`.
    if (isDir) clear &= ~SPECIAL;
    for (const op of m[2].match(/[+\-=](?:[ugo]|[rwxXst]*)/g) ?? []) {
      let bits = 0;
      for (const c of op.slice(1)) {
        if (c === 'r') bits |= 0o444;
        else if (c === 'w') bits |= 0o222;
        else if (c === 'x') bits |= 0o111;
        else if (c === 'X') bits |= isDir || mode & 0o111 ? 0o111 : 0;
        else if (c === 's') bits |= SPECIAL;
        else if (c === 't') bits |= STICKY;
        // `g=u`: what the owner has now, for the group.
        else bits |= ((mode >> { u: 6, g: 3, o: 0 }[c as 'u' | 'g' | 'o']) & 7) * 0o111;
      }
      const wanted = bits & value;
      const applied = who ? wanted : wanted & ~umask;
      const next = (base: number, b: number) =>
        op[0] === '+' ? base | b : op[0] === '-' ? base & ~b : (base & ~clear) | b;
      const result = next(mode, applied);
      if (!who && result !== next(mode, wanted)) umaskHit = true;
      mode = result;
    }
  }
  return { mode, umaskHit };
}

export interface ChmodResult {
  perm: string;
  /** GNU chmod warns, and exits 1, when the umask kept a bit you asked to remove. */
  umaskWarning?: string;
}

/**
 * Applies a chmod mode to a permission string. Octal (`755`, `4755`, `00755`)
 * or symbolic. Returns null for an invalid mode.
 * A directory keeps its setuid and setgid bits through an octal mode of four
 * digits or fewer: `00755` (five digits) is how GNU chmod clears them.
 */
export function applyChmod(current: string, spec: string, umask = DEFAULT_UMASK): ChmodResult | null {
  const type = current[0];
  const isDir = type === 'd';
  const mode = modeOf(current);
  if (/^[0-7]+$/.test(spec)) {
    const value = parseInt(spec, 8);
    if (value > 0o7777) return null;
    const kept = isDir && spec.length <= 4 ? mode & SPECIAL : 0;
    return { perm: permString(type, value | kept) };
  }
  const change = applySymbolic(mode, spec, isDir, umask);
  if (!change) return null;
  const perm = permString(type, change.mode);
  if (!change.umaskHit) return { perm };
  // GNU warns only when the mode starts with `-` (`chmod -w`, `chmod -w,a+r`), and only for a bit
  // the umask kept on: `chmod +w` and `chmod a+r,-w` stay silent.
  if (!spec.startsWith('-')) return { perm };
  const asked = applySymbolic(mode, spec, isDir, 0)!;
  if ((change.mode & ~asked.mode) === 0) return { perm };
  return { perm, umaskWarning: `new permissions are ${perm.slice(1)}, not ${permString(type, asked.mode).slice(1)}` };
}

/**
 * The test behind `find -perm MODE`: exactly MODE, `-MODE` (every bit of MODE
 * set), `/MODE` (any bit of MODE set; `/0` matches everything).
 * Returns null for a mode GNU find rejects (`invalid mode '+4000'`).
 */
export function permTest(arg: string): ((perm: string) => boolean) | null {
  const kind = arg[0] === '-' || arg[0] === '/' ? arg[0] : '';
  const spec = kind ? arg.slice(1) : arg;
  let wanted: number;
  if (/^[0-7]+$/.test(spec)) {
    wanted = parseInt(spec, 8);
    if (wanted > 0o7777) return null;
  } else {
    // A symbolic mode is applied to 000, without the umask.
    const change = spec ? applySymbolic(0, spec, false, 0) : null;
    if (!change) return null;
    wanted = change.mode;
  }
  if (kind === '-') return (perm) => (modeOf(perm) & wanted) === wanted;
  if (kind === '/') return (perm) => wanted === 0 || (modeOf(perm) & wanted) !== 0;
  return (perm) => modeOf(perm) === wanted;
}
