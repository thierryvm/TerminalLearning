import { gitPage } from '../git/page';
import { CONFLICT, END, HUNKS, opt, PATHSPEC_FILE, PATHSPEC_NUL, PROGRESS, QUIET, SUBMODULES } from '../git/rows';

export default gitPage('git-restore', {
  title: ['annule des changements dans des fichiers', 'undoes changes in files'],
  brief: [
    'Sans option, remet un fichier comme dans l\'index : ce que vous y avez tapé depuis est perdu, sans retour possible. Avec `--staged`, retire seulement le fichier de l\'index : il n\'est plus préparé, mais son contenu ne change pas.',
    'With no option, puts a file back as in the index: what you typed in it since is lost, with no way back. With `--staged`, only removes the file from the index: it is no longer prepared, but its content does not change.',
  ],
  examples: [
    ['git restore .', 'annule tous les changements non préparés, dans ce dossier, sans retour possible', 'undoes every unprepared change, in this folder, with no way back'],
    ['git restore -s HEAD~2 menu.html', 'reprend un fichier comme il était deux commits plus tôt', 'takes a file back as it was two commits earlier'],
    ['git restore -SW menu.html', 'remet le fichier comme au dernier commit : vos changements sont perdus', 'puts the file back as in the last commit: your changes are lost'],
  ],
  usage: [
    'git restore [<options>] [--source=<tree>] [--staged] [--worktree] [--] <pathspec>...',
    'git restore (-p|--patch) [<options>] [--source=<tree>] [--staged] [--worktree] [--] [<pathspec>...]',
  ],
  options: [
    opt('-S, --staged', 'Agit sur l\'index : défait un `git add`.', 'Acts on the index: undoes a `git add`.'),
    opt('-W, --worktree', 'Agit sur le fichier lui-même (par défaut).', 'Acts on the file itself (the default).'),
    opt('-s <tree>, --source=<tree>', 'Reprend la version de ce commit, de cette branche ou de cette étiquette.', 'Takes the version of this commit, branch or tag.'),
    opt('-p, --patch', 'Choisit morceau par morceau ce qui est annulé.', 'Chooses piece by piece what is undone.'),
    ...HUNKS,
    opt('--ours, --theirs', 'Après un conflit de fusion, prend la version de la branche actuelle, ou celle de la branche fusionnée. Pendant un `rebase`, c\'est l\'inverse : votre travail est `--theirs`.', 'After a merge conflict, takes the version of the current branch, or that of the merged branch. During a `rebase` it is the reverse: your work is `--theirs`.'),
    opt('-m, --merge', 'Refait le conflit d\'origine dans le fichier.', 'Makes the original conflict in the file again.'),
    CONFLICT,
    opt('--ignore-unmerged', 'Saute les fichiers en conflit au lieu de s\'arrêter.', 'Skips files in conflict instead of stopping.'),
    opt('--overlay, --no-overlay', 'Garde, ou supprime (par défaut), les fichiers absents de la version reprise.', 'Keeps, or deletes (the default), the files missing from the version taken.'),
    opt('--ignore-skip-worktree-bits', 'Reprend aussi les fichiers cachés d\'un dépôt partiel.', 'Also takes back the hidden files of a partial repository.'),
    SUBMODULES, QUIET, PROGRESS, PATHSPEC_FILE, PATHSPEC_NUL, END,
  ],
  status: [['1', 'git ne connaît pas ce fichier', 'git does not know this file']],
  see: ['git-status', 'git-add', 'git-reset', 'git-revert'],
  plays: '-s --source -S --staged -W --worktree -q --quiet --',
});
