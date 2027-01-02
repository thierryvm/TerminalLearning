/**
 * The words around the comic (/bd, /en/bd): the reader, the block of the home
 * page and the link of « Notre histoire » and /reels. The words of the comic
 * itself are in components/comic/comic.*.json, apart, so that the home page
 * does not load the whole book.
 */
import type { PageSeo } from '../data/pageSeo';
import type { Locale } from './locale';

export const COMIC_PATH = '/bd';
/** The numbered plates; the cover comes before them, the glossary after (src/test/comic.test.tsx counts them). */
export const PLATES = 69;
export const LAST_PLATE = PLATES + 1;
/** Where the end of the book leads: the first command of the course. */
export const FIRST_LESSON = '/app/learn/navigation/orientation';

const fr = {
  seo: {
    title: 'Notre histoire en BD — Terminal Learning',
    description: `La création de Terminal Learning racontée en ${PLATES} planches : un vibecoder, une IA, des doutes, des erreurs, et un cours gratuit au bout. À lire gratuitement, sans compte.`,
    path: COMIC_PATH,
  } as PageSeo,
  title: 'Notre histoire, la bande dessinée',
  cover: 'Couverture',
  coverAlt: 'Couverture : Notre histoire. Un vibecoder, une IA, et l’envie de ne rien lâcher.',
  glossary: 'Petit lexique',
  glossaryShort: 'Lexique',
  glossaryNote: 'Pour ne perdre personne',
  chapters: 'Chapitres',
  plates: 'Planches',
  plate: (n: number) => `Planche ${n}`,
  chapterPlate: (part: string, n: number) => `${part}, planche ${n}`,
  cases: 'Case par case',
  resume: (n: number) => `Reprendre à la planche ${n}`,
  close: 'Fermer',
  enlarge: 'Agrandir',
  wholePage: 'Page entière',
  fullWidth: 'Pleine largeur',
  enlargeImage: (alt: string) => `Agrandir l’image : ${alt}`,
  enlarged: 'Image agrandie',
  reduce: 'Réduire',
  previous: 'Planche précédente',
  next: 'Planche suivante',
  goTo: 'Aller à une planche',
  endTitle: 'Et maintenant, à toi',
  endText: 'Tout ce que raconte cette histoire a servi à construire un cours gratuit. La première leçon demande quelques minutes, et aucun compte.',
  start: 'Commencer la première leçon',
  onward: 'À ton tour : essaie ta première commande',
  story: 'Lire le récit complet',
  credit: 'Images créées avec une IA (Gemini). Textes tirés du récit du projet.',
  door: {
    title: 'Notre histoire, en bande dessinée',
    text: `Un vibecoder, c’est quelqu’un qui crée des applications en décrivant ce qu’il veut à une IA. Voici comment Terminal Learning est né, avec ses doutes et ses erreurs, en ${PLATES} planches.`,
    read: 'Lire la BD',
    note: 'Gratuit, sans compte',
  },
  storyLink: { title: 'Cette histoire existe aussi en BD', text: `${PLATES} planches, à lire sur téléphone ou sur ordinateur` },
};

const en: typeof fr = {
  seo: {
    title: 'Our story, the comic — Terminal Learning',
    description: `How Terminal Learning was made, told in ${PLATES} pages: a vibecoder, an AI, doubts, mistakes, and a free course at the end. Free to read, no account needed.`,
    path: `/en${COMIC_PATH}`,
    lang: 'en',
  },
  title: 'Our story, the comic',
  cover: 'Cover',
  coverAlt: 'Cover: Our story. A vibecoder, an AI, and a refusal to give up.',
  glossary: 'A little glossary',
  glossaryShort: 'Glossary',
  glossaryNote: 'So that nobody gets lost',
  chapters: 'Chapters',
  plates: 'Pages',
  plate: (n) => `Page ${n}`,
  chapterPlate: (part, n) => `${part}, page ${n}`,
  cases: 'Panel by panel',
  resume: (n) => `Resume at page ${n}`,
  close: 'Close',
  enlarge: 'Enlarge',
  wholePage: 'Whole page',
  fullWidth: 'Full width',
  enlargeImage: (alt) => `Enlarge the picture: ${alt}`,
  enlarged: 'Enlarged picture',
  reduce: 'Reduce',
  previous: 'Previous page',
  next: 'Next page',
  goTo: 'Go to a page',
  endTitle: 'And now, your turn',
  endText: 'Everything in this story went into building a free course. The first lesson takes a few minutes, and no account.',
  start: 'Start the first lesson',
  onward: 'Your turn: try your first command',
  story: 'Read the full story',
  credit: 'Pictures made with an AI (Gemini). Words taken from the story of the project.',
  door: {
    title: 'Our story, as a comic',
    text: `A vibecoder is someone who creates apps by describing what they want to an AI. Here is how Terminal Learning came to life, doubts and mistakes included, in ${PLATES} pages.`,
    read: 'Read the comic',
    note: 'Free, no account needed',
  },
  storyLink: { title: 'This story is also a comic', text: `${PLATES} pages, to read on a phone or a computer` },
};

export type ComicCopy = typeof fr;
export const COMIC_COPY: Record<Locale, ComicCopy> = { fr, en };
