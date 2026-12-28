import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'awk',
  title: ['choisit et calcule avec les colonnes d\'un texte', 'picks and computes with the columns of a text'],
  brief: [
    '`awk` découpe chaque ligne en colonnes : `$1` la première, `$2` la deuxième, `$0` la ligne entière. Un programme s\'écrit entre guillemets simples : `condition { action }`. Sans condition, l\'action vaut pour toutes les lignes ; sans action, la ligne est affichée.',
    '`awk` cuts each line into columns: `$1` the first, `$2` the second, `$0` the whole line. A program is written in single quotes: `condition { action }`. Without a condition, the action is for every line; without an action, the line is shown.',
  ],
  examples: [
    ['awk \'{ print $1 }\' journal.txt', 'la première colonne', 'the first column'],
    ['awk -F\',\' \'{ print $2, $1 }\' noms.csv', 'les colonnes 2 et 1, séparées par une virgule dans le fichier', 'columns 2 and 1, separated by a comma in the file'],
    ['awk \'$3 > 50\' notes.txt', 'les lignes dont la troisième colonne dépasse 50', 'the lines whose third column is above 50'],
    ['awk \'NR > 1 { print $1 }\' notes.txt', 'la première colonne, sans la ligne des titres', 'the first column, without the line of titles'],
    ['awk \'{ s += $2 } END { print s }\' heures.txt', 'la somme de la deuxième colonne', 'the sum of the second column'],
    ['awk \'/erreur/ { n++ } END { print n }\' journal.txt', 'combien de lignes contiennent erreur', 'how many lines contain erreur'],
  ],
  usage: { linux: ['awk [-F value] [-v var=value] [--] \'program text\' [file ...]', 'awk [-F value] [-v var=value] -f program-file [--] [file ...]'], macos: ['awk [-F fs] [-v var=value] [\'prog\' | -f progfile] [file ...]'] },
  options: [
    ['-F value', '-F fs', 'Le caractère qui sépare les colonnes. Sans elle : les espaces et les tabulations, plusieurs comptant pour un.', 'The character that separates the columns. Without it: spaces and tabs, several counting as one.'],
    ['-v var=value', '-v var=value', 'Donne une valeur à une variable avant de commencer.', 'Gives a value to a variable before starting.'],
    ['-f program-file', '-f progfile', 'Lit le programme dans un fichier.', 'Reads the program in a file.'],
    ['', '-safe', 'Interdit au programme de lancer des commandes et d\'écrire dans des fichiers.', 'Stops the program from running commands and writing to files.'],
    ['', '-d', 'Explique ce que fait awk, pour chercher une panne.', 'Explains what awk does, to look for a fault.'],
    ['-W version', '--version, -version', 'Affiche la version.', 'Prints the version.'],
    ['-W help, -W usage', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['-W interactive', '', 'Lit et écrit ligne par ligne, sans attendre.', 'Reads and writes line by line, without waiting.'],
    ['-W exec file', '', 'Comme `-f`, en dernière option : pour les scripts.', 'Like `-f`, as the last option: for scripts.'],
    ['-W posix', '', 'Suit strictement la norme POSIX.', 'Strictly follows the POSIX standard.'],
    ['-W compat', '', 'Suit les anciennes versions.', 'Follows the old versions.'],
    ['-W random=number', '', 'Point de départ des nombres au hasard.', 'Starting point of the random numbers.'],
    ['-W sprintf=number', '', 'Taille de la mémoire de `sprintf`.', 'Size of the memory of `sprintf`.'],
    ['-W dump', '', 'Montre le programme traduit, puis s\'arrête.', 'Shows the translated program, then stops.'],
  ],
  notes: [
    {
      title: ['CE QU\'AWK SAIT DÉJÀ', 'WHAT AWK ALREADY KNOWS'],
      text: [
        ['`NR` : numéro de la ligne. `NF` : nombre de colonnes, donc `$NF` est la dernière. `FNR` : numéro dans le fichier en cours. `FILENAME` : son nom.', '`NR`: number of the line. `NF`: number of columns, so `$NF` is the last one. `FNR`: number in the current file. `FILENAME`: its name.'],
        ['`FS` : séparateur lu. `OFS` : séparateur écrit entre les valeurs de `print a, b`. `ORS` : ce qui finit chaque ligne écrite.', '`FS`: separator read. `OFS`: separator written between the values of `print a, b`. `ORS`: what ends each line written.'],
      ],
    },
    {
      title: ['CONDITIONS', 'CONDITIONS'],
      text: [
        ['`==` égal, `!=` différent, `<`, `>`, `<=`, `>=`. `~` contient, `!~` ne contient pas : `$2 ~ /^A/`. `&&` et, `||` ou, `!` non.', '`==` equal, `!=` different, `<`, `>`, `<=`, `>=`. `~` contains, `!~` does not contain: `$2 ~ /^A/`. `&&` and, `||` or, `!` not.'],
        ['`NR > 1` saute la ligne de titres. `BEGIN { }` s\'exécute avant la première ligne, `END { }` après la dernière.', '`NR > 1` skips the line of titles. `BEGIN { }` runs before the first line, `END { }` after the last one.'],
      ],
    },
    {
      title: ['ACTIONS', 'ACTIONS'],
      text: [
        ['`print a, b` écrit avec un espace, `print a b` colle. `printf "%-10s %5.2f\\n", $1, $2` aligne et arrondit.', '`print a, b` writes with a space, `print a b` sticks them together. `printf "%-10s %5.2f\\n", $1, $2` aligns and rounds.'],
        ['`if`, `else`, `while`, `for`, `next` (ligne suivante), `exit`. Un tableau compte par nom : `t[$1]++`, puis `for (k in t) print k, t[k]`.', '`if`, `else`, `while`, `for`, `next` (next line), `exit`. An array counts by name: `t[$1]++`, then `for (k in t) print k, t[k]`.'],
        ['`length(t)`, `substr(t, debut, longueur)`, `index(t, mot)`, `toupper(t)`, `tolower(t)`, `split(t, tableau, sep)`, `sub(/a/, "b")`, `gsub(/a/, "b")`, `int(n)`, `sqrt(n)`, `sprintf(...)`.', '`length(t)`, `substr(t, start, length)`, `index(t, word)`, `toupper(t)`, `tolower(t)`, `split(t, array, sep)`, `sub(/a/, "b")`, `gsub(/a/, "b")`, `int(n)`, `sqrt(n)`, `sprintf(...)`.'],
        ['Sur une vraie machine, il y a aussi `getline`, `match`, `rand`, `srand`, `system`, `close`, `fflush` et vos propres fonctions, avec `function`.', 'On a real machine there are also `getline`, `match`, `rand`, `srand`, `system`, `close`, `fflush` and your own functions, with `function`.'],
      ],
    },
    {
      title: ['PIÈGES', 'TRAPS'],
      text: [
        ['`=` range une valeur, `==` compare. Un texte se met entre guillemets doubles : `$2 == "Lyon"`.', '`=` stores a value, `==` compares. A text goes in double quotes: `$2 == "Lyon"`.'],
      ],
    },
  ],
  status: [['0', 'tout s\'est bien passé', 'everything went well'], ['2', 'le programme est mal écrit ou un fichier manque', 'the program is badly written or a file is missing'], ['N', 'le nombre donné à `exit`', 'the number given to `exit`']],
  see: ['cut', 'sed', 'grep', 'sort'],
  source: {
    linux: { version: 'mawk 1.3.4', url: 'https://invisible-island.net/mawk/manpage/mawk.html' },
    macos: { version: 'awk-40', url: 'https://github.com/apple-oss-distributions/awk/blob/awk-40/src/awk.1' },
  },
  plays: { linux: '-F -v', macos: '-F -v' },
} satisfies UnixManual;
