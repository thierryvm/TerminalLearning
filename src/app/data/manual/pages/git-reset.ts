import { gitPage } from '../git/page';
import { END, HUNKS, opt, PATHSPEC_FILE, PATHSPEC_NUL, QUIET, SUBMODULES } from '../git/rows';

export default gitPage('git-reset', {
  title: ['ramène la branche à un commit plus ancien', 'takes the branch back to an older commit'],
  brief: [
    'Recule l\'étiquette de la branche : les commits d\'après sortent de l\'historique. `--soft` garde tout préparé, `--mixed` (par défaut) garde les fichiers sans les préparer, `--hard` efface aussi vos changements. Sur une branche déjà envoyée, préférez `git revert`.',
    'Moves the label of the branch back: the commits after it leave the history. `--soft` keeps everything prepared, `--mixed` (the default) keeps the files without preparing them, `--hard` erases your changes too. On a branch already sent, prefer `git revert`.',
  ],
  examples: [
    ['git reset HEAD~2', 'défait deux commits, en gardant les fichiers', 'undoes two commits, keeping the files'],
    ['git reset menu.html', 'retire un fichier de l\'index, comme `git restore --staged`', 'removes a file from the index, like `git restore --staged`'],
  ],
  usage: [
    'git reset [-q] [<tree-ish>] [--] <pathspec>...',
    'git reset [-q] [--pathspec-from-file=<file> [--pathspec-file-nul]] [<tree-ish>]',
    'git reset (--patch | -p) [<tree-ish>] [--] [<pathspec>...]',
    'git reset [--soft | --mixed [-N] | --hard | --merge | --keep] [-q] [<commit>]',
  ],
  options: [
    opt('--soft', 'Ne touche ni aux fichiers ni à l\'index : tout reste prêt pour un nouveau commit.', 'Touches neither the files nor the index: everything stays ready for a new commit.'),
    opt('--mixed', 'Vide l\'index, garde les fichiers (par défaut).', 'Empties the index, keeps the files (the default).'),
    opt('--hard', 'Remet l\'index et les fichiers comme dans ce commit. Vos changements non enregistrés sont perdus.', 'Puts the index and the files back as in this commit. Your unrecorded changes are lost.'),
    opt('--merge', 'Comme `--hard`, en gardant ce qui n\'était pas préparé.', 'Like `--hard`, keeping what was not prepared.'),
    opt('--keep', 'Recule en gardant vos changements ; refuse si un fichier est concerné des deux côtés.', 'Moves back keeping your changes; refuses if a file is involved on both sides.'),
    opt('-N, --intent-to-add', 'Avec `--mixed`, note les fichiers retirés de l\'index comme annoncés.', 'With `--mixed`, records the files removed from the index as announced.'),
    opt('-p, --patch', 'Choisit morceau par morceau ce qui sort de l\'index.', 'Chooses piece by piece what leaves the index.'),
    ...HUNKS,
    opt('--refresh, --no-refresh', 'Remet à jour les informations de l\'index après `--mixed` (par défaut), ou non.', 'Refreshes the information of the index after `--mixed` (the default), or not.'),
    SUBMODULES, QUIET, PATHSPEC_FILE, PATHSPEC_NUL, END,
  ],
  see: ['git-restore', 'git-revert', 'git-log'],
  plays: '--hard --soft --mixed -q --quiet --',
});
