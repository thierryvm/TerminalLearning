/**
 * `less`, `more` and `jq`: the engine, then the reader as the learner meets it,
 * then the lesson `lecture/less` with its wrong turns. Expected values: less 590
 * and util-linux 2.39 in a pty, jq 1.7.1, on Ubuntu 24.04 (28 December 2026).
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TerminalEmulator } from '@/app/components/TerminalEmulator';
import { readerAction } from '@/app/components/manual/readerKeys';
import { findMatches } from '@/app/components/manual/manualSearch';
import { nodeAt } from '@/app/data/commands/gitTree';
import { runJq } from '@/app/data/commands/jq';
import { runPager } from '@/app/data/commands/pager';
import type { DirectoryNode } from '@/app/data/commands/types';
import { curriculum, type EnvId } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';
import { BREAKDOWN, DIARY_LINES, longTexts, OTHER_STOPS } from '@/app/data/longTexts';
import { createInitialState, getTabCompletions, processCommand } from '@/app/data/terminalEngine';

const prepared = (env: EnvId) => longTexts.apply(createInitialState(env), env);
const DIARY = 'Documents/carnet-velo.txt';

function run(env: EnvId, ...commands: string[]) {
  let state = prepared(env);
  let result = processCommand(state, 'pwd', env);
  for (const command of commands) { result = processCommand(state, command, env); state = result.newState; }
  return { page: result.manuals?.[0], lines: result.lines, texts: result.lines.map((l) => l.text), status: result.status };
}

describe('less and more in the engine', () => {
  it('open a long file in the reader, and keep its lines for the exercise only', () => {
    const { page, lines, status } = run('linux', `less ${DIARY}`);
    expect(page?.title).toBe(DIARY);
    expect(page?.blocks.map((b) => b.text)).toEqual([...DIARY_LINES]);
    expect(page?.file).toEqual({ reader: 'less', leavesAtEnd: false, anyCase: false });
    expect(lines.every((l) => l.paged)).toBe(true);
    expect(status).toBe(0);
  });

  it('open what a pipe gives them', () => {
    expect(run('linux', `cat ${DIARY} | less`).page?.title).toBe('less');
    expect(run('windows', 'Get-Content Documents\\carnet-velo.txt | more').page?.file?.reader).toBe('more');
    expect(run('macos', `more ${DIARY}`).page?.file?.reader).toBe('less');
  });

  it('give the text as it is when nobody is at the screen', () => {
    expect(run('linux', `less ${DIARY} | wc -l`).texts).toEqual([String(DIARY_LINES.length)]);
    expect(run('linux', `less ${DIARY} > copie.txt`, `diff ${DIARY} copie.txt`)).toMatchObject({ texts: [], status: 0 });
  });

  it('print a text that fits on the screen, for more and less -F', () => {
    expect(run('linux', 'more Documents/notes.txt').page).toBeUndefined();
    expect(run('linux', 'less -F Documents/notes.txt').page).toBeUndefined();
    expect(run('linux', 'less Documents/notes.txt').page).toBeDefined();
  });

  it('read the options', () => {
    expect(run('linux', `less -N ${DIARY}`).page?.blocks[0].text).toBe('      1 CARNET DE ROUTE');
    expect(run('linux', `less -i +/panne ${DIARY}`).page?.file).toMatchObject({ anyCase: true, word: 'panne' });
    expect(run('linux', `less +G ${DIARY}`).page?.file).toMatchObject({ bottom: true });
    expect(run('linux', `less -S ${DIARY}`)).toMatchObject({ page: undefined, status: 1, lines: [{ type: 'info' }] });
  });

  it.each([
    ['linux', 'less absent.txt', 'absent.txt: No such file or directory', 1],
    ['linux', 'less Documents', 'Documents is a directory', 1],
    ['linux', 'less', 'Missing filename ("less --help" for help)', 1],
    ['linux', 'more absent.txt', 'more: cannot open absent.txt: No such file or directory', 0],
    ['windows', 'more absent.txt', 'Cannot access file absent.txt', 1],
  ] as const)('%s: %s', (env, command, text, status) => {
    const result = run(env, command);
    expect(result.texts).toContain(text);
    expect(result.status).toBe(status);
  });

  it('less does not exist in PowerShell, which says what to type', () => {
    const { texts, status } = run('windows', 'less Documents\\notes.txt');
    expect(status).toBe(127);
    expect(texts.join('\n')).toContain('more Documents\\notes.txt');
  });

  it('Tab knows them, and finishes the example of the lesson cd', () => {
    expect(getTabCompletions('les', prepared('linux'))).toEqual(['less']);
    for (const start of ['les', 'tr']) expect(getTabCompletions(start, prepared('windows'), 'windows')).toEqual([]);
    expect(getTabCompletions('tr', prepared('linux'))).toEqual(['tr']);
    for (const env of ['linux', 'macos', 'windows'] as const) expect(getTabCompletions('cd Dow', createInitialState(env), env)).toEqual(['cd Downloads/']);
  });
});

describe('the help and the options of more', () => {
  it('open the short help, and speak the language of the system', () => {
    expect(run('linux', 'more --help').texts[0]).toMatch(/^more/i);
    expect(run('windows', 'more /?').status).toBe(0);
    expect(run('windows', 'more -N Documents\\notes.txt').texts.join()).not.toMatch(/--help|invalid/);
    expect(run('windows', 'Get-Command more').texts.join()).toContain('more.com');
    expect(run('linux', 'which more').status).toBe(0);
  });
  it('an answer shown by another way is not hidden by an empty page', () => {
    const { page, texts } = run('linux', 'ls --help | less');
    expect(page).toBeUndefined();
    expect(texts).toHaveLength(1);
  });
});

describe('a text too long for the page', () => {
  const lines = '\n'.repeat(200_000);
  it('is refused on screen, and goes through a pipe', () => {
    expect(runPager('less', ['big'], undefined, () => ({ content: lines }), 'linux', true)).toMatchObject({ status: 1, lines: [{ type: 'info' }] });
    expect(runPager('less', [], lines, () => ({ error: 'missing' }), 'linux', false).status).toBe(0);
  });
  it('stops looking for a word after some thousands of places', () => {
    expect(findMatches([{ kind: 'line', text: 'a'.repeat(20_000) }], 'a', true)).toHaveLength(5000);
  });
});

describe('jq', () => {
  const JSON_LINE = '{"nom":"Léa","ville":{"nom":"Mons","cp":7000},"tags":["a","b"],"ok":true,"rien":null,"mot clé":"x"}';
  const jq = (filter: string) => run('linux', 'sudo apt update', 'sudo apt install jq', `echo '${JSON_LINE}' > in.json`, `jq ${filter}`);

  it.each([
    ['.ville in.json', ['{', '  "nom": "Mons",', '  "cp": 7000', '}'], 0],
    ['-c .ville in.json', ['{"nom":"Mons","cp":7000}'], 0],
    ['.nom in.json', ['"Léa"'], 0],
    ['-r .nom in.json', ['Léa'], 0],
    ["'.\"mot clé\"' in.json", ['"x"'], 0],
    ["'.[\"mot clé\"]' in.json", ['"x"'], 0],
    ["'.tags[-1]' in.json", ['"b"'], 0],
    ["'.tags[]' in.json", ['"a"', '"b"'], 0],
    ["'.tags | length' in.json", ['2'], 0],
    ['-c keys in.json', ['["mot clé","nom","ok","rien","tags","ville"]'], 0],
    ['.absent.plus in.json', ['null'], 0],
    ['.nom.plus in.json', ['jq: error (at in.json:1): Cannot index string with string "plus"'], 5],
    ["'.nom[]' in.json", ['jq: error (at in.json:1): Cannot iterate over string ("Léa")'], 5],
    ["'.ok | length' in.json", ['jq: error (at in.json:1): boolean (true) has no length'], 5],
    ["'.ville[0]' in.json", ['jq: error (at in.json:1): Cannot index object with number'], 5],
    ['. absent.json', ['jq: error: Could not open file absent.json: No such file or directory'], 2],
  ])('jq %s', (filter, texts, status) => expect(jq(filter)).toMatchObject({ texts, status }));

  // Each answer was read in the real jq.
  it.each([
    ['{"a":1}\n{"a":2}', ['.a'], ['1', '2'], 0],
    ['{"a":1}\n{"a":"x"}\n{"a":[3]}', ['.a[]'], ['jq: error (at <stdin>:1): Cannot iterate over number (1)', 'jq: error (at <stdin>:2): Cannot iterate over string ("x")', '3'], 0],
    ['{"b":1,"10":2,"9":3}', ['-c', '.'], ['{"b":1,"10":2,"9":3}'], 0],
    ['[1.0,0.00000123,1e3,0.1e-7,100000000000000000000]', ['-c', '.'], ['[1.0,0.00000123,1E+3,1E-8,100000000000000000000]'], 0],
    ['"Bonjour tout le monde"', ['.[]'], ['jq: error (at <stdin>:1): Cannot iterate over string ("Bonjour to...)'], 5],
    ['[{"x":1},"s"]', ['.[].x'], ['1', 'jq: error (at <stdin>:1): Cannot index string with string "x"'], 5],
    ['{"a":[],"b":{}}', ['.'], ['{', '  "a": [],', '  "b": {}', '}'], 0],
  ])('reads %s with %j', (text, args, texts, status) => {
    const { lines, status: ended } = runJq(args, text, () => ({ error: 'missing' }));
    expect([lines.map((l) => l.text), ended]).toEqual([texts, status]);
  });

  it('stays quick on a text as large as a line may read', () => {
    const start = performance.now();
    const missing = () => ({ error: 'missing' as const });
    expect(runJq(['-r', '.'], `"${'a'.repeat(400_000)}"`, missing).lines).toHaveLength(1);
    expect(runJq(['.a'], '1 '.repeat(200_000), missing).lines).toMatchObject([{ type: 'info' }]);
    expect(runJq(['length'], `[${'1,'.repeat(200_000)}1]`, missing).lines[0].text).toBe('200001');
    expect(runJq(['.'], '"'.padEnd(400_000, 'a'), missing).lines).toMatchObject([{ type: 'info' }]);
    expect(performance.now() - start).toBeLessThan(5000);
  });

  it('refuses what is not JSON', () => {
    for (const text of ['{oops}', '[1,]', 'truefalse', '{"a" 1}', '"a', '[1', '1.2.3']) expect(runJq(['.'], text, () => ({ error: 'missing' })), text).toMatchObject({ status: 5, lines: [{ type: 'info' }] });
  });

  it('says so when a filter is not simulated, instead of copying its input', () => {
    for (const filter of ["'map(.x)' in.json", "'.tags | join(\",\")' in.json", '-S . in.json']) expect(jq(filter), filter).toMatchObject({ status: 1, lines: [{ type: 'info' }] });
  });

  it('answers for a JSON too deep, and counts what its indentation writes', () => {
    const nested = (levels: number) => ({ content: '['.repeat(levels) + ']'.repeat(levels) });
    expect(runJq(['.', 'in.json'], undefined, () => nested(200_000))).toMatchObject({ status: 1, lines: [{ type: 'info' }] });
    const state = prepared('linux');
    const { children } = nodeAt(state.root, ['home', 'user']) as DirectoryNode;
    children['in.json'] = { type: 'file', permissions: '-rw-r--r--', owner: 'user', group: 'user', size: 4000, ...nested(2000) };
    const ready = processCommand(processCommand(state, 'sudo apt update', 'linux').newState, 'sudo apt install jq', 'linux').newState;
    expect(processCommand(ready, 'jq -c . in.json', 'linux').lines).toHaveLength(1);
    expect(processCommand(ready, 'jq . in.json', 'linux').lines.map((l) => l.text).join()).toMatch(/trop de niveaux/);
  });

  it('must be installed first, and does not exist on Windows', () => {
    expect(run('linux', 'echo {} | jq .').status).toBe(127);
    expect(run('windows', 'echo {} | jq .').status).toBe(127);
  });
});

describe('the reader of a file', () => {
  const terminal = (env: EnvId) => {
    const onCommand = vi.fn();
    render(<TerminalEmulator environment={env} initialState={() => prepared(env)} onCommand={onCommand} />);
    const type = (line: string) => {
      const input = screen.getByLabelText('Commande terminal');
      fireEvent.change(input, { target: { value: line } });
      fireEvent.submit(input.closest('form')!);
    };
    return { type, onCommand };
  };

  it('opens, finds a word with its capital letters, and leaves the screen as it was', async () => {
    const { type, onCommand } = terminal('linux');
    type(`less ${DIARY}`);
    const page = await screen.findByRole('region', { name: `Lecture de ${DIARY}` });
    expect(onCommand).not.toHaveBeenCalled();
    const look = (word: string) => {
      fireEvent.keyDown(page, { key: '/' });
      fireEvent.change(screen.getByLabelText('Mot à chercher, puis Entrée'), { target: { value: word } });
      fireEvent.submit(screen.getByLabelText('Mot à chercher, puis Entrée'));
      return screen.getByRole('status').textContent;
    };
    expect(look('PANNE')).toBe('« PANNE » n’est nulle part dans ce fichier.');
    expect(look('panne')).toBe('1 sur 1 : « panne »');
    fireEvent.keyDown(page, { key: 'q' });
    await waitFor(() => expect(onCommand).toHaveBeenCalled());
    expect(screen.queryByTestId('manual-reader')).toBeNull();
    expect(screen.queryByText('CARNET DE ROUTE')).toBeNull();
  });

  it('more has two ways on and one way out, no search and no way back', async () => {
    const { type } = terminal('windows');
    type('more Documents\\carnet-velo.txt');
    await screen.findByTestId('manual-reader');
    expect(screen.getByRole('toolbar', { name: 'Se déplacer dans le texte' }).querySelectorAll('button')).toHaveLength(2);
    const key = (name: string) => readerAction('more', { key: name, ctrlKey: false, metaKey: false, altKey: false, altGraph: false });
    expect(['q', ' ', 'Enter', '/', 'b', 'ArrowUp'].map(key)).toEqual(['close', 'page-down', 'line-down', null, null, null]);
  });
});

describe('the lesson less', () => {
  const lesson = curriculum.find((m) => m.id === 'lecture')!.lessons.find((l) => l.id === 'less')!;
  function play(env: EnvId, commands: string[]) {
    let [state, index, said] = [lesson.exercise!.setup!.apply(createInitialState(env), env), 0, ''];
    for (const command of commands) {
      const { newState, lines } = processCommand(state, command, env);
      const after = progressExercise(lesson.exercise!, index, { command, env, state: newState, prevState: state, lines });
      [state, index, said] = [newState, after.index, after.messages.map((m) => m.text).join('\n')];
    }
    return { index, said };
  }

  it('hides one answer in the diary, once', () => {
    const found = DIARY_LINES.filter((l) => /panne/i.test(l));
    expect(found).toHaveLength(1);
    expect(found[0]).toContain(BREAKDOWN);
    expect(OTHER_STOPS.filter((town) => found[0].includes(town))).toEqual([]);
    for (const town of OTHER_STOPS) expect(DIARY_LINES.join('\n')).toContain(town);
  });

  it.each([
    ['linux', [`less ${DIARY}`, 'mkdir Spa']],
    ['linux', ['cd Documents', 'less -N carnet-velo.txt', 'mkdir spa']],
    ['linux', [`cat ${DIARY} | less`, 'mkdir Documents/Spa']],
    ['linux', [`more ${DIARY}`, `grep panne ${DIARY}`, 'touch Spa', 'rm Spa', 'mkdir Spa']],
    ['linux', [`less ${DIARY}`, 'mkdir /tmp/Spa']],
    ['macos', [`less ${DIARY}`, 'mkdir -p ~/Spa']],
    ['windows', ['more Documents\\carnet-velo.txt', 'New-Item -ItemType Directory Spa']],
    ['windows', ['Get-Content Documents\\carnet-velo.txt | more', 'md Documents\\Spa']],
    ['windows', ['Get-Content Documents\\carnet-velo.txt | Out-Host -Paging', 'mkdir Spa']],
  ] as [EnvId, string[]][])('%s: %j passes', (env, commands) => expect(play(env, commands).index).toBe(2));

  it.each([
    ['linux', [`cat ${DIARY}`], /page par page|chaque écran/],
    ['windows', ['Get-Content Documents\\carnet-velo.txt'], /chaque écran/],
    ['linux', ['less Documents/guide-gite.txt'], /bon fichier/],
    ['linux', [`rm ${DIARY}`], /Réinitialiser/],
    ['linux', ['ls Documents'], /^$/],
    ['linux', [`less ${DIARY}`, 'mkdir Durbuy'], /À Durbuy/],
    ['linux', [`less ${DIARY}`, 'touch Spa'], /créé un fichier/],
    ['linux', [`less ${DIARY}`, 'ls'], /^$/],
  ] as [EnvId, string[], RegExp][])('%s: %j does not', (env, commands, advice) => {
    const { index, said } = play(env, commands);
    expect(index).toBe(commands.length - 1);
    expect(said).toMatch(advice);
  });
});
