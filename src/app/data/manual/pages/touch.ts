import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'touch',
  title: ['crée un fichier vide, ou change ses dates', 'creates an empty file, or changes its dates'],
  brief: [
    'Si le fichier n\'existe pas, `touch` le crée, vide. S\'il existe, elle ne touche pas à son contenu : elle met seulement sa date à maintenant. Plusieurs noms, séparés par des espaces, font plusieurs fichiers.',
    'If the file does not exist, `touch` creates it, empty. If it does, its content is left alone: only its date is set to now. Several names, separated by spaces, make several files.',
  ],
  examples: [
    ['touch courses.txt', 'crée le fichier courses.txt', 'creates the file courses.txt'],
    ['touch lundi.txt mardi.txt', 'en crée deux', 'creates two of them'],
    ['touch -t 202612241800 carte.txt', 'met la date au 24 décembre 2026, 18 h 00', 'sets the date to 24 December 2026, 18:00'],
  ],
  usage: { linux: ['touch [OPTION]... FILE...'], macos: ['touch [-A [-][[hh]mm]SS] [-achm] [-r file] [-t [[CC]YY]MMDDhhmm[.SS]]', '      [-d YYYY-MM-DDThh:mm:SS[.frac][tz]] file ...'] },
  options: [
    ['-a', '-a', 'Ne change que la date de dernière lecture.', 'Only changes the date of the last reading.'],
    ['', '-A [-][[hh]mm]SS', 'Avance ou recule les dates de cette durée ; ne crée pas de fichier.', 'Moves the dates forward or back by this time; does not create a file.'],
    ['-c, --no-create', '-c', 'Ne crée pas le fichier s\'il manque.', 'Does not create the file if it is missing.'],
    ['-d, --date=STRING', '', 'Prend cette date, écrite en toutes lettres : `"yesterday"`, `"2026-12-24 18:00"`.', 'Takes this date, written out: `"yesterday"`, `"2026-12-24 18:00"`.'],
    ['', '-d YYYY-MM-DDThh:mm:SS[.frac][tz]', 'Prend cette date : `2026-12-24T18:00:00`.', 'Takes this date: `2026-12-24T18:00:00`.'],
    ['-f', '', 'Sans effet, gardée pour les vieux scripts.', 'No effect, kept for old scripts.'],
    ['-h, --no-dereference', '-h', 'Change les dates du lien symbolique, pas celles du fichier visé.', 'Changes the dates of the symbolic link, not those of the file it points to.'],
    ['-m', '-m', 'Ne change que la date du dernier changement.', 'Only changes the date of the last change.'],
    ['-r, --reference=FILE', '-r file', 'Copie les dates de ce fichier.', 'Copies the dates of this file.'],
    ['-t STAMP', '-t [[CC]YY]MMDDhhmm[.SS]', 'Prend cette date, en chiffres : année, mois, jour, heure, minutes.', 'Takes this date, in digits: year, month, day, hour, minutes.'],
    ['--time=WORD', '', '`access`, `atime` ou `use` : comme `-a` ; `modify` ou `mtime` : comme `-m`.', '`access`, `atime` or `use`: like `-a`; `modify` or `mtime`: like `-m`.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  status: [['0', 'tout s\'est bien passé', 'everything went well'], ['1', 'un fichier au moins n\'a pas pu être créé ou daté (sur macOS, tout nombre plus grand que 0)', 'at least one file could not be created or dated (on macOS, any number above 0)']],
  see: ['mkdir', 'ls', 'rm'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/touch' },
    macos: { version: 'macOS 12', url: 'https://keith.github.io/xcode-man-pages/touch.1.html' },
  },
  plays: { linux: '-c', macos: '-c' },
} satisfies UnixManual;
