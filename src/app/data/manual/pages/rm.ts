import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'rm',
  title: ['efface des fichiers et des dossiers', 'deletes files and folders'],
  brief: [
    '`rm` efface pour de bon : pas de corbeille, pas de retour en arrière. Relisez toujours la ligne avant Entrée. Un dossier et tout son contenu demandent `-r`. Avec `-i`, elle demande avant chaque fichier : un bon réflexe pour débuter, surtout avec `*`. Ici, le terminal pose la question pour des fichiers ; avec `-r`, il supprime sans demander.',
    '`rm` deletes for good: no recycle bin, no way back. Always read the line again before Enter. A folder and all its content need `-r`. With `-i`, it asks before each file: a good reflex when starting out, above all with `*`. Here, the terminal asks for files; with `-r`, it deletes without asking.',
  ],
  examples: [
    ['rm vieux.txt', 'efface le fichier', 'deletes the file'],
    ['rm -i *.log', 'demande avant d\'effacer chaque .log', 'asks before deleting each .log'],
    ['rm -r anciennes-photos', 'efface le dossier et tout ce qu\'il contient', 'deletes the folder and all it contains'],
  ],
  usage: { linux: ['rm [OPTION]... [FILE]...'], macos: ['rm [-f | -i] [-dIRrvWx] file ...', 'unlink [--] file'] },
  options: [
    ['-f, --force', '-f', 'N\'arrête pas pour demander, et se tait si le fichier n\'existe pas.', 'Does not stop to ask, and says nothing if the file does not exist.'],
    ['-i', '-i', 'Demande avant chaque fichier.', 'Asks before each file.'],
    ['-I', '-I', 'Demande une seule fois, au-delà de trois fichiers ou pour un dossier.', 'Asks only once, above three files or for a folder.'],
    ['--interactive[=WHEN]', '', '`never` (jamais), `once` (comme `-I`), `always` (comme `-i`).', '`never`, `once` (like `-I`), `always` (like `-i`).'],
    ['--one-file-system', '-x', 'En effaçant un dossier, ne passe pas sur un autre disque.', 'When deleting a folder, does not go to another disk.'],
    ['--no-preserve-root', '', 'Enlève la protection de `/`. À ne jamais utiliser.', 'Removes the protection of `/`. Never use it.'],
    ['--preserve-root[=all]', '', 'Refuse d\'effacer `/` (par défaut) ; avec `all`, refuse aussi la racine d\'un autre disque.', 'Refuses to delete `/` (the default); with `all`, also refuses the root of another disk.'],
    ['', '-P', 'Sans effet, gardée pour les vieux systèmes.', 'No effect, kept for old systems.'],
    ['-r, -R, --recursive', '-r, -R', 'Efface un dossier et tout ce qu\'il contient.', 'Deletes a folder and all it contains.'],
    ['-d, --dir', '-d', 'Efface aussi les dossiers vides.', 'Also deletes empty folders.'],
    ['-v, --verbose', '-v', 'Écrit une ligne pour chaque élément effacé.', 'Writes a line for each item deleted.'],
    ['', '-W', 'Essaie de retrouver un fichier effacé dans un système de fichiers en couches.', 'Tries to bring back a file deleted in a layered file system.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  notes: [
    {
      title: ['UN NOM QUI COMMENCE PAR UN TIRET', 'A NAME THAT STARTS WITH A DASH'],
      text: [['`rm -brouillon` serait pris pour des options. Écrivez `rm -- -brouillon` ou `rm ./-brouillon`.', '`rm -brouillon` would be read as options. Write `rm -- -brouillon` or `rm ./-brouillon`.']],
    },
    {
      title: ['EFFACÉ, MAIS PAS DÉTRUIT', 'DELETED, BUT NOT DESTROYED'],
      text: [['`rm` retire le nom : un spécialiste peut parfois retrouver le contenu sur le disque. Pour vous, considérez qu\'il est perdu.', '`rm` removes the name: a specialist can sometimes find the content on the disk again. For you, consider it lost.']],
    },
  ],
  status: [['0', 'tout est effacé', 'everything is deleted'], ['1', 'un fichier manque ou n\'a pas pu être effacé (sur macOS, tout nombre plus grand que 0)', 'a file is missing or could not be deleted (on macOS, any number above 0)']],
  see: ['rmdir', 'mv', 'ls'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/rm' },
    macos: { version: 'macOS 12', url: 'https://keith.github.io/xcode-man-pages/rm.1.html' },
  },
  plays: { linux: '-f -i -r -d -v', macos: '-f -i -r -R -d -v' },
} satisfies UnixManual;
