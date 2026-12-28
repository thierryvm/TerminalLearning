import { STAR, starSource } from './starPattern';
import type { OutputLine, TerminalEnv } from './types';
import { getopt, textLines, waitsForKeyboard, type OptionSpec, type TextToolResult } from './textTools';
import { grepPattern, type GrepDialect } from './grepPattern';
import { affordsPattern } from './patternWork';

/**
 * `grep` as GNU grep 3.11 runs it (Ubuntu 24.04, captured on 21 December 2026),
 * on files or on what a pipe sends. An option it does not know is refused or
 * said to be missing: it is never ignored, the result would be wrong silently.
 */

const PATTERN_MAX_LEN = 200;

export interface GrepTarget { name: string; content: string }
/** The files to search: `recursive` walks the folders. Errors are already worded. */
export type GrepFiles = (paths: string[], recursive: boolean) => { targets: GrepTarget[]; errors: OutputLine[] };

const SPEC: OptionSpec = {
  flags: 'ivnclLrRhHowxqsEFGPUI',
  valued: 'efmABC',
  unsupported: 'abTzZuyd',
  long: {
    'ignore-case': { key: 'i', valued: false }, 'invert-match': { key: 'v', valued: false }, 'line-number': { key: 'n', valued: false },
    count: { key: 'c', valued: false }, 'files-with-matches': { key: 'l', valued: false }, 'files-without-match': { key: 'L', valued: false },
    recursive: { key: 'r', valued: false }, 'dereference-recursive': { key: 'R', valued: false },
    'no-filename': { key: 'h', valued: false }, 'with-filename': { key: 'H', valued: false }, 'only-matching': { key: 'o', valued: false },
    'word-regexp': { key: 'w', valued: false }, 'line-regexp': { key: 'x', valued: false }, quiet: { key: 'q', valued: false }, silent: { key: 'q', valued: false },
    'no-messages': { key: 's', valued: false }, 'extended-regexp': { key: 'E', valued: false }, 'fixed-strings': { key: 'F', valued: false },
    'basic-regexp': { key: 'G', valued: false }, 'perl-regexp': { key: 'P', valued: false }, regexp: { key: 'e', valued: true }, file: { key: 'f', valued: true },
    'max-count': { key: 'm', valued: true }, 'after-context': { key: 'A', valued: true }, 'before-context': { key: 'B', valued: true }, context: { key: 'C', valued: true },
    include: { key: 'include', valued: true }, exclude: { key: 'exclude', valued: true }, 'exclude-dir': { key: 'exclude-dir', valued: true },
  },
  unsupportedLong: ['byte-offset', 'null', 'null-data', 'binary-files', 'text', 'label', 'initial-tab', 'line-buffered', 'directories', 'devices', 'binary', 'group-separator', 'no-group-separator'],
};

const fail = (...texts: string[]): TextToolResult => ({ lines: texts.map((text) => ({ text, type: 'error' })), status: 2 });

const USAGE = ['Usage: grep [OPTION]... PATTERNS [FILE]...', "Try 'grep --help' for more information."];

/** `*.md` of --include / --exclude, against a file name. */
export const nameGlob = (glob: string) =>
  new RegExp(`^${starSource(glob.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, STAR).replace(/\?/g, '.'))}$`, 'u');

/** `--color` changes nothing here (no colour); `-3` is the old spelling of `-C 3`. */
function normalize(args: string[]): string[] {
  const end = args.indexOf('--');
  return args.flatMap((a, i) => {
    if (end >= 0 && i >= end) return [a];
    if (/^--col(?:ou?|ou?r)?(=(auto|always|never))?$/.test(a)) return [];
    return /^-\d+$/.test(a) && !/^-[a-zA-Z]*[efmABC]$/.test(args[i - 1] ?? '') ? ['-C', a.slice(1)] : [a];
  });
}

const MAX_PATTERNS = 200;
/** No pattern at all: nothing is found, and `-v` keeps every line. */
function nothingToFind(paths: string[], inverted: boolean, files: GrepFiles, stdin?: string): TextToolResult {
  const { targets, errors } = paths.length ? files(paths, false) : { targets: [{ name: '-', content: stdin ?? '' }], errors: [] };
  const kept = inverted ? targets.flatMap((t) => (t.content ? t.content.split('\n') : []).map((l) => (targets.length > 1 ? `${t.name}:${l}` : l))) : [];
  return { lines: [...errors, ...kept.map((text) => ({ text, type: 'output' as const }))], status: errors.length ? 2 : kept.length ? 0 : 1 };
}

export interface GrepRun {
  args: string[];
  stdin?: string;
  files: GrepFiles;
  env?: TerminalEnv;
  /** Forces how the pattern is read, for Select-String. */
  dialect?: GrepDialect;
}

export function runGrep({ args, stdin, files, env, dialect }: GrepRun): TextToolResult {
  const parsed = getopt('grep', normalize(args), SPEC);
  if ('status' in parsed) {
    if (parsed.lines[0]?.type !== 'error') return parsed;
    return fail(parsed.lines[0].text, ...USAGE);
  }
  const on = (key: string) => parsed.options.some((o) => o.key === key);
  const values = (key: string) => parsed.options.filter((o) => o.key === key).map((o) => o.value ?? '');
  // macOS ships BSD grep, which has no -P.
  if (env === 'macos' && on('P')) return fail('grep: invalid option -- P', 'usage: grep [-abcdDEFGHhIiJLlMmnOopqRSsUVvwXxZz] [-A num] [-B num] [-C[num]]');

  const operands = [...parsed.operands];
  const patterns = values('e');
  // `-f liste.txt`: one pattern per line of the file; an empty file matches nothing.
  const lists = values('f');
  for (const name of lists) {
    const { targets: [list], errors: [wrong] } = name === '-' ? { targets: [{ name, content: stdin ?? '' }], errors: [] } : files([name], false);
    if (!list) return fail(wrong?.text ?? `grep: ${name}: No such file or directory`);
    if (list.content) patterns.push(...list.content.split('\n'));
  }
  if (patterns.length > MAX_PATTERNS) return { lines: [{ text: `Ce terminal d'entraînement ne cherche pas plus de ${MAX_PATTERNS} motifs à la fois.`, type: 'info' }], status: 2 };
  if (!patterns.length && lists.length) return nothingToFind(operands, on('v'), files, stdin);
  if (!patterns.length) {
    const first = operands.shift();
    if (first === undefined) return fail(...USAGE);
    patterns.push(first);
  }
  if (patterns.some((p) => p.length > PATTERN_MAX_LEN)) return fail('grep: pattern too long (max 200 characters)');

  const number = (key: string, message: string): number | undefined | TextToolResult => {
    const raw = values(key).pop();
    if (raw === undefined) return undefined;
    return /^\d+$/.test(raw) ? Number(raw) : fail(`grep: ${raw}: ${message}`);
  };
  const max = values('m').pop();
  if (max !== undefined && !/^-?\d+$/.test(max)) return fail('grep: invalid max count');
  const limit = max === undefined || max.startsWith('-') ? Infinity : Number(max);
  const around = ['A', 'B', 'C'].map((k) => number(k, 'invalid context length argument'));
  const wrong = around.find((n): n is TextToolResult => typeof n === 'object');
  if (wrong) return wrong;
  const [after, before] = [around[0] ?? around[2], around[1] ?? around[2]] as (number | undefined)[];

  // The last of -E, -F, -G, -P wins.
  const mode = parsed.options.map((o) => o.key).filter((k) => 'EFGP'.includes(k)).pop();
  const compiled = grepPattern(patterns, {
    dialect: dialect ?? (mode === 'E' ? 'extended' : mode === 'F' ? 'fixed' : mode === 'P' ? 'js' : 'basic'),
    ignoreCase: on('i'), word: on('w'), line: on('x'), mac: env === 'macos', pcre: mode === 'P',
  });
  if (!compiled.ok) return fail(`grep: ${compiled.error}`);
  const regex = new RegExp(compiled.source, compiled.flags);
  const every = new RegExp(compiled.source, `${compiled.flags}g`);

  const recursive = on('r') || on('R');
  let targets: GrepTarget[];
  let errors: OutputLine[] = [];
  let failed = false;
  if (!operands.length && !recursive) {
    const waiting = waitsForKeyboard('grep', [], stdin);
    if (waiting) return waiting;
    targets = [{ name: '(standard input)', content: stdin ?? '' }];
  } else {
    // `grep -r motif` searches the current folder, and names files without `./`.
    const here = !operands.length;
    const found = files(here ? ['.'] : operands.filter((p) => p !== '-'), recursive);
    targets = here ? found.targets.map((t) => ({ ...t, name: t.name.replace(/^\.\//, '') })) : found.targets;
    if (operands.includes('-')) targets = [...targets, { name: '(standard input)', content: stdin ?? '' }];
    failed = found.errors.length > 0;
    errors = on('s') ? [] : found.errors;
    const base = (n: string) => n.split('/').pop() ?? n;
    const include = values('include').map(nameGlob);
    const exclude = values('exclude').map(nameGlob);
    const excludeDir = values('exclude-dir').map((d) => nameGlob(d.replace(/\/$/, '')));
    targets = targets.filter((t) => (!include.length || include.some((r) => r.test(base(t.name))))
      && !exclude.some((r) => r.test(base(t.name)))
      && !t.name.split('/').slice(0, -1).some((d) => d !== '.' && excludeDir.some((r) => r.test(d))));
  }

  // Like grep: the file name prefixes each match as soon as several files can match.
  const named = parsed.options.map((o) => o.key).filter((k) => k === 'h' || k === 'H').pop();
  const withName = named ? named === 'H' : recursive || operands.length > 1;
  const invert = on('v');
  const numbered = on('n');
  const out: string[] = [];
  let selected = false;
  let printedGroup = false;
  for (const { name, content } of targets) {
    const all = textLines(content);
    const hits: number[] = [];
    if (!all.every((line) => affordsPattern(regex.source, line.length))) return { lines: [{ text: 'Ce motif peut demander un temps énorme sur ce texte : ce terminal d\'entraînement ne l\'essaie pas. Écrivez-le plus simplement.', type: 'info' }], status: 2 };
    for (let i = 0; i < all.length && hits.length < limit; i++) if (regex.test(all[i]) !== invert) hits.push(i);
    if (hits.length) selected = true;
    if (on('q')) continue;
    // -l / -L list file names, -c counts per file. With -L too, the exit status
    // says whether a line matched, not whether a name was listed (grep 3.11).
    if (on('l') || on('L')) {
      if ((hits.length > 0) === on('l')) out.push(name);
      continue;
    }
    if (on('c')) { out.push(`${withName ? `${name}:` : ''}${hits.length}`); continue; }
    const label = (i: number, sep: ':' | '-') => `${withName ? `${name}${sep}` : ''}${numbered ? `${i + 1}${sep}` : ''}`;
    if (on('o')) {
      if (!invert) for (const i of hits) for (const m of all[i].matchAll(every)) if (m[0]) out.push(`${label(i, ':')}${m[0]}`);
      continue;
    }
    if (after === undefined && before === undefined) { for (const i of hits) out.push(`${label(i, ':')}${all[i]}`); continue; }
    let last = -1;
    const isHit = new Set(hits);
    for (const h of hits) {
      const from = Math.max(last + 1, h - (before ?? 0));
      const to = Math.min(all.length - 1, h + (after ?? 0));
      if (from > to) continue;
      // `--` between groups of lines that do not touch, unless no context was asked (-A 0 keeps it).
      if (printedGroup && (last < 0 || from > last + 1)) out.push('--');
      for (let i = from; i <= to; i++) {
        // The context after a match stops where the next match takes over.
        out.push(`${label(i, isHit.has(i) ? ':' : '-')}${all[i]}`);
      }
      last = to;
      printedGroup = true;
    }
  }
  // Exit status: 0 when a line (or file) was selected, 1 when none, 2 after an error (but -q with a match is 0).
  const status = failed && !(on('q') && selected) ? 2 : selected ? 0 : 1;
  return { lines: [...out.map((text): OutputLine => ({ text, type: 'output' })), ...errors], status };
}
