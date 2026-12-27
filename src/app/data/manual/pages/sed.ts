import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'sed',
  title: ['modifie un texte ligne par ligne', 'changes a text line by line'],
  brief: [
    '`sed` lit chaque ligne, lui applique vos ordres et affiche le résultat. L\'ordre le plus courant remplace : `s/ancien/nouveau/`, avec `g` à la fin pour toutes les fois où le mot revient dans la ligne. Le fichier ne change pas, sauf avec `-i`. Les ordres se mettent entre guillemets simples.',
    '`sed` reads each line, applies your orders to it and shows the result. The most common order replaces: `s/old/new/`, with `g` at the end for every time the word comes back in the line. The file does not change, except with `-i`. The orders go in single quotes.',
  ],
  examples: [
    ['sed \'s/2025/2026/\' contrat.txt', 'remplace le premier 2025 de chaque ligne', 'replaces the first 2025 of each line'],
    ['sed \'s/2025/2026/g\' contrat.txt', 'les remplace tous', 'replaces them all'],
    ['sed -n \'5,10p\' histoire.txt', 'montre les lignes 5 à 10', 'shows lines 5 to 10'],
    ['sed \'/^#/d\' reglages.conf', 'sans les lignes qui commencent par #', 'without the lines that start with #'],
    ['sed -i.bak \'s/rouge/bleu/g\' style.css', 'change le fichier et garde l\'ancien en .bak', 'changes the file and keeps the old one as .bak'],
  ],
  usage: { linux: ['sed [OPTION]... {script-only-if-no-other-script} [input-file]...'], macos: ['sed script [-EHalnru] [-i extension] [file ...]', 'sed [-EHalnu] [-i extension] [-e script] ... [-f script_file] ... [file ...]'] },
  options: [
    ['-n, --quiet, --silent', '-n', 'N\'écrit rien, sauf ce que `p` demande.', 'Writes nothing, except what `p` asks for.'],
    ['-e script, --expression=script', '-e script', 'Ajoute un ordre. Se répète pour en donner plusieurs.', 'Adds an order. Repeat it to give several.'],
    ['-f script-file, --file=script-file', '-f script_file', 'Lit les ordres dans ce fichier.', 'Reads the orders in this file.'],
    ['-i[SUFFIX], --in-place[=SUFFIX]', '-i extension', 'Modifie le fichier lui-même. Avec un suffixe comme `.bak`, garde une copie de l\'ancien. Sur macOS, le suffixe est obligatoire : `-i \'\'` pour ne rien garder.', 'Changes the file itself. With a suffix such as `.bak`, keeps a copy of the old one. On macOS the suffix is required: `-i \'\'` to keep nothing.'],
    ['', '-I extension', 'Comme `-i`, en comptant les lignes d\'un fichier à l\'autre sans repartir de 1.', 'Like `-i`, counting the lines from one file to the next without starting again at 1.'],
    ['-E, -r, --regexp-extended', '-E, -r', 'Expressions régulières étendues : `+`, `?`, `|`, `( )` s\'écrivent sans barre oblique inverse.', 'Extended regular expressions: `+`, `?`, `|`, `( )` are written without a backslash.'],
    ['-s, --separate', '', 'Compte les lignes de chaque fichier à part, au lieu de les lire comme un seul.', 'Counts the lines of each file separately, instead of reading them as one.'],
    ['-u, --unbuffered', '-u', 'Écrit chaque ligne aussitôt : utile derrière `tail -f`.', 'Writes each line at once: useful after `tail -f`.'],
    ['-z, --null-data', '', 'Sépare les lignes par un caractère nul.', 'Separates the lines with a null character.'],
    ['-l N, --line-length=N', '', 'Longueur des lignes écrites par l\'ordre `l`.', 'Length of the lines written by the order `l`.'],
    ['', '-l', 'Écrit chaque ligne dès qu\'elle est complète.', 'Writes each line as soon as it is complete.'],
    ['', '-a', 'N\'ouvre les fichiers de l\'ordre `w` qu\'au moment d\'y écrire.', 'Only opens the files of the order `w` when it writes to them.'],
    ['', '-H', 'Active d\'autres écritures des expressions régulières, comme `\\d`.', 'Turns on more ways to write regular expressions, such as `\\d`.'],
    ['--debug', '', 'Explique le script et ce que fait chaque ordre.', 'Explains the script and what each order does.'],
    ['--follow-symlinks', '', 'Avec `-i`, change le fichier visé par un lien, sans remplacer le lien.', 'With `-i`, changes the file a link points to, without replacing the link.'],
    ['--posix', '', 'Refuse tout ce qui est propre à GNU.', 'Refuses everything specific to GNU.'],
    ['--sandbox', '', 'Refuse les ordres qui lancent un programme ou écrivent ailleurs : `e`, `r`, `w`.', 'Refuses the orders that run a program or write elsewhere: `e`, `r`, `w`.'],
    ['--help', '', 'Affiche la liste des options.', 'Prints the list of options.'],
    ['--version', '', 'Affiche la version du programme.', 'Prints the version of the program.'],
  ],
  notes: [
    {
      title: ['SUR QUELLES LIGNES', 'ON WHICH LINES'],
      text: [
        ['Devant l\'ordre : `3` la ligne 3, `2,5` de 2 à 5, `$` la dernière, `/mot/` celles qui contiennent mot, `/debut/,/fin/` de l\'une à l\'autre. `!` prend toutes les autres : `/mot/!d`.', 'In front of the order: `3` line 3, `2,5` from 2 to 5, `$` the last one, `/word/` those that contain word, `/start/,/end/` from one to the other. `!` takes all the others: `/word/!d`.'],
      ],
    },
    {
      title: ['LES ORDRES QUI MARCHENT ICI', 'THE ORDERS THAT WORK HERE'],
      text: [
        ['`s/a/b/` remplace a par b. À la fin : `g` partout dans la ligne, `2` seulement la deuxième fois, `I` sans distinguer les majuscules, `p` écrit la ligne changée. `&` reprend ce qui a été trouvé, `\\1` son premier groupe.', '`s/a/b/` replaces a with b. At the end: `g` everywhere in the line, `2` only the second time, `I` ignores capitals, `p` writes the changed line. `&` takes back what was found, `\\1` its first group.'],
        ['`d` supprime la ligne. `p` l\'écrit. `q` s\'arrête. `=` écrit son numéro. `y/abc/xyz/` change des caractères un à un.', '`d` deletes the line. `p` writes it. `q` stops. `=` writes its number. `y/abc/xyz/` changes characters one by one.'],
        ['`a texte` ajoute une ligne après, `i texte` avant, `c texte` la remplace. Sur macOS, écrivez `a\\` puis le texte à la ligne suivante.', '`a text` adds a line after, `i text` before, `c text` replaces it. On macOS, write `a\\` then the text on the next line.'],
        ['Un autre séparateur évite les barres quand le texte en contient : `s|/home|/srv|`. Plusieurs ordres se séparent par `;`.', 'Another separator avoids slashes when the text has some: `s|/home|/srv|`. Several orders are separated with `;`.'],
      ],
    },
    {
      title: ['LES AUTRES ORDRES', 'THE OTHER ORDERS'],
      text: [
        ['`n` et `N` lisent la ligne suivante, `N` en la collant à la première. `P` et `D` écrivent et suppriment la première des deux.', '`n` and `N` read the next line, `N` by joining it to the first. `P` and `D` write and delete the first of the two.'],
        ['`h`, `H`, `g`, `G`, `x` mettent une ligne de côté et la reprennent.', '`h`, `H`, `g`, `G`, `x` put a line aside and take it back.'],
        ['`:nom` pose un repère, `b nom` y saute, `t nom` y saute si un remplacement a réussi. `r fichier` insère un fichier, `w fichier` écrit dedans. `l` montre les caractères invisibles.', '`:name` sets a mark, `b name` jumps to it, `t name` jumps to it if a replacement worked. `r file` inserts a file, `w file` writes to one. `l` shows the invisible characters.'],
      ],
    },
    {
      title: ['ATTENTION', 'WATCH OUT'],
      text: [
        ['Essayez toujours sans `-i` d\'abord. `sed \'...\' f.txt > f.txt` vide le fichier : utilisez `-i`.', 'Always try without `-i` first. `sed \'...\' f.txt > f.txt` empties the file: use `-i`.'],
        ['Un point veut dire n\'importe quel caractère. Pour un vrai point : `\\.`.', 'A dot means any character. For a real dot: `\\.`.'],
      ],
    },
  ],
  status: [['0', 'tout s\'est bien passé', 'everything went well'], ['1', 'un ordre est mal écrit (sur macOS, toute erreur)', 'an order is badly written (on macOS, any error)'], ['2', 'un fichier n\'a pas pu être lu', 'a file could not be read']],
  see: ['awk', 'grep', 'tr', 'cut'],
  source: {
    linux: { version: 'GNU sed 4.9', url: 'https://www.gnu.org/software/sed/manual/sed.html' },
    macos: { version: 'text_cmds-199', url: 'https://github.com/apple-oss-distributions/text_cmds/blob/text_cmds-199/sed/sed.1' },
  },
  plays: { linux: '-n -e -i -E -r -s -u', macos: '-n -e -i -E -r -u' },
} satisfies UnixManual;
