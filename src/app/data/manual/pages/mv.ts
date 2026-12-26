import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'mv',
  title: ['déplace ou renomme des fichiers et des dossiers', 'moves or renames files and folders'],
  brief: [
    '`mv` fait les deux : `mv ancien nouveau` renomme, `mv fichier dossier/` déplace. Les dossiers se déplacent sans option. Attention : un fichier qui porte déjà le nom d\'arrivée est remplacé sans prévenir ; `-i` demande avant, `-n` refuse.',
    '`mv` does both: `mv old new` renames, `mv file folder/` moves. Folders move without any option. Careful: a file that already has the new name is replaced without a warning; `-i` asks first, `-n` refuses.',
  ],
  examples: [
    ['mv brouilon.txt brouillon.txt', 'corrige le nom du fichier', 'corrects the name of the file'],
    ['mv brouillon.txt archives/', 'le range dans le dossier archives', 'puts it into the folder archives'],
    ['mv -i *.txt archives/', 'range tous les .txt, en demandant avant de remplacer', 'puts all the .txt files away, asking before replacing'],
  ],
  usage: {
    linux: ['mv [OPTION]... [-T] SOURCE DEST', 'mv [OPTION]... SOURCE... DIRECTORY', 'mv [OPTION]... -t DIRECTORY SOURCE...'],
    macos: ['mv [-f | -i | -n] [-hv] source target', 'mv [-f | -i | -n] [-v] source ... directory'],
  },
  options: [
    ['--backup[=CONTROL]', '', 'Garde une copie de chaque fichier remplacé : `none`, `numbered`, `existing`, `simple`.', 'Keeps a copy of each file replaced: `none`, `numbered`, `existing`, `simple`.'],
    ['-b', '', 'Comme `--backup`, sans choix à donner.', 'Like `--backup`, with no choice to give.'],
    ['--debug', '', 'Explique comment chaque fichier est copié ; comprend `-v`.', 'Explains how each file is copied; includes `-v`.'],
    ['-f, --force', '-f', 'Remplace sans demander.', 'Replaces without asking.'],
    ['', '-h', 'Si la destination est un lien vers un dossier, remplace le lien au lieu d\'y entrer.', 'If the destination is a link to a folder, replaces the link instead of going into it.'],
    ['-i, --interactive', '-i', 'Demande avant de remplacer.', 'Asks before replacing.'],
    ['-n, --no-clobber', '-n', 'Ne remplace jamais un fichier.', 'Never replaces a file.'],
    ['--no-copy', '', 'Vers un autre disque, renonce au lieu de copier puis effacer.', 'To another disk, gives up instead of copying then deleting.'],
    ['--strip-trailing-slashes', '', 'Enlève les `/` à la fin des noms à déplacer.', 'Removes the `/` at the end of the names to move.'],
    ['-S, --suffix=SUFFIX', '', 'Remplace `~` à la fin du nom des sauvegardes.', 'Replaces `~` at the end of the name of backups.'],
    ['-t, --target-directory=DIRECTORY', '', 'Déplace tout dans ce dossier, nommé en premier.', 'Moves everything into this folder, named first.'],
    ['-T, --no-target-directory', '', 'Prend la destination pour un nom, jamais pour un dossier où ranger.', 'Takes the destination as a name, never as a folder to put things in.'],
    ['--update[=UPDATE]', '', 'Choisit ce qui est remplacé : `all` (tout), `none` (rien), `older` (les plus anciens).', 'Chooses what is replaced: `all`, `none`, `older` (the older ones).'],
    ['-u', '', 'Comme `--update=older`.', 'Like `--update=older`.'],
    ['-v, --verbose', '-v', 'Écrit une ligne pour chaque déplacement.', 'Writes a line for each move.'],
    ['-Z, --context', '', 'Donne au fichier le contexte de sécurité SELinux habituel.', 'Gives the file the usual SELinux security context.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  notes: [{
    title: ['À SAVOIR', 'GOOD TO KNOW'],
    text: [
      ['De `-i`, `-f` et `-n`, seule la dernière écrite compte.', 'Of `-i`, `-f` and `-n`, only the last one written counts.'],
      ['Sur le même disque, `mv` ne fait que changer le nom : c\'est immédiat, même pour un très gros dossier.', 'On the same disk, `mv` only changes the name: it is immediate, even for a very large folder.'],
    ],
  }],
  status: [['0', 'tout est déplacé', 'everything is moved'], ['1', 'un déplacement au moins a échoué (sur macOS, tout nombre plus grand que 0)', 'at least one move failed (on macOS, any number above 0)']],
  see: ['cp', 'rm', 'ls'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/mv' },
    macos: { version: 'macOS 12', url: 'https://keith.github.io/xcode-man-pages/mv.1.html' },
  },
  plays: { linux: '-f -i -n -v', macos: '-f -i -n -v' },
} satisfies UnixManual;
