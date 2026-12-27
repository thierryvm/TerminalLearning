import type { OutputLine } from './types';
import { affordsPattern, longestFirst } from './patternWork';
import { SedProblem, readSedScript, type SedAddress, type SedCommand } from './sedScript';
import { getopt, helpNote, pushAll, textLines, waitsForKeyboard, type OptionSpec, type ReadText, type TextToolResult } from './textTools';

export interface SedResult extends TextToolResult {
  /** `sed -i`: the files to write, and the copies it keeps. */
  writes?: { path: string; content: string }[];
}

export const SED_MAC_USAGE = ['usage: sed script [-EHalnru] [-i extension] [file ...]',
  '       sed [-EHalnu] [-i extension] [-e script] ... [-f script_file] ... [file ...]'];

const SPEC: OptionSpec = {
  flags: 'nErsu',
  valued: 'e',
  unsupported: 'fzl',
  long: { quiet: { key: 'n', valued: false }, silent: { key: 'n', valued: false }, expression: { key: 'e', valued: true }, 'regexp-extended': { key: 'E', valued: false }, separate: { key: 's', valued: false }, unbuffered: { key: 'u', valued: false } },
  unsupportedLong: ['file', 'null-data', 'line-length', 'debug', 'posix', 'sandbox', 'follow-symlinks'],
};

const NOTE = 'Cette écriture de sed n\'est pas simulée dans ce terminal d\'entraînement. Vérifiez-la, ou reprenez celle de la leçon.';
/** What one command may write, all files together. */
const MAX_TEXT = 2_000_000;

const error = (text: string): OutputLine => ({ text, type: 'error' });

function found(address: SedAddress, line: string, number: number, last: boolean): boolean {
  if ('line' in address) return number === address.line;
  if ('last' in address) return last;
  address.pattern.lastIndex = 0;
  if (!affordsPattern(address.pattern.source, line.length)) throw new SedProblem('unsupported');
  return address.pattern.test(line);
}

/** One run over lines: where each `2,/end/` stands is kept from one line to the next. */
class Sed {
  private readonly open = new Map<SedCommand, boolean>();
  readonly out: string[] = [];
  private size = 0;
  private after: string[] = [];
  quit = false;

  constructor(private readonly commands: SedCommand[], private readonly quiet: boolean) {}

  private write(text: string): void {
    this.size += text.length + 1;
    if (this.size > MAX_TEXT) throw new SedProblem('unsupported');
    pushAll(this.out, text.split('\n'));
  }

  private applies(c: SedCommand, line: string, number: number, last: boolean): boolean {
    if (!c.from) return !c.negated;
    if (!c.to) return found(c.from, line, number, last) !== c.negated;
    let inside = this.open.get(c) ?? ('line' in c.from && c.from.line === 0 && number === 1);
    if (inside) {
      // A last line already passed ends the range where it is.
      if ('line' in c.to && number > c.to.line) {
        this.open.set(c, false);
        return found(c.from, line, number, last) !== c.negated;
      }
      this.open.set(c, !('line' in c.to ? number >= c.to.line : found(c.to, line, number, last)));
    } else if (found(c.from, line, number, last)) {
      inside = true;
      this.open.set(c, !('line' in c.to ? c.to.line <= number : 'last' in c.to && last));
    }
    return inside !== c.negated;
  }

  private substitute(c: SedCommand, line: string): string | null {
    const pattern = c.pattern!;
    if (!affordsPattern(pattern.source, line.length)) throw new SedProblem('unsupported');
    const source = longestFirst(pattern.source);
    if (source === null) throw new SedProblem('unsupported');
    let seen = 0;
    let end = -1;
    let changed = false;
    const done = line.replace(source === pattern.source ? pattern : new RegExp(source, pattern.flags), (...m) => {
      const match = m[0] as string;
      const at = m.findIndex((x, i) => i > 0 && typeof x === 'number');
      const offset = m[at] as number;
      // sed does not take an empty match glued to the one before: `s/x*/-/g` on `baac`.
      if (match === '' && offset === end) return match;
      end = offset + match.length;
      seen++;
      if (seen < (c.nth ?? 1) || (seen > (c.nth ?? 1) && !c.all)) return match;
      changed = true;
      return c.by!.map((part) => (typeof part === 'number' ? (m[part] as string | undefined) ?? '' : part)).join('');
    });
    if (done.length > MAX_TEXT) throw new SedProblem('unsupported');
    return changed ? done : null;
  }

  /** Runs the commands on one line; null when the line is dropped. */
  private pass(commands: SedCommand[], start: string, number: number, last: boolean): string | null {
    let line = start;
    for (const c of commands) {
      if (!this.applies(c, line, number, last)) continue;
      switch (c.name) {
        case 's': {
          const done = this.substitute(c, line);
          if (done === null) break;
          line = done;
          if (c.print) this.write(line);
          break;
        }
        case 'd': return null;
        case 'p': this.write(line); break;
        case '=': this.write(String(number)); break;
        case 'q': this.quit = true; return line;
        case 'y': line = [...line].map((x) => c.letters!.get(x) ?? x).join(''); break;
        case 'i': this.write(c.text!); break;
        case 'a': this.after.push(c.text!); break;
        // On a range, the new text comes once, at its end.
        case 'c': if (!c.to || c.negated || !this.open.get(c)) this.write(c.text!); return null;
        case 'group': {
          const inner = this.pass(c.commands!, line, number, last);
          if (inner === null || this.quit) return inner;
          line = inner;
        }
      }
    }
    return line;
  }

  run(lines: string[], from: number, isEnd: boolean): number {
    let number = from;
    for (let i = 0; i < lines.length && !this.quit; i++) {
      number++;
      this.after = [];
      const kept = this.pass(this.commands, lines[i], number, isEnd && i === lines.length - 1);
      if (kept !== null && !this.quiet) this.write(kept);
      for (const text of this.after) this.write(text);
    }
    return number;
  }
}

/** `-i`, `-i.bak`, and macOS's `-i ''`: taken out first, since its value never works like the others'. */
function takeInPlace(args: string[], mac: boolean): { args: string[]; suffix: string | null } {
  const kept: string[] = [];
  let suffix: string | null = null;
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') { kept.push(...args.slice(i)); break; }
    if (arg === '-e' || arg === '--expression') { kept.push(arg, ...args.slice(i + 1, i + 2)); i++; continue; }
    const m = /^-([nErsu]*)i(.*)$/s.exec(arg) ?? (mac ? null : /^--(in-place)(?:=(.*))?$/s.exec(arg));
    if (!m) { kept.push(arg); continue; }
    if (m[1] && m[1] !== 'in-place') kept.push(`-${m[1]}`);
    // macOS always wants the ending of the copy, `''` for none: `sed -i 's/a/b/' f` takes the script for it.
    suffix = m[2] ?? '';
    if (mac && !suffix) suffix = args[++i] ?? '';
  }
  return { args: kept, suffix };
}

export function runSed(typed: string[], stdin: string | undefined, read: ReadText, mac: boolean): SedResult {
  const { args, suffix } = takeInPlace(typed, mac);
  if (mac && args.some((a) => a === '--help' || a === '--version')) return helpNote('sed', args.includes('--help') ? 'help' : 'version');
  const parsed = getopt('sed', args, SPEC);
  if ('status' in parsed) return parsed;
  const has = (keys: string) => parsed.options.some((o) => keys.includes(o.key));
  const scripts = parsed.options.filter((o) => o.key === 'e').map((o) => o.value!);
  const operands = [...parsed.operands];
  if (!scripts.length) {
    const first = operands.shift();
    if (first === undefined && mac) return { lines: SED_MAC_USAGE.map(error), status: 1 };
    if (first === undefined) return { lines: [error('Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...')], status: 1 };
    scripts.push(first);
  }
  const lines: OutputLine[] = [];
  try {
    const dialect = { extended: has('Er'), mac };
    const commands = scripts.flatMap((s, i) => readSedScript(s, i + 1, dialect));
    if (suffix !== null && !operands.length) return { lines: [error(mac ? 'sed: -I or -i may not be used with stdin' : 'sed: no input files')], status: mac ? 1 : 4 };
    const waiting = waitsForKeyboard('sed', operands, stdin);
    if (waiting) return waiting;
    let status = 0;
    const inputs = (operands.length ? operands : ['-']).flatMap((name) => {
      if (name === '-' && suffix === null) return [{ name, text: stdin ?? '' }];
      const file = read(name);
      if (!('error' in file)) return [{ name, text: file.content }];
      const folder = file.error === 'directory';
      status = Math.max(status, mac ? 1 : folder ? 4 : 2);
      const why = file.error === 'missing' ? 'No such file or directory' : folder ? 'Is a directory' : 'Permission denied';
      lines.push(error(mac ? folder && suffix !== null ? `sed: ${name}: in-place editing only works for regular files` : `sed: ${name}: ${why}`
        : folder ? suffix !== null ? `sed: couldn't edit ${name}: not a regular file` : `sed: read error on ${name}: Is a directory` : `sed: can't read ${name}: ${why}`));
      return [];
    });
    if (suffix !== null) {
      const writes: SedResult['writes'] = [];
      for (const { name, text } of inputs) {
        const sed = new Sed(commands, has('n'));
        const all = textLines(text);
        sed.run(all, 0, true);
        // `sed -i 2q f`: a real sed drops what is left on some systems and keeps it on others.
        if (sed.quit) throw new SedProblem('unsupported');
        if (suffix) writes.push({ path: suffix.includes('*') ? suffix.replace(/\*/g, name) : `${name}${suffix}`, content: text });
        writes.push({ path: name, content: sed.out.join('\n') });
      }
      return { lines, status, writes };
    }
    const sed = new Sed(commands, has('n'));
    let number = 0;
    // `-s`: each file has its own line 1 and its own last line.
    const apart = has('s');
    inputs.forEach(({ text }, i) => { number = sed.run(textLines(text), apart ? 0 : number, apart || i === inputs.length - 1); });
    return { lines: [...lines, ...sed.out.map((text): OutputLine => ({ text, type: 'output' }))], status };
  } catch (e) {
    if (!(e instanceof SedProblem)) throw e;
    return { lines: e.kind === 'error' ? [error(e.message)] : [{ text: NOTE, type: 'info' }], status: 1 };
  }
}
