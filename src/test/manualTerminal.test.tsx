/**
 * The manuals as the learner meets them: `man`, `help`, `--help`, `Get-Help`,
 * Ctrl+G, F1 and `:help`, in the engine then in the terminal of the page.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { bestMatch, findMatches } from '@/app/components/manual/manualSearch';
import { readerAction, type ReaderKind } from '@/app/components/manual/readerKeys';
import { TerminalEmulator } from '@/app/components/TerminalEmulator';
import { decodeKeys, encodeKeys } from '@/app/data/editor/keys';
import { openEditor, play } from '@/app/data/editor';
import type { EditorKind } from '@/app/data/editor/types';
import { EDITOR_HELP, manualNames, manualsWanted } from '@/app/data/manual/index';
import { loadManuals } from '@/app/data/manual/loader';
import { setManualLanguage } from '@/app/data/manual/store';
import type { Block } from '@/app/data/manual/types';
import { replayLesson } from '@/lib/verify/replayExercise';
import { createInitialState, processCommand, type TerminalEnv } from '@/app/data/terminalEngine';

const run = (line: string, env: TerminalEnv = 'linux') => processCommand(createInitialState(env), line, env);
const said = (line: string, env: TerminalEnv = 'linux') => run(line, env).lines.map((l) => l.text).join('\n');
const opened = (line: string, env: TerminalEnv = 'linux') => run(line, env).manuals?.map((m) => m.title) ?? [];

describe('before the pages came (offline, on the server)', () => {
  it('still gives the short help', () => {
    expect(opened('man ls')).toEqual([]);
    expect(said('man ls')).toMatch(/Liste le contenu d'un répertoire/);
    expect(said('Get-Help Get-ChildItem', 'windows')).toMatch(/Get-ChildItem/);
  });

  it('knows which pages a line needs', () => {
    expect(manualsWanted('ls -la', 'linux')).toEqual([]);
    expect(manualsWanted('man ls; cp --help | grep -r', 'linux').sort()).toEqual(['cp', 'grep', 'ls', 'man']);
    expect(manualsWanted('gci -?', 'windows')).toEqual(['get-childitem']);
    expect(manualsWanted('vi a.txt', 'linux')).toEqual([EDITOR_HELP.vim]);
    expect(manualsWanted('man constructor; man __proto__', 'linux')).toEqual(['man']);
  });
});

describe('in the engine', () => {
  beforeAll(async () => {
    await loadManuals([...manualNames('linux'), ...manualNames('windows'), ...Object.values(EDITOR_HELP)]);
  });
  beforeEach(() => setManualLanguage('fr'));

  it('opens the reader with man, and prints lines in a pipe', () => {
    expect(opened('man ls')).toEqual(['ls(1)']);
    expect(opened('man 1 ls')).toEqual(['ls(1)']);
    expect(opened('man ls | head -3')).toEqual([]);
    expect(said('man ls | grep -c time')).toMatch(/^[1-9]\d*$/);
    expect(opened('man inconnue')).toEqual([]);
    expect(run('man inconnue').status).toBe(16);
  });

  it('opens the manual in the language asked with -L, on Linux only', () => {
    for (const line of ['man -L en ls | cat', 'man --locale=en_GB.UTF-8 1 ls | cat', 'man ls -Len | cat', 'man -L de ls | cat']) expect(said(line), line).toMatch(/lists the content/i);
    expect(said('man -L fr_BE.UTF-8 ls | cat')).toBe(said('man ls | cat'));
    setManualLanguage('en');
    expect(said('man -L fr ls | cat')).toMatch(/contenu/);
    expect(said('man -L en ls', 'macos')).toMatch(/pas simulée/);
  });

  it('tells where French manuals come from, and the package can be installed', () => {
    expect(said('man man | cat')).toMatch(/apt install manpages-fr/);
    expect(said('man man | cat', 'macos')).not.toMatch(/manpages-fr/);
    const after = run('sudo apt install manpages-fr');
    expect(after.lines.map((l) => l.text).join('\n')).toMatch(/Setting up manpages-fr \(4\.21\.0-2\)/);
    expect(after.status).toBe(0);
  });

  it('prints every option with --help on Linux, the syntax alone on a Mac', () => {
    expect(said('ls --help')).toMatch(/--group-directories-first/);
    expect(said('cp a b --help')).toMatch(/--recursive/);
    expect(said('cp --help', 'macos')).toMatch(/^usage: cp /);
    expect(said('cp --help', 'macos')).not.toMatch(/--recursive/);
    expect(run('cd --help').status).toBe(2);
    expect(said('echo --help')).toBe('--help');
  });

  it('changes nothing on disk when only the help is asked', () => {
    const before = createInitialState('linux');
    for (const line of ['rm -r Documents --help', 'mv Documents x --help', 'mkdir neuf --help']) expect(processCommand(before, line, 'linux').newState.root, line).toEqual(before.root);
  });

  it('answers every form of Get-Help', () => {
    const help = (rest: string) => said(`Get-Help Copy-Item ${rest}`, 'windows');
    expect(help('')).toMatch(/SYNOPSIS/);
    expect(help('')).not.toMatch(/PARAMETERS/);
    expect(help('-Full')).toMatch(/PARAMETERS[\s\S]*-Recurse/);
    expect(help('-Examples')).toMatch(/Copy-Item/);
    expect(help('-Parameter Rec*')).toMatch(/-Recurse/);
    expect(help('-Parameter Rec*')).not.toMatch(/-Destination/);
    expect(help('-Online')).toMatch(/https:\/\/learn\.microsoft\.com/);
    expect(run('Get-Help Copy-Item -Parameter Nope', 'windows').status).toBe(1);
    expect(opened('help Copy-Item', 'windows')).toEqual(['Copy-Item']);
    expect(said('cp -?', 'windows')).toMatch(/Copy-Item/);
  });

  it('writes the help in the language of the page', () => {
    setManualLanguage('en');
    expect(said('ls --help')).toMatch(/Lists/i);
    expect(said('ls --help')).not.toMatch(/dossier/);
  });

  it('does not run a command whose option is not played', () => {
    const before = createInitialState('linux');
    const r = processCommand(before, 'cp -b Documents/notes.txt copie.txt', 'linux');
    expect(r.lines[0].text).toBe("L'option -b de cp n'est pas simulée dans ce terminal d'entraînement.");
    expect(r.status).toBe(1);
    expect(r.newState.root).toEqual(before.root);
    expect(said('New-Item -ItemType HardLink a -Value b', 'windows')).toMatch(/ne sont pas simulés/);
    expect(said('New-Item -ItemType foo a', 'windows')).toMatch(/not a known type/);
  });
});

/** What the « student » agent and the reviewers met on 26 December 2026. */
describe('promises kept', () => {
  it('never saves a file opened read-only: the option is refused', () => {
    for (const line of ['vim -R Documents/notes.txt ⌨x:wq<CR>', 'vim -M Documents/notes.txt ⌨x:wq<CR>', 'nano -v Documents/notes.txt ⌨x<^O><CR><^X>']) {
      const before = createInitialState('linux');
      const r = processCommand(before, line, 'linux');
      expect(r.lines[0].text, line).toMatch(/n'est pas simulée/);
      expect(r.newState.root, line).toEqual(before.root);
    }
    expect(run("vim -c '-1d' Documents/notes.txt").editor).toBeDefined();
    expect(run('nano +3 Documents/notes.txt').editor).toBeDefined();
  });

  it('does not accept a date it cannot write', () => {
    expect(said("touch -d '2020-01-01' a.txt")).toMatch(/-d de touch n'est pas simulée/);
  });

  it('searches every word of a list, and a quoted comma as itself', () => {
    const files = processCommand(createInitialState('windows'), "Set-Content a.txt 'pass=1','user=2','x,y','z'", 'windows').newState;
    const find = (line: string) => processCommand(files, line, 'windows').lines.map((l) => l.text);
    expect(find('Select-String -Pattern pass,user a.txt')).toEqual(['a.txt:1:pass=1', 'a.txt:2:user=2']);
    expect(find("Select-String 'pass', 'user' a.txt")).toHaveLength(2);
    expect(find('Get-Content a.txt | Select-String pass,user')).toEqual(['pass=1', 'user=2']);
    expect(find('Select-String "x,y" a.txt')).toEqual(['a.txt:3:x,y']);
    expect(find('Select-String "pass,user" a.txt')).toEqual([]);
  });

  it('answers --help for the commands without a full manual, instead of an error that sends back to it', () => {
    for (const cmd of ['du', 'tar', 'df', 'env']) {
      expect(run(`${cmd} --help`).status, cmd).toBe(0);
      expect(said(`${cmd} --help`), cmd).toMatch(new RegExp(`^${cmd.toUpperCase()} — `));
    }
    expect(said('echo x | grep --help')).toMatch(/--ignore-case/);
    expect(said('man tar | cat')).toBe(said('man tar'));
  });

  it('reads the section of man, and fails when it shows nothing', () => {
    expect(opened('man -- ls')).toEqual(['ls(1)']);
    expect(run('man 5 passwd').status).toBe(1);
    expect(run('man -k mot').status).toBe(1);
  });

  it('keeps a space between a command and what it does in the list of help', () => {
    for (const env of ['linux', 'macos', 'windows'] as const) for (const l of run('help', env).lines) if (/^ {2}\S/.test(l.text) && !/^ {2}.*#/.test(l.text)) expect(l.text).toMatch(/\S {2,}\S|^ {2}\S+$/);
  });

  it('does not count « ls --help » as listing a folder', () => {
    const passes = (commands: string[]) => replayLesson({ lessonKey: 'navigation/ls', env: 'linux', commands }).ok;
    expect([passes(['ls --help']), passes(['ls'])]).toEqual([false, true]);
  });

  it('does not count a help, nor an option it refused, as the exercise', () => {
    const passes = (lessonKey: string, env: TerminalEnv, line: string) => replayLesson({ lessonKey, env, commands: [line] }).ok;
    for (const env of ['linux', 'macos'] as const) expect([passes('processus/ps', env, 'ps --help'), passes('processus/ps', env, 'ps aux')], env).toEqual([false, true]);
    expect(passes('processus/kill', 'windows', 'Stop-Process -Id 3107 -WhatIf')).toBe(false);
    expect([passes('fichiers/touch', 'windows', 'New-Item memo.txt -WhatIf'), passes('fichiers/touch', 'windows', 'New-Item memo.txt')]).toEqual([false, true]);
  });

  it('counts every way to open the manual of ls', () => {
    // The manual is the first of two steps: listing Documents by size ends the exercise.
    const passes = (line: string, env: TerminalEnv = 'linux') => replayLesson({ lessonKey: 'navigation/command-anatomy', env, commands: [line, 'ls -S Documents'] }).ok;
    for (const line of ['man ls', 'man 1 ls', 'man -L en ls', 'man --locale=en ls', 'ls --help']) expect(passes(line), line).toBe(true);
    for (const line of ['man cp', 'man 5 ls', 'man -L en', 'man ls cp']) expect(passes(line), line).toBe(false);
    expect([passes('man 1 ls', 'macos'), passes('man -L en ls', 'macos')]).toEqual([true, false]);
  });

  it('reads -? as a help wherever it is, and creates nothing', () => {
    const r = run('New-Item memo.txt -?', 'windows');
    expect(r.lines.map((l) => l.text).join('\n')).toMatch(/SYNOPSIS/);
    expect(r.newState.root).toEqual(createInitialState('windows').root);
    expect(said("Write-Output 'a -? b'", 'windows')).toBe('a -? b');
  });
});

describe('inside an editor', () => {
  const disk = { open: (_: unknown, name: string) => ({ status: 'new' as const, text: '', writable: true, mine: true, fullPath: name }), save: (state: ReturnType<typeof createInitialState>) => ({ state }) };
  const after = (kind: EditorKind, keys: string) => play(openEditor(kind, { name: 'a.txt' }, createInitialState(), disk), decodeKeys(keys));

  it('Ctrl+G or F1 opens the help of nano, Ctrl+X or F2 closes it and keeps the text', () => {
    expect(after('nano', 'abc<^G>').help).toBe('');
    expect(after('nano', 'abc<F1>zz').help).toBe('');
    for (const close of ['<^X>', '<F2>']) {
      const s = after('nano', `abc<^G>zz${close}d`);
      expect([s.help, s.lines, s.done]).toEqual([null, ['abcd'], false]);
    }
  });

  it('F1 or :help opens the help of vim, :q closes it and not vim', () => {
    expect(after('vim', '<F1>').help).toBe('');
    expect(after('vim', ':help dd<CR>').help).toBe('dd');
    expect(after('vim', ':h<CR>:help u<CR>').help).toBe('u');
    for (const close of [':q<CR>', 'ZZ', 'ZQ']) expect([after('vim', `<F1>${close}`).help, after('vim', `<F1>${close}`).done]).toEqual([null, false]);
    expect(after('vim', '<F1>:qa<CR>').done).toBe(true);
    // An order for the text does not touch it from the help.
    expect(after('vim', 'iabc<Esc><F1>:%d<CR>:q<CR>').lines).toEqual(['abc']);
  });

  it('is replayed by the server, function keys included', () => {
    expect(decodeKeys(encodeKeys(['F1', 'F2', 'a']))).toEqual(['F1', 'F2', 'a']);
    const state = ['nano a.txt ⌨salut<^G><F2>!<^O><CR><^X>'].reduce((at, line) => processCommand(at, line, 'linux').newState, createInitialState('linux'));
    expect(processCommand(state, 'cat a.txt', 'linux').lines[0].text).toBe('salut!');
  });
});

describe('the keys and the search of the reader', () => {
  const key = (name: string, more = {}) => ({ key: name, ctrlKey: false, altKey: false, metaKey: false, altGraph: false, ...more });
  it('obeys the program it stands for', () => {
    const does = (kind: ReaderKind, name: string, more = {}, before = '') => readerAction(kind, key(name, more), before);
    expect([does('less', 'q'), does('less', ' '), does('less', 'b'), does('less', '/'), does('less', 'ArrowDown')]).toEqual(['close', 'page-down', 'page-up', 'search', 'line-down']);
    expect([does('nano', 'x', { ctrlKey: true }), does('nano', 'v', { ctrlKey: true })]).toEqual(['close', 'page-down']);
    expect([does('vim', 'q'), does('vim', ':'), does('vim', 'Z', {}, 'Z'), does('vim', 'g', {}, 'g')]).toEqual(['how-to-leave', 'order', 'close', 'top']);
    // AltGr writes `/` on some keyboards; Cmd and Alt stay to the browser, like Tab.
    expect(does('less', '/', { ctrlKey: true, altKey: true, altGraph: true })).toBe('search');
    expect([does('less', 'q', { metaKey: true }), does('less', 'f', { altKey: true }), does('less', 'Tab'), does('less', 'constructor')]).toEqual([null, null, null, null]);
  });

  it('finds words without accents nor capitals, the order itself first', () => {
    const blocks: Block[] = [{ kind: 'text', text: 'Supprime une ligne avec `dd`, déjà.' }, { kind: 'row', term: 'dd', text: 'Coupe la ligne.' }];
    expect(findMatches(blocks, 'DEJA')).toEqual([{ block: 0, field: 'text', from: 28, to: 32 }]);
    const found = findMatches(blocks, 'dd');
    expect(found[bestMatch(blocks, found, 'dd')].block).toBe(1);
    expect(findMatches(blocks, ' ')).toEqual([]);
    expect(findMatches(blocks, '(.*')).toEqual([]);
  });
});

describe('in the terminal of a lesson', () => {
  const type = (line: string) => {
    const input = screen.getByLabelText('Commande terminal');
    fireEvent.change(input, { target: { value: line } });
    fireEvent.submit(input.closest('form')!);
  };

  it('reads man, searches, then gives the line back and lets the exercise be judged', async () => {
    const onCommand = vi.fn();
    render(<TerminalEmulator onCommand={onCommand} />);
    type('man mkdir');
    const page = await screen.findByRole('region', { name: 'Manuel : mkdir(1)' });
    expect(onCommand).not.toHaveBeenCalled();
    fireEvent.keyDown(page, { key: '/' });
    fireEvent.change(screen.getByLabelText('Mot à chercher, puis Entrée'), { target: { value: 'parents' } });
    fireEvent.submit(screen.getByLabelText('Mot à chercher, puis Entrée'));
    expect(screen.getByRole('status').textContent).toMatch(/^1 sur [1-9]\d* : « parents »$/);
    fireEvent.keyDown(page, { key: 'q' });
    await waitFor(() => expect(onCommand).toHaveBeenCalled());
    expect(onCommand.mock.calls[0][0]).toBe('man mkdir');
    expect(screen.queryByTestId('manual-reader')).toBeNull();
    expect(screen.getByLabelText('Commande terminal')).toBeInTheDocument();
  });

  it('finds the help of an editor that an alias opened', async () => {
    render(<TerminalEmulator />);
    type('alias n=nano');
    type('n a.txt');
    fireEvent.keyDown(await screen.findByLabelText(/nano/i), { key: 'F1' });
    expect((await screen.findByTestId('manual-reader')).textContent).toMatch(/Ctrl\+O/);
  });

  it('can be left with a button', async () => {
    render(<TerminalEmulator />);
    type('man cat');
    await screen.findByTestId('manual-reader');
    fireEvent.click(screen.getByRole('button', { name: /Quitter/ }));
    expect(screen.queryByTestId('manual-reader')).toBeNull();
  });
});
