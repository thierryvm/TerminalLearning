import { gitPage } from '../git/page';
import { END, HUNKS, newer, opt, PATHSPEC_FILE, PATHSPEC_NUL, QUIET } from '../git/rows';

export default gitPage('git-stash', {
  title: ['met de côté des changements pas finis', 'puts unfinished changes aside'],
  brief: [
    'Range vos changements en cours dans une pile et remet le dossier propre : pratique pour changer de branche en plein travail. `git stash pop` les fait revenir. Les fichiers que git ne suit pas encore ne partent pas sans `-u`.',
    'Stores your current changes in a pile and makes the folder clean again: handy to change branch in the middle of work. `git stash pop` brings them back. The files git does not follow yet do not go without `-u`.',
  ],
  examples: [
    ['git stash push -m "menu à moitié fait"', 'range avec une étiquette', 'stores with a label'],
    ['git stash show -p', 'relit ce qui est rangé en haut de la pile', 'reads again what is at the top of the pile'],
    ['git stash apply stash@{1}', 'reprend le deuxième, en le laissant dans la pile', 'takes back the second one, leaving it in the pile'],
  ],
  usage: [
    'git stash list [<log-options>]',
    'git stash show [-u | --include-untracked | --only-untracked] [<diff-options>] [<stash>]',
    'git stash drop [-q | --quiet] [<stash>]',
    'git stash pop [--index] [-q | --quiet] [<stash>]',
    'git stash apply [--index] [-q | --quiet] [<stash>]',
    'git stash branch <branchname> [<stash>]',
    'git stash [push] [-p | --patch] [-S | --staged] [-k | --[no-]keep-index] [-u | --include-untracked] [-a | --all] [-q | --quiet] [(-m | --message) <message>] [--pathspec-from-file=<file> [--pathspec-file-nul]] [--] [<pathspec>...]',
    'git stash save [<options>] [<message>]',
    'git stash clear',
    'git stash create [<message>]',
    'git stash store [(-m | --message) <message>] [-q | --quiet] <commit>',
  ],
  options: [
    opt('-m <message>, --message <message>', 'Une étiquette pour s\'y retrouver dans `git stash list`.', 'A label to find your way in `git stash list`.'),
    opt('-u, --include-untracked, --no-include-untracked', 'Prend aussi les nouveaux fichiers. Avec `show`, les montre.', 'Also takes the new files. With `show`, shows them.'),
    opt('-a, --all', 'Prend tout, même les fichiers écartés par `.gitignore`.', 'Takes everything, even the files left out by `.gitignore`.'),
    opt('-k, --keep-index, --no-keep-index', 'Laisse en place ce qui est déjà préparé avec `git add`, ou non.', 'Leaves in place what is already prepared with `git add`, or not.'),
    opt('-S, --staged', 'Ne prend que ce qui est préparé avec `git add`.', 'Takes only what is prepared with `git add`.'),
    opt('-p, --patch', 'Choisit morceau par morceau ce qui part. Avec `show`, montre les lignes changées.', 'Chooses piece by piece what goes. With `show`, shows the changed lines.'),
    ...HUNKS,
    opt('--index', 'Avec `pop` ou `apply`, remet aussi ce qui était préparé dans l\'index.', 'With `pop` or `apply`, also puts back in the index what was prepared.'),
    opt('--only-untracked', 'Avec `show`, ne montre que les nouveaux fichiers rangés.', 'With `show`, shows only the new files stored.'),
    QUIET,
    newer('--label-ours=<label>, --label-theirs=<label>, --label-base=<label>', 'Avec `apply` ou `pop`, les noms écrits dans les marques de conflit.', 'With `apply` or `pop`, the names written in the conflict marks.'),
    newer('--print, --to-ref <ref>', 'Avec `export`, écrit la pile sous forme de commits, pour l\'emporter sur une autre machine avec `import`.', 'With `export`, writes the pile as commits, to take it to another machine with `import`.'),
    PATHSPEC_FILE, PATHSPEC_NUL, END,
  ],
  notes: [{
    title: ['LES VERBES', 'THE VERBS'],
    text: [
      ['`push` range (c\'est ce que fait `git stash` seul). `list` montre la pile : `stash@{0}` est le plus récent. `show` résume un élément.', '`push` stores (this is what `git stash` alone does). `list` shows the pile: `stash@{0}` is the most recent. `show` sums up one item.'],
      ['`pop` fait revenir et retire de la pile, `apply` fait revenir et garde. `drop` jette un élément, `clear` jette toute la pile : sans retour.', '`pop` brings back and removes from the pile, `apply` brings back and keeps. `drop` throws one item away, `clear` throws the whole pile away: no way back.'],
      ['`branch` crée une branche à l\'endroit d\'origine et y remet les changements. `save` est l\'ancien nom de `push`. `create` et `store` ne servent qu\'à écrire ses propres scripts. Si `pop` provoque un conflit, l\'élément reste dans la pile. Dans un Git récent, `export` et `import` emportent la pile sur une autre machine.', '`branch` creates a branch at the original place and puts the changes back there. `save` is the old name of `push`. `create` and `store` only serve to write your own scripts. If `pop` causes a conflict, the item stays in the pile. In a recent Git, `export` and `import` take the pile to another machine.'],
    ],
  }],
  status: [['1', 'pile vide, élément inconnu ou conflit au retour', 'empty pile, unknown item or conflict on the way back']],
  see: ['git-status', 'git-switch', 'git-restore'],
  plays: '-m --message -q --quiet',
});
