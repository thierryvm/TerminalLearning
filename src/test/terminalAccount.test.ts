/**
 * The learner's name in the terminal (commands/account.ts, lib/username.ts).
 * What matters most: the verdict of an exercise, an épreuve or the server never
 * depends on the name, because the stored state is the same as a guest's.
 */
import { describe, expect, it } from 'vitest';
import type { User } from '@supabase/supabase-js';
import { homePrompt, isAccountName, renameInText, showAccount, withAccount } from '@/app/data/commands/account';
import { curriculum, type EnvId } from '@/app/data/curriculum';
import { drawFoundations, examSeed } from '@/app/data/exams/fondations';
import { findExam } from '@/app/data/exams/registry';
import { seedOf } from '@/app/data/exams/exam';
import { LESSON_SOLUTIONS } from '@/app/data/lessonSolutions';
import { createInitialState, customPrompt, getPrompt, getTabCompletions, processCommand, type TerminalState } from '@/app/data/terminalEngine';
import type { DirectoryNode, FSNode } from '@/app/data/commands/types';
import { terminalAccount, toAccountName } from '@/lib/username';
import { replayRun } from '@/lib/verify/replayExam';
import { findExercise, } from '@/lib/verify/replayExercise';
import { replayInBrowser } from './pythonRuns';
import { foundationsSolution } from './examFoundations.fixtures';

const ENVS: EnvId[] = ['linux', 'macos', 'windows'];
/** An ordinary name, a hyphen, names that are also words of the lessons, the longest one, a single letter. */
const NAMES = ['thierry', 'jean-pierre', 'git', 'notes', 'log', 'abcdefghijklmnop', 'x'];
const cases = curriculum.flatMap((m) => m.lessons.filter((l) => l.exercise).flatMap((l) => ENVS.map((env) => ({ key: `${m.id}/${l.id}`, env }))));
const solutionOf = (key: string, env: EnvId) => LESSON_SOLUTIONS[key][env] ?? LESSON_SOLUTIONS[key].all ?? [];

const fileTexts = (node: FSNode): string[] => (node.type === 'file' ? [node.content] : Object.values(node.children).flatMap(fileTexts));

function run(env: EnvId, commands: string[], name?: string, start: TerminalState = createInitialState(env)) {
  let state = withAccount(start, name);
  const out: string[] = [];
  for (const c of commands) {
    const r = processCommand(state, c, env);
    out.push(...r.lines.map((l) => l.text));
    state = r.newState;
  }
  return { out, state };
}

describe('exercises are judged the same whatever the name', () => {
  it.each(cases)('$key [$env]', ({ key, env }) => {
    const commands = solutionOf(key, env);
    for (const account of NAMES) {
      const passed = { ok: true, completedAt: commands.length - 1, commandsRun: commands.length };
      expect(replayInBrowser({ lessonKey: key, env, commands, account }), account).toEqual(passed);
      // The answer as the lesson page writes it for this learner.
      expect(replayInBrowser({ lessonKey: key, env, commands: commands.map((c) => showAccount(c, account)), account }), account).toEqual(passed);
    }
  });

  it('no name taken from the words of an exercise makes it impossible', () => {
    // `pain` could not pass the lesson that sorts a shopping list (found in review, 22 December 2026).
    for (const { key, env } of cases) {
      const exercise = findExercise(key);
      if (typeof exercise === 'string') throw new Error(exercise);
      const commands = solutionOf(key, env);
      const start = exercise.setup ? exercise.setup.apply(createInitialState(env), env) : createInitialState(env);
      const { out, state } = run(env, commands, undefined, start);
      // Whole lines and whole fields are where a name could be mistaken for the account.
      const texts = [...out, ...commands, ...Object.values((state.root.children.home as DirectoryNode).children).flatMap(fileTexts)];
      const words = new Set(texts.flatMap((t) => t.split('\n')).flatMap((l) => [l, ...l.split(/[,;:]/)]).map((w) => w.trim()).filter(isAccountName));
      for (const account of words) {
        expect(replayInBrowser({ lessonKey: key, env, commands, account }).ok, `${key} ${env} ${account}`).toBe(true);
      }
    }
  });

  it('keeps the stored state of a guest, files and repository included', () => {
    for (const { key, env } of cases) {
      const exercise = findExercise(key);
      if (typeof exercise === 'string') throw new Error(exercise);
      const start = exercise.setup ? exercise.setup.apply(createInitialState(env), env) : createInitialState(env);
      const commands = ['pwd'];
      const { account, ...state } = run(env, commands, 'thierry', start).state;
      expect(account).toBe('thierry');
      expect(JSON.stringify(state), `${key} ${env}`).toBe(JSON.stringify(run(env, commands, undefined, start).state));
    }
  });

  it.each(ENVS)('an épreuve [%s]', (env) => {
    const scenario = drawFoundations(examSeed('learner', 0));
    const exam = findExam('fondations')!.open(seedOf('fondations', 'learner', 0), env);
    const root = { linux: '/home/', macos: '/Users/', windows: 'C:\\Users\\' }[env];
    for (const account of NAMES) {
      const commands = [`cd ${root}${account}`, ...foundationsSolution(scenario, env)];
      const state = replayRun(exam, env, commands, account);
      expect(state && exam.grade(state).passed, account).toBe(true);
    }
  });
});

describe('the machine is the learner\'s', () => {
  it('on Linux', () => {
    const { out, state } = run('linux', [
      'whoami', 'pwd', 'echo $HOME $USER ~', 'ls /home', 'mkdir neuf && ls -ld neuf', 'touch a && ls -l a', 'id -un',
      'cd /home/thierry/Documents && pwd', 'sudo chown thierry notes.txt', 'find /home -user thierry -name notes.txt',
    ], 'thierry');
    expect(out).toEqual([
      'thierry', '/home/thierry', '/home/thierry thierry /home/thierry', 'thierry',
      expect.stringMatching(/^drwxr-xr-x 2 thierry thierry .* neuf$/), expect.stringMatching(/^-rw-r--r-- 1 thierry thierry .* a$/), 'thierry',
      '/home/thierry/Documents', expect.stringContaining('password for thierry'), '/home/thierry/Documents/notes.txt',
    ]);
    expect(getPrompt(state, 'linux')).toBe('thierry@terminal-lab:~/Documents$');
  });

  it('on macOS', () => {
    const { out, state } = run('macos', ['whoami', 'pwd', 'ls /Users', 'touch a; ls -l a', 'cd /Users/thierry/Documents', 'pwd'], 'thierry');
    expect(out).toEqual(['thierry', '/Users/thierry', 'thierry', expect.stringMatching(/ thierry staff /), '/Users/thierry/Documents']);
    expect(getPrompt(state, 'macos')).toBe('thierry@terminal-lab Documents %');
  });

  it('on Windows', () => {
    const { out, state } = run('windows', ['whoami', '$env:USERNAME', '$env:USERPROFILE', 'cd C:\\Users\\thierry\\Documents'], 'thierry');
    expect(out.join('\n')).toBe('thierry\nthierry\nC:\\Users\\thierry');
    expect(getPrompt(state, 'windows')).toBe('PS C:\\Users\\thierry\\Documents>');
    expect(JSON.stringify(run('windows', ['pwd', '$PROFILE', 'ls'], 'thierry').out)).not.toMatch(/Users\\+user/);
  });

  it('in git', () => {
    const { out } = run('linux', ['mkdir p && cd p', 'git init', 'touch a', 'git add a', 'git commit -m un', 'git log'], 'thierry');
    expect(out.join('\n')).toContain('/home/thierry/p/.git/');
    expect(out.join('\n')).toContain('Author: thierry <thierry@terminal-lab.local>');
  });

  it('completes the path of the home folder', () => {
    expect(getTabCompletions('cd /home/th', withAccount(createInitialState(), 'thierry'), 'linux')).toEqual(['cd /home/thierry/']);
  });

  it('writes on the profile page the prompt of the terminal', () => {
    for (const env of ENVS) {
      expect(homePrompt(env, 'thierry')).toBe(getPrompt(withAccount(createInitialState(env), 'thierry'), env));
      expect(homePrompt(env, 'user')).toBe(getPrompt(createInitialState(env), env));
    }
  });

  it('accepts the path a lesson or a hint shows with `user`: no dead end', () => {
    expect(run('linux', ['cd /home/user/Documents', 'pwd'], 'thierry').out).toEqual(['/home/thierry/Documents']);
    expect(run('linux', ['touch a; sudo chown user a; ls -l a'], 'thierry').out.slice(-1)[0]).toMatch(/ thierry thierry /);
  });
});

describe('what the learner writes stays theirs', () => {
  it('leaves a word equal to `user` or to the name alone in a file', () => {
    expect(run('linux', ['printf "alice\\nuser\\nthierry\\n" > noms.txt', 'cat noms.txt', 'grep -c user noms.txt'], 'thierry').out).toEqual(['alice', 'user', 'thierry', '1']);
  });

  it('lists in history the command as typed', () => {
    expect(run('linux', ['cd /home/user/Documents', 'cd ~'], 'thierry').state.commandHistory).toEqual(['cd /home/user/Documents', 'cd ~']);
  });

  it('understands a quoted account', () => {
    expect(run('linux', ['find . -name notes.txt -user "user"', "find . -name notes.txt -user 'thierry'"], 'thierry').out).toEqual(['./Documents/notes.txt', './Documents/notes.txt']);
  });
});

describe('the prompt the learner draws', () => {
  const drawn = (env: EnvId, ...commands: string[]) =>
    customPrompt(run(env, commands, 'thierry').state, env)?.map((p) => p.text).join('');

  it('carries the name on each system', () => {
    expect(drawn('linux', "PS1='\\u \\w $USER $(whoami) $(pwd) > '", 'cd projets')).toBe('thierry ~/projets thierry thierry /home/thierry/projets > ');
    expect(drawn('macos', "PROMPT='%n %~ %/ > '", 'cd projets')).toBe('thierry ~/projets /Users/thierry/projets > ');
    expect(drawn('windows', 'function prompt { "$env:USERNAME $(Get-Location) > " }', 'cd projets')).toBe('thierry C:\\Users\\thierry\\projets > ');
  });
});

describe('texts', () => {
  it('leaves alone what is not the account of this machine', () => {
    for (const t of ['git config user.name', '1 user, load', 'scp a user@serveur.example.com:/home/user/', 'https://github.com/user/repo.git', 'postgresql://user:password@host', '/home/username', 'user-agent']) {
      expect(showAccount(t, 'thierry')).toBe(t);
    }
  });

  it('shows the learner\'s machine in the lessons', () => {
    expect(showAccount('$ pwd\n/home/user/projets', 'thierry')).toBe('$ pwd\n/home/thierry/projets');
    expect(showAccount('$ whoami\nuser', 'thierry')).toBe('$ whoami\nthierry');
    expect(showAccount('-rw-r--r-- 1 user user 45 a', 'thierry')).toBe('-rw-r--r-- 1 thierry thierry 45 a');
    expect(showAccount('PS C:\\Users\\user\\projets> ', 'thierry')).toBe('PS C:\\Users\\thierry\\projets> ');
    expect(showAccount('racine → home → user.', 'thierry')).toBe('racine → home → thierry.');
    expect(showAccount('user      1234  0.0  0.2 bash\n 1234 user      20   0  4500', 'thierry')).toBe('thierry      1234  0.0  0.2 bash\n 1234 thierry      20   0  4500');
    expect(showAccount('`user` trouve `USER`', 'thierry')).toBe('`user` trouve `USER`');
    // The remote server has its own `user`: the exercise would refuse any other destination.
    const scp = 'Envoyez le fichier sur `serveur.example.com`, dans `/home/user/`. Votre compte là-bas s\'appelle `user`.';
    expect(showAccount(scp, 'thierry')).toBe(scp);
    expect(showAccount('user', undefined)).toBe('user');
  });

  it('comes back unchanged', () => {
    const t = '/home/user/a C:\\Users\\user user@terminal-lab user <user@terminal-lab.local>';
    expect(renameInText(renameInText(t, 'user', 'thierry'), 'thierry', 'user')).toBe(t);
  });
});

describe('the name', () => {
  const user = (user_metadata: Record<string, unknown>, email = 'secret.address@example.com') => ({ email, user_metadata }) as unknown as User;

  it.each([
    ['Thierry', 'thierry'], ['Éloïse', 'eloise'], ['Jean Pierre', 'jean-pierre'], ['dark_hamster!', 'dark-hamster'], ['42max', 'max'],
    ['--x--', 'x'], ['Maximilien-Alexandre', 'maximilien-alexa'], ['Alice', 'alice1'], ['ROOT', 'root1'], ['constructor', 'constructor1'],
    ['../../etc', 'etc'], ['a$(whoami)', 'a-whoami'], ['<img src=x>', 'img-src-x'], ['Bjørn', 'bjorn'],
  ])('%s → %s', (raw, name) => {
    expect(toAccountName(raw)).toBe(name);
    expect(isAccountName(name)).toBe(true);
  });

  it.each(['', '   ', '!!!', '123', '王', 'user', 'USER', 'secret@example.com'])('%j gives none', (raw) => expect(toAccountName(raw)).toBeUndefined());

  it('takes the nickname, then the first name, then the GitHub login, never the email', () => {
    expect(terminalAccount(user({ terminal_name: 'Neo', full_name: 'Thierry V' }))).toBe('neo');
    expect(terminalAccount(user({ terminal_name: null, full_name: 'Thierry V' }))).toBe('thierry');
    expect(terminalAccount(user({ full_name: '王', user_name: 'octo-cat' }))).toBe('octo-cat');
    expect(terminalAccount(user({}))).toBeUndefined();
    expect(terminalAccount(user({ full_name: 'secret.address@example.com' }))).toBeUndefined();
    expect(terminalAccount(user({ terminal_name: { a: 1 }, full_name: 12 }))).toBeUndefined();
    expect(terminalAccount(null)).toBeUndefined();
  });

  it('refuses an invalid name sent to the replay', () => {
    for (const bad of ['user', 'root', 'Thierry', '../x', 'a.*', 'a-', 'x'.repeat(17), '__proto__']) {
      expect(withAccount(createInitialState(), bad).account).toBeUndefined();
    }
  });
});
