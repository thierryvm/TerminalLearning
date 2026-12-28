import type { FSNode, OutputLine, TerminalEnv } from './types';
import { deflatedBytes, entriesOf, entryBytes, pack, unpack, type Entry } from './archivePack';
import { notSimulated, type TextToolResult } from './textTools';
import { tarHas, tarNames } from './programOptions';

/**
 * `tar`, `zip` and `unzip`, on files that exist only here. Captured on 22
 * December 2026: GNU tar 1.35 (Linux), libarchive's bsdtar 3.7 (the `tar` of
 * macOS and Windows), Info-ZIP zip 3.0 and unzip 6.00.
 */
export interface ArchiveDeps {
  env: TerminalEnv;
  user: string;
  node: (typed: string) => FSNode | null;
  /** Full place of a typed path, to recognise the archive among the files to pack. */
  place: (typed: string) => string;
  /** The account cannot read this node. */
  denied: (node: FSNode) => boolean;
  /** A folder this account may not enter: what it holds cannot be packed. */
  closed: (node: FSNode) => boolean;
  /** The way to that path goes through a closed folder. */
  behind: (typed: string) => boolean;
}

/** What a command leaves on disk: folders and files, in order, at the paths typed. */
export interface Extracted { path: string; entry: Entry }
export interface ArchiveResult extends TextToolResult {
  writes?: Extracted[];
  /** Words a refused write (`tar: a.txt: Cannot open: Permission denied`). */
  refused?: (path: string, why: string) => string;
}

const out = (text: string): OutputLine => ({ text, type: 'output' });
/** What bsdtar says on the error channel without it being an error (`-v`). */
const aside = (text: string): OutputLine => ({ text, type: 'output', stderr: true });
const err = (text: string): OutputLine => ({ text, type: 'error' });
const info = (text: string): OutputLine => ({ text, type: 'info' });
const shownName = (e: Entry) => (e.content === undefined ? `${e.name}/` : e.name);
/** The new archive, owned by the account that makes it. */
const archiveFile = (content: string, user: string): Entry => ({ name: '', content, permissions: '-rw-r--r--', owner: user, group: user });
const under = (dir: string, name: string) => (dir ? `${dir.replace(/[\\/]+$/, '') || '/'}/${name}`.replace(/^\/\//, '/') : name);

/** Whether `name` is one of the members asked for, or sits inside one. */
const wanted = (name: string, members: string[]) => !members.length || members.some((m) => name === m || name.startsWith(`${m}/`));

// ─── tar ─────────────────────────────────────────────────────────────────────

interface TarRequest { mode?: 'c' | 'x' | 't'; file?: string; dir?: string; gzip: boolean; verbose: boolean; keep: boolean; exclude: string[]; lateExclude: string[]; operands: string[] }

const TAR_LONG: Record<string, string> = {
  create: 'c', extract: 'x', get: 'x', list: 't', gzip: 'z', gunzip: 'z', ungzip: 'z', verbose: 'v', file: 'f', directory: 'C', cd: 'C', 'keep-old-files': 'k', exclude: 'exclude',
  'preserve-permissions': 'p', 'same-permissions': 'p',
};
const TAR_VALUED = new Set(['f', 'C', 'exclude']);

/** What bsdtar says after an option it cannot read; alone for a wrong letter. */
const BSD_USAGE = ['Usage:', '  List:    tar -tf <archive-filename>', '  Extract: tar -xf <archive-filename>', '  Create:  tar -cf <archive-filename> [filenames...]', '  Help:    tar --help'];

/** `-czf a.tgz docs`, `czf a.tgz docs`, `-c -z -f a.tgz docs`, `--create --file=a.tgz docs`. */
function tarOptions(typed: string[], gnu: boolean, fail: (...texts: string[]) => TextToolResult): TarRequest | TextToolResult {
  const request: TarRequest = { gzip: false, verbose: false, keep: false, exclude: [], lateExclude: [], operands: [] };
  const args = [...typed];
  /** GNU tar ends with 64 for an option it cannot read. */
  const misspelt = (...texts: string[]): TextToolResult => (gnu ? { ...fail(...texts), status: 64 } : { lines: [...fail(...texts).lines, ...BSD_USAGE.map(err)], status: 1 });
  const set = (key: string, value?: string): TextToolResult | undefined => {
    if (key === 'c' || key === 'x' || key === 't') {
      if (request.mode && request.mode !== key) return fail("You may not specify more than one '-Acdtrux', '--delete' or  '--test-label' option");
      request.mode = key;
    } else if (key === 'z') request.gzip = true;
    else if (key === 'v') request.verbose = true;
    else if (key === 'k') request.keep = true;
    else if (key === 'f') request.file = value;
    else if (key === 'C') request.dir = request.dir && value && !/^([\\/]|[a-z]:)/i.test(value) ? under(request.dir, value) : value;
    else if (key === 'exclude' && value) (request.operands.length ? request.lateExclude : request.exclude).push(value);
    else if (key !== 'p') return tarHas(key, gnu) ? notSimulated('tar', `-${key}`) : gnu ? misspelt(`invalid option -- '${key}'`) : misspelt();
    return undefined;
  };
  // The old way: a first word of letters without a dash; its values are the next words, in order.
  if (args.length && /^[a-zA-Z]+$/.test(args[0]) && /[cxt]/.test(args[0])) {
    const letters = args.shift() ?? '';
    for (const key of letters) {
      const failed = set(key, TAR_VALUED.has(key) ? args.shift() : undefined);
      if (failed) return failed;
    }
  }
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--') { request.operands.push(...args.slice(i + 1)); break; }
    // Behind the files, bsdtar takes `--exclude=…` for one more file.
    if (!gnu && request.operands.length && arg.startsWith('--')) { request.operands.push(arg); continue; }
    if (arg.startsWith('--')) {
      const [name, inline] = arg.slice(2).split(/=(.*)/s, 2) as [string, string | undefined];
      // Both take the beginning of a name, when it is that of a single option: `--extr`.
      const names = tarNames(gnu, Object.keys(TAR_LONG));
      const found = names.has(name) ? [name] : [...names].filter((n) => n.startsWith(name));
      if (found.length > 1) {
        return misspelt(gnu ? `option '--${name}' is ambiguous; possibilities: ${found.map((n) => `'--${n}'`).join(' ')}` : `Ambiguous option --${name} (matches --${found[0]} and --${found[1]})`);
      }
      if (!found.length) return misspelt(gnu ? `unrecognized option '--${name}'` : `Option --${name} is not supported`);
      const key = Object.prototype.hasOwnProperty.call(TAR_LONG, found[0]) ? TAR_LONG[found[0]] : undefined;
      if (!key) return notSimulated('tar', `--${found[0]}`);
      const value = TAR_VALUED.has(key) ? inline ?? args[++i] : undefined;
      const failed = TAR_VALUED.has(key) && value === undefined ? misspelt(gnu ? `option '--${found[0]}' requires an argument` : `Option --${found[0]} requires an argument`) : set(key, value);
      if (failed) return failed;
      continue;
    }
    if (!arg.startsWith('-') || arg === '-') { request.operands.push(arg); continue; }
    for (let j = 1; j < arg.length; j++) {
      const key = arg[j];
      // What follows f in the same word is the name of the archive: `-cfz a.tgz` makes a file called z.
      const value = TAR_VALUED.has(key) ? arg.slice(j + 1) || args[++i] : undefined;
      const failed = TAR_VALUED.has(key) && value === undefined ? misspelt(gnu ? `option requires an argument -- '${key}'` : `Option -${key} requires an argument`) : set(key, value);
      if (failed) return failed;
      if (TAR_VALUED.has(key)) break;
    }
  }
  return request;
}

/** One row of `tar -tvf`; every file has the date `ls -l` shows. */
function tarRow(e: Entry, env: TerminalEnv): string {
  const size = String(entryBytes(e, env !== 'windows'));
  if (env === 'linux') {
    const who = `${e.owner}/${e.group}`;
    return `${e.permissions} ${who} ${size.padStart(Math.max(0, 18 - who.length))} 2026-03-30 10:00 ${shownName(e)}`;
  }
  const [mode, owner, group] = env === 'windows' ? [e.content === undefined ? 'drwxrwxrwx' : '-rw-rw-rw-', '0', '0'] : [e.permissions, e.owner, e.group];
  return `${mode}  0 ${owner.padEnd(6)} ${group}${size.padStart(Math.max(1, 13 - group.length))} Mar 30 10:00 ${shownName(e)}`;
}

/** `*.log`, `photo-?.jpg` against a name, in one pass: no pattern can take long. `*` crosses folders, as in tar and unzip. */
function matchesGlob(pattern: string, name: string): boolean {
  let p = 0;
  let star = -1;
  let from = 0;
  for (let i = 0; i < name.length;) {
    if (pattern[p] === '*') { star = p++; from = i; }
    else if (p < pattern.length && (pattern[p] === '?' || pattern[p] === name[i])) { p++; i++; }
    else if (star >= 0) { p = star + 1; i = ++from; }
    else return false;
  }
  while (pattern[p] === '*') p++;
  return p === pattern.length;
}

const MAX_PATTERNS = 20;

/** `--exclude` patterns: against the name, or its last part. */
const excluder = (patterns: string[]) => (name: string): boolean =>
  patterns.some((p) => [name, name.slice(name.lastIndexOf('/') + 1)].some((n) => matchesGlob(p.replace(/(.)\/$/, '$1'), n)));

export function runTar(args: string[], deps: ArchiveDeps): ArchiveResult {
  const { env } = deps;
  const gnu = env === 'linux';
  const me = gnu ? 'tar' : env === 'windows' ? 'tar.exe' : 'tar';
  const help = "Try 'tar --help' or 'tar --usage' for more information.";
  const fatal = (...texts: string[]): ArchiveResult => ({ lines: texts.map((t) => err(`${me}: ${t}`)), status: gnu ? 2 : 1 });
  const usage = (...texts: string[]): ArchiveResult => { const r = fatal(...texts); return gnu ? { ...r, lines: [...r.lines, err(help)] } : r; };
  const STOP = 'Error is not recoverable: exiting now';
  const LATE = gnu ? 'Exiting with failure status due to previous errors' : 'Error exit delayed from previous errors.';

  const asked = tarOptions(args, gnu, usage);
  if ('status' in asked) return asked;
  const { mode, file, dir } = asked;
  if (!mode) return gnu ? usage("You must specify one of the '-Acdtrux', '--delete' or '--test-label' options") : fatal('Must specify one of -c, -r, -t, -u, -x');
  if (!file) return fatal(`Refusing to ${mode === 'c' ? 'write archive contents to' : 'read archive contents from'} terminal (missing -f option?)`, STOP);
  if (file === '-') return notSimulated('tar', '-f -');
  if (dir !== undefined && deps.node(dir)?.type !== 'directory') {
    const why = deps.node(dir) ? 'Not a directory' : 'No such file or directory';
    return gnu ? fatal(`${dir}: Cannot open: ${why}`, STOP) : fatal(`could not chdir to '${dir}'`);
  }
  // Each pattern is tried on each name: a handful is enough here, and keeps the terminal quick.
  if (asked.exclude.length > MAX_PATTERNS) return notSimulated('tar', '--exclude');
  // `C:\…` or `Documents\a.txt`: tar writes its names with `/`.
  const clean = (typed: string) => (env === 'windows' ? typed.replace(/\\/g, '/') : typed).replace(/(.)\/+$/, '$1');
  const lines: OutputLine[] = [];

  if (mode === 'c') {
    if (!asked.operands.length) return gnu ? usage('Cowardly refusing to create an empty archive') : fatal('no files or directories specified');
    if (deps.node(file)?.type === 'directory') return gnu ? fatal(`${file}: Cannot open: Is a directory`, STOP) : fatal(`Failed to open '${file}'`);
    const self = deps.place(file);
    const excluded = excluder(asked.exclude);
    const entries: Entry[] = [];
    const shut = new Set<FSNode>();
    let failed = false;
    let stripped = false;
    for (const typed of asked.operands) {
      const from = dir === undefined || /^([\\/~]|[a-z]:)/i.test(typed) ? typed : under(dir, typed);
      const node = deps.node(from);
      if (deps.behind(from)) { lines.push(err(`${me}: ${typed}: Cannot stat: Permission denied`)); failed = true; continue; }
      if (!node) { lines.push(err(`${me}: ${typed}: Cannot stat: No such file or directory`)); failed = true; continue; }
      const full = clean(typed);
      const lead = /^(?:[a-z]:)?(?:\/|\.\.(?:\/|$))+/i.exec(full)?.[0];
      if (lead && !stripped) {
        const what = lead.includes('..') ? '../' : '/';
        lines.push(err(gnu ? `tar: Removing leading \`${what}' from member names` : `${me}: Removing leading '${/^[a-z]:/i.test(lead) ? lead : what}' from member names`));
        stripped = true;
      }
      const name = full.slice(lead?.length ?? 0) || '.';
      entries.push(...entriesOf(node, name, true, (n, inside) => {
        if (excluded(inside)) return false;
        const at = `${deps.place(from)}${inside.slice(name.length)}`.replace(/^\/\//, '/');
        if (at === self) { if (gnu) lines.push(err(`tar: ${inside}: file is the archive; not dumped`)); return false; }
        if (!shut.has(n) && !deps.denied(n)) {
          if (n.type === 'directory' && deps.closed(n)) for (const child of Object.values(n.children)) shut.add(child);
          return true;
        }
        lines.push(err(`${me}: ${inside}: Cannot ${shut.has(n) ? 'stat' : 'open'}: Permission denied`));
        failed = true;
        return false;
      }));
    }
    // GNU tar packs all the same, then fails: a pattern only counts for the files that follow it.
    if (asked.lateExclude.length) {
      lines.push(
        err('tar: The following options were used after non-option arguments.  These options are positional and affect only arguments that follow them.  Please, rearrange them properly.'),
        ...asked.lateExclude.map((p) => err(`tar: --exclude '${p}' has no effect`)),
      );
      failed = true;
    }
    // `-v` names each entry, after the messages about names.
    if (asked.verbose) lines.push(...entries.map((e) => (gnu ? out(shownName(e)) : aside(`a ${e.name}`))));
    if (failed) lines.push(err(`${me}: ${LATE}`));
    const content = pack(asked.gzip ? 'gz' : 'tar', entries, env !== 'windows');
    return { lines, status: failed ? (gnu ? 2 : 1) : 0, writes: [{ path: file, entry: archiveFile(content, deps.user) }], refused: (p, why) => `${me}: ${gnu ? `${p}: Cannot open: ${why}` : `Failed to open '${p}'`}` };
  }

  const archive = deps.node(file);
  if (!archive) {
    if (!gnu) return fatal(`Error opening archive: Failed to open '${file}'`);
    return asked.gzip
      ? { lines: [err(`tar (child): ${file}: Cannot open: No such file or directory`), err(`tar (child): ${STOP}`), err('tar: Child returned status 2'), err(`tar: ${STOP}`)], status: 2 }
      : fatal(`${file}: Cannot open: No such file or directory`, STOP);
  }
  if (deps.denied(archive)) return gnu ? fatal(`${file}: Cannot open: Permission denied`, STOP) : fatal(`Error opening archive: Failed to open '${file}'`);
  if (archive.type === 'directory') return gnu ? fatal(`${file}: Cannot read: Is a directory`, 'At beginning of tape, quitting now', STOP) : fatal(`Error opening archive: Couldn't visit directory`);
  const opened = unpack(archive.content);
  // GNU tar reads tar archives only; libarchive also opens a zip.
  if (!opened || (gnu && (opened.kind === 'zip' || (asked.gzip && opened.kind !== 'gz')))) {
    if (!gnu) return fatal('Error opening archive: Unrecognized archive format');
    return asked.gzip
      ? { lines: [err(''), err('gzip: stdin: not in gzip format'), err('tar: Child returned status 1'), err(`tar: ${STOP}`)], status: 2 }
      : fatal('This does not look like a tar archive', LATE);
  }
  const members = asked.operands.map(clean);
  const excluded = excluder(asked.exclude);
  // libarchive also reads `*.txt` as a pattern, GNU tar only with --wildcards.
  const patterns = gnu ? [] : members.filter((m) => /[*?]/.test(m)).slice(0, MAX_PATTERNS);
  const isWanted = (name: string, among: string[]) => wanted(name, among) || patterns.some((p) => among.includes(p) && matchesGlob(p, name));
  const picked = opened.entries.filter((e) => isWanted(e.name, members) && !excluded(e.name));
  const absent = members.filter((m) => !opened.entries.some((e) => isWanted(e.name, [m])));
  const late = absent.length ? [...absent.map((m) => err(`${me}: ${m}: Not found in archive`)), err(`${me}: ${LATE}`)] : [];
  const status = absent.length ? (gnu ? 2 : 1) : 0;
  if (mode === 't') return { lines: [...picked.map((e) => out(asked.verbose ? tarRow(e, env) : shownName(e))), ...late], status };
  // GNU tar replaces the files already there; `-k` keeps them and says so.
  const kept = asked.keep ? picked.filter((e) => e.content !== undefined && deps.node(under(dir ?? '', e.name))) : [];
  return {
    lines: [
      ...(asked.verbose ? picked.map((e) => (gnu ? out(shownName(e)) : aside(`x ${shownName(e)}`))) : []),
      ...(gnu ? kept.map((e) => err(`tar: ${e.name}: Cannot open: File exists`)) : []), ...late,
      ...(gnu && kept.length && !late.length ? [err(`tar: ${LATE}`)] : []),
    ],
    status: gnu && kept.length ? 2 : status,
    writes: picked.filter((e) => !kept.includes(e)).map((e) => ({ path: under(dir ?? '', e.name), entry: e })),
    refused: (p, why) => `${me}: ${gnu ? `${p}: Cannot open: ${why}` : `${p}: Can't create '${p}'`}`,
  };
}

// ─── zip ─────────────────────────────────────────────────────────────────────

const zipName = (typed: string) => (/\.[^./\\]+$/.test(typed) ? typed : `${typed}.zip`);
/** The names a zip keeps: no `/`, `./` or `../` at the start. */
const inZip = (typed: string) => typed.replace(/\\/g, '/').replace(/^(?:[a-z]:)?(?:\.{0,2}\/)+/i, '').replace(/\/+$/, '').replace(/^\.{1,2}$/, '');

export function packed(e: Entry, newline: boolean): { stored: boolean; percent: number } {
  if (e.content === undefined) return { stored: true, percent: 0 };
  const before = entryBytes(e, newline);
  const after = deflatedBytes(e.name, e.content, newline);
  return after >= before ? { stored: true, percent: 0 } : { stored: false, percent: Math.round(100 - (after * 100) / before) };
}

export function runZip(args: string[], deps: ArchiveDeps): ArchiveResult {
  let recursive = false;
  let quiet = false;
  const words: string[] = [];
  for (const [i, arg] of args.entries()) {
    if (arg === '--') { words.push(...args.slice(i + 1)); break; }
    if (!arg.startsWith('-') || arg === '-') { words.push(arg); continue; }
    if (arg === '--recurse-paths') { recursive = true; continue; }
    if (arg === '--quiet') { quiet = true; continue; }
    if (arg.startsWith('--')) return notSimulated('zip', arg);
    for (const key of arg.slice(1)) {
      if (key === 'r') recursive = true;
      else if (key === 'q') quiet = true;
      // -e asks for a password, -m deletes the files once packed: said, not faked.
      else if (!/\d/.test(key)) return notSimulated('zip', `-${key}`);
    }
  }
  const [typed, ...sources] = words;
  if (typed === undefined) return { lines: [info('zip attend le nom de l\'archive à créer, puis ce qu\'elle doit contenir.')], status: 16 };
  const archive = zipName(typed);
  const nothing = (...before: OutputLine[]): ArchiveResult => ({ lines: [...before, err(''), err(`zip error: Nothing to do! (${archive})`)], status: 12 });
  if (!sources.length) return nothing();
  const old = deps.node(archive);
  const before = old?.type === 'file' && !deps.denied(old) ? unpack(old.content) : null;
  if (old && before?.kind !== 'zip') {
    return { lines: [err(''), err(`zip error: Zip file structure invalid (${archive})`)], status: 3 };
  }
  const entries = new Map((before?.entries ?? []).map((e) => [e.name, e]));
  const lines: OutputLine[] = [];
  const self = deps.place(archive);
  const shut = new Set<FSNode>();
  let found = false;
  let status = 0;
  for (const source of sources) {
    const node = deps.node(source);
    if (!node) { lines.push(err(`\tzip warning: name not matched: ${source}`)); continue; }
    const name = inZip(source);
    const added = entriesOf(node, name, recursive, (n, inside) => {
      if (`${deps.place(source)}${inside.slice(name.length)}`.replace(/^\/\//, '/') === self) return false;
      if (!shut.has(n) && !deps.denied(n)) {
        if (n.type === 'directory' && deps.closed(n)) for (const child of Object.values(n.children)) shut.add(child);
        return true;
      }
      lines.push(err(`\tzip warning: could not open for reading: ${inside}`));
      status = 18;
      return false;
    }).map((e) => ({ ...e, name: e.name.replace(/^\/+/, '') })).filter((e) => e.name);
    for (const e of added) {
      found = true;
      if (!quiet) {
        const { stored, percent } = packed(e, true);
        lines.push(out(`${entries.has(e.name) ? 'updating' : '  adding'}: ${shownName(e)} (${stored ? 'stored' : 'deflated'} ${percent}%)`));
      }
      entries.set(e.name, e);
    }
  }
  if (!found) return nothing(...lines);
  return { lines, status, writes: [{ path: archive, entry: archiveFile(pack('zip', [...entries.values()], true), deps.user) }], refused: (_, why) => `zip I/O error: ${why}\nzip error: Could not create output file (${archive})` };
}

// ─── unzip ───────────────────────────────────────────────────────────────────

export function runUnzip(args: string[], deps: ArchiveDeps): ArchiveResult {
  let list = false;
  let quiet = false;
  let existing: 'ask' | 'replace' | 'keep' = 'ask';
  let dir: string | undefined;
  const words: string[] = [];
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (!arg.startsWith('-') || arg === '-') { words.push(arg); continue; }
    for (let j = 1; j < arg.length; j++) {
      const key = arg[j];
      if (key === 'l') list = true;
      else if (key === 'q') quiet = true;
      else if (key === 'o') existing = 'replace';
      else if (key === 'n') existing = 'keep';
      else if (key === 'd') { dir = arg.slice(j + 1) || args[++i]; break; }
      else return notSimulated('unzip', `-${key}`);
    }
  }
  const [typed, ...members] = words;
  if (typed === undefined) return { lines: [info('unzip attend le nom de l\'archive à ouvrir.')], status: 10 };
  const name = [typed, `${typed}.zip`, `${typed}.ZIP`].find((n) => deps.node(n)?.type === 'file');
  const node = name === undefined ? null : deps.node(name);
  if (name === undefined || node?.type !== 'file' || deps.denied(node)) {
    return { lines: [err(`unzip:  cannot find or open ${typed}, ${typed}.zip or ${typed}.ZIP.`)], status: 9 };
  }
  const opened = unpack(node.content);
  if (opened?.kind !== 'zip') {
    return {
      lines: [
        out(`Archive:  ${name}`),
        ...['  End-of-central-directory signature not found.  Either this file is not', '  a zipfile, or it constitutes one disk of a multi-part archive.  In the', '  latter case the central directory and zipfile comment will be found on', '  the last disk(s) of this archive.', `unzip:  cannot find zipfile directory in one of ${name} or`, `        ${name}.zip, and cannot find ${name}.ZIP, period.`].map(err),
      ],
      status: 9,
    };
  }
  if (members.length > MAX_PATTERNS) return { lines: [info(`Ce terminal d'entraînement s'arrête à ${MAX_PATTERNS} noms pour unzip.`)], status: 1 };
  const picked = members.length ? opened.entries.filter((e) => members.some((m) => matchesGlob(m, shownName(e)))) : opened.entries;
  if (list) {
    const rows = picked.map((e) => out(`${String(entryBytes(e, true)).padStart(9)}  2026-03-30 10:00   ${shownName(e)}`));
    const total = picked.reduce((sum, e) => sum + entryBytes(e, true), 0);
    return {
      lines: [
        out(`Archive:  ${name}`), out('  Length      Date    Time    Name'), out('---------  ---------- -----   ----'), ...rows,
        out('---------                     -------'), out(`${String(total).padStart(9)}                     ${picked.length} file${picked.length === 1 ? '' : 's'}`),
      ],
      status: picked.length ? 0 : 11,
    };
  }
  const lines: OutputLine[] = quiet ? [] : [out(`Archive:  ${name}`)];
  if (!picked.length) return { lines: [...lines, ...members.map((m) => err(`caution: filename not matched:  ${m}`))], status: 11 };
  const writes: Extracted[] = [];
  for (const e of picked) {
    const path = under(dir ?? '', e.name);
    const there = deps.node(path);
    if (e.content === undefined) {
      if (there) continue;
      if (!quiet) lines.push(out(`   creating: ${path}/`));
    } else {
      if (there && existing === 'keep') continue;
      if (there && existing === 'ask') {
        // The real unzip stops here and waits for an answer: nothing is replaced without one.
        lines.push(
          aside(`replace ${path}? [y]es, [n]o, [A]ll, [N]one, [r]ename: `),
          info('Ce fichier existe déjà : unzip demande quoi faire. Ce terminal ne pose pas la question et ne remplace rien. Extrayez dans un autre dossier avec -d, ou remplacez avec -o.'),
        );
        return { lines, status: 1, writes, refused: (p, why) => `error:  cannot create ${p}\n        ${why}` };
      }
      if (!quiet) lines.push(out(`${packed(e, true).stored ? ' extracting' : '  inflating'}: ${path.padEnd(22)}  `));
    }
    writes.push({ path, entry: e });
  }
  return { lines, status: 0, writes, refused: (p, why) => `error:  cannot create ${p}\n        ${why}` };
}
