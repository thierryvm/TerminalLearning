/**
 * Answers that used to earn a "bravo" while being wrong or dangerous, and
 * names that used to crash the terminal (beginner audit, December 2026).
 */
import { describe, it, expect } from 'vitest';
import { getLessonById, type EnvId } from '../app/data/curriculum';
import { exerciseSteps, progressExercise } from '../app/data/exerciseSteps';
import { stripComment } from '../app/data/commands/shellSyntax';
import { createInitialState, processCommand } from '../app/data/terminalEngine';

/** Plays `commands` on a lesson, like LessonPage: the step reached and what the exercise said last. */
function play(key: string, env: EnvId, commands: string[]) {
  const [moduleId, lessonId] = key.split('/');
  const exercise = getLessonById(moduleId, lessonId)!.exercise!;
  let state = exercise.setup?.apply(createInitialState(env), env) ?? createInitialState(env);
  let step = 0;
  let said = '';
  for (const command of commands) {
    const { lines, newState } = processCommand(state, command, env);
    const result = progressExercise(exercise, step, { command: stripComment(command, env), env, state: newState, prevState: state, lines });
    step = result.index;
    state = newState;
    said = result.messages.map((m) => m.text).join('\n');
  }
  return { step, done: step >= exerciseSteps(exercise).length, said };
}

describe('wrong answers no longer pass', () => {
  it.each<[string, EnvId, string[], RegExp]>([
    ['fichiers/mkdir', 'linux', ['mkdir Test'], /majuscules/],
    ['fichiers/touch', 'linux', ['touch Memo.txt'], /majuscules/],
    ['permissions/chmod', 'linux', ['chmod 777 projets/script.sh'], /Tous les comptes/],
    ['permissions/chmod', 'linux', ['chmod -R 777 .'], /Tous les comptes/],
    ['permissions/chmod', 'macos', ['chmod 777 projets/script.sh', 'chmod +x projets/script.sh'], /Tous les comptes/],
    ['permissions/chown', 'linux', ['ls -l Documents', 'sudo chown -R user:user /'], /Tout le système/],
    ['permissions/chown', 'linux', ['sudo chown -R user /'], /Tout le système/],
    ['variables/shell-history', 'linux', ['cat /home/alice/.bash_history', 'sudo chmod 000 /home/alice/.bash_history'], /-rw-------/],
    ['variables/scripts', 'linux', ['cd projets', './script.sh', "echo 'echo date' > mon-script.sh"], /pas la date/],
    ['git/git-stash', 'linux', ['git stash', 'git stash drop'], /perdue/],
    ['permissions/security-permissions', 'linux', ['chmod -R 600 ~/.ssh', 'ls -l ~/.ssh'], /droit d'entrer/],
  ])('%s [%s] %j', (key, env, commands, advice) => {
    const result = play(key, env, commands);
    expect(result.done).toBe(false);
    expect(result.said).toMatch(advice);
  });

  it.each<[string, EnvId, string[]]>([
    ['variables/env-vars', 'windows', ['$env:GREETING = Hello']],
    ['reseau/ping', 'linux', ['ping -c example.com']],
    ['reseau/ping', 'windows', ['ping -n example.com']],
    ['lecture/grep', 'linux', ['grep notes Documents/notes.txt']],
  ])('%s [%s] %j', (key, env, commands) => {
    expect(play(key, env, commands).done).toBe(false);
  });
});

describe('the honest answers still pass', () => {
  it.each<[string, EnvId, string[]]>([
    ['fichiers/mkdir', 'linux', ['mkdir Test', 'mkdir test']],
    ['fichiers/mkdir', 'macos', ['mkdir Test']],
    ['fichiers/mkdir', 'linux', ['mkdir test Test']],
    ['fichiers/mkdir', 'windows', ['mkdir Test']],
    ['permissions/chmod', 'linux', ['chmod 777 projets/script.sh', 'chmod 755 projets/script.sh']],
    ['variables/shell-history', 'linux', ['cat /home/alice/.bash_history', 'sudo chmod 000 /home/alice/.bash_history', 'sudo chmod 600 /home/alice/.bash_history', 'ls -l /home/alice/.bash_history']],
    ['variables/scripts', 'linux', ['cd projets', './script.sh', "printf '#!/bin/bash\\ndate\\n' > mon-script.sh", 'chmod +x mon-script.sh', './mon-script.sh']],
    ['variables/env-vars', 'windows', ['$env:GREETING = "Hello"']],
    ['permissions/chown', 'linux', ['ls -l Documents', 'sudo chown user Documents/rapport.txt']],
    ['reseau/ping', 'linux', ['ping -c 4 example.com']],
    ['lecture/grep', 'linux', ['grep important Documents/notes.txt']],
    ['permissions/security-permissions', 'linux', ['chmod -R 600 ~/.ssh', 'chmod 700 ~/.ssh', 'ls -l ~/.ssh', 'chmod 600 ~/.ssh/id_ed25519']],
  ])('%s [%s] %j', (key, env, commands) => {
    expect(play(key, env, commands)).toMatchObject({ done: true });
  });
});

describe('names taken from Object.prototype are ordinary unknown names', () => {
  const NAMES = ['constructor', '__proto__', 'toString', 'valueOf', 'hasOwnProperty'];
  const run = (env: EnvId, command: string) => {
    let state = createInitialState(env);
    for (const setup of ['git init', 'git add .', 'git commit -m first']) state = processCommand(state, setup, env).newState;
    return processCommand(state, command, env).lines.map((l) => l.text).join('\n');
  };

  it.each(NAMES)('git and $env: with %s', (name) => {
    for (const command of [`git switch ${name}`, `git checkout ${name}`, `git tag -d ${name}`, `git branch -d ${name}`]) {
      expect(run('linux', command)).toMatch(/error|fatal/);
    }
    for (const command of [`git branch ${name}`, `git tag ${name}`]) {
      expect(run('linux', command)).not.toMatch(/already exists/);
    }
    expect(run('windows', `$env:${name}`)).toContain('n\'est pas définie');
  });

  it.each(NAMES)('a file called %s is an ordinary file to git', (name) => {
    let state = createInitialState('linux');
    for (const command of ['git init', 'git add .', 'git commit -m first', `touch ${name}`, `git add ${name}`, 'git diff --staged', 'git commit -m second', `echo z >> ${name}`, 'git diff', 'git stash', 'git stash pop', 'git log --stat']) {
      const result = processCommand(state, command, 'linux');
      expect(result.lines.map((l) => l.text).join('\n')).not.toMatch(/native code|\[object/);
      state = result.newState;
    }
  });

  it('ls after the home folder is gone names no `undefined`', () => {
    let state = createInitialState('linux');
    state = processCommand(state, 'sudo rm -rf /*', 'linux').newState;
    expect(processCommand(state, 'ls', 'linux').lines.map((l) => l.text).join('\n')).not.toContain('undefined');
  });

  it('`history -` on a Mac lists the history', () => {
    expect(processCommand(createInitialState('macos'), 'history -', 'macos').lines.map((l) => l.text).join('\n')).not.toContain('undefined');
  });
});
