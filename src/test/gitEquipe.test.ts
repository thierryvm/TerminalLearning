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
    ['the map typed by hand after another command', [CLONE, 'cd bibliotheque', 'true && echo "* feat: commence la page agenda feat: crée la page d\'accueil"'], 2, ''],
    ['an empty repository given the same address', ['git init', 'git remote add origin https://github.com/org/bibliotheque.git', 'git switch -c feature/contact'], 0, ''],
    ['another project, its address changed afterwards', ['git clone https://github.com/user/autre.git', 'cd autre', 'git remote set-url origin https://github.com/org/bibliotheque.git', 'git switch -c feature/contact'], 0, ''],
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
    ['the refusal typed by hand', ['echo "[rejected]"'], 0, ''],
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

describe('as git 2.43 does', () => {
  it('pull --rebase=false merges', () => {
    expect(play('envoi-refuse', ['git pull --rebase=false', 'git log --oneline --graph']).output).toMatch(/^\*   .*\n\|\\/);
  });

  it('branch -d compares with the branch it follows, and warns when HEAD lacks it', () => {
    const base = [CLONE, 'cd bibliotheque', 'git switch -c essai', 'echo a > a.txt', 'git add .', 'git commit -m "feat: a"', 'git push -u origin essai'];
    expect(play('cloner-projet', [...base, 'git switch main', 'git branch -d essai']).output)
      .toMatch(/^warning: deleting branch 'essai' that has been merged to\n {9}'refs\/remotes\/origin\/essai', but not yet merged to HEAD\nDeleted branch essai \(was [0-9a-f]{7}\)\.$/);
    expect(play('cloner-projet', [...base, 'echo b > b.txt', 'git add .', 'git commit -m "feat: b"', 'git switch main', 'git branch -d essai']).output)
      .toContain("the branch 'essai' is not fully merged");
    expect(play('cloner-projet', [...base, 'echo b > b.txt', 'git add .', 'git commit -m "feat: b"', 'git switch main', 'git merge essai', 'git branch -d essai']).output)
      .toMatch(/^warning: not deleting branch 'essai' that is not yet merged to\n {9}'refs\/remotes\/origin\/essai', even though it is merged to HEAD\nerror: the branch 'essai' is not fully merged/);
  });

  it('a new branch says what it follows before the switch', () => {
    expect(play('cloner-projet', [CLONE, 'cd bibliotheque', 'git checkout -b essai --track origin/feature/agenda']).output)
      .toBe("branch 'essai' set up to track 'origin/feature/agenda'.\nSwitched to a new branch 'essai'");
  });
});

describe('relire-pull-request', () => {
  const READ = ['gh pr list', 'gh pr diff 2', 'gh pr checkout 2', 'cat horaires.html'];
  const SAY = '"Le 25 janvier est un dimanche, et c\'est fermé"';
  it.each<[string, string[], EnvId?]>([
    ['the lesson way', [...READ, `gh pr review 2 --request-changes --body ${SAY}`]],
    ['short options, from the branch, no number', [...READ, `gh pr review -r -b ${SAY}`]],
    ['git instead of gh to read', ['gh pr list', 'git diff main...origin/feature/agenda', 'git switch feature/agenda', 'grep mardi horaires.html', `gh pr review 2 -r -b ${SAY}`]],
    ['on Windows', ['gh pr list', 'gh pr diff 2', 'gh pr checkout 2', 'type horaires.html', `gh pr review 2 -r -b ${SAY}`], 'windows'],
    ['approved first, then corrected', [...READ, 'gh pr review 2 --approve', `gh pr review 2 -r -b ${SAY}`]],
    ['in English', [...READ, 'gh pr review 2 -r -b "The library is closed on Sundays"']],
    ['no name of a day', [...READ, 'gh pr review 2 -r -b "Le 25 janvier tombe un jour où la bibliothèque est close"']],
    ['the day shortened', [...READ, 'gh pr review 2 -r -b "La bibliothèque n\'ouvre pas le dim. 25"']],
    ['« that day »', [...READ, 'gh pr review 2 -r -b "It is not open that day"']],
    ['the days of opening', [...READ, 'gh pr review 2 -r -b "The library is only open Tuesday to Sat"']],
    ['straight to the answer', [`gh pr review 2 -r -b ${SAY}`]],
  ])('%s', (_name, commands, env) => {
    expect(play('relire-pull-request', commands, env).done).toBe(true);
  });

  it.each<[string, string[], number, string]>([
    ['only the introduction', ['gh pr list', 'gh pr view 2'], 1, 'lire les lignes elles-mêmes'],
    ['approved', [...READ, 'gh pr review 2 --approve'], 4, 'un jour de fermeture'],
    ['a comment does not block', [...READ, `gh pr review 2 --comment -b ${SAY}`], 4, 'ne bloque rien'],
    ['no explanation', [...READ, 'gh pr review 2 -r'], 4, 'demande une explication'],
    ['an empty explanation', [...READ, 'gh pr review 2 -r -b "Il y a une erreur"'], 4, 'pas lequel'],
    ['one word, which explains nothing', [...READ, 'gh pr review 2 -r -b samedi'], 4, 'pas lequel'],
    ['the hours named, no mistake said', [...READ, 'gh pr review 2 -r -b "La page est parfaite, comme la page horaires"'], 4, 'pas lequel'],
    ['the list typed by hand', ['echo "commence la page agenda feature/agenda"'], 0, ''],
  ])('%s: does not pass, and says why', (_name, commands, step, words) => {
    const r = play('relire-pull-request', commands);
    expect(r.done).toBe(false);
    expect(r.step).toBe(step);
    expect(r.said).toContain(words);
  });
});

describe('git pull --rebase on a real conflict', () => {
  it('says what it does not play, points to the merge, and leaves the repository as it was', () => {
    const r = play('conflicts', ['git rebase feature/nouvelle-feature']);
    expect(r.output).toContain('git merge');
    expect(play('conflicts', ['git rebase feature/nouvelle-feature', 'git status']).output).toContain('nothing to commit, working tree clean');
  });
});
