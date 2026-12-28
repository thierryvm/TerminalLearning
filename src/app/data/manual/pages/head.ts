import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'head',
  title: ['montre le début d\'un fichier', 'shows the start of a file'],
  brief: [
    '`head` affiche les 10 premières lignes d\'un fichier, sans l\'ouvrir en entier : pratique pour voir à quoi il ressemble. `-n` choisit combien de lignes. Avec plusieurs fichiers, un titre `==> nom <==` les sépare.',
    '`head` shows the first 10 lines of a file, without opening all of it: handy to see what it looks like. `-n` chooses how many lines. With several files, a title `==> name <==` separates them.',
  ],
  examples: [
    ['head journal.txt', 'les 10 premières lignes', 'the first 10 lines'],
    ['head -n 20 journal.txt', 'les 20 premières', 'the first 20'],
    ['ls -t | head -n 5', 'les 5 fichiers les plus récents', 'the 5 newest files'],
  ],
  usage: { linux: ['head [OPTION]... [FILE]...'], macos: ['head [-n lines | -c bytes] [file ...]'] },
  options: [
    ['-n, --lines=[-]NUM', '-n lines, --lines=lines', 'Écrit ce nombre de lignes. L\'ancienne forme `-20` marche aussi.', 'Writes this number of lines. The old form `-20` works too.'],
    ['-c, --bytes=[-]NUM', '-c bytes, --bytes=bytes', 'Écrit ce nombre d\'octets.', 'Writes this number of bytes.'],
    ['-q, --quiet, --silent', '', 'N\'écrit jamais les titres.', 'Never writes the titles.'],
    ['-v, --verbose', '', 'Écrit toujours les titres.', 'Always writes the titles.'],
    ['-z, --zero-terminated', '', 'Sépare les lignes par un caractère nul au lieu d\'un retour à la ligne, comme `find -print0`.', 'Separates the lines with a null character instead of a line end, as `find -print0` does.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  notes: [
    { on: 'linux',
      title: ['TOUT SAUF LA FIN', 'ALL BUT THE END'],
      text: [
        ['Un signe moins compte depuis la fin : `head -n -3` écrit tout, sauf les 3 dernières lignes. Sur macOS, cela n\'existe pas.', 'A minus sign counts from the end: `head -n -3` writes everything, except the last 3 lines. macOS does not have it.'],
      ],
    },
    { on: 'linux',
      title: ['ÉCRIRE UN NOMBRE', 'WRITING A NUMBER'],
      text: [
        ['Une lettre multiplie : `b` par 512, `K` par 1024, `M` par 1024 × 1024. `kB` et `MB` comptent par 1000.', 'A letter multiplies: `b` by 512, `K` by 1024, `M` by 1024 × 1024. `kB` and `MB` count by 1000.'],
      ],
    },
  ],
  status: [['0', 'tout s\'est bien passé', 'everything went well'], ['1', 'un fichier n\'a pas pu être lu, ou une option est fausse (sur macOS, tout nombre plus grand que 0)', 'a file could not be read, or an option is wrong (on macOS, any number above 0)']],
  see: ['tail', 'cat', 'less'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/head' },
    macos: { version: 'text_cmds-199', url: 'https://github.com/apple-oss-distributions/text_cmds/blob/text_cmds-199/head/head.1' },
  },
  plays: { linux: '-n -c -q -v', macos: '-n -c' },
} satisfies UnixManual;
