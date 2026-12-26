import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'mkdir',
  title: ['crée des dossiers', 'creates folders'],
  brief: [
    '`mkdir` (make directory) crée un dossier vide, là où vous êtes ou au bout du chemin donné. Plusieurs noms, séparés par des espaces, créent plusieurs dossiers. Si un dossier du chemin manque, elle refuse, sauf avec `-p`, qui crée tout ce qui manque.',
    '`mkdir` (make directory) creates an empty folder, where you are or at the end of the path given. Several names, separated by spaces, create several folders. If a folder of the path is missing, it refuses, except with `-p`, which creates everything that is missing.',
  ],
  examples: [
    ['mkdir vacances', 'crée le dossier vacances', 'creates the folder vacances'],
    ['mkdir -p vacances/2026/ete', 'crée les trois dossiers d\'un coup', 'creates the three folders at once'],
    ['mkdir "Photos de famille"', 'un nom avec des espaces se met entre guillemets', 'a name with spaces goes in quotes'],
  ],
  usage: { linux: ['mkdir [OPTION]... DIRECTORY...'], macos: ['mkdir [-pv] [-m mode] directory_name ...'] },
  options: [
    ['-m, --mode=MODE', '-m mode', 'Donne ces droits au dossier, écrits comme pour `chmod` : `700`, `u=rwx`.', 'Gives these permissions to the folder, written as for `chmod`: `700`, `u=rwx`.'],
    ['-p, --parents', '-p', 'Crée aussi les dossiers du chemin qui manquent ; pas d\'erreur si le dossier existe déjà.', 'Also creates the missing folders of the path; no error if the folder already exists.'],
    ['-v, --verbose', '-v', 'Écrit une ligne pour chaque dossier créé.', 'Writes a line for each folder created.'],
    ['-Z', '', 'Donne au dossier le contexte de sécurité SELinux habituel.', 'Gives the folder the usual SELinux security context.'],
    ['--context[=CTX]', '', 'Comme `-Z`, ou donne le contexte SELinux ou SMACK indiqué.', 'Like `-Z`, or gives the SELinux or SMACK context named.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  notes: [{
    title: ['MESSAGES COURANTS', 'COMMON MESSAGES'],
    text: [
      ['`File exists` : un fichier ou un dossier porte déjà ce nom. `No such file or directory` : un dossier du chemin manque.', '`File exists`: a file or a folder already has this name. `No such file or directory`: a folder of the path is missing.'],
      ['Sans `-m`, les droits du nouveau dossier dépendent de `umask`.', 'Without `-m`, the permissions of the new folder depend on `umask`.'],
    ],
  }],
  status: [['0', 'tous les dossiers sont créés', 'every folder is created'], ['1', 'un dossier au moins n\'a pas pu l\'être (sur macOS, tout nombre plus grand que 0)', 'at least one folder could not be (on macOS, any number above 0)']],
  see: ['rmdir', 'ls', 'cd', 'chmod'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/mkdir' },
    macos: { version: 'macOS 12', url: 'https://keith.github.io/xcode-man-pages/mkdir.1.html' },
  },
  plays: { linux: '-m -p -v', macos: '-m -p -v' },
} satisfies UnixManual;
