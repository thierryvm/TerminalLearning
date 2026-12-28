import { gitPage } from '../git/page';
import { FETCH_ROWS, LOUD_PROGRESS, MERGE_ROWS, opt, QUIET, VERBOSE } from '../git/rows';

export default gitPage('git-pull', {
  title: ['rapporte et fusionne les commits du dépôt distant', 'brings back and merges the commits of the remote repository'],
  brief: [
    'Fait deux choses d\'un coup : `git fetch`, qui télécharge les nouveaux commits, puis `git merge`, qui les ajoute à votre branche. À faire avant de commencer à travailler, et quand `git push` est refusé.',
    'Does two things at once: `git fetch`, which downloads the new commits, then `git merge`, which adds them to your branch. Do it before you start working, and when `git push` is refused.',
  ],
  examples: [
    ['git pull --rebase', 'replace vos commits après ceux qui arrivent, sans commit de fusion', 'puts your commits after those that arrive, with no merge commit'],
    ['git pull --ff-only', 'refuse plutôt que de créer une fusion', 'refuses rather than create a merge'],
  ],
  usage: ['git pull [<options>] [<repository> [<refspec>...]]'],
  options: [
    opt('-r, --rebase[=(false|true|merges|interactive)], --no-rebase', 'Replace vos commits après ceux du dépôt distant au lieu de fusionner ; ou fusionne.', 'Puts your commits after those of the remote repository instead of merging; or merges.'),
    ...MERGE_ROWS,
    ...FETCH_ROWS,
    opt('--no-tags', 'Ne rapporte aucune étiquette de version.', 'Brings back no version tag.'),
    opt('--recurse-submodules[=(yes|on-demand|no)], --no-recurse-submodules', 'Met aussi à jour les sous-modules, ou non.', 'Also updates the submodules, or not.'),
    QUIET, VERBOSE, LOUD_PROGRESS,
  ],
  status: [['1', 'un conflit attend votre décision, ou le dépôt distant est introuvable', 'a conflict is waiting for your decision, or the remote repository cannot be found']],
  see: ['git-fetch', 'git-merge', 'git-rebase', 'git-push'],
  plays: '-r --rebase --no-rebase --ff-only --no-edit',
});
