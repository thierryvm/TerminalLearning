import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'cat',
  title: ['affiche le contenu de fichiers', 'prints the content of files'],
  brief: [
    '`cat` écrit à l\'écran tout ce que contient un fichier de texte. Avec plusieurs noms, elle les met bout à bout. `-n` numérote les lignes. Pour un très long fichier, `head` et `tail` n\'en montrent qu\'un bout.',
    '`cat` writes on screen everything a text file contains. With several names, it puts them end to end. `-n` numbers the lines. For a very long file, `head` and `tail` only show a part of it.',
  ],
  examples: [
    ['cat recette.txt', 'affiche le fichier', 'prints the file'],
    ['cat -n recette.txt', 'le même, avec le numéro de chaque ligne', 'the same, with the number of each line'],
    ['cat lundi.txt mardi.txt > semaine.txt', 'réunit deux fichiers dans un troisième', 'joins two files into a third one'],
  ],
  usage: { linux: ['cat [OPTION]... [FILE]...'], macos: ['cat [-belnstuv] [file ...]'] },
  options: [
    ['-A, --show-all', '', 'Montre tout ce qui est invisible : vaut `-vET`.', 'Shows everything invisible: same as `-vET`.'],
    ['-b, --number-nonblank', '-b', 'Numérote les lignes qui ne sont pas vides ; passe avant `-n`.', 'Numbers the lines that are not empty; wins over `-n`.'],
    ['-e', '-e', 'Montre les caractères invisibles et un `$` à chaque fin de ligne.', 'Shows invisible characters and a `$` at each end of line.'],
    ['-E, --show-ends', '', 'Met un `$` à chaque fin de ligne.', 'Puts a `$` at each end of line.'],
    ['', '-l', 'Réserve la sortie : attend qu\'un autre `cat -l` ait fini d\'y écrire.', 'Reserves the output: waits until another `cat -l` has finished writing to it.'],
    ['-n, --number', '-n', 'Numérote toutes les lignes.', 'Numbers every line.'],
    ['-s, --squeeze-blank', '-s', 'Ne garde qu\'une ligne vide quand plusieurs se suivent.', 'Keeps a single empty line when several follow each other.'],
    ['-t', '-t', 'Montre les caractères invisibles et les tabulations, écrites `^I`.', 'Shows invisible characters and tabs, written `^I`.'],
    ['-T, --show-tabs', '', 'Écrit les tabulations `^I`.', 'Writes tabs as `^I`.'],
    ['-u', '-u', 'Linux : sans effet. macOS : écrit au fur et à mesure, sans attendre.', 'Linux: no effect. macOS: writes as it goes, without waiting.'],
    ['-v, --show-nonprinting', '-v', 'Écrit les caractères invisibles avec `^` et `M-`, sauf la tabulation et la fin de ligne.', 'Writes invisible characters with `^` and `M-`, except the tab and the end of line.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  notes: [{
    title: ['SANS FICHIER', 'WITHOUT A FILE'],
    text: [['Sans nom, ou à la place d\'un nom `-`, `cat` lit ce qui vient du clavier ou d\'un pipe. Sur une vraie machine, un `cat` tapé seul semble bloqué : il attend votre texte. Ctrl+D dit que c\'est fini, Ctrl+C l\'arrête.', 'Without a name, or where the name is `-`, `cat` reads what comes from the keyboard or from a pipe. On a real machine, `cat` typed on its own seems stuck: it is waiting for your text. Ctrl+D says you are done, Ctrl+C stops it.']],
  }],
  status: [['0', 'tout a été lu', 'everything was read'], ['1', 'un fichier manque ou ne peut pas être lu', 'a file is missing or cannot be read']],
  see: ['head', 'tail', 'grep', 'echo'],
  source: {
    linux: { version: 'GNU coreutils 9.4', url: 'https://www.gnu.org/software/coreutils/cat' },
    macos: { version: 'macOS 12', url: 'https://keith.github.io/xcode-man-pages/cat.1.html' },
  },
  plays: { linux: '-A -b -e -E -n -s -t -T -v', macos: '-b -e -n -s -t -v' },
} satisfies UnixManual;
