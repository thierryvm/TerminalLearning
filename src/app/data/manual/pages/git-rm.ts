import { gitPage } from '../git/page';
import { DRY_RUN, END, opt, PATHSPEC_FILE, PATHSPEC_NUL } from '../git/rows';

export default gitPage('git-rm', {
  title: ['supprime un fichier du projet', 'deletes a file from the project'],
  brief: [
    'Efface le fichier et prépare sa suppression pour le prochain commit. Avec `--cached`, git cesse de le suivre mais le laisse sur votre disque. Les anciens commits le contiennent toujours : un mot de passe envoyé par erreur doit être changé, pas seulement supprimé.',
    'Erases the file and gets its deletion ready for the next commit. With `--cached`, git stops following it but leaves it on your disk. The old commits still hold it: a password sent by mistake must be changed, not only deleted.',
  ],
  examples: [
    ['git rm -n *.log', 'montre ce qui serait supprimé, sans rien faire', 'shows what would be deleted, without doing anything'],
    ['git rm -r --cached cache', 'cesse de suivre un dossier, en le gardant', 'stops following a folder, keeping it'],
  ],
  usage: ['git rm [-f | --force] [-n] [-r] [--cached] [--ignore-unmatch] [--quiet] [--pathspec-from-file=<file> [--pathspec-file-nul]] [--] [<pathspec>...]'],
  options: [
    opt('--cached', 'Retire seulement de l\'index : le fichier reste sur le disque.', 'Only removes from the index: the file stays on the disk.'),
    opt('-r', 'Descend dans les dossiers.', 'Goes down into folders.'),
    opt('-f, --force', 'Supprime même un fichier modifié, dont les changements seront perdus.', 'Deletes even a changed file, whose changes will be lost.'),
    DRY_RUN,
    opt('--ignore-unmatch', 'Réussit même si aucun fichier ne correspond.', 'Succeeds even if no file matches.'),
    opt('--sparse', 'Accepte aussi les fichiers hors de la partie visible d\'un dépôt partiel.', 'Also accepts files outside the visible part of a partial repository.'),
    opt('-q, --quiet', 'N\'écrit pas une ligne par fichier.', 'Does not write one line per file.'),
    PATHSPEC_FILE, PATHSPEC_NUL, END,
  ],
  status: [['1', 'le fichier a des changements non enregistrés', 'the file has unrecorded changes']],
  see: ['git-add', 'git-restore', 'git-check-ignore'],
  plays: '--cached -f --force -q --quiet -r --',
});
