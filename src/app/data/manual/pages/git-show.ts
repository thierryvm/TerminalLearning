import { COMMIT_ROWS, DIFF_ROWS } from '../git/diffRows';
import { gitPage } from '../git/page';

export default gitPage('git-show', {
  title: ['montre un commit en détail', 'shows a commit in detail'],
  brief: [
    'Affiche l\'auteur, la date, le message et les lignes changées d\'un commit. Sans nom, c\'est le dernier. Avec `commit:chemin`, affiche le fichier tel qu\'il était à ce moment-là.',
    'Shows the author, the date, the message and the changed lines of a commit. With no name, it is the last one. With `commit:path`, shows the file as it was at that time.',
  ],
  examples: [
    ['git show HEAD~2', 'l\'avant-avant-dernier commit', 'the commit two before the last'],
    ['git show --stat a1b2c3d', 'seulement les fichiers touchés par ce commit', 'only the files touched by this commit'],
    ['git show HEAD~1:index.html', 'le fichier, tel qu\'il était un commit plus tôt', 'the file, as it was one commit earlier'],
  ],
  usage: ['git show [<options>] [<object>...]'],
  options: [...COMMIT_ROWS, ...DIFF_ROWS],
  see: ['git-log', 'git-diff', 'git-tag'],
  plays: '--stat --no-patch',
});
