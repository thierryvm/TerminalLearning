// @vitest-environment node
/**
 * `python3` in the terminal, with the real Python (Pyodide in Node). The other
 * tests read the runs recorded here: after a change to a lesson or an example
 * that runs Python, `npx vitest run src/test/python.test.ts -u`.
 */
import { readFileSync } from 'node:fs';
import { loadPyodide } from 'pyodide';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getLessonById, type EnvId } from '@/app/data/curriculum';
import { PIECES_PY, programs } from '@/app/data/donneesSetup';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, processCommand, type TerminalState } from '@/app/data/terminalEngine';
import { execute, prepare, type Interpreter } from '@/lib/python/execute';
import { pythonNow } from '@/lib/python/now';
import { PYTHON_VERSION, type PythonRequest } from '@/lib/python/types';
import { progressExercise } from '@/app/data/exerciseSteps';
import { replayReference } from './commandReferenceReplay';
import { recordedRun, runKey } from './pythonRuns';

const ENVS: EnvId[] = ['linux', 'macos', 'windows'];
const start = (env: EnvId): TerminalState => programs.apply(createInitialState(env), env);
let python: Interpreter;
const real = (request: PythonRequest) => execute(python, request);

beforeAll(async () => {
  python = (await loadPyodide()) as unknown as Interpreter;
  prepare(python);
  pythonNow.run = real;
}, 60_000);
afterAll(() => { pythonNow.run = recordedRun; });

/** Types `lines` one after the other; what the last one printed, and the state. */
function type(lines: string[], env: EnvId = 'linux', from = start(env)) {
  let state = from;
  let out = processCommand(state, 'true', env);
  for (const line of lines) {
    out = processCommand(state, line, env);
    state = out.newState;
  }
  return { text: out.lines.map((l) => l.text), last: out.lines[out.lines.length - 1]?.text ?? '', types: out.lines.map((l) => l.type), state };
}
/** A program of its own in ~/boutique, run. */
const program = (code: string, line = 'python3 essai.py') => {
  const state = start('linux');
  const from = processCommand(state, 'touch essai.py', 'linux').newState;
  const shop = from.root.children.home.type === 'directory' && from.root.children.home.children.user;
  const folder = shop && shop.type === 'directory' && shop.children.boutique;
  if (!folder || folder.type !== 'directory') throw new Error('no ~/boutique');
  const file = folder.children['essai.py'];
  if (file.type === 'file') file.content = code;
  return type([line], 'linux', from);
};

describe('python3 — what the other tests read', () => {
  it('records the runs of the lesson and of the Reference', async () => {
    const runs: Record<string, unknown> = {};
    pythonNow.run = (request) => (runs[runKey(request)] = real(request));
    try {
      for (const env of ENVS) {
        const solution = LESSON_SOLUTIONS['donnees/python'][env] ?? LESSON_SOLUTIONS['donnees/python'].all!;
        type(solution, env);
        for (const line of solution) type([line], env);
        // exerciseRecovery.test.ts: the learner went back to their home folder.
        for (let i = 0; i < solution.length; i++) type([...solution.slice(0, i), 'cd ~', solution[i]], env);
        type([env === 'windows' ? 'python pieces.py' : 'python3 pieces.py'], env);
      }
      replayReference();
    } finally {
      pythonNow.run = real;
    }
    const sorted = Object.fromEntries(Object.entries(runs).sort(([a], [b]) => (a < b ? -1 : 1)));
    await expect(JSON.stringify(sorted, null, 1) + '\n').toMatchFileSnapshot('fixtures/python-runs.json');
  });
  it('prints the version of the Python it runs', () => {
    expect(String(python.runPython('import sys; sys.version.split()[0]'))).toBe(PYTHON_VERSION);
  });
});

// Expected texts: python3 3.13 on Linux (23 December 2026), same files.
describe('python3 — as in a real shell', () => {
  it('runs a script, and gives its arguments', () => {
    expect(program('import sys\nprint(sys.argv)', 'python3 essai.py a "b c"').text).toEqual(["['essai.py', 'a', 'b c']"]);
  });
  it('shows the traceback of the learner only, with the path of the file', () => {
    const { text, types } = program('def f():\n    print("x")\n    return int("a")\nf()');
    expect(text).toEqual([
      'x', 'Traceback (most recent call last):', '  File "/home/user/boutique/essai.py", line 4, in <module>', '    f()', '    ~^^',
      '  File "/home/user/boutique/essai.py", line 3, in f', '    return int("a")', "ValueError: invalid literal for int() with base 10: 'a'",
    ]);
    expect(types[0]).toBe('output');
    expect(types[1]).toBe('error');
  });
  it('shows a syntax error', () => {
    expect(program('print("a"').text).toEqual(['  File "/home/user/boutique/essai.py", line 1', '    print("a"', '         ^', "SyntaxError: '(' was never closed"]);
  });
  it('says that a file is missing, with status 2', () => {
    const { text, state } = type(['python3 nope.py']);
    expect(text).toEqual(["python3: can't open file '/home/user/boutique/nope.py': [Errno 2] No such file or directory"]);
    expect(state.lastStatus).toBe(2);
  });
  it('gives the status of the program', () => {
    expect(program('import sys\nsys.exit(3)').state.lastStatus).toBe(3);
    expect(program('import sys\nsys.exit("stop")').text).toEqual(['stop']);
  });
  it('writes, makes and removes files', () => {
    const { state } = program('import os\nopen("o.txt", "w").write("é\\n")\nos.mkdir("d")\nos.remove("stock.csv")');
    expect(type(['cat o.txt'], 'linux', state).text).toEqual(['é']);
    expect(type(['ls'], 'linux', state).text.join(' ')).toMatch(/commandes\.csv.*\bd\b.*o\.txt/);
    expect(type(['ls'], 'linux', state).text.join(' ')).not.toContain('stock.csv');
  });
  it('works with pipes and redirections', () => {
    expect(type(['python3 pieces.py | tail -1']).text).toEqual(['Somme : 52']);
    expect(type(['echo Ada | python3 -c "print(input().upper())"']).text).toEqual(['ADA']);
    expect(type(['python3 pieces.py > a.txt', 'cat a.txt']).text).toEqual(['vis; acier', 'clous', 'Somme : 52']);
    // Errors do not go through `>`, and the file is there, empty.
    const failing = type(['python3 total.py > t.txt']);
    expect(failing.last).toBe("KeyError: 'montant'");
    expect(type(['cat t.txt'], 'linux', failing.state).text.join('')).toBe('');
    expect(type(['python3 total.py 2> e.txt', 'tail -1 e.txt']).text).toEqual(["KeyError: 'montant'"]);
    expect(type(['python3 total.py || echo non']).last).toBe('non');
  });
  it('forgets everything between two programs', () => {
    expect(type([`python3 -c "import csv; csv.x = 1; y = 2"`, 'python3 -c "print(y)"']).last).toMatch(/^NameError: name 'y' is not defined/);
  });
  it('names the command of the other system', () => {
    expect(type(['python total.py']).last).toContain('python3');
    expect(type(['python3 total.py'], 'windows').last).toContain('sans le 3');
  });
  it('shows Windows paths', () => {
    expect(type(['python total.py'], 'windows').text.join('\n')).toContain('File "C:\\Users\\user\\boutique\\total.py", line 6, in <module>');
  });
  it('has no way to the page', () => {
    expect(type(['python3 -c "import js"']).last).toBe("ModuleNotFoundError: No module named 'js'");
    expect(type(['python3 -c "import pyodide_js"']).last).toBe("ModuleNotFoundError: No module named 'pyodide_js'");
  });
  it('keeps a long output bounded', () => {
    const { text, last } = type(['python3 -c "print(\'a\' * 1000000)"']);
    expect(text[0].length).toBeLessThanOrEqual(100_000);
    expect(last).toContain('trop écrit');
  });
});

describe('the lesson — other answers', () => {
  const exercise = getLessonById('donnees', 'python')!.exercise!;
  function play(lines: string[], env: EnvId = 'linux') {
    let state = start(env);
    let step = 0;
    const said: string[] = [];
    for (const command of lines) {
      const out = processCommand(state, command, env);
      const progress = progressExercise(exercise, step, { command, env, state: out.newState, prevState: state, lines: out.lines });
      said.push(...progress.messages.map((m) => m.text));
      step = progress.index;
      state = out.newState;
    }
    return { step, said: said.join('\n') };
  }
  const SEP = `sed -i.bak 's/delimiter=","/delimiter=";"/' total.py`;
  const INT = `sed -i.bak 's/ligne\\["montant"\\]/int(ligne["montant"])/' total.py`;
  const FLOAT = `sed -i.bak 's/ligne\\["montant"\\]/float(ligne["montant"])/' total.py`;

  it('accepts both repairs before the first run, and float()', () => {
    expect(play([SEP, INT, 'python3 total.py', 'python3 total.py', 'python3 total.py', 'python3 total.py > total.txt']).step).toBe(4);
    expect(play(['python3 total.py', SEP, 'python3 total.py', FLOAT, 'python3 total.py', 'python3 total.py | tee total.txt']).step).toBe(4);
  });
  it('refuses a total written by hand', () => {
    expect(play(['python3 total.py', `sed -i 's/^print.*/print("Total :", 675)/' total.py`, SEP, INT, 'python3 total.py']).step).toBeLessThan(2);
    expect(play(['python3 total.py', 'echo "Total : 675" > total.txt']).step).toBe(1);
  });
  it('explains glued texts, a total inside the loop, an empty file', () => {
    expect(play(['python3 total.py', SEP, 'python3 total.py', `sed -i 's/^total = 0/total = ""/' total.py`, 'python3 total.py']).said).toContain('collé les textes');
    expect(play(['python3 total.py', SEP, 'python3 total.py', INT, `sed -i 's/^print/        print/' total.py`, 'python3 total.py'])).toMatchObject({ step: 2, said: expect.stringContaining('trop tôt') });
    expect(play(['python3 total.py', SEP, 'python3 total.py', 'python3 total.py > total.txt']).step).toBe(2);
  });
});

it('the theory shows what pieces.py prints', () => {
  expect(type(['cat pieces.py']).text.join('\n')).toBe(PIECES_PY.join('\n'));
  expect(readFileSync('src/app/data/modules/donneesPython.ts', 'utf8')).toContain('vis; acier\\nclous\\nSomme : 52');
});
