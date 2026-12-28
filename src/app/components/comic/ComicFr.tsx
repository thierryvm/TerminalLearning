import { ComicPage } from './ComicPage';
import type { Comic } from './comicData';
import fr from './comic.fr.json';

/** /bd. The English book is a file of its own (ComicEn.tsx): one language per visit. */
export function ComicFr() {
  return <ComicPage comic={fr as unknown as Comic} locale="fr" />;
}
