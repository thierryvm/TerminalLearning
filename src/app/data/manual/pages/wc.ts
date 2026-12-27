import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'wc',
  title: ['compte les lignes, les mots et les octets', 'counts lines, words and bytes'],
  brief: [
    '`wc` (word count) affiche trois nombres, toujours dans cet ordre : lignes, mots, octets, puis le nom du fichier. Le plus utile est `-l`, les lignes seules : au bout d\'un pipe, elle compte les résultats d\'une autre commande.',
    '`wc` (word count) shows three numbers, always in this order: lines, words, bytes, then the name of the file. The most useful is `-l`, the lines alone: at the end of a pipe, it counts the results of another command.',
  ],
  examples: [
    ['wc lettre.txt', 'les trois nombres', 'the three numbers'],
    ['wc -w lettre.txt', 'seulement les mots', 'only the words'],
    ['grep erreur journal.txt | wc -l', 'combien de lignes contiennent erreur', 'how many lines contain erreur'],
  ],
  usage: { linux: ['wc [OPTION]... [FILE]...', 'wc [OPTION]... --files0-from=F'], macos: ['wc [-Lclmw] [file ...]'] },
  options: [
    ['-c, --bytes', '-c', 'Compte les octets : la taille du fichier.', 'Counts the bytes: the size of the file.'],
    ['-m, --chars', '-m', 'Compte les caractères. Un é compte pour un caractère, mais pour deux octets.', 'Counts the characters. An accented e counts as one character, but as two bytes.'],
    ['-l, --lines', '-l', 'Compte les lignes, en fait les retours à la ligne : une dernière ligne sans retour n\'est pas comptée.', 'Counts the lines, in fact the line ends: a last line without one is not counted.'],
    ['-w, --words', '-w', 'Compte les mots.', 'Counts the words.'],
    ['-L, --max-line-length', '-L', 'Donne la longueur de la ligne la plus longue.', 'Gives the length of the longest line.'],
    ['--files0-from=F', '', 'Lit dans ce fichier les noms des fichiers à compter, séparés par des caractères nuls.', 'Reads in this file the names of the files to count, separated by null characters.'],
    ['--total=WHEN', '', 'Quand écrire la ligne du total : `auto`, `always`, `only` ou `never`.', 'When to write the line of the total: `auto`, `always`, `only` or `never`.'],
    ['', '--libxo', 'Écrit le résultat pour un programme, en JSON ou en XML.', 'Writes the result for a program, in JSON or XML.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  status: [['0', 'tout s\'est bien passé', 'everything went well'], ['1', 'un fichier n\'a pas pu être lu, ou une option est fausse (sur macOS, tout nombre plus grand que 0)', 'a file could not be read, or an option is wrong (on macOS, any number above 0)']],
  see: ['grep', 'sort', 'head'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/wc' },
    macos: { version: 'text_cmds-199', url: 'https://github.com/apple-oss-distributions/text_cmds/blob/text_cmds-199/wc/wc.1' },
  },
  plays: { linux: '-c -m -l -w -L', macos: '-c -m -l -w -L' },
} satisfies UnixManual;
