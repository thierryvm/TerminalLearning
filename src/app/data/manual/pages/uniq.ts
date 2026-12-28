import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'uniq',
  title: ['réunit les lignes répétées qui se suivent', 'joins repeated lines that follow each other'],
  brief: [
    '`uniq` compare chaque ligne à celle d\'avant et n\'affiche pas deux fois la même. Deux lignes égales mais éloignées ne sont pas vues : il faut d\'abord trier. `-c` compte les répétitions, `-d` ne montre que les lignes répétées, `-u` que les autres.',
    '`uniq` compares each line with the one before and does not show the same one twice. Two equal lines that are far apart are not noticed: sort first. `-c` counts the repeats, `-d` only shows repeated lines, `-u` only the others.',
  ],
  examples: [
    ['sort prenoms.txt | uniq', 'chaque prénom une seule fois', 'each first name only once'],
    ['sort prenoms.txt | uniq -c', 'avec le nombre de fois devant', 'with the number of times in front'],
    ['sort prenoms.txt | uniq -d', 'seulement ceux qui reviennent', 'only those that come back'],
  ],
  usage: { linux: ['uniq [OPTION]... [INPUT [OUTPUT]]'], macos: ['uniq [-cdiu] [-D[septype]] [-f fields] [-s chars] [input [output]]'] },
  options: [
    ['-c, --count', '-c, --count', 'Met devant chaque ligne le nombre de fois qu\'elle se répète à la suite.', 'Puts in front of each line how many times it repeats in a row.'],
    ['-d, --repeated', '-d, --repeated', 'N\'écrit que les lignes répétées, une fois chacune.', 'Only writes repeated lines, once each.'],
    ['-D', '-D', 'Écrit toutes les lignes répétées, chaque copie comprise.', 'Writes every repeated line, each copy included.'],
    ['--all-repeated[=METHOD]', '--all-repeated[=septype]', 'Comme `-D`, en séparant les groupes par une ligne vide : `none` (non), `prepend` (avant) ou `separate` (entre).', 'Like `-D`, with an empty line to separate the groups: `none` (no), `prepend` (before) or `separate` (between).'],
    ['--group[=METHOD]', '', 'Écrit toutes les lignes, les groupes séparés par une ligne vide : `separate`, `prepend`, `append` ou `both`.', 'Writes every line, the groups separated by an empty line: `separate`, `prepend`, `append` or `both`.'],
    ['-u, --unique', '-u, --unique', 'N\'écrit que les lignes qui ne se répètent pas.', 'Only writes the lines that are not repeated.'],
    ['-i, --ignore-case', '-i, --ignore-case', 'Ne distingue pas majuscules et minuscules.', 'Does not tell capitals from small letters.'],
    ['-f, --skip-fields=N', '-f fields, --skip-fields fields', 'Ne compare pas les N premières colonnes.', 'Does not compare the first N columns.'],
    ['-s, --skip-chars=N', '-s chars, --skip-chars chars', 'Ne compare pas les N premiers caractères.', 'Does not compare the first N characters.'],
    ['-w, --check-chars=N', '', 'Ne compare que les N premiers caractères.', 'Only compares the first N characters.'],
    ['-z, --zero-terminated', '', 'Sépare les lignes par un caractère nul au lieu d\'un retour à la ligne, comme `find -print0`.', 'Separates the lines with a null character instead of a line end, as `find -print0` does.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  notes: [
    {
      title: ['ATTENTION', 'WATCH OUT'],
      text: [
        ['Un deuxième nom de fichier est celui où `uniq` écrit : `uniq a.txt b.txt` remplace le contenu de b.txt.', 'A second file name is where `uniq` writes: `uniq a.txt b.txt` replaces the content of b.txt.'],
      ],
    },
  ],
  status: [['0', 'tout s\'est bien passé', 'everything went well'], ['1', 'un fichier n\'a pas pu être lu, ou une option est fausse (sur macOS, tout nombre plus grand que 0)', 'a file could not be read, or an option is wrong (on macOS, any number above 0)']],
  see: ['sort', 'cut', 'wc'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/uniq' },
    macos: { version: 'text_cmds-199', url: 'https://github.com/apple-oss-distributions/text_cmds/blob/text_cmds-199/uniq/uniq.1' },
  },
  plays: { linux: '-c -d -D --all-repeated --group -u -i -f -s -w', macos: '-c -d -D --all-repeated -u -i -f -s' },
} satisfies UnixManual;
