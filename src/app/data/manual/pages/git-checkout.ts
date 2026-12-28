import { gitPage } from '../git/page';
import { CONFLICT, END, HUNKS, opt, PATHSPEC_FILE, PATHSPEC_NUL, PROGRESS, QUIET, SUBMODULES } from '../git/rows';

export default gitPage('git-checkout', {
  title: ['change de branche, ou reprend un fichier', 'changes branch, or takes a file back'],
  brief: [
    'L\'ancienne commande à deux usages. Avec une branche, elle vous y emmène, comme `git switch`. Avec un fichier après `--`, elle le remet comme dans l\'index, comme `git restore` : vos changements dans ce fichier sont perdus.',
    'The old command with two uses. With a branch, it takes you there, like `git switch`. With a file after `--`, it puts it back as in the index, like `git restore`: your changes in that file are lost.',
  ],
  examples: [
    ['git checkout v1.0', 'regarde le projet tel qu\'il était à cette étiquette', 'looks at the project as it was at this tag'],
    ['git checkout HEAD~1 -- menu.html', 'reprend un fichier dans le commit d\'avant ; vos changements dans ce fichier sont perdus', 'takes a file back from the previous commit; your changes in that file are lost'],
  ],
  usage: [
    'git checkout [-q] [-f] [-m] [<branch>]',
    'git checkout [-q] [-f] [-m] --detach [<branch>]',
    'git checkout [-q] [-f] [-m] [[-b|-B|--orphan] <new-branch>] [<start-point>]',
    'git checkout [-f] <tree-ish> [--] <pathspec>...',
    'git checkout [-f|--ours|--theirs|-m|--conflict=<style>] [--] <pathspec>...',
    'git checkout (-p|--patch) [<tree-ish>] [--] [<pathspec>...]',
  ],
  options: [
    opt('-b <new-branch>', 'Crée la branche, puis y va.', 'Creates the branch, then goes there.'),
    opt('-B <new-branch>', 'La même chose ; si elle existe déjà, la replace ici.', 'The same; if it already exists, moves it here.'),
    opt('-d, --detach', 'Va sur un commit précis, sans branche.', 'Goes to a given commit, without a branch.'),
    opt('-f, --force', 'Continue même s\'il faut perdre vos changements non enregistrés. Sans retour.', 'Goes on even if your unrecorded changes must be lost. No way back.'),
    opt('--ours, --theirs', 'Après un conflit de fusion, prend la version de la branche actuelle, ou celle de la branche fusionnée. Pendant un `rebase`, c\'est l\'inverse : votre travail est `--theirs`.', 'After a merge conflict, takes the version of the current branch, or that of the merged branch. During a `rebase` it is the reverse: your work is `--theirs`.'),
    opt('-m, --merge', 'Emporte vos changements en les fusionnant ; avec un fichier, refait le conflit d\'origine.', 'Takes your changes along by merging them; with a file, makes the original conflict again.'),
    CONFLICT,
    opt('-t, --track[=(direct|inherit)], --no-track', 'À la création, relie, ou non, la branche à celle d\'où elle part.', 'At creation, links, or not, the branch to the one it starts from.'),
    opt('--guess, --no-guess', 'Si la branche n\'existe que sur le dépôt distant, la crée ici (par défaut) ; ou refuse.', 'If the branch exists only on the remote repository, creates it here (the default); or refuses.'),
    opt('-p, --patch', 'Choisit morceau par morceau ce qui est repris.', 'Chooses piece by piece what is taken back.'),
    ...HUNKS,
    opt('--orphan <new-branch>', 'Crée une branche sans aucun passé.', 'Creates a branch with no past at all.'),
    opt('-l', 'Tient un journal des déplacements de la nouvelle branche.', 'Keeps a journal of the moves of the new branch.'),
    opt('--overlay, --no-overlay', 'Garde (par défaut), ou supprime, les fichiers absents du commit d\'où on reprend.', 'Keeps (the default), or deletes, the files missing from the commit you take from.'),
    opt('--overwrite-ignore, --no-overwrite-ignore', 'Écrase en silence les fichiers écartés par `.gitignore` (par défaut), ou refuse.', 'Silently overwrites the files left out by `.gitignore` (the default), or refuses.'),
    opt('--ignore-other-worktrees', 'Accepte une branche déjà ouverte dans un autre dossier de travail.', 'Accepts a branch already open in another working folder.'),
    opt('--ignore-skip-worktree-bits', 'Reprend aussi les fichiers cachés d\'un dépôt partiel.', 'Also takes back the hidden files of a partial repository.'),
    SUBMODULES, QUIET, PROGRESS, PATHSPEC_FILE, PATHSPEC_NUL, END,
  ],
  status: [['1', 'branche ou fichier introuvable, ou changements en danger', 'branch or file not found, or changes in danger']],
  see: ['git-switch', 'git-restore', 'git-branch'],
  plays: '-b -B -q --quiet -t --track --ours --theirs --',
});
