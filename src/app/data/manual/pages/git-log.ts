import { COMMIT_ROWS, DIFF_ROWS } from '../git/diffRows';
import { LOG_ROWS } from '../git/logRows';
import { gitPage } from '../git/page';

const [oneline, pretty, ...commitRows] = COMMIT_ROWS;

export default gitPage('git-log', {
  title: ['montre l\'historique des commits', 'shows the history of the commits'],
  brief: [
    'Liste les commits, du plus récent au plus ancien : identifiant, auteur, date et message. Donnez un nom de branche pour lire la sienne, un fichier pour ne voir que ce qui le touche. Dans un vrai terminal, la liste s\'ouvre page par page : `q` pour sortir.',
    'Lists the commits, from the most recent to the oldest: identifier, author, date and message. Give a branch name to read its own, a file to see only what touches it. In a real terminal the list opens page by page: `q` to leave.',
  ],
  examples: [
    ['git log --oneline -5', 'les cinq derniers commits, une ligne chacun', 'the last five commits, one line each'],
    ['git log --stat -2', 'les deux derniers, avec les fichiers touchés', 'the last two, with the files touched'],
    ['git log --author=alice --reverse', 'ceux d\'Alice, du plus ancien au plus récent', 'those of Alice, from the oldest to the most recent'],
    ['git log main..essai --oneline', 'ce que la branche essai a de plus que main', 'what the essai branch has more than main'],
  ],
  usage: ['git log [<options>] [<revision-range>] [[--] <path>...]'],
  options: [oneline, ...LOG_ROWS.slice(0, 3), pretty, ...LOG_ROWS.slice(3), ...commitRows, ...DIFF_ROWS],
  notes: [{
    title: ['VOTRE PROPRE FORMAT', 'YOUR OWN FORMAT'],
    text: [
      ['Dans `--format="..."` : `%h` identifiant court, `%H` complet, `%s` titre, `%b` suite du message, `%an` auteur, `%ae` son adresse, `%ad` date, `%ar` date en clair (« il y a 2 jours »), `%d` branches et étiquettes, `%n` retour à la ligne.', 'In `--format="..."`: `%h` short identifier, `%H` full one, `%s` title, `%b` rest of the message, `%an` author, `%ae` their address, `%ad` date, `%ar` date in words (“2 days ago”), `%d` branches and tags, `%n` new line.'],
    ],
  }],
  see: ['git-show', 'git-diff', 'git-status'],
  plays: '--oneline --all --graph --decorate --no-decorate --stat -p --patch --author --grep -<number> -n --max-count --no-merges --reverse --abbrev-commit --no-abbrev-commit',
});
