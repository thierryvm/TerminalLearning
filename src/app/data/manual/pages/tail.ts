import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'tail',
  title: ['montre la fin d\'un fichier', 'shows the end of a file'],
  brief: [
    '`tail` affiche les 10 dernières lignes d\'un fichier : dans un journal, ce sont les plus récentes. `-n` choisit combien. `-f` reste ouvert et montre les nouvelles lignes dès qu\'elles arrivent ; Ctrl+C arrête.',
    '`tail` shows the last 10 lines of a file: in a log, those are the newest. `-n` chooses how many. `-f` stays open and shows the new lines as soon as they come; Ctrl+C stops it.',
  ],
  examples: [
    ['tail journal.txt', 'les 10 dernières lignes', 'the last 10 lines'],
    ['tail -n 50 journal.txt', 'les 50 dernières', 'the last 50'],
    ['tail -n +2 clients.csv', 'tout, à partir de la ligne 2 : sans le titre', 'everything, from line 2 on: without the title'],
    ['tail -f journal.txt', 'suit le fichier en direct', 'follows the file live'],
  ],
  usage: { linux: ['tail [OPTION]... [FILE]...'], macos: ['tail [-F | -f | -r] [-q] [-b # | -c # | -n #] [file ...]'] },
  options: [
    ['-n, --lines=[+]NUM', '-n number, --lines=number', 'Écrit ce nombre de lignes. Avec un plus, part de cette ligne : `-n +5`.', 'Writes this number of lines. With a plus, starts at this line: `-n +5`.'],
    ['-c, --bytes=[+]NUM', '-c number, --bytes=number', 'Écrit ce nombre d\'octets, ou part de cet octet avec un plus.', 'Writes this number of bytes, or starts at this byte with a plus.'],
    ['', '-b number, --blocks=number', 'Compte en blocs de 512 octets.', 'Counts in blocks of 512 bytes.'],
    ['-f, --follow', '-f', 'Reste ouvert et écrit ce qui s\'ajoute au fichier. Sur Linux, `--follow=name` suit le nom plutôt que le fichier.', 'Stays open and writes what is added to the file. On Linux, `--follow=name` follows the name rather than the file.'],
    ['-F', '-F', 'Comme `-f`, et rouvre le fichier s\'il est remplacé : pour les journaux qui changent chaque jour.', 'Like `-f`, and opens the file again if it is replaced: for logs that change every day.'],
    ['--retry', '', 'Réessaie d\'ouvrir un fichier qui n\'est pas encore là.', 'Tries again to open a file that is not there yet.'],
    ['--pid=PID', '', 'Avec `-f`, s\'arrête quand ce processus se termine.', 'With `-f`, stops when this process ends.'],
    ['-s, --sleep-interval=N', '', 'Avec `-f`, regarde toutes les N secondes.', 'With `-f`, looks every N seconds.'],
    ['--max-unchanged-stats=N', '', 'Avec `--follow=name`, vérifie après N tours sans changement si le fichier a été remplacé.', 'With `--follow=name`, checks after N turns without change whether the file was replaced.'],
    ['', '-r', 'Écrit les lignes à l\'envers, la dernière d\'abord.', 'Writes the lines backwards, the last one first.'],
    ['-q, --quiet, --silent', '-q, --quiet, --silent', 'N\'écrit jamais les titres.', 'Never writes the titles.'],
    ['-v, --verbose', '-v, --verbose', 'Écrit toujours les titres.', 'Always writes the titles.'],
    ['-z, --zero-terminated', '', 'Sépare les lignes par un caractère nul au lieu d\'un retour à la ligne, comme `find -print0`.', 'Separates the lines with a null character instead of a line end, as `find -print0` does.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  notes: [
    { on: 'linux',
      title: ['ÉCRIRE UN NOMBRE', 'WRITING A NUMBER'],
      text: [
        ['Une lettre multiplie : `b` par 512, `K` par 1024, `M` par 1024 × 1024. `kB` et `MB` comptent par 1000.', 'A letter multiplies: `b` by 512, `K` by 1024, `M` by 1024 × 1024. `kB` and `MB` count by 1000.'],
      ],
    },
    {
      title: ['ICI', 'HERE'],
      text: [
        ['Dans ce terminal d\'entraînement, `-f` rend la main tout de suite : aucun programme n\'écrit dans vos fichiers pendant ce temps.', 'In this training terminal, `-f` gives the prompt back at once: no program is writing to your files meanwhile.'],
      ],
    },
  ],
  status: [['0', 'tout s\'est bien passé', 'everything went well'], ['1', 'un fichier n\'a pas pu être lu, ou une option est fausse (sur macOS, tout nombre plus grand que 0)', 'a file could not be read, or an option is wrong (on macOS, any number above 0)']],
  see: ['head', 'less', 'grep'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/tail' },
    macos: { version: 'text_cmds-199', url: 'https://github.com/apple-oss-distributions/text_cmds/blob/text_cmds-199/tail/tail.1' },
  },
  plays: { linux: '-n -c -f -F -q -v', macos: '-n -c -f -F -r -q -v' },
} satisfies UnixManual;
