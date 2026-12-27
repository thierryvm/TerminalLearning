import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'cut',
  title: ['garde une partie de chaque ligne', 'keeps a part of each line'],
  brief: [
    '`cut` découpe chaque ligne et n\'en garde qu\'un morceau. Le plus souvent, une colonne : `-d` dit quel caractère sépare les colonnes, `-f` lesquelles garder. Sans `-d`, le séparateur est la tabulation. Pour des caractères comptés un à un, `-c`.',
    '`cut` cuts each line and only keeps a piece of it. Most often, a column: `-d` says which character separates the columns, `-f` which ones to keep. Without `-d`, the separator is the tab. For characters counted one by one, `-c`.',
  ],
  examples: [
    ['cut -d \';\' -f 1 clients.csv', 'la première colonne', 'the first column'],
    ['cut -d \';\' -f 1,4 clients.csv', 'la première et la quatrième', 'the first and the fourth'],
    ['cut -c 1-10 journal.txt', 'les dix premiers caractères de chaque ligne', 'the first ten characters of each line'],
  ],
  usage: { linux: ['cut OPTION... [FILE]...'], macos: ['cut -b list [-n] [file ...]', 'cut -c list [file ...]', 'cut -f list [-s] [-w | -d delim] [file ...]'] },
  options: [
    ['-b, --bytes=LIST', '-b list', 'Garde ces octets. Une lettre accentuée en prend deux.', 'Keeps these bytes. An accented letter takes two.'],
    ['-c, --characters=LIST', '-c list', 'Garde les caractères à ces places. Sur Linux, une lettre accentuée compte pour deux.', 'Keeps the characters at these places. On Linux, an accented letter counts as two.'],
    ['-d, --delimiter=DELIM', '-d delim', 'Le caractère qui sépare les colonnes, un seul : `-d \',\'`.', 'The character that separates the columns, only one: `-d \',\'`.'],
    ['-f, --fields=LIST', '-f list', 'Garde ces colonnes. Une ligne sans séparateur est écrite en entier, sauf avec `-s`.', 'Keeps these columns. A line without a separator is written whole, except with `-s`.'],
    ['-n', '', 'Sans effet, gardée pour les vieux scripts.', 'No effect, kept for old scripts.'],
    ['', '-n', 'Avec `-b`, ne coupe pas une lettre accentuée en deux.', 'With `-b`, does not cut an accented letter in two.'],
    ['--complement', '', 'Garde tout, sauf ce qui est désigné.', 'Keeps everything, except what is named.'],
    ['-s, --only-delimited', '-s', 'N\'écrit pas les lignes sans séparateur.', 'Does not write the lines without a separator.'],
    ['--output-delimiter=STRING', '', 'Écrit ce texte entre les colonnes gardées.', 'Writes this text between the columns kept.'],
    ['', '-w', 'Sépare les colonnes aux espaces et aux tabulations ; plusieurs de suite n\'en font qu\'un.', 'Separates the columns at spaces and tabs; several in a row count as one.'],
    ['-z, --zero-terminated', '', 'Sépare les lignes par un caractère nul au lieu d\'un retour à la ligne, comme `find -print0`.', 'Separates the lines with a null character instead of a line end, as `find -print0` does.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  notes: [
    {
      title: ['ÉCRIRE UNE LISTE', 'WRITING A LIST'],
      text: [
        ['`3` : le troisième. `2-4` : du deuxième au quatrième. `3-` : du troisième à la fin. `-3` : du premier au troisième. Une virgule réunit : `1,3-5`.', '`3`: the third. `2-4`: from the second to the fourth. `3-`: from the third to the end. `-3`: from the first to the third. A comma joins: `1,3-5`.'],
        ['L\'ordre ne change jamais : `-f 3,1` écrit la première colonne, puis la troisième. Pour les échanger, prenez `awk`.', 'The order never changes: `-f 3,1` writes the first column, then the third. To swap them, use `awk`.'],
        ['Un point-virgule ou une barre se mettent entre guillemets, sinon le terminal les prend pour lui.', 'A semicolon or a bar goes in quotes, or the terminal takes it for itself.'],
      ],
    },
  ],
  status: [['0', 'tout s\'est bien passé', 'everything went well'], ['1', 'un fichier n\'a pas pu être lu, ou une option est fausse (sur macOS, tout nombre plus grand que 0)', 'a file could not be read, or an option is wrong (on macOS, any number above 0)']],
  see: ['sort', 'uniq', 'awk', 'grep'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/cut' },
    macos: { version: 'text_cmds-199', url: 'https://github.com/apple-oss-distributions/text_cmds/blob/text_cmds-199/cut/cut.1' },
  },
  plays: { linux: '-b -c -d -f -n --complement -s --output-delimiter', macos: '-b -c -d -f -n -s' },
} satisfies UnixManual;
