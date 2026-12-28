import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'tee',
  title: ['écrit à l\'écran et dans un fichier', 'writes to the screen and to a file'],
  brief: [
    '`tee` se place au bout d\'un pipe : ce qui passe s\'affiche et va aussi dans le fichier. Avec `>`, tout irait dans le fichier et rien ne s\'afficherait. Le fichier est remplacé ; pour ajouter à la fin, `-a`. Son nom vient du T des tuyaux.',
    '`tee` goes at the end of a pipe: what goes through is shown and also goes to the file. With `>`, everything would go to the file and nothing would be shown. The file is replaced; to add at the end, `-a`. Its name comes from the T of pipes.',
  ],
  examples: [
    ['ls -l | tee liste.txt', 'affiche la liste et la garde', 'shows the list and keeps it'],
    ['date | tee -a carnet.txt', 'ajoute la date à la fin du carnet', 'adds the date at the end of the notebook'],
    ['sort noms.txt | tee tri.txt | wc -l', 'garde le résultat au milieu d\'une chaîne', 'keeps the result in the middle of a chain'],
  ],
  usage: { linux: ['tee [OPTION]... [FILE]...'], macos: ['tee [-ai] [file ...]'] },
  options: [
    ['-a, --append', '-a', 'Ajoute à la fin du fichier au lieu de le remplacer.', 'Adds at the end of the file instead of replacing it.'],
    ['-i, --ignore-interrupts', '-i', 'Continue malgré Ctrl+C.', 'Goes on in spite of Ctrl+C.'],
    ['-p', '', 'Continue à écrire dans les fichiers si la commande suivante s\'arrête.', 'Goes on writing to the files if the next command stops.'],
    ['--output-error[=MODE]', '', 'Que faire quand une écriture échoue : `warn`, `warn-nopipe`, `exit` ou `exit-nopipe`.', 'What to do when a write fails: `warn`, `warn-nopipe`, `exit` or `exit-nopipe`.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  notes: [
    {
      title: ['AVEC SUDO', 'WITH SUDO'],
      text: [
        ['`sudo echo texte > fichier` échoue sur un fichier protégé : `>` est fait par votre terminal, sans les droits de `sudo`. `echo texte | sudo tee fichier` réussit, car c\'est `tee` qui écrit.', '`sudo echo text > file` fails on a protected file: `>` is done by your terminal, without the rights of `sudo`. `echo text | sudo tee file` works, because `tee` does the writing.'],
      ],
    },
  ],
  status: [['0', 'tout s\'est bien passé', 'everything went well'], ['1', 'un fichier n\'a pas pu être écrit (sur macOS, tout nombre plus grand que 0)', 'a file could not be written (on macOS, any number above 0)']],
  see: ['cat', 'echo'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/tee' },
    macos: { version: 'shell_cmds-329', url: 'https://github.com/apple-oss-distributions/shell_cmds/blob/shell_cmds-329/tee/tee.1' },
  },
  plays: { linux: '-a', macos: '-a' },
} satisfies UnixManual;
