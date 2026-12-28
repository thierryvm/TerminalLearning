import { CHAIN, JOBS, pipes, QUOTES, redirections, SCRIPTS, TESTS, VARIABLES, wildcards } from '../shell/rows';
import type { TopicManual } from '../types';

export default {
  kind: 'topic',
  name: 'bash',
  title: ['le shell de Linux : pipes, redirections, variables, scripts', 'the shell of Linux: pipes, redirections, variables, scripts'],
  brief: [
    'bash lit la ligne que vous tapez, la découpe, remplace les jokers et les variables, branche les pipes et les redirections, puis lance les programmes. Cette page explique tous ces signes : `|`, `>`, `2>`, `&&`, `$X`. Lancé avec un fichier, bash en exécute les lignes : c\'est un script. Bloqué ? Ctrl+C arrête la commande. Une invite `>` seule attend souvent un guillemet qui manque : Ctrl+C aussi.',
    'bash reads the line you type, cuts it, replaces wildcards and variables, connects pipes and redirections, then runs the programs. This page explains all these signs: `|`, `>`, `2>`, `&&`, `$X`. Run with a file, bash runs its lines: this is a script. Stuck? Ctrl+C stops the command. A `>` prompt alone often waits for a missing quote: Ctrl+C too.',
  ],
  examples: [
    ['ls photos > liste.txt 2> soucis.txt', 'le résultat d\'un côté, les erreurs de l\'autre', 'the result on one side, the errors on the other'],
    ['cat notes.txt | sort | uniq -c', 'trois commandes branchées l\'une à l\'autre', 'three commands connected one to the other'],
    ['mkdir essai && cd essai', 'n\'entre dans le dossier que s\'il a été créé', 'enters the folder only if it was created'],
  ],
  sections: [
    CHAIN,
    pipes([['${PIPESTATUS[0]}', 'Le code de retour de la première commande du dernier pipe.', 'The exit status of the first command of the last pipe.']]),
    redirections([]),
    QUOTES, VARIABLES,
    wildcards([['**', 'Tous les dossiers, à toute profondeur, après `shopt -s globstar`. Sinon, comme `*`.', 'Every folder, at any depth, after `shopt -s globstar`. Otherwise, like `*`.']]),
    SCRIPTS, TESTS, JOBS,
    {
      title: ['LANCER BASH', 'RUNNING BASH'],
      rows: [
        ['bash fichier', 'Exécute un script, même s\'il n\'a pas le droit `x`.', 'Runs a script, even if it does not have the `x` permission.', true],
        ['-c "commande"', 'Exécute cette ligne, puis s\'arrête.', 'Runs this line, then stops.', true],
        ['-x', 'Montre chaque commande avant de la lancer : pour comprendre un script.', 'Shows each command before running it: to understand a script.'],
        ['-n', 'Lit le script sans l\'exécuter : pour trouver une faute.', 'Reads the script without running it: to find a mistake.'],
        ['-v, --verbose', 'Montre les lignes à mesure qu\'elles sont lues.', 'Shows the lines as they are read.'],
        ['-e, -u, -o option', 'Réglages de `set` : s\'arrêter à la première erreur, refuser une variable inconnue, ou un autre.', 'Settings of `set`: stop at the first error, refuse an unknown variable, or another.'],
        ['-O option', 'Un réglage de `shopt`.', 'A setting of `shopt`.'],
        ['-i, -l, --login', 'Comme si vous étiez au clavier ; comme à l\'ouverture d\'une session.', 'As if you were at the keyboard; as when a session opens.'],
        ['-s', 'Lit les commandes sur l\'entrée standard.', 'Reads the commands from the standard input.'],
        ['-r, --restricted', 'Un shell bridé : pas de `cd`, pas de redirection.', 'A restricted shell: no `cd`, no redirection.'],
        ['--norc, --noprofile, --rcfile f, --init-file f', 'Ne lit pas `.bashrc`, ni les fichiers de session ; ou lit celui-ci.', 'Does not read `.bashrc`, nor the session files; or reads this one.'],
        ['--posix, --noediting', 'Suit la norme de plus près ; sans édition de la ligne.', 'Follows the standard more closely; with no line editing.'],
        ['-D, --dump-strings, --dump-po-strings, --debugger', 'Pour la traduction et la mise au point des scripts.', 'For translating and debugging scripts.'],
        ['--help, --version', 'L\'aide courte, la version.', 'The short help, the version.'],
      ],
    },
  ],
  see: ['tee', 'grep', 'sort', 'echo'],
  source: { version: 'bash 5.2', url: 'https://www.gnu.org/software/bash/manual/bash.html' },
} satisfies TopicManual;
