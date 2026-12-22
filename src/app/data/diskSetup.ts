/**
 * Files of the lessons on disk space and archives (module « Gestion de
 * fichiers »). The big ones hold no content, only a size (commands/fileBytes.ts):
 * nothing heavy is ever stored. Theory and exercise use different folders.
 */
import type { DirectoryNode, FSNode, TerminalState } from './commands/types';
import { pack, type Entry } from './commands/archivePack';
import { heavyContent } from './commands/fileBytes';
import { withNode } from './commands/gitTree';
import type { LessonSetup } from './lessonSetup';

const MB = 1024 ** 2;
const OWN = { owner: 'user', group: 'user' };
const file = (content: string): FSNode => ({ type: 'file', content, permissions: '-rw-r--r--', ...OWN, size: content.length });
const folder = (children: Record<string, FSNode>): DirectoryNode => ({ type: 'directory', children, permissions: 'drwxr-xr-x', ...OWN });
const heavy = (mb: number): FSNode => file(heavyContent(mb * MB));
const inHome = (s: TerminalState, name: string, node: FSNode): TerminalState => ({ ...s, root: withNode(s.root, ['home', 'user', name], node) });

/** The file that fills the disk, and the ones to keep, all below ~/Downloads. */
export const BIG_FILE = ['installateurs', 'jeu-demo.iso'] as const;
export const DOWNLOADS_TO_KEEP = [
  ['factures', 'electricite.txt'], ['factures', 'internet.txt'],
  ['musique', 'concert.mp3'], ['musique', 'repetition.mp3'],
  ['installateurs', 'lecteur-video.zip'],
] as const;

export const fullDisk: LessonSetup = {
  apply: (s) => inHome(inHome(s, 'photos', folder({
    ete: folder({ 'plage.mp4': heavy(1200) }),
    hiver: folder({ 'ski.mp4': heavy(300) }),
  })), 'Downloads', folder({
    factures: folder({ 'electricite.txt': file('Facture d\'électricité\nTotal : 84 euros'), 'internet.txt': file('Facture internet\nTotal : 45 euros') }),
    installateurs: folder({ 'jeu-demo.iso': heavy(16_000), 'lecteur-video.zip': heavy(80) }),
    musique: folder({ 'concert.mp3': heavy(140), 'repetition.mp3': heavy(60) }),
  })),
  note: 'Deux dossiers sont bien remplis : photos et Downloads.',
};

const sent = (name: string, content: string): Entry => ({ name, content, permissions: '-rw-r--r--', ...OWN });
/** What the received archive holds: loose files, with no folder around them. */
export const RECEIVED_FILES = ['lisez-moi.txt', 'marche.jpg', 'port.jpg'] as const;
export const POSTERS = ['concert.png', 'fete.png'] as const;

export const foldersToSend: LessonSetup = {
  apply: (s) => {
    const received = pack('zip', [
      sent('lisez-moi.txt', 'Photos du voyage, à garder ensemble.'),
      sent('marche.jpg', heavyContent(4 * MB)),
      sent('port.jpg', heavyContent(3 * MB)),
    ], true);
    return [
      ['photos', folder({ 'lac.jpg': heavy(2), 'montagne.jpg': heavy(3) })] as const,
      ['affiches', folder({ 'concert.png': heavy(6), 'fete.png': heavy(5) })] as const,
      ['partitions.zip', file(pack('zip', [
        { name: 'partitions', permissions: 'drwxr-xr-x', ...OWN },
        sent('partitions/guitare.pdf', heavyContent(400 * 1024)),
        sent('partitions/piano.pdf', heavyContent(600 * 1024)),
      ], true))] as const,
      ['Downloads', folder({ 'voyage.zip': file(received) })] as const,
    ].reduce((state, [name, node]) => inHome(state, name, node), s);
  },
  note: 'Deux dossiers d\'images (photos et affiches) et deux archives reçues : partitions.zip et Downloads/voyage.zip.',
};
