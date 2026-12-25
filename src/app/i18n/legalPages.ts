/** Addresses and link words of the legal pages, apart from their long texts so that other pages stay light. */
import type { Locale } from './locale';

export const PRIVACY_PATH = '/privacy';
export const LEGAL_NOTICE_PATH = '/mentions-legales';
export const TERMS_PATH = '/conditions';

/** A tool by the same author: the link is an honest mention, never a certification. */
export const PUBLIABLE_URL = 'https://publiable.dev/';

export const LEGAL_LINKS: Record<Locale, {
  back: string;
  scrollTop: string;
  footer: string;
  navAria: string;
  privacy: string;
  notice: string;
  terms: string;
  tool: { before: string; name: string; after: string };
}> = {
  fr: {
    back: 'Retour',
    scrollTop: 'Retour en haut',
    footer: ' · Projet open source · MIT License',
    navAria: 'Pages légales',
    privacy: 'Confidentialité',
    notice: 'Mentions légales',
    terms: "Conditions d'utilisation",
    tool: {
      before: "La politique de confidentialité a été contrôlée à l'aide de ",
      name: 'Publiable',
      after: ", un autre outil créé par l'auteur de Terminal Learning. Ce n'est ni une certification ni un avis juridique.",
    },
  },
  en: {
    back: 'Back',
    scrollTop: 'Back to top',
    footer: ' · Open source project · MIT License',
    navAria: 'Legal pages',
    privacy: 'Privacy',
    notice: 'Legal notice',
    terms: 'Terms of use',
    tool: {
      before: 'The privacy policy was checked with the help of ',
      name: 'Publiable',
      after: ', another tool by the author of Terminal Learning. This is neither a certification nor legal advice.',
    },
  },
};
