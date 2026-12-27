import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'echo',
  title: ['écrit une ligne de texte', 'writes a line of text'],
  brief: [
    '`echo` répète ce que vous lui donnez. Seule, elle sert surtout à voir une variable ; suivie de `>`, elle écrit le texte dans un fichier (et remplace ce qu\'il contenait) ; suivie de `>>`, elle l\'ajoute à la fin.',
    '`echo` repeats what you give it. On its own, it mostly serves to look at a variable; followed by `>`, it writes the text into a file (and replaces what it held); followed by `>>`, it adds it at the end.',
  ],
  examples: [
    ['echo "Bonjour Léa"', 'affiche le texte', 'prints the text'],
    ['echo $HOME', 'affiche ce que contient la variable HOME', 'prints what the variable HOME holds'],
    ['echo "acheter du pain" >> courses.txt', 'ajoute une ligne à la fin du fichier', 'adds a line at the end of the file'],
  ],
  usage: { linux: ['echo [-neE] [arg ...]'], macos: ['echo [-neE] [arg ...]'] },
  options: [
    ['-n', '-n', 'Ne passe pas à la ligne à la fin.', 'Does not go to the next line at the end.'],
    ['-e', '-e', 'Comprend les codes écrits avec `\\` (voir plus bas).', 'Understands the codes written with `\\` (see below).'],
    ['-E', '-E', 'Ne les comprend pas : le texte sort tel quel.', 'Does not understand them: the text comes out as it is.'],
  ],
  notes: [
    {
      title: ['LES CODES', 'THE CODES'],
      text: [
        ['`\\n` nouvelle ligne, `\\t` tabulation, `\\\\` la barre oblique inverse, `\\a` un bip, `\\b` recule d\'un caractère, `\\c` arrête là, `\\e` le caractère Échap, `\\f` saut de page, `\\r` début de ligne, `\\v` tabulation verticale.', '`\\n` new line, `\\t` tab, `\\\\` the backslash, `\\a` a beep, `\\b` goes back one character, `\\c` stops there, `\\e` the Escape character, `\\f` form feed, `\\r` start of the line, `\\v` vertical tab.'],
        ['`\\0nnn` le caractère de ce code octal, `\\xHH` de ce code hexadécimal, `\\uHHHH` et `\\UHHHHHHHH` le caractère Unicode de ce numéro.', '`\\0nnn` the character of this octal code, `\\xHH` of this hexadecimal code, `\\uHHHH` and `\\UHHHHHHHH` the Unicode character of this number.'],
      ],
    },
    {
      on: 'macos',
      title: ['DANS ZSH', 'IN ZSH'],
      text: [['Le shell de macOS, zsh, contient sa propre `echo` : elle comprend les codes même sans `-e`. Le programme `/bin/echo`, lui, ne connaît que `-n`.', 'The shell of macOS, zsh, contains its own `echo`: it understands the codes even without `-e`. The program `/bin/echo` only knows `-n`.']],
    },
    {
      title: ['LES GUILLEMETS', 'QUOTES'],
      text: [['Entre guillemets doubles, `$NOM` est remplacé par sa valeur. Entre guillemets simples, tout sort tel quel.', 'In double quotes, `$NAME` is replaced by its value. In single quotes, everything comes out as it is.']],
    },
  ],
  status: [['0', 'le texte est écrit', 'the text is written'], ['1', 'l\'écriture a échoué', 'writing failed']],
  see: ['cat', 'pwd'],
  source: {
    linux: { version: 'bash 5.2', url: 'https://www.gnu.org/software/bash/manual/bash.html#index-echo' },
    macos: { version: 'zsh 5.9', url: 'https://zsh.sourceforge.io/Doc/Release/Shell-Builtin-Commands.html' },
  },
  plays: { linux: '-n -e -E', macos: '-n -e -E' },
} satisfies UnixManual;
