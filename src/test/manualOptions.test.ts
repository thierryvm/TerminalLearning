import { beforeAll, describe, expect, it } from 'vitest';
import captured from './fixtures/manualOptions.json';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { cmdletPage, keysPage, optionNames, unixPage } from '@/app/data/manual/layout';
import { EDITOR_HELP, manualNames } from '@/app/data/manual/index';
import { loadManuals } from '@/app/data/manual/loader';
import type { CmdletManual, KeysManual, Manual, UnixManual, UnixSystem } from '@/app/data/manual/types';
import { createInitialState, processCommand, type TerminalEnv, type TerminalState } from '@/app/data/terminalEngine';

/**
 * The manuals against the real programs. The lists of options come from the
 * `--help` of Ubuntu 24.04 (coreutils 9.4, findutils 4.9, grep 3.11, man-db 2.12, nano 7.2,
 * vim 9.1, git 2.43, curl 8.5, tar 1.35, OpenSSH 9.6), bash 5.2's `help` and `Get-Command` of PowerShell 7.7, read on 26
 * December 2026. macOS has no such list here: each page is held to the letters
 * of the syntax line that Apple's own page gives.
 */
const files = import.meta.glob<Manual>('../app/data/manual/pages/*.ts', { import: 'default', eager: true });
const pages = Object.fromEntries(Object.entries(files).map(([path, page]) => [path.replace(/^.*\/|\.ts$/g, ''), page]));
const unix = Object.values(pages).filter((p): p is UnixManual => p.kind === 'unix');
const cmdlets = Object.values(pages).filter((p): p is CmdletManual => p.kind === 'cmdlet');
const editors = Object.values(pages).filter((p): p is KeysManual => p.kind === 'keys');

const column = (system: UnixSystem) => (system === 'linux' ? 0 : 1);
const listed = (page: UnixManual, system: UnixSystem) => page.options.flatMap((o) => optionNames(o[column(system)]).filter(Boolean));
/** `-S[N]`, `+<lnum>`: the option itself. */
const root = (name: string) => name.replace(/[[<].*$/, '');

describe('the manuals cover the real options', () => {
  it('has a page for every name of the index, and nothing else', () => {
    const names = new Set([...manualNames('linux'), ...manualNames('macos'), ...manualNames('windows'), ...Object.values(EDITOR_HELP)]);
    expect(Object.keys(pages).sort()).toEqual([...names].sort());
  });

  it.each(Object.entries(captured.linux))('%s on Linux', (name, options) => {
    const page = pages[name] as UnixManual;
    const known = new Set([...listed(page, 'linux'), ...listed(page, 'linux').map(root)]);
    expect(options.filter((o) => !known.has(o))).toEqual([]);
  });

  it.each(Object.entries(captured.powershell))('%s on Windows', (name, parameters) => {
    const page = pages[name.toLowerCase()] as CmdletManual;
    const facts = page.facts.parameters.map((p) => p.name);
    expect(parameters.filter((p) => !facts.includes(p))).toEqual([]);
    expect(Object.keys(page.parameters).sort()).toEqual([...facts].sort());
  });

  it.each(unix.filter((p) => !/^(?:vim|nano|git.*)$/.test(p.name)).map((p) => [p.name, p] as const))('%s on macOS: every letter of its syntax', (_, page) => {
    const known = new Set(listed(page, 'macos').map(root));
    // `[-@ABCFG…]` and `[-m mode]`: a run of letters, or one letter and its value.
    const letters = page.usage.macos.flatMap((line) => [...line.matchAll(/[[| ]-([\w@%,]+)(?=[\]| ]|$)/g)].filter((m) => !m[1].includes('_')).flatMap((m) => [...m[1]]));
    expect([...new Set(letters)].filter((l) => !known.has(`-${l}`))).toEqual([]);
  });
});

describe('the manuals say things in both languages', () => {
  const shown = (language: 'fr' | 'en') => [
    ...unix.flatMap((p) => (['linux', 'macos'] as const).map((s) => unixPage(p, s, language))),
    ...cmdlets.map((p) => cmdletPage(p, 'full', language)),
    ...editors.map((p) => keysPage(p, language)),
  ].flatMap((page) => page.blocks.map((b) => ({ page: page.title, text: b.text, kind: b.kind })));

  it('leaves nothing empty, and no dash or arrow used as a sentence', () => {
    for (const language of ['fr', 'en'] as const) {
      expect(shown(language).filter((b) => !b.text.trim() || /[—→]| - .* - /.test(b.text))).toEqual([]);
    }
  });

  it('writes no French in the English pages', () => {
    const french = /[éèêàùç]|\b(?:le|les|des|une|dans|avec|pour|fichier|dossier)\b/;
    expect(shown('en').filter((b) => b.kind === 'text' && french.test(b.text.replace(/`[^`]*`/g, '')))).toEqual([]);
  });
});

/** An exercise gives a goal: its answer must not be waiting in the examples. */
it('no example is the answer of an exercise', () => {
  const answers = new Set(Object.values(LESSON_SOLUTIONS).flatMap((s) => Object.values(s).flat()).map((c) => c.trim().toLowerCase()));
  const examples = [...unix, ...cmdlets].flatMap((p) => p.examples.map(([command]) => command));
  // The two shortest forms of `man` and of `ls` are what the lesson itself shows.
  expect(examples.filter((e) => answers.has(e.toLowerCase()))).toEqual([]);
});

// ── What the ✓ promises ──

const start = (env: TerminalEnv, lines: string[]): TerminalState =>
  lines.reduce((state, line) => processCommand(state, line, env).newState, createInitialState(env));
const PLACE = ['mkdir -p d/sub vide', "printf 'foo bar\\n\\n\\n\\tFoo\\nx foo foo\\nb.b\\n' > a.txt", 'echo foo > d/c.log', 'touch d/.h', 'echo foo > mots.txt', 'echo old > z.md',
  "printf ' b 10\\nB 9\\n-a 9\\na 10\\na 10\\n10\\n9\\nfeb\\ndec\\n' > tri.txt", "printf 'a x\\na x\\nA x\\nb x\\nb y\\n' > suite.txt", 'seq 12 > dix.txt'];
const VALUES: Record<string, string> = { LOCALE: 'en', WHEN: 'always', when: 'always', WORD: 'slash', slash: 'slash', MODE: '700', mode: '700', NUM: '1', num: '1', PATTERNS: 'foo', pattern: 'foo', FILE: 'mots.txt', file: 'mots.txt', GLOB: '*.txt' };
/** A value that depends on the command. */
const VALUE_OF: Record<string, Record<string, string>> = {
  sort: { KEYDEF: '2', field1: '2', SEP: 'o', char: 'o', FILE: 'o.txt', output: 'o.txt', WORD: 'numeric' },
  uniq: { METHOD: 'separate', septype: 'separate' },
  cut: { LIST: '2', list: '2', DELIM: 'o', delim: 'o', STRING: '+' },
  wc: { WHEN: 'always' },
  sed: { script: 's/foo/x/', SUFFIX: '.bak', extension: '.bak', N: '20', file: 'mots.txt' },
  awk: { value: 'o', fs: 'o', value2: 'n=1' },
  kill: { sigspec: 'TERM', signal_name: 'TERM', signum: '15', exit_status: '9' },
  ps: { PID: '1', pid: '1', UID: 'root', uid: 'root', user: 'root', format: 'pid,comm', fmt: 'pid,comm', command: 'bash', spec: '-rss' },
  chmod: { ACE: 'x' },
  find: { PATTERN: '"*.txt"', pattern: '"*.txt"', LETTER: 'd', t: 'd', NAME: 'root', uname: 'root', gname: 'root', LEVELS: '1', FORMAT: '%p' },
};
const LINES: Record<string, (option: string) => string> = {
  ls: (o) => `ls ${o} d`, cat: (o) => `cat ${o} a.txt`, mkdir: (o) => `mkdir ${o} neuf`, touch: (o) => `touch ${o} n.txt`, cp: (o) => `cp ${o} a.txt z.md`, mv: (o) => `mv ${o} a.txt z.md`,
  rm: (o) => `rm ${o} a.txt`, grep: (o) => (/^(?:-[ef]\b|--regexp|--file)/.test(o) ? `grep ${o} a.txt` : `grep ${o} foo a.txt`), cd: (o) => `cd ${o} d`, pwd: (o) => `pwd ${o}`, echo: (o) => `echo ${o} 'a\\tb'`,
  man: (o) => `man ${o} ls | head -4`,
  sort: (o) => `sort ${o} tri.txt`, uniq: (o) => `uniq ${o} suite.txt`, wc: (o) => `wc ${o} a.txt`, tee: (o) => `echo foo | tee ${o} z.md`, chmod: (o) => (/^--reference/.test(o) ? `chmod ${o} z.md` : `chmod ${o} 700 d`),
  cut: (o) => (/^(?:-[bcf]|--(?:bytes|characters|fields))/.test(o) ? `cut ${o} a.txt` : `cut ${/^(?:-d|--delimiter)/.test(o) ? '' : '-d o '}${o} -f 2 a.txt`),
  head: (o) => (/^-(?:n|c|-lines|-bytes)/.test(o) ? `head ${o} dix.txt` : `head ${o} a.txt${/^-(?:q|-quiet|-silent)/.test(o) ? ' z.md' : ''}`), tail: (o) => LINES.head(o).replace(/^head/, 'tail'),
  sed: (o) => (/^(?:-i|-I|--in-place)/.test(o) ? `sed ${o} s/foo/x/ a.txt` : /^(?:-e|--expression|-f|--file)/.test(o) ? `sed ${o} a.txt` : `sed ${o} 's/foo+/x/p' a.txt`),
  awk: (o) => (/^-(?:f|v)/.test(o) ? `awk ${o} '{ print n }' a.txt` : `awk ${o} '{ print $1 }' a.txt`),
  kill: (o) => `kill ${o}${/^-(?:s|n|signal)/.test(o) ? ' 1234' : ''}`, ps: (o) => `ps ${o}`,
  find: (o) => (/^-(?:exec|ok)/.test(o) ? `find . ${o.replace(/ .*/, '')} echo vu {} \\;` : /^-(?:[HLPEXsxDO]\b|f |help|version|-)/.test(o) ? `find ${o} .` : /^-(?:a|and|o|or)$/.test(o) ? `find . -name a.txt ${o} -name z.md` : /^-not$/.test(o) ? 'find . -not -name z.md' : /^-i?regex /.test(o) ? `find . ${o.replace('*', '.*')}` : `find . ${o.replace('-newerXY', '-newermt')}`),
};
/** Marked, though this small folder shows no difference: tried by hand on another one, or the default. */
const QUIET: Record<string, string> = {
  ls: '-C -h --human-readable', cat: '-v --show-nonprinting', mkdir: '-p --parents', cp: '-a --archive -f --force -R -r --recursive', mv: '-f --force', rm: '-f --force -r -R --recursive -d --dir',
  grep: '-E --extended-regexp -F --fixed-strings -G --basic-regexp -w --word-regexp -s --no-messages -h --no-filename --exclude-dir -e --regexp -f --file --include --exclude', cd: '-L -P', pwd: '-L -P', echo: '-n -e -E', cut: '-d --delimiter -b --bytes -c --characters -f --fields -n --output-delimiter', chmod: '-f --silent --quiet', find: '-true -a -and -P -print -mindepth',
  sort: '-t --field-separator -b --ignore-leading-blanks -d --dictionary-order -f --ignore-case -s --stable -c --check', tail: '-F -f --follow -n --lines', head: '',
  sed: '-s --separate -u --unbuffered', ps: '-w w',
};

/** The options of a page, with the value each one takes, written as on a command line. */
function calls(page: UnixManual, system: UnixSystem, wanted: (names: string[]) => boolean): Array<[name: string, call: string]> {
  return page.options.filter((o) => o[column(system)] && wanted(optionNames(o[column(system)]))).flatMap((o) => {
    const term = o[column(system)];
    const value = /[=[ ]+([A-Za-z_]\w*)\]?$/.exec(term.split(', ').pop()!)?.[1];
    const given = value === undefined ? '' : VALUE_OF[page.name]?.[value] ?? VALUES[value] ?? '1';
    return optionNames(term).filter((n) => n !== '--help').map((n): [string, string] => [n, value === undefined || (term.includes('[=') && !n.startsWith('--')) ? n : n.startsWith('--') ? `${n}=${given}` : `${n} ${given}`]);
  });
}

describe.each(['linux', 'macos'] as const)('options on %s', (system) => {
  // `man -L` shows a page: it must be there.
  beforeAll(() => loadManuals(['ls']));
  const place = start(system, PLACE);
  const result = (line: string) => {
    const r = processCommand(place, line, system);
    return { said: r.lines.map((l) => l.text).join('\n'), all: JSON.stringify([r.lines, r.newState.root, r.newState.cwd, r.status]) };
  };
  const tested = unix.filter((p) => LINES[p.name]);

  it.each(tested.map((p) => [p.name, p] as const))('%s: what is marked ✓ does something', (name, page) => {
    const plays = page.plays[system].split(' ').filter(Boolean);
    for (const played of plays) expect(listed(page, system)).toContain(played);
    const quiet = new Set((QUIET[name] ?? '').split(' '));
    const without = result(LINES[name]('')).all;
    for (const [option, call] of calls(page, system, (names) => names.some((n) => plays.includes(n)))) {
      const { said, all } = result(LINES[name](call));
      expect(said, call).not.toMatch(/n'est pas simulé|unrecognized|invalid option|usage/i);
      if (!quiet.has(option)) expect(all === without ? `${call} changes nothing` : '').toBe('');
    }
  });

  it.each(tested.map((p) => [p.name, p] as const))('%s: a real option is never called unknown', (name, page) => {
    const refused = calls(page, system, () => true).filter(([, call]) => !/NUM$/.test(call)).map(([, call]) => [call, result(LINES[name](call)).said])
      .filter(([, said]) => /unrecognized|invalid option|illegal option|too many arguments|not in pwd|unknown primary|unknown predicate|invalid mode/i.test(said));
    expect(refused).toEqual([]);
  });
});

describe('parameters on Windows', () => {
  const place = start('windows', ['mkdir d', "'foo','Foo','b.r','bxr' | Set-Content a.txt", "Set-Content d/c.log 'foo'"]);
  const run = (line: string) => processCommand(place, line, 'windows');
  const said = (line: string) => run(line).lines.map((l) => l.text).join('\n');

  it('never calls a real parameter unknown', () => {
    const LINE: Record<string, string> = {
      'Get-ChildItem': 'Get-ChildItem', 'Set-Location': 'Set-Location d', 'Get-Location': 'Get-Location', 'Get-Content': 'Get-Content a.txt', 'Set-Content': 'Set-Content a.txt z', 'New-Item': 'New-Item n.txt',
      'Copy-Item': 'Copy-Item a.txt b.txt', 'Move-Item': 'Move-Item a.txt b.txt', 'Remove-Item': 'Remove-Item a.txt', 'Select-String': 'Select-String foo a.txt', 'Get-Help': 'Get-Help Get-Date',
      'Rename-Item': 'Rename-Item a.txt b.txt', 'Sort-Object': 'Get-Content a.txt | Sort-Object', 'Group-Object': 'Get-Content a.txt | Group-Object', 'Measure-Object': 'Get-Content a.txt | Measure-Object', 'Select-Object': 'Get-Content a.txt | Select-Object',
      'Where-Object': 'Get-ChildItem | Where-Object Name', 'ForEach-Object': 'Get-Content a.txt | ForEach-Object', 'Get-Unique': 'Get-Content a.txt | Get-Unique', 'Add-Content': 'Add-Content a.txt z', 'Tee-Object': 'Get-Content a.txt | Tee-Object',
      'Get-Process': 'Get-Process', 'Stop-Process': 'Stop-Process',
    };
    const refused = cmdlets.flatMap((p) => p.facts.parameters
      .filter((f) => !['Path', 'LiteralPath', 'Destination', 'Name', 'Value', 'Pattern'].includes(f.name))
      .map((f) => `${LINE[p.name]} -${f.name}${f.type === 'SwitchParameter' ? '' : ' 1'}`)
      .filter((line) => /cannot be found that matches parameter name/.test(said(line))));
    // Windows-only window of Get-Help, and a dynamic parameter: neither is refused either.
    expect(refused).toEqual([]);
  });

  it('does what the marked parameters say', () => {
    expect(said('Select-String b.r a.txt')).toMatch(/bxr/);
    expect(said('Select-String b.r a.txt -SimpleMatch')).toBe('a.txt:3:b.r');
    expect(said('Get-Content a.txt -Tail 1')).toBe('bxr');
    expect(said('Get-Content a.txt -TotalCount 1')).toBe('foo');
    expect(said('Get-ChildItem -Depth 1 -Name')).toMatch(/c\.log/);
    expect(said('Get-ChildItem -File -Name')).toBe('a.txt');
    expect(said('Rename-Item a.txt b.txt -WhatIf')).toMatch(/^What if: .*b\.txt/);
    expect(said('Get-Content a.txt | Sort-Object -Bottom 1')).toBe('Foo');
    expect(said('Get-Content a.txt | Sort-Object -Unique')).toBe('b.r\nbxr\nfoo');
    expect(said('Get-Content a.txt | Group-Object -NoElement')).toMatch(/2 foo/);
    expect(said('(Get-Content a.txt | Measure-Object -Character).Characters')).toBe('12');
    expect(said('Get-Content a.txt | Select-Object -Skip 1 -Last 1')).toBe('b.r');
    expect(said('Get-Content a.txt | Select-Object -SkipIndex 0, 1')).toBe('b.r\nbxr');
    expect(said("Get-ChildItem | Where-Object Name -clike 'A*'")).toBe('');
    expect(said("1..3 | ForEach-Object -Begin { $t = 0 } -Process { $t += $_ } -End { $t }")).toBe('6');
    expect(said('Get-Content a.txt | Get-Unique -CaseInsensitive')).toBe('foo\nb.r\nbxr');
    expect(said('Add-Content a.txt z -PassThru')).toBe('z');
    expect(said('Stop-Process -Name WindowsTerminal -WhatIf')).toMatch(/^What if: /);
  });

  /** What the page marks ✓ is played: never « not simulated », never an unknown parameter. */
  it.each(cmdlets.map((p) => [p.name, p] as const))('%s: its examples and its marked parameters are played', (_, page) => {
    const refused = /n'est pas simulé|ne simule pas|cannot be found that matches parameter name|is ambiguous/;
    expect(page.examples.map(([command]) => said(command)).filter((t) => refused.test(t))).toEqual([]);
    const names = page.facts.parameters.map((p): string => p.name);
    expect(page.plays.split(' ').filter(Boolean).filter((n) => !names.includes(n))).toEqual([]);
  });

  it('a switch turned off by :$false changes nothing', () => {
    expect(said('Add-Content a.txt z -Confirm:$false -WhatIf:$false; Get-Content a.txt -Tail 1')).toBe('z');
    expect(run('Add-Content a.txt z -WhatIf:$true').newState.root).toEqual(place.root);
  });

  // Read on PowerShell 7.7, 27 December 2026.
  it.each([
    ['Add-Content a.txt z -WhatIf', '"Add Content" on target "Path: ~\\a.txt"'], ['Set-Content n.txt z -WhatIf', '"Set Content" on target "Path: ~\\n.txt"'],
    ['New-Item a.txt -WhatIf', '"Create File" on target "Destination: ~\\a.txt"'], ['New-Item -ItemType Directory nd -WhatIf', '"Create Directory" on target "Destination: ~\\nd"'],
    ['Copy-Item a.txt d -WhatIf', '"Copy File" on target "Item: ~\\a.txt Destination: ~\\d\\a.txt"'], ['Copy-Item d nn -Recurse -WhatIf', '"Copy Directory" on target "Item: ~\\d Destination: ~\\nn"'],
    ['Move-Item a.txt zz/a.txt -WhatIf', '"Move File" on target "Item: ~\\a.txt Destination: ~\\zz\\a.txt"'], ['Move-Item *.txt d -WhatIf', '"Move File" on target "Item: ~\\a.txt Destination: ~\\d\\a.txt"'],
  ])('%s: says it, and does nothing', (line, message) => {
    const r = run(line);
    expect(r.lines.map((l) => l.text)).toEqual([`What if: Performing the operation ${message.split('~').join('C:\\Users\\user')}.`]);
    expect(r.newState.root).toEqual(place.root);
  });

  it('writes nothing when a parameter it cannot play would have stopped it', () => {
    const r = run('Set-Content a.txt perdu -Confirm');
    expect(r.lines[0].text).toMatch(/-Confirm de Set-Content n'est pas simulé/);
    expect(r.newState.root).toEqual(place.root);
    expect(run('New-Item n.txt -Confirm').newState.root).toEqual(place.root);
  });
});
