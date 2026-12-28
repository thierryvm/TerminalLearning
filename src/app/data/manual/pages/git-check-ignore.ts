import { gitPage } from '../git/page';
import { opt } from '../git/rows';

export default gitPage('git-check-ignore', {
  title: ['dit si `.gitignore` écarte un fichier', 'tells whether `.gitignore` leaves a file out'],
  brief: [
    'Écrit le nom des fichiers écartés, et rien pour les autres. Avec `-v`, montre la ligne responsable. Un fichier déjà suivi par git n\'est jamais écarté : il faut d\'abord `git rm --cached`.',
    'Writes the names of the files left out, and nothing for the others. With `-v`, shows the line responsible. A file git already follows is never left out: `git rm --cached` is needed first.',
  ],
  examples: [
    ['git check-ignore -v cache/page.html', 'le fichier, le numéro de ligne et la règle qui l\'écarte', 'the file, the line number and the rule that leaves it out'],
    ['git check-ignore *.log', 'ceux qui sont écartés parmi eux', 'those among them that are left out'],
  ],
  usage: ['git check-ignore [<options>] <pathname>...', 'git check-ignore [<options>] --stdin'],
  options: [
    opt('-v, --verbose', 'Montre la règle qui écarte chaque fichier : fichier, ligne et motif.', 'Shows the rule that leaves each file out: file, line and pattern.'),
    opt('-n, --non-matching', 'Avec `-v`, montre aussi les fichiers qu\'aucune règle ne touche.', 'With `-v`, also shows the files that no rule touches.'),
    opt('-q, --quiet', 'N\'écrit rien : seul le code de retour répond. Un seul fichier à la fois.', 'Writes nothing: only the exit status answers. One file at a time.'),
    opt('--no-index', 'Applique les règles même aux fichiers déjà suivis.', 'Applies the rules even to files already followed.'),
    opt('--stdin', 'Lit les noms sur l\'entrée standard, un par ligne.', 'Reads the names from the standard input, one per line.'),
    opt('-z', 'Sépare les noms par un caractère nul.', 'Separates the names with a null character.'),
  ],
  status: [['1', 'aucun de ces fichiers n\'est écarté', 'none of these files is left out']],
  see: ['git-status', 'git-add', 'git-rm'],
  plays: '-v --verbose -q --quiet -n --non-matching',
});
