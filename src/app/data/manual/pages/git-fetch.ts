import { gitPage } from '../git/page';
import { FETCH_ROWS, LOUD_PROGRESS, opt, QUIET, VERBOSE } from '../git/rows';

export default gitPage('git-fetch', {
  title: ['télécharge les nouveautés du dépôt distant', 'downloads what is new on the remote repository'],
  brief: [
    'Rapporte les nouveaux commits sans toucher à vos fichiers ni à votre branche : ils se rangent dans `origin/main` et les autres branches distantes. Vous pouvez les lire, puis décider de les fusionner. `git pull` fait les deux.',
    'Brings back the new commits without touching your files or your branch: they go into `origin/main` and the other remote branches. You can read them, then decide to merge them. `git pull` does both.',
  ],
  examples: [
    ['git fetch --prune', 'oublie aussi les branches supprimées là-bas', 'also forgets the branches deleted over there'],
    ['git log --oneline ..origin/main', 'après un fetch : ce qui vient d\'arriver', 'after a fetch: what has just arrived'],
  ],
  usage: [
    'git fetch [<options>] [<repository> [<refspec>...]]',
    'git fetch [<options>] <group>',
    'git fetch --multiple [<options>] [(<repository>|<group>)...]',
    'git fetch --all [<options>]',
  ],
  options: [
    ...FETCH_ROWS,
    opt('-n, --no-tags', 'Ne rapporte aucune étiquette de version.', 'Brings back no version tag.'),
    opt('-P, --prune-tags', 'Avec `--prune`, oublie aussi les étiquettes absentes du dépôt distant.', 'With `--prune`, also forgets the tags missing from the remote repository.'),
    opt('--multiple', 'Accepte plusieurs dépôts sur la même ligne.', 'Accepts several repositories on the same line.'),
    opt('--refetch', 'Télécharge tout de nouveau, comme un premier clonage.', 'Downloads everything again, like a first clone.'),
    opt('--stdin', 'Lit les branches à rapporter sur l\'entrée standard.', 'Reads the branches to bring back from the standard input.'),
    opt('-u, --update-head-ok', 'Permet de mettre à jour la branche actuelle. Réservé à `git pull`.', 'Allows the current branch to be updated. Meant for `git pull`.'),
    opt('--write-fetch-head, --no-write-fetch-head', 'Écrit (par défaut), ou non, ce qui est arrivé dans `.git/FETCH_HEAD`.', 'Writes (the default), or not, what arrived in `.git/FETCH_HEAD`.'),
    opt('--auto-maintenance, --no-auto-maintenance, --auto-gc, --no-auto-gc', 'Range le dépôt à la fin si c\'est utile (par défaut), ou non.', 'Tidies the repository at the end if useful (the default), or not.'),
    opt('--write-commit-graph, --no-write-commit-graph', 'Écrit, ou non, un index des commits qui accélère `git log`.', 'Writes, or not, an index of commits that speeds up `git log`.'),
    opt('--recurse-submodules[=(yes|on-demand|no)], --no-recurse-submodules', 'Met aussi à jour les sous-modules, ou non.', 'Also updates the submodules, or not.'),
    opt('--recurse-submodules-default=[yes|on-demand], --submodule-prefix=<path>', 'Usage interne de git, pour les sous-modules.', 'Internal use by git, for submodules.'),
    QUIET, VERBOSE, LOUD_PROGRESS,
  ],
  status: [['1', 'une branche n\'a pas pu être mise à jour', 'a branch could not be updated']],
  see: ['git-pull', 'git-log', 'git-remote'],
  plays: '-q --quiet -p --prune --all',
});
