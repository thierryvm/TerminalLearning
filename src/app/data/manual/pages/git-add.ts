import { gitPage } from '../git/page';
import { DRY_RUN, END, HUNKS, newer, opt, PATHSPEC_FILE, PATHSPEC_NUL, VERBOSE } from '../git/rows';

export default gitPage('git-add', {
  title: ['prépare des changements pour le prochain commit', 'gets changes ready for the next commit'],
  brief: [
    'Copie l\'état actuel d\'un fichier dans l\'index, la liste de ce qui partira avec le prochain `git commit`. Un fichier modifié après `git add` doit être ajouté de nouveau. Rien n\'est encore enregistré dans l\'historique.',
    'Copies the current state of a file into the index, the list of what will go with the next `git commit`. A file changed after `git add` must be added again. Nothing is recorded in the history yet.',
  ],
  examples: [
    ['git add -n .', 'montre ce qui serait préparé, sans rien faire', 'shows what would be got ready, without doing anything'],
    ['git add -v *.css', 'toutes les feuilles de style, en les nommant', 'every style sheet, naming them'],
    ['git add -u', 'seulement les fichiers que git suit déjà', 'only the files git already follows'],
  ],
  usage: ['git add [<options>] [--] <pathspec>...'],
  options: [
    opt('-A, --all, --no-ignore-removal', 'Tout : fichiers nouveaux, modifiés et supprimés, même hors du dossier actuel.', 'Everything: new, changed and deleted files, even outside the current folder.'),
    opt('--no-all, --ignore-removal', 'Les fichiers nouveaux et modifiés, pas les supprimés.', 'New and changed files, not the deleted ones.'),
    opt('-u, --update', 'Seulement les fichiers déjà suivis : modifiés ou supprimés, jamais les nouveaux.', 'Only files already followed: changed or deleted, never the new ones.'),
    opt('-p, --patch', 'Propose les changements morceau par morceau : vous choisissez lesquels préparer.', 'Offers the changes piece by piece: you choose which to get ready.'),
    ...HUNKS,
    opt('-i, --interactive', 'Ouvre un petit menu pour choisir.', 'Opens a small menu to choose from.'),
    opt('-e, --edit', 'Ouvre les changements dans l\'éditeur pour les retoucher avant de les préparer.', 'Opens the changes in the editor to touch them up before getting them ready.'),
    DRY_RUN, VERBOSE,
    opt('-f, --force', 'Ajoute même un fichier que `.gitignore` écarte.', 'Adds even a file that `.gitignore` leaves out.'),
    opt('-N, --intent-to-add', 'Annonce un nouveau fichier sans préparer son contenu : `git diff` le montrera.', 'Announces a new file without getting its content ready: `git diff` will show it.'),
    opt('--chmod=(+|-)x', 'Rend le fichier exécutable, ou non, dans l\'index seulement. Utile depuis Windows.', 'Makes the file executable, or not, in the index only. Useful from Windows.'),
    newer('--resolved', 'Après un conflit, prépare les fichiers où il ne reste aucune marque de conflit.', 'After a conflict, gets ready the files where no conflict mark is left.'),
    opt('--renormalize', 'Refait la conversion des fins de ligne de tous les fichiers suivis.', 'Does the conversion of line endings again for every file followed.'),
    opt('--refresh', 'Remet à jour les informations de l\'index, sans rien ajouter.', 'Refreshes the information of the index, without adding anything.'),
    opt('--ignore-errors', 'Continue avec les autres fichiers si l\'un échoue.', 'Goes on with the other files if one fails.'),
    opt('--ignore-missing', 'Avec `--dry-run`, dit si des fichiers seraient écartés par `.gitignore`, même s\'ils n\'existent pas.', 'With `--dry-run`, tells whether files would be left out by `.gitignore`, even if they do not exist.'),
    opt('--no-warn-embedded-repo', 'N\'avertit pas quand on ajoute un dépôt rangé dans le dépôt.', 'Does not warn when adding a repository kept inside the repository.'),
    opt('--sparse', 'Accepte aussi les fichiers hors de la partie visible d\'un dépôt partiel.', 'Also accepts files outside the visible part of a partial repository.'),
    PATHSPEC_FILE, PATHSPEC_NUL, END,
  ],
  status: [['1', 'un fichier est écarté par `.gitignore`, ou n\'a pas pu être ajouté', 'a file is left out by `.gitignore`, or could not be added']],
  see: ['git-status', 'git-commit', 'git-restore', 'git-rm'],
  plays: '-f --force -A --all --no-ignore-removal -u --update -n --dry-run -v --verbose --',
});
