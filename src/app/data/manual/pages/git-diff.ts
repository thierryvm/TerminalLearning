import { DIFF_ROWS } from '../git/diffRows';
import { gitPage } from '../git/page';
import { newer, opt } from '../git/rows';

export default gitPage('git-diff', {
  title: ['montre ce qui a changé, ligne par ligne', 'shows what changed, line by line'],
  brief: [
    'Sans rien d\'autre, compare vos fichiers avec l\'index : ce que vous n\'avez pas encore préparé. Avec `--staged`, ce qui est prêt pour le prochain commit. Une ligne en `-` a disparu, une ligne en `+` est nouvelle.',
    'With nothing else, compares your files with the index: what you have not prepared yet. With `--staged`, what is ready for the next commit. A line with `-` is gone, a line with `+` is new.',
  ],
  examples: [
    ['git diff HEAD', 'tout ce qui a changé depuis le dernier commit', 'everything that changed since the last commit'],
    ['git diff main essai', 'ce qui sépare deux branches', 'what separates two branches'],
    ['git diff --name-only HEAD~3', 'les fichiers touchés depuis trois commits', 'the files touched in the last three commits'],
    ['git diff --stat -- docs', 'un résumé, pour ce dossier seulement', 'a summary, for this folder only'],
  ],
  usage: [
    'git diff [<options>] [<commit>] [--] [<path>...]',
    'git diff [<options>] --cached [--merge-base] [<commit>] [--] [<path>...]',
    'git diff [<options>] [--merge-base] <commit> [<commit>...] <commit> [--] [<path>...]',
    'git diff [<options>] <commit>...<commit> [--] [<path>...]',
    'git diff [<options>] <blob> <blob>',
    'git diff [<options>] --no-index [--] <path> <path>',
  ],
  options: [
    opt('--staged, --cached', 'Compare l\'index avec le dernier commit : ce qui partira au prochain `git commit`.', 'Compares the index with the last commit: what will go with the next `git commit`.'),
    ...DIFF_ROWS,
    opt('--merge-base', 'Compare depuis l\'ancêtre commun des deux commits.', 'Compares from the common ancestor of the two commits.'),
    opt('--no-index', 'Compare deux fichiers quelconques, même hors d\'un dépôt.', 'Compares any two files, even outside a repository.'),
    opt('--exit-code', 'Finit avec le code 1 s\'il y a des différences.', 'Ends with status 1 if there are differences.'),
    opt('--quiet', 'N\'affiche rien : seul le code de retour répond.', 'Shows nothing: only the exit status answers.'),
    opt('-1, -2, -3', 'Pendant un conflit, compare avec la version d\'origine, la nôtre ou la leur.', 'During a conflict, compares with the original version, ours or theirs.'),
    newer('--base, --ours, --theirs', 'Les noms de `-1`, `-2` et `-3`.', 'The names of `-1`, `-2` and `-3`.'),
    opt('-0', 'Pendant un conflit, ne montre que le nom des fichiers concernés.', 'During a conflict, only shows the names of the files involved.'),
  ],
  status: [['1', 'avec `--exit-code`, `--quiet` ou `--no-index` : il y a des différences', 'with `--exit-code`, `--quiet` or `--no-index`: there are differences']],
  see: ['git-status', 'git-show', 'git-log', 'git-add'],
  plays: '--staged --cached --stat --name-only --name-status --numstat --shortstat -U --unified -p -u --patch',
});
