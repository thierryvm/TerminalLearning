import { TAR_ROWS } from '../tar/rows';
import type { UnixManual } from '../types';

const BSD_USAGE = [
  'tar [bundled-flags <args>] [<file> | <pattern> ...]',
  'tar {-c} [options] [files | directories]',
  'tar {-r | -u} -f archive-file [options] [files | directories]',
  'tar {-t | -x} [options] [patterns]',
];

export default {
  kind: 'unix',
  name: 'tar',
  title: ['réunit des fichiers dans une archive, ou les en sort', 'gathers files into an archive, or takes them out'],
  brief: [
    'Une archive est un seul fichier qui en contient beaucoup : pratique pour envoyer ou sauvegarder un dossier. Les lettres se collent, avec `f` en dernier car le nom de l\'archive la suit : `c` crée, `x` sort, `t` liste, `z` compresse, `v` montre. Regardez le contenu avec `t` avant de sortir une archive reçue.',
    'An archive is a single file that holds many: handy to send or back up a folder. The letters are joined, with `f` last because the name of the archive follows it: `c` creates, `x` takes out, `t` lists, `z` compresses, `v` shows. Look at the content with `t` before taking out an archive you received.',
  ],
  examples: [
    ['tar -czf photos.tar.gz photos/', 'range le dossier photos dans une archive compressée', 'puts the photos folder in a compressed archive'],
    ['tar -tvf photos.tar.gz', 'montre ce qu\'elle contient, avec tailles et dates', 'shows what it holds, with sizes and dates'],
    ['tar -xf photos.tar.gz -C copie', 'la sort dans le dossier copie, qui doit exister', 'takes it out into the copie folder, which must exist'],
  ],
  usage: {
    linux: ['tar [OPTION...] [FILE]...'],
    macos: BSD_USAGE,
  },
  options: TAR_ROWS,
  notes: [
    {
      on: 'linux',
      title: ['LES LETTRES SANS TIRET', 'LETTERS WITHOUT A DASH'],
      text: [['`tar czf photos.tar.gz photos` marche aussi : c\'est l\'ancienne écriture.', '`tar czf photos.tar.gz photos` works too: it is the old way of writing.']],
    },
    {
      on: 'macos',
      title: ['LE TAR DU MAC', 'THE TAR OF THE MAC'],
      text: [['Le tar du Mac s\'appelle bsdtar. Il sait aussi lire les archives ZIP, mais n\'a pas toutes les options de Linux.', 'The tar of the Mac is called bsdtar. It can also read ZIP archives, but does not have every option of Linux.']],
    },
    {
      on: 'windows',
      title: ['LE TAR DE WINDOWS', 'THE TAR OF WINDOWS'],
      text: [['Windows 10 et 11 ont un vrai tar, le même que celui du Mac : bsdtar. Il sait aussi lire les archives ZIP. La commande de PowerShell pour ZIP s\'appelle `Compress-Archive`.', 'Windows 10 and 11 have a real tar, the same as that of the Mac: bsdtar. It can also read ZIP archives. The PowerShell command for ZIP is called `Compress-Archive`.']],
    },
  ],
  status: [
    ['0', 'tout s\'est bien passé', 'everything went well'],
    ['1', 'un fichier a changé pendant la lecture, ou une erreur sur macOS et Windows', 'a file changed while being read, or an error on macOS and Windows'],
    ['2', 'une erreur : archive introuvable, fichier absent…', 'an error: archive not found, missing file…'],
  ],
  see: ['ls', 'cp', 'mkdir'],
  source: {
    linux: { version: 'GNU tar 1.35', url: 'https://www.gnu.org/software/tar/manual/' },
    macos: { version: 'bsdtar 3.7', url: 'https://man.freebsd.org/cgi/man.cgi?query=bsdtar' },
    windows: { version: 'bsdtar 3.8', url: 'https://man.freebsd.org/cgi/man.cgi?query=bsdtar' },
  },
  plays: {
    linux: '-c --create -x --extract --get -t --list -f --file -z --gzip --gunzip --ungzip -v --verbose -C --directory -k --keep-old-files --exclude -p --preserve-permissions --same-permissions --help',
    macos: '-c --create -x --extract -t --list -f --file -z --gzip --gunzip -v --verbose -C --cd --directory -k --keep-old-files --exclude -p --preserve-permissions --help',
  },
} satisfies UnixManual;
