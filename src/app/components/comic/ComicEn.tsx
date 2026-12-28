import { ComicPage } from './ComicPage';
import type { Comic } from './comicData';
import en from './comic.en.json';

/** /en/bd: the same reader as ComicFr.tsx, with the English book. */
export function ComicEn() {
  return <ComicPage comic={en as unknown as Comic} locale="en" />;
}
