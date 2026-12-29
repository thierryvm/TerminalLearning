/** What bash and zsh write the same way. `true`: the line works in this terminal. Checked by manualTopics.test.ts. */
import type { TopicManual } from '../types';

type Section = TopicManual['sections'][number];

export const CHAIN: Section = {
  title: ['ENCHAÎNER DES COMMANDES', 'CHAINING COMMANDS'],
  rows: [
    ['a ; b', 'Lance `a`, puis `b`, quoi qu\'il arrive.', 'Runs `a`, then `b`, whatever happens.', true],
    ['a && b', 'Lance `b` seulement si `a` a réussi.', 'Runs `b` only if `a` succeeded.', true],
    ['a || b', 'Lance `b` seulement si `a` a échoué.', 'Runs `b` only if `a` failed.', true],
    ['! a', 'Inverse le résultat : réussit si `a` échoue.', 'Reverses the result: succeeds if `a` fails.', true],
    ['a &', 'Lance `a` à l\'arrière-plan et rend la main aussitôt.', 'Runs `a` in the background and gives the prompt back at once.', true],
    ['{ a; b; }', 'Réunit plusieurs commandes : une seule redirection vaut pour toutes. L\'espace et le dernier `;` comptent.', 'Groups several commands: a single redirection is for all of them. The space and the last `;` matter.', true],
    ['( a; b )', 'La même chose dans un shell à part : un `cd` fait dedans ne change rien dehors.', 'The same in a separate shell: a `cd` done inside changes nothing outside.'],
  ],
};

export const pipes = (more: Section['rows']): Section => ({
  title: ['LES PIPES', 'PIPES'],
  text: [[
    'Un pipe donne ce qu\'une commande affiche à la suivante, qui le lit au lieu d\'un fichier. Les messages d\'erreur ne passent pas : ils restent à l\'écran.',
    'A pipe gives what one command prints to the next, which reads it instead of a file. Error messages do not go through: they stay on screen.',
  ]],
  rows: [
    ['a | b', 'Donne à `b` ce que `a` affiche.', 'Gives `b` what `a` prints.', true],
    ['a 2>&1 | b', 'Donne aussi les erreurs de `a`.', 'Also gives the errors of `a`.', true],
    ['a |& b', 'La même chose, en plus court.', 'The same, shorter.', true],
    ['a | tee fichier | b', 'Garde une copie au passage.', 'Keeps a copy along the way.', true],
    ['set -o pipefail', 'Le pipe échoue si une seule de ses commandes échoue. Sans cela, seule la dernière compte.', 'The pipe fails if any of its commands fails. Without it, only the last one counts.'],
    ...more,
  ],
});

export const redirections = (more: Section['rows']): Section => ({
  title: ['LES REDIRECTIONS', 'REDIRECTIONS'],
  text: [
    [
      'Une commande a trois canaux : 0, ce qu\'elle lit (le clavier) ; 1, ce qu\'elle affiche ; 2, ses erreurs. Une redirection branche un canal sur un fichier. Elle s\'écrit n\'importe où sur la ligne, le plus souvent à la fin.',
      'A command has three channels: 0, what it reads (the keyboard); 1, what it prints; 2, its errors. A redirection connects a channel to a file. It can be written anywhere on the line, most often at the end.',
    ],
    [
      'L\'ordre compte, de gauche à droite : `a > f 2>&1` met tout dans le fichier ; `a 2>&1 > f` laisse les erreurs à l\'écran. Et `sort f > f` vide le fichier avant de le lire : écrivez dans un autre.',
      'The order matters, from left to right: `a > f 2>&1` puts everything in the file; `a 2>&1 > f` leaves the errors on screen. And `sort f > f` empties the file before reading it: write to another one.',
    ],
  ],
  rows: [
    ['a > fichier', 'Écrit le résultat dans le fichier. L\'ancien contenu est perdu.', 'Writes the result in the file. The old content is lost.', true],
    ['a >> fichier', 'L\'ajoute à la fin du fichier.', 'Adds it at the end of the file.', true],
    ['a < fichier', 'Fait lire le fichier à la commande.', 'Makes the command read the file.', true],
    ['a 2> fichier', 'Écrit les erreurs dans le fichier ; le résultat reste à l\'écran. Collez le `2` au `>`.', 'Writes the errors in the file; the result stays on screen. Join the `2` to the `>`.', true],
    ['a 2>> fichier', 'Ajoute les erreurs à la fin du fichier.', 'Adds the errors at the end of the file.', true],
    ['a > un 2> deux', 'Sépare : le résultat dans un fichier, les erreurs dans l\'autre.', 'Separates: the result in one file, the errors in the other.', true],
    ['a > fichier 2>&1', 'Les deux dans le même fichier. `2>&1` se lit « le 2 va où va le 1 ».', 'Both in the same file. `2>&1` reads “2 goes where 1 goes”.', true],
    ['a &> fichier', 'La même chose, en plus court.', 'The same, shorter.', true],
    ['a &>> fichier', 'Les deux, à la fin du fichier.', 'Both, at the end of the file.', true],
    ['a 2> /dev/null', 'Jette les erreurs : `/dev/null` avale tout ce qu\'on y écrit.', 'Throws the errors away: `/dev/null` swallows everything written there.', true],
    ['a >&2', 'Envoie le résultat vers les erreurs : pour les messages d\'un script.', 'Sends the result to the errors: for the messages of a script.', true],
    ['> fichier', 'Crée un fichier vide, ou vide celui qui existe. Dans un vrai zsh, écrivez `: > fichier` : seul, `> fichier` attend que vous tapiez du texte (Ctrl+D pour finir).', 'Creates an empty file, or empties the existing one. In a real zsh, write `: > file`: alone, `> file` waits for you to type some text (Ctrl+D to end).', true],
    ['a >| fichier', 'Écrit même si le réglage `noclobber` protège les fichiers.', 'Writes even if the `noclobber` setting protects files.', true],
    ['a << FIN', 'Fait lire à la commande les lignes suivantes, jusqu\'à une ligne `FIN`. Avec `<<-`, les tabulations du début sont retirées.', 'Makes the command read the next lines, up to a line `FIN`. With `<<-`, the tabs at the start are removed.'],
    ['a <<< "texte"', 'Lui fait lire ce texte.', 'Makes it read this text.', true],
    ['a <> fichier', 'Ouvre le fichier pour lire et pour écrire.', 'Opens the file to read and to write.'],
    ['a 3> fichier, a 3>&1, a 3>&-', 'Ouvre un canal de plus, le branche sur un autre, ou le ferme.', 'Opens one more channel, connects it to another, or closes it.'],
    ['exec > fichier', 'Redirige tout ce qui suit dans le script.', 'Redirects everything that follows in the script.'],
    ['a <(b), a >(b)', 'Donne à `a` le résultat de `b` comme si c\'était un fichier, ou l\'inverse : `diff <(ls un) <(ls deux)`.', 'Gives `a` the result of `b` as if it were a file, or the reverse: `diff <(ls one) <(ls two)`.'],
    ...more,
  ],
});

export const QUOTES: Section = {
  title: ['LES GUILLEMETS', 'QUOTES'],
  rows: [
    ['"mon fichier"', 'Garde les espaces ; `$` et les accents graves agissent encore.', 'Keeps the spaces; `$` and backticks still work.', true],
    ['\'$HOME\'', 'Garde tout tel quel, sans rien remplacer.', 'Keeps everything as it is, replacing nothing.', true],
    ['mon\\ fichier', 'La barre oblique inverse protège le caractère suivant.', 'The backslash protects the next character.', true],
    ['$\'a\\tb\'', 'Comprend `\\n` (retour à la ligne) et `\\t` (tabulation).', 'Understands `\\n` (new line) and `\\t` (tab).', true],
    ['# note', 'Dans un script, un commentaire : le shell ignore la fin de la ligne. Au clavier, bash le fait aussi, zsh non.', 'In a script, a comment: the shell ignores the rest of the line. At the keyboard, bash does it too, zsh does not.', true],
  ],
};

export const VARIABLES: Section = {
  title: ['LES VARIABLES ET CE QUI EST REMPLACÉ', 'VARIABLES AND WHAT IS REPLACED'],
  rows: [
    ['X=valeur', 'Crée une variable. Sans espace autour du `=`.', 'Creates a variable. No space around the `=`.', true],
    ['$X, ${X}', 'Sa valeur. Les accolades la séparent du texte qui suit.', 'Its value. The braces separate it from the text that follows.', true],
    ['${X:-défaut}', 'Sa valeur, ou `défaut` si elle est vide.', 'Its value, or `défaut` if it is empty.', true],
    ['${X:=défaut}, ${X:?message}, ${X:+autre}', 'Si elle est vide : lui donne cette valeur, ou s\'arrête avec ce message. Si elle ne l\'est pas : `autre`.', 'If it is empty: gives it this value, or stops with this message. If it is not: `autre`.'],
    ['${#X}', 'Sa longueur.', 'Its length.', true],
    ['${X#début}, ${X%fin}', 'Sa valeur sans ce début, ou sans cette fin. Doublés (`##`, `%%`), retirent le plus long.', 'Its value without this start, or without this end. Doubled (`##`, `%%`), remove the longest.', true],
    ['${X/ancien/nouveau}', 'Remplace du texte ; `//` partout.', 'Replaces some text; `//` everywhere.', true],
    ['${X:0:3}', 'Un morceau : à partir de 0, trois caractères.', 'A piece: from 0, three characters.'],
    ['$(a)', 'Le résultat de la commande `a`. L\'ancienne écriture est entre accents graves.', 'The result of the command `a`. The old way of writing uses backticks.', true],
    ['$((2 + 3))', 'Un calcul, en nombres entiers.', 'A calculation, with whole numbers.', true],
    ['$?', 'Le code de retour de la dernière commande : 0 si elle a réussi.', 'The exit status of the last command: 0 if it succeeded.', true],
    ['$0, $1, $2, $#, $@, $*', 'Dans un script : son nom, ses arguments, leur nombre, tous à la fois.', 'In a script: its name, its arguments, how many, all at once.', true],
    ['$$', 'Le numéro du shell.', 'The number of the shell.', true],
    ['$!', 'Le numéro de la dernière commande mise à l\'arrière-plan.', 'The number of the last command put in the background.'],
    ['~', 'Votre dossier personnel.', 'Your home folder.', true],
    ['{a,b}, {1..5}', 'Écrit chaque possibilité : `photo.{jpg,png}`.', 'Writes each possibility: `photo.{jpg,png}`.', true],
  ],
};

export const wildcards = (more: Section['rows']): Section => ({
  title: ['LES JOKERS', 'WILDCARDS'],
  text: [[
    'Le shell remplace un joker par les noms de fichiers qui correspondent, avant de lancer la commande.',
    'The shell replaces a wildcard with the file names that match, before running the command.',
  ]],
  rows: [
    ['*', 'N\'importe quoi, même rien. Pas les fichiers cachés.', 'Anything, even nothing. Not hidden files.', true],
    ['?', 'Un seul caractère.', 'A single character.', true],
    ['[abc], [a-z]', 'Un caractère parmi ceux-là.', 'One character among these.', true],
    ['[!abc]', 'Un caractère qui n\'est pas dans la liste.', 'One character that is not in the list.', true],
    ...more,
  ],
});

export const SCRIPTS: Section = {
  title: ['DÉCIDER ET RÉPÉTER', 'DECIDING AND REPEATING'],
  rows: [
    ['if a; then b; else c; fi', 'Si `a` réussit, fait `b`, sinon `c`. Un autre cas : `elif`.', 'If `a` succeeds, does `b`, otherwise `c`. Another case: `elif`.', true],
    ['for x in un deux; do a; done', 'Recommence `a` pour chaque mot, rangé dans `$x`.', 'Repeats `a` for each word, stored in `$x`.', true],
    ['while a; do b; done', 'Recommence `b` tant que `a` réussit.', 'Repeats `b` as long as `a` succeeds.', true],
    ['until a; do b; done', 'Recommence `b` jusqu\'à ce que `a` réussisse.', 'Repeats `b` until `a` succeeds.', true],
    ['break, continue', 'Sort de la boucle, ou passe au tour suivant.', 'Leaves the loop, or goes to the next turn.', true],
    ['case $x in oui) a;; *) b;; esac', 'Choisit d\'après la valeur ; `*` pour tout le reste.', 'Chooses from the value; `*` for everything else.'],
    ['select x in un deux; do a; done', 'Affiche un petit menu numéroté.', 'Shows a small numbered menu.'],
    ['nom() { a; }', 'Crée une fonction : elle se lance ensuite comme une commande.', 'Creates a function: it then runs like a command.', true],
    ['return, exit', 'Quitte la fonction, ou le shell, avec un code de retour.', 'Leaves the function, or the shell, with an exit status.', true],
    ['[ -f x ], test -f x', 'Vérifie une condition. Les espaces dans les crochets comptent.', 'Checks a condition. The spaces inside the brackets matter.', true],
    ['[[ $x == a* ]]', 'La version moderne, avec jokers, `&&` et `||`.', 'The modern version, with wildcards, `&&` and `||`.', true],
    ['(( x > 3 ))', 'Vérifie un calcul.', 'Checks a calculation.'],
  ],
};

export const TESTS: Section = {
  title: ['LES CONDITIONS DE `[ ]`', 'THE CONDITIONS OF `[ ]`'],
  rows: [
    ['-e x, -f x, -d x', 'Existe ; est un fichier ; est un dossier.', 'Exists; is a file; is a folder.', true],
    ['-r x, -w x, -x x', 'Vous pouvez le lire ; y écrire ; le lancer.', 'You can read it; write to it; run it.', true],
    ['-s x', 'Existe et n\'est pas vide.', 'Exists and is not empty.', true],
    ['-L x', 'Est un lien.', 'Is a link.'],
    ['a -nt b, a -ot b', '`a` est plus récent, ou plus ancien, que `b`.', '`a` is more recent, or older, than `b`.'],
    ['-z "$x", -n "$x"', 'Le texte est vide ; ne l\'est pas.', 'The text is empty; is not.', true],
    ['a = b, a != b', 'Deux textes sont pareils ; différents.', 'Two texts are the same; different.', true],
    ['-eq, -ne, -lt, -le, -gt, -ge', 'Compare des nombres : égal, différent, plus petit, plus petit ou égal, plus grand, plus grand ou égal.', 'Compares numbers: equal, different, smaller, smaller or equal, greater, greater or equal.', true],
  ],
};

export const JOBS: Section = {
  title: ['LES COMMANDES DU SHELL LUI-MÊME', 'THE COMMANDS OF THE SHELL ITSELF'],
  rows: [
    ['cd, pwd, echo, printf', 'Changer de dossier, dire où l\'on est, écrire un texte, l\'écrire avec un modèle.', 'Change folder, say where you are, write a text, write it with a template.', true],
    ['alias, unalias', 'Donne un nom court à une commande, ou l\'oublie.', 'Gives a command a short name, or forgets it.', true],
    ['export, unset', 'Transmet une variable aux programmes lancés, ou la supprime.', 'Passes a variable to the programs run, or deletes it.', true],
    ['source f, . f', 'Lance un fichier dans ce shell même : pour relire ses réglages.', 'Runs a file in this very shell: to read its settings again.', true],
    ['history', 'Les commandes déjà tapées.', 'The commands already typed.', true],
    ['jobs, fg, bg, kill, wait', 'Les tâches à l\'arrière-plan : les lister, les ramener, les relancer après Ctrl+Z, les arrêter, les attendre. `%1` désigne la première : `kill %1`.', 'The tasks in the background: list them, bring them back, start them again after Ctrl+Z, stop them, wait for them. `%1` names the first one: `kill %1`.', true],
    ['disown', 'Détache une tâche : elle survit à la fermeture du terminal.', 'Detaches a task: it survives when the terminal closes.'],
    ['command -v a', 'Dit quel programme le nom `a` lance.', 'Says which program the name `a` runs.', true],
    ['command, builtin, type, hash, enable', 'Lancer le vrai programme, ou la commande du shell ; dire ce qu\'est un nom ; oublier où il était ; couper une commande du shell.', 'Run the real program, or the command of the shell; say what a name is; forget where it was; turn off a command of the shell.'],
    ['umask', 'Les droits retirés aux nouveaux fichiers.', 'The permissions taken from new files.', true],
    ['read', 'Lit une ligne dans une variable.', 'Reads a line into a variable.', true],
    ['shift', 'Dans un script : passe à l\'argument suivant.', 'In a script: goes to the next argument.', true],
    ['getopts', 'Dans un script : lit les options.', 'In a script: reads the options.'],
    ['local', 'Crée une variable qui n\'existe que dans la fonction.', 'Creates a variable that only exists in the function.', true],
    ['declare, typeset, readonly, let', 'Crée une variable avec un type, protégée, ou calculée.', 'Creates a variable with a type, protected, or calculated.'],
    ['true, false, :', 'Réussit, échoue, ne fait rien.', 'Succeeds, fails, does nothing.', true],
    ['set, shopt, trap, ulimit', 'Réglages du shell, que faire en cas d\'arrêt, limites des programmes.', 'Settings of the shell, what to do when stopped, limits of programs.'],
    ['eval, exec, time, times', 'Lance un texte comme une commande, prend la place du shell, mesure la durée.', 'Runs a text as a command, takes the place of the shell, measures the time.'],
    ['pushd, popd, dirs', 'Une pile de dossiers, pour revenir sur ses pas.', 'A pile of folders, to retrace your steps.'],
  ],
};
