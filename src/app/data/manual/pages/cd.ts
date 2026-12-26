import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'cd',
  title: ['change de dossier', 'changes folder'],
  brief: [
    '`cd` vous déplace : les commandes suivantes travaillent dans le dossier choisi. `cd ..` remonte d\'un cran, `cd` seul ou `cd ~` ramène à votre dossier personnel, `cd -` revient au dossier d\'avant et affiche son chemin. Les autres formes n\'affichent rien quand tout va bien : `pwd` dit où vous êtes.',
    '`cd` moves you: the next commands work in the folder you chose. `cd ..` goes up one level, `cd` alone or `cd ~` brings you back to your home folder, `cd -` returns to the previous folder and prints its path. The other forms print nothing when all is well: `pwd` says where you are.',
  ],
  examples: [
    ['cd photos/2026', 'entre dans photos, puis dans 2026', 'goes into photos, then into 2026'],
    ['cd "Mes photos"', 'un nom avec une espace se met entre guillemets', 'a name with a space goes in quotes'],
    ['cd ../musique', 'remonte, puis entre dans le dossier voisin', 'goes up, then into the folder next door'],
  ],
  usage: { linux: ['cd [-L|[-P [-e]] [-@]] [dir]'], macos: ['cd [ -qsLP ] [ arg ]', 'cd [ -qsLP ] old new', 'cd [ -qsLP ] {+|-}n'] },
  options: [
    ['-L', '-L', 'Garde le nom des liens symboliques dans le chemin (par défaut).', 'Keeps the name of symbolic links in the path (the default).'],
    ['-P', '-P', 'Remplace les liens symboliques par le vrai chemin.', 'Replaces symbolic links by the real path.'],
    ['-e', '', 'Avec `-P`, échoue si le nouveau dossier ne peut pas être vérifié.', 'With `-P`, fails if the new folder cannot be checked.'],
    ['-@', '', 'Montre un fichier à attributs étendus comme un dossier, là où le système le permet.', 'Shows a file with extended attributes as a folder, where the system allows it.'],
    ['', '-q', 'Se déplace sans lancer les fonctions prévues à chaque changement de dossier (`chpwd`).', 'Moves without running the functions set for each change of folder (`chpwd`).'],
    ['', '-s', 'Refuse un chemin qui passe par un lien symbolique.', 'Refuses a path that goes through a symbolic link.'],
  ],
  notes: [
    {
      on: 'linux',
      title: ['UNE COMMANDE DE BASH', 'A COMMAND OF BASH'],
      text: [['`cd` n\'est pas un programme : bash la contient. Sur un vrai Ubuntu, `man cd` ne trouve donc rien, et c\'est `help cd` qui affiche son mode d\'emploi.', '`cd` is not a program: bash contains it. On a real Ubuntu, `man cd` therefore finds nothing, and `help cd` prints its instructions.']],
    },
    {
      on: 'macos',
      title: ['UNE COMMANDE DE ZSH', 'A COMMAND OF ZSH'],
      text: [
        ['`cd` n\'est pas un programme : zsh la contient. Son mode d\'emploi complet est dans `man zshbuiltins`.', '`cd` is not a program: zsh contains it. Its full instructions are in `man zshbuiltins`.'],
        ['`cd ancien nouveau` remplace ancien par nouveau dans le chemin actuel. `cd +2` va au dossier numéro 2 de la liste que montre `dirs -v`.', '`cd old new` replaces old by new in the current path. `cd +2` goes to the folder number 2 of the list that `dirs -v` shows.'],
      ],
    },
    {
      title: ['VARIABLES', 'VARIABLES'],
      text: [
        ['`HOME` : le dossier de `cd` sans rien. `OLDPWD` : le dossier d\'avant, celui de `cd -`. `PWD` : le dossier actuel.', '`HOME`: the folder of `cd` on its own. `OLDPWD`: the previous folder, that of `cd -`. `PWD`: the current folder.'],
        ['`CDPATH` : des dossiers, séparés par `:`, où chercher un nom qui n\'est pas dans le dossier actuel.', '`CDPATH`: folders, separated by `:`, where to look for a name that is not in the current folder.'],
      ],
    },
  ],
  status: [['0', 'le dossier a changé', 'the folder has changed'], ['1', 'le dossier n\'existe pas, ou vous n\'avez pas le droit d\'y entrer', 'the folder does not exist, or you may not enter it']],
  see: ['pwd', 'ls'],
  source: {
    linux: { version: 'bash 5.2', url: 'https://www.gnu.org/software/bash/manual/bash.html#index-cd' },
    macos: { version: 'zsh 5.9', url: 'https://zsh.sourceforge.io/Doc/Release/Shell-Builtin-Commands.html' },
  },
  plays: { linux: '-L -P', macos: '-L -P' },
} satisfies UnixManual;
