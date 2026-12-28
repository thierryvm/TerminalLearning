import { CHAIN, JOBS, pipes, QUOTES, redirections, SCRIPTS, TESTS, VARIABLES, wildcards } from '../shell/rows';
import type { TopicManual } from '../types';

export default {
  kind: 'topic',
  name: 'zsh',
  title: ['le shell du Mac : pipes, redirections, variables, scripts', 'the shell of the Mac: pipes, redirections, variables, scripts'],
  brief: [
    'zsh lit la ligne que vous tapez, la découpe, remplace les jokers et les variables, branche les pipes et les redirections, puis lance les programmes. Cette page explique tous ces signes : `|`, `>`, `2>`, `&&`, `$X`. Il ressemble beaucoup à bash, le shell de Linux ; les différences sont à la fin. Bloqué ? Ctrl+C arrête la commande. Une invite `quote>` ou `dquote>` attend un guillemet qui manque : Ctrl+C aussi.',
    'zsh reads the line you type, cuts it, replaces wildcards and variables, connects pipes and redirections, then runs the programs. This page explains all these signs: `|`, `>`, `2>`, `&&`, `$X`. It looks a lot like bash, the shell of Linux; the differences are at the end. Stuck? Ctrl+C stops the command. A `quote>` or `dquote>` prompt waits for a missing quote: Ctrl+C too.',
  ],
  examples: [
    ['ls photos > liste.txt 2> soucis.txt', 'le résultat d\'un côté, les erreurs de l\'autre', 'the result on one side, the errors on the other'],
    ['cat notes.txt | sort | uniq -c', 'trois commandes branchées l\'une à l\'autre', 'three commands connected one to the other'],
    ['mkdir essai && cd essai', 'n\'entre dans le dossier que s\'il a été créé', 'enters the folder only if it was created'],
  ],
  sections: [
    CHAIN,
    pipes([['$pipestatus[1]', 'Le code de retour de la première commande du dernier pipe.', 'The exit status of the first command of the last pipe.']]),
    redirections([
      ['a > un > deux', 'Écrit dans les deux fichiers à la fois. bash n\'écrirait que dans le dernier.', 'Writes in both files at once. bash would write only in the last one.'],
      ['a =(b)', 'Comme `<(b)`, avec un vrai fichier temporaire.', 'Like `<(b)`, with a real temporary file.'],
    ]),
    QUOTES, VARIABLES,
    wildcards([
      ['**/', 'Tous les dossiers, à toute profondeur : `ls **/*.txt`.', 'Every folder, at any depth: `ls **/*.txt`.'],
      ['*(.), *(/)', 'Seulement les fichiers, ou seulement les dossiers.', 'Only the files, or only the folders.'],
    ]),
    SCRIPTS, TESTS, JOBS,
    {
      title: ['CE QUI CHANGE PAR RAPPORT À BASH', 'WHAT IS DIFFERENT FROM BASH'],
      text: [
        ['Un joker sans fichier correspondant arrête la commande : `zsh: no matches found`. bash l\'aurait laissé tel quel. Protégez-le avec des guillemets si c\'est voulu : `find . -name "*.txt"`.', 'A wildcard that matches no file stops the command: `zsh: no matches found`. bash would have left it as it is. Protect it with quotes if this is what you want: `find . -name "*.txt"`.'],
        ['Une variable qui contient des espaces reste un seul mot, même sans guillemets. Les listes commencent à 1, pas à 0. Les réglages sont dans `~/.zshrc`.', 'A variable that holds spaces stays a single word, even without quotes. Lists start at 1, not at 0. The settings are in `~/.zshrc`.'],
        ['Sur un Mac, ce manuel est coupé en plusieurs : `man zsh` en donne la liste, `man zshmisc` parle des redirections, `man zshexpn` des variables et des jokers, `man zshbuiltins` des commandes du shell.', 'On a Mac, this manual is cut into several: `man zsh` gives the list, `man zshmisc` is about redirections, `man zshexpn` about variables and wildcards, `man zshbuiltins` about the commands of the shell.'],
      ],
      rows: [],
    },
  ],
  see: ['tee', 'grep', 'sort', 'echo'],
  source: { version: 'zsh 5.9', url: 'https://zsh.sourceforge.io/Doc/Release/Redirection.html' },
} satisfies TopicManual;
