import type { UnixManual } from '../types';

export default {
  kind: 'unix',
  name: 'pwd',
  title: ['affiche le dossier où vous êtes', 'prints the folder you are in'],
  brief: [
    '`pwd` écrit le chemin complet du dossier où vous êtes, depuis la racine `/`. C\'est la première chose à taper quand on se sent perdu. Elle ne change jamais rien.',
    '`pwd` writes the full path of the folder you are in, from the root `/`. It is the first thing to type when you feel lost. It never changes anything.',
  ],
  examples: [
    ['cd photos && pwd', 'se déplace, puis dit où l\'on est arrivé', 'moves, then says where you have arrived'],
    ['pwd -P', 'le vrai chemin, sans les liens symboliques', 'the real path, without symbolic links'],
  ],
  usage: { linux: ['pwd [-LP]'], macos: ['pwd [-L | -P]'] },
  options: [
    ['-L', '-L', 'Affiche le chemin suivi pour arriver là, liens symboliques compris (par défaut).', 'Prints the path taken to get there, symbolic links included (the default).'],
    ['-P', '-P', 'Affiche le vrai chemin, sans lien symbolique.', 'Prints the real path, without any symbolic link.'],
  ],
  notes: [{
    title: ['À SAVOIR', 'GOOD TO KNOW'],
    text: [
      ['Le shell contient sa propre commande `pwd`, celle que vous lancez en tapant son nom. Un programme `/bin/pwd` existe aussi.', 'The shell contains its own `pwd` command, the one you run by typing its name. A program `/bin/pwd` also exists.'],
      ['La variable `PWD` contient le même chemin : `echo $PWD`.', 'The variable `PWD` holds the same path: `echo $PWD`.'],
    ],
  }],
  status: [['0', 'le chemin est affiché', 'the path is printed'], ['1', 'le dossier ne peut plus être lu', 'the folder can no longer be read'], ['2', 'option inconnue, sous Linux (bash)', 'unknown option, on Linux (bash)']],
  see: ['cd', 'ls'],
  source: {
    linux: { version: 'bash 5.2', url: 'https://www.gnu.org/software/bash/manual/bash.html#index-pwd' },
    macos: { version: 'macOS 12', url: 'https://keith.github.io/xcode-man-pages/pwd.1.html' },
  },
  plays: { linux: '-L -P', macos: '-L -P' },
} satisfies UnixManual;
