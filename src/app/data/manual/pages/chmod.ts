import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'chmod',
  title: ['change les droits d\'un fichier', 'changes the permissions of a file'],
  brief: [
    '`chmod` (change mode) dit qui peut lire (`r`), écrire (`w`) et exécuter (`x`) un fichier. On désigne qui : `u` le propriétaire, `g` le groupe, `o` les autres, `a` tous ; puis `+` ajoute, `-` retire, `=` fixe. Les chiffres font tout d\'un coup : un pour le propriétaire, un pour le groupe, un pour les autres. Chacun est une somme : 4 pour lire, 2 pour écrire, 1 pour exécuter. `640` : lire et écrire (4+2), lire (4), rien (0).',
    '`chmod` (change mode) says who can read (`r`), write (`w`) and execute (`x`) a file. You name who: `u` the owner, `g` the group, `o` the others, `a` everyone; then `+` adds, `-` removes, `=` sets. Digits do it all at once: one for the owner, one for the group, one for the others. Each is a sum: 4 to read, 2 to write, 1 to execute. `640`: read and write (4+2), read (4), nothing (0).',
  ],
  examples: [
    ['chmod u+x lancer.sh', 'le propriétaire peut lancer le script', 'the owner can run the script'],
    ['chmod o-r journal.txt', 'les autres ne peuvent plus le lire', 'the others can no longer read it'],
    ['chmod 644 page.html', 'vous : lire et écrire ; les autres : lire', 'you: read and write; everyone else: read'],
    ['chmod -R g+w partage', 'le groupe peut écrire dans tout le dossier', 'the group can write in the whole folder'],
  ],
  usage: { linux: ['chmod [OPTION]... MODE[,MODE]... FILE...', 'chmod [OPTION]... OCTAL-MODE FILE...', 'chmod [OPTION]... --reference=RFILE FILE...'], macos: ['chmod [-fhv] [-R [-H | -L | -P]] mode file ...', 'chmod [-fhv] [-R [-H | -L | -P]] [-a | +a | =a] ACE file ...', 'chmod [-fhv] [-R [-H | -L | -P]] [-E | -C | -N] file ...'] },
  options: [
    ['-R, --recursive', '-R', 'Change aussi tout ce que contient le dossier.', 'Also changes everything inside the folder.'],
    ['-v, --verbose', '-v', 'Écrit une ligne pour chaque fichier.', 'Writes a line for each file.'],
    ['-c, --changes', '', 'Comme `-v`, seulement pour les fichiers qui changent.', 'Like `-v`, only for the files that change.'],
    ['-f, --silent, --quiet', '-f', 'Cache la plupart des messages d\'erreur.', 'Hides most error messages.'],
    ['--reference=RFILE', '', 'Copie les droits de ce fichier.', 'Copies the permissions of this file.'],
    ['--preserve-root', '', 'Refuse d\'agir avec `-R` sur `/`, tout le disque.', 'Refuses to act with `-R` on `/`, the whole disk.'],
    ['--no-preserve-root', '', 'Traite `/` comme un autre dossier (c\'est le cas sans option).', 'Treats `/` like any other folder (as it does without an option).'],
    ['', '-h', 'Change les droits du lien symbolique, pas ceux du fichier visé.', 'Changes the permissions of the symbolic link, not those of the file it points to.'],
    ['', '-H', 'Avec `-R`, suit les liens nommés sur la ligne, pas les autres.', 'With `-R`, follows the links named on the line, not the others.'],
    ['', '-L', 'Avec `-R`, suit tous les liens.', 'With `-R`, follows every link.'],
    ['', '-P', 'Avec `-R`, ne suit aucun lien (c\'est le cas sans option).', 'With `-R`, follows no link (as it does without an option).'],
    ['', '-a ACE', 'Retire cette règle de la liste d\'accès du fichier ; `+a` l\'ajoute, `=a` la remplace.', 'Removes this rule from the access list of the file; `+a` adds it, `=a` replaces it.'],
    ['', '-E', 'Lit la nouvelle liste d\'accès au clavier ou dans un pipe.', 'Reads the new access list from the keyboard or a pipe.'],
    ['', '-C', 'Dit si la liste d\'accès est dans le bon ordre.', 'Says whether the access list is in the right order.'],
    ['', '-N', 'Retire toute la liste d\'accès.', 'Removes the whole access list.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  notes: [
    {
      title: ['LIRE LES CHIFFRES', 'READING THE DIGITS'],
      text: [
        ['Additionnez : 7 = 4+2+1 (tout), 6 = 4+2 (lire et écrire), 5 = 4+1 (lire et exécuter), 4 (lire), 0 (rien). `754` : tout pour vous, lire et exécuter pour le groupe, lire pour les autres.', 'Add them up: 7 = 4+2+1 (everything), 6 = 4+2 (read and write), 5 = 4+1 (read and execute), 4 (read), 0 (nothing). `754`: everything for you, read and execute for the group, read for the others.'],
        ['Sur un dossier, `x` permet d\'y entrer, `r` de voir la liste, `w` d\'y créer et d\'y supprimer.', 'On a folder, `x` lets you go in, `r` see the list, `w` create and delete in it.'],
        ['Un chiffre de plus, devant : 4 (`u+s`, s\'exécute au nom du propriétaire), 2 (`g+s`, au nom du groupe), 1 (`+t`, chacun ne supprime que ses fichiers, comme dans `/tmp`).', 'One more digit, in front: 4 (`u+s`, runs as the owner), 2 (`g+s`, as the group), 1 (`+t`, everyone only deletes their own files, as in `/tmp`).'],
        ['`g=u` donne au groupe les droits du propriétaire. `X` ne donne `x` qu\'aux dossiers et aux fichiers déjà exécutables : utile avec `-R`.', '`g=u` gives the group the permissions of the owner. `X` only gives `x` to folders and to files that are already executable: useful with `-R`.'],
      ],
    },
    {
      title: ['ATTENTION', 'WATCH OUT'],
      text: [
        ['`chmod 777` laisse tout le monde tout changer. Quand un programme refuse d\'ouvrir un fichier, cherchez plutôt qui en est le propriétaire avec `ls -l`.', '`chmod 777` lets everyone change everything. When a program refuses to open a file, look rather for its owner with `ls -l`.'],
        ['Seul le propriétaire du fichier, ou `sudo`, peut changer ses droits.', 'Only the owner of the file, or `sudo`, can change its permissions.'],
      ],
    },
  ],
  status: [['0', 'tout s\'est bien passé', 'everything went well'], ['1', 'un fichier au moins n\'a pas pu être changé (sur macOS, tout nombre plus grand que 0)', 'at least one file could not be changed (on macOS, any number above 0)']],
  see: ['ls', 'chown', 'umask'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/chmod' },
    macos: { version: 'file_cmds-479', url: 'https://github.com/apple-oss-distributions/file_cmds/blob/file_cmds-479/chmod/chmod.1' },
  },
  plays: { linux: '-R -v -c -f', macos: '-R -v -f' },
} satisfies UnixManual;
