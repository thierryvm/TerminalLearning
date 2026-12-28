/**
 * « Rejoindre un projet » and « Envoi refusé » played the way learners play
 * them: other right ways, steps out of order, and the mistakes each warning is
 * for. The git messages quoted here were printed by git 2.43 on two clones of
 * a local bare repository (28 December 2026).
 */
import { describe, expect, it } from 'vitest';
import { getLessonById, type EnvId } from '../app/data/curriculum';
import { exerciseSteps, progressExercise } from '../app/data/exerciseSteps';
import { createInitialState, processCommand, type TerminalState } from '../app/data/terminalEngine';

function play(lessonId: string, commands: string[], env: EnvId = 'linux') {
  const exercise = getLessonById('github-collaboration', lessonId)!.exercise!;
  let state: TerminalState = createInitialState(env);
  if (exercise.setup) state = exercise.setup.apply(state, env);
  let step = 0;
  let done = false;
  let output = '';
  let said = '';
  for (const command of commands) {
    const out = processCommand(state, command, env);
    const progress = progressExercise(exercise, step, { command, env, state: out.newState, prevState: state, lines: out.lines });
    state = out.newState;
    step = progress.index;
    done = progress.completed;
    output = out.lines.map((l) => l.text).join('\n');
    said = progress.messages.map((m) => m.text).join('\n');
  }
  return { step, done, output, said, state, total: exerciseSteps(exercise).length };
}

const CLONE = 'git clone https://github.com/org/bibliotheque.git';
const MAP = 'git log --oneline --graph --all';

describe('cloner-projet', () => {
  it.each<[string, string[]]>([
    ['the lesson way', [CLONE, 'cd bibliotheque', MAP, 'git switch feature/agenda', 'git switch main', 'git switch -c feature/contact']],
    ['ssh address, checkout, branch started from main by name', ['git clone git@github.com:org/bibliotheque.git', 'cd bibliotheque', 'git log --all --graph --oneline', 'git checkout feature/agenda', 'git checkout -b feature/contact main']],
    ['cloned elsewhere under another name', ['cd projets', `${CLONE} biblio`, 'cd biblio', 'git log --graph --all', 'git switch feature/agenda', 'git switch main && git branch feature/contact && git switch feature/contact']],
    ['started from the branch of the server', [CLONE, 'cd bibliotheque', MAP, 'git switch feature/agenda', 'git switch -c feature/contact origin/main']],
    ['the wrong branch deleted, then made again', [CLONE, 'cd bibliotheque', MAP, 'git switch feature/agenda', 'git switch -c feature/contact', 'git switch main', 'git branch -d feature/contact', 'git branch -D feature/contact', 'git switch -c feature/contact']],
    ['an experienced learner goes straight to the end', [CLONE, 'cd bibliotheque', 'git switch -c feature/contact']],
  ])('%s', (_name, commands) => {
    expect(play('cloner-projet', commands).done).toBe(true);
  });

  it.each<[string, string[], number, string]>([
    ['another address', ['git clone https://github.com/org/biblioteque.git'], 0, 'ce n\'est pas ce projet'],
    ['the map asked from outside', [CLONE, MAP], 1, ''],
    ['no --all', [CLONE, 'cd bibliotheque', 'git log --oneline --graph'], 2, 'le travail de Karim'],
    ['no --graph', [CLONE, 'cd bibliotheque', 'git log --oneline --all'], 2, 'pas le dessin'],
    ['branch made from Karim\'s', [CLONE, 'cd bibliotheque', MAP, 'git switch feature/agenda', 'git switch -c feature/contact'], 4, 'part de celle de Karim'],
    ['branch made, not switched to', [CLONE, 'cd bibliotheque', MAP, 'git switch feature/agenda', 'git branch feature/contact main'], 4, 'vous n\'êtes pas dessus'],
    ['the map typed by hand', [CLONE, 'cd bibliotheque', 'echo "* feat: commence la page agenda feat: crée la page d\'accueil"'], 2, ''],
    ['the folder deleted', [CLONE, 'rm -rf bibliotheque'], 0, 'le serveur a toujours tout'],
  ])('%s: waits at the right step and says why', (_name, commands, step, words) => {
    const r = play('cloner-projet', commands);
    expect(r.done).toBe(false);
    expect(r.step).toBe(step);
    expect(r.said).toContain(words);
  });

  it('refuses a branch the project does not have, as git does, and clones nothing', () => {
    const r = play('cloner-projet', ['git clone -b nope https://github.com/org/bibliotheque.git', 'ls']);
    expect(r.output).not.toContain('bibliotheque');
    expect(play('cloner-projet', ['git clone -b nope https://github.com/org/bibliotheque.git']).output)
      .toBe("Cloning into 'bibliotheque'...\nfatal: Remote branch nope not found in upstream origin");
  });

  it('--single-branch leaves the other branches on the server', () => {
    const only = [`${CLONE} --single-branch`, 'cd bibliotheque', 'git branch -a'];
    expect(play('cloner-projet', only).output).not.toContain('feature/agenda');
  });

  it('a clone cut short says it is not played, rather than pretending', () => {
    expect(play('cloner-projet', [`${CLONE} --depth 1`]).output).toContain('n\'est pas simulé');
  });
});

describe('envoi-refuse', () => {
  it.each<[string, string[]]>([
    ['merge', ['git push', 'git fetch', MAP, 'git merge origin/main', 'git push']],
    ['rebase', ['git push', 'git fetch', MAP, 'git rebase origin/main', 'git push']],
    ['pull --rebase, all at once', ['git push', 'git pull --rebase', MAP, 'git push']],
    ['pull --no-rebase', ['git push', 'git pull --no-rebase', 'git push']],
    ['a bare pull, then the choice', ['git push', 'git pull', MAP, 'git pull --no-rebase', 'git push']],
    ['pull.rebase set for good', ['git push', 'git config --global pull.rebase false', 'git pull', 'git push']],
    ['fetched before pushing', ['git fetch', 'git push', MAP, 'git merge origin/main', 'git push']],
  ])('%s', (_name, commands) => {
    expect(play('envoi-refuse', commands).done).toBe(true);
  });

  it.each<[string, string[], number, string]>([
    ['--force erases Alice\'s commit', ['git push', 'git push --force'], 1, 'effacé le commit d\'Alice'],
    ['-f after a fetch', ['git push', 'git fetch', 'git push -f'], 2, 'effacé le commit d\'Alice'],
    ['a second push without fetching', ['git push', 'git push'], 1, ''],
    ['her version taken, mine thrown away', ['git push', 'git fetch', MAP, 'git reset --hard origin/main'], 3, 'votre propre commit a été écarté'],
    ['a map without the server', ['git push', 'git fetch', 'git log --oneline --graph'], 2, 'celle du serveur comprise'],
    ['no drawing', ['git push', 'git fetch', 'git log --oneline --all'], 2, 'pas le dessin'],
    ['a bare pull', ['git push', 'git fetch', MAP, 'git pull'], 3, 'fusionner ou rejouer'],
  ])('%s: never passes, and says why', (_name, commands, step, words) => {
    const r = play('envoi-refuse', commands);
    expect(r.done).toBe(false);
    expect(r.step).toBe(step);
    expect(r.said).toContain(words);
  });

  it('a forced push never completes the lesson, whatever comes next', () => {
    expect(play('envoi-refuse', ['git push', 'git push --force', 'git fetch', MAP, 'git merge origin/main', 'git push']).done).toBe(false);
  });

  it('rebase keeps the history in one line, merge joins two', () => {
    const one = play('envoi-refuse', ['git pull --rebase', 'git log --oneline --graph']);
    expect(one.output).not.toMatch(/\|/);
    expect(one.output.split('\n')[0]).toContain('feat: ajoute la page contact');
    expect(play('envoi-refuse', ['git pull --no-rebase', 'git log --oneline --graph']).output).toMatch(/^\*   .*\n\|\\/);
  });
});

describe('git pull --rebase on a real conflict', () => {
  it('says what it does not play, points to the merge, and leaves the repository as it was', () => {
    const r = play('conflicts', ['git rebase feature/nouvelle-feature']);
    expect(r.output).toContain('git merge');
    expect(play('conflicts', ['git rebase feature/nouvelle-feature', 'git status']).output).toContain('nothing to commit, working tree clean');
  });
});
