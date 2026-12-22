import { describe, it, expect } from 'vitest';
import { processCommand, createInitialState } from '@/app/data/terminalEngine';
import { curriculum } from '@/app/data/curriculum';
import { progressExercise } from '@/app/data/exerciseSteps';

type Env = 'linux' | 'macos' | 'windows';

function play(env: Env, commands: string[], start = createInitialState(env)) {
  let state = start;
  let text = '';
  for (const command of commands) {
    const result = processCommand(state, command, env);
    state = result.newState;
    text = result.lines.map((l) => l.text).join('\n');
  }
  return { state, text };
}

const committed = ['mkdir app', 'cd app', 'git init', 'echo a > a.txt', 'git add a.txt', 'git commit -m "feat: a"'];

describe('one repository per folder', () => {
  it.each<Env>(['linux', 'macos', 'windows'])('keeps the first one after another git init (%s)', (env) => {
    const { text } = play(env, [...committed, 'cd ..', 'git init essai', 'cd app', 'git log --oneline']);
    expect(text).toContain('feat: a');
  });

  it('keeps it after a clone, and serves the clone once inside', () => {
    const clone = 'git clone https://github.com/org/projet.git ~/copie';
    expect(play('linux', [...committed, 'cd ~', clone, 'cd app', 'git log --oneline']).text).toContain('feat: a');
    expect(play('linux', [...committed, 'cd ~', clone, 'cd copie', 'git log --oneline']).text).toContain('Initial commit');
  });

  it.each([
    ['a pipe', ['cd ../app && git log --oneline | cat']],
    ['xargs', ['cd ../app', 'echo log | xargs git']],
    ['a script', ['cd ..', 'echo "cd app && git log" > s.sh', 'bash s.sh']],
    ['git init in a script', ['cd ..', 'echo "git init z" > s.sh', 'bash s.sh']],
    ['a command substitution', ['cd ../app', 'echo "$(git log --oneline)"']],
  ])('keeps both after %s', (_, commands) => {
    const two = [...committed, 'cd ..', 'mkdir autre', 'cd autre', 'git init', 'echo b > b.txt', 'git add .', 'git commit -m "feat: b"'];
    const { state } = play('linux', [...two, ...commands]);
    expect(play('linux', ['cd ~/autre', 'git log --oneline'], state).text).toContain('feat: b');
    expect(play('linux', ['cd ~/app', 'git log --oneline'], state).text).toContain('feat: a');
  });

  it('switches back and forth', () => {
    const two = [...committed, 'cd ..', 'mkdir autre', 'cd autre', 'git init', 'echo b > b.txt', 'git add .', 'git commit -m "feat: b"'];
    expect(play('linux', [...two, 'cd ../app', 'git log --oneline']).text).not.toContain('feat: b');
    expect(play('linux', [...two, 'cd ../app', 'git status', 'cd ../autre', 'git log --oneline']).text).toContain('feat: b');
  });
});

describe('git commands the lessons name', () => {
  it('git revert undoes a commit with a new one', () => {
    const { state, text } = play('linux', [...committed, 'echo c >> a.txt', 'git commit -am "feat: c"', 'git revert HEAD', 'cat a.txt']);
    expect(text).toBe('a');
    expect(play('linux', ['git log --oneline -1'], state).text).toContain('Revert "feat: c"');
    expect(play('linux', ['git revert HEAD', 'cat a.txt'], state).text).toBe('a\nc');
  });

  it('runs an alias set with git config', () => {
    expect(play('linux', [...committed, 'git config alias.lg "log --oneline"', 'git lg']).text).toContain('feat: a');
  });

  it('names the file behind --show-origin', () => {
    expect(play('linux', [...committed, 'git config --list --show-origin']).text).toContain('file:/home/user/.gitconfig\tuser.name=user');
  });

  it('says « not simulated » for a real command, « not a git command » for a made-up one', () => {
    expect(play('linux', [...committed, 'git mergetool']).text).toContain('simulé');
    expect(play('linux', [...committed, 'git comit']).text).toContain('is not a git command');
    expect(play('linux', [...committed, 'git Status']).text).toContain('is not a git command');
    expect(play('linux', [...committed, 'git']).text).toContain('usage: git');
  });
});

describe('git-branch: a commit made on main first', () => {
  const lesson = curriculum.flatMap((m) => m.lessons).find((l) => l.id === 'git-branch')!;
  const exercise = lesson.exercise!;

  it('does not validate the steps any more', () => {
    let state = exercise.setup!.apply(createInitialState('linux'), 'linux');
    let step = 0;
    for (const command of ['echo x > feature.txt', 'git add feature.txt', 'git commit -m "oups"', 'git switch -c feature/ma-feature']) {
      const prevState = state;
      const result = processCommand(state, command, 'linux');
      state = result.newState;
      step = progressExercise(exercise, step, { command, env: 'linux', state, prevState, lines: result.lines }).index;
    }
    expect(step).toBe(0);
  });
});
