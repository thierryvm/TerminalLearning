import type { Locale } from './locale';

/**
 * The words of the help form (« Signaler un problème »), in each language.
 * The messages that lib/support/submitTicket.ts answers are French: ERRORS_EN
 * gives the English of each one, and a test reads that file to refuse a
 * message without translation.
 */
export interface SupportCopy {
  title: string;
  close: string;
  thanks: string;
  soon: string;
  type: string;
  types: { bug: string; suggestion: string; question: string };
  description: string;
  placeholder: string;
  remaining: (n: number) => string;
  screenshot: string;
  addImage: string;
  badFormat: string;
  tooHeavy: string;
  privacyBefore: string;
  privacyStrong: string;
  privacyAfter: string;
  cancel: string;
  sending: string;
  send: string;
}

export const SUPPORT_COPY: Record<Locale, SupportCopy> = {
  fr: {
    title: 'Signaler un problème',
    close: 'Fermer',
    thanks: 'Merci ! Ton signalement a bien été envoyé.',
    soon: 'Suis-le dans « Mes signalements » : une pastille te préviendra quand il sera pris en compte.',
    type: 'Type',
    types: { bug: 'Bug', suggestion: 'Suggestion', question: 'Question' },
    description: 'Description',
    placeholder:
      "Que s'est-il passé ? Ce que tu faisais, ce qui n'a pas marché, et ce que tu attendais. Plus c'est précis, plus on peut aider vite.",
    remaining: (n) => `Encore ${n} caractère(s) minimum.`,
    screenshot: 'Capture d’écran (optionnel)',
    addImage: 'Ajouter une image (PNG, JPG, WebP — 5 Mo max)',
    badFormat: 'Format non supporté. Utilisez PNG, JPG ou WebP.',
    tooHeavy: 'Image trop lourde (max 5 Mo).',
    privacyBefore: 'Ne partage pas d’email perso, mot de passe ou ',
    privacyStrong: 'donnée sensible',
    privacyAfter: ' dans ce formulaire.',
    cancel: 'Annuler',
    sending: 'Envoi…',
    send: 'Envoyer',
  },
  en: {
    title: 'Report a problem',
    close: 'Close',
    thanks: 'Thank you! Your report has been sent.',
    soon: 'Follow it in “My reports”: a badge will tell you when we take it on.',
    type: 'Type',
    types: { bug: 'Bug', suggestion: 'Suggestion', question: 'Question' },
    description: 'Description',
    placeholder:
      'What happened? What you were doing, what did not work, and what you expected. The more precise it is, the faster we can help.',
    remaining: (n) => `${n} more character(s) needed.`,
    screenshot: 'Screenshot (optional)',
    addImage: 'Add an image (PNG, JPG, WebP — 5 MB max)',
    badFormat: 'Format not supported. Use PNG, JPG or WebP.',
    tooHeavy: 'Image too large (max 5 MB).',
    privacyBefore: 'Do not share a personal email, a password or any ',
    privacyStrong: 'sensitive data',
    privacyAfter: ' in this form.',
    cancel: 'Cancel',
    sending: 'Sending…',
    send: 'Send',
  },
};

/** English of each message of lib/support/submitTicket.ts. A number in the French text is kept as written. */
export const ERRORS_EN: [RegExp, string][] = [
  [/^Le service est indisponible pour le moment\. Réessayez plus tard\.$/, 'The service is unavailable at the moment. Try again later.'],
  [/^Connectez-vous pour envoyer un signalement\.$/, 'Sign in to send a report.'],
  [/^La description doit faire entre (\d+) et (\d+) caractères\.$/, 'The description must be between $1 and $2 characters long.'],
  [/^Format d’image non supporté\. Utilisez PNG, JPG ou WebP\.$/, 'Image format not supported. Use PNG, JPG or WebP.'],
  [/^L’image dépasse 5 Mo\. Compressez-la ou choisissez-en une plus petite\.$/, 'The image is over 5 MB. Compress it or choose a smaller one.'],
  [/^Impossible d’envoyer l’image\. Réessayez sans capture ou plus tard\.$/, 'The image could not be sent. Try again without a screenshot, or later.'],
  [/^Impossible de finaliser l’envoi de l’image\. Réessayez plus tard\.$/, 'The image upload could not be completed. Try again later.'],
  [/^Vous avez envoyé beaucoup de signalements en peu de temps\. Réessayez dans une heure\.$/, 'You have sent many reports in a short time. Try again in an hour.'],
  [/^Impossible d’envoyer le signalement pour le moment\. Réessayez dans un instant\.$/, 'The report cannot be sent right now. Try again shortly.'],
];

/** A message of submitTicket in the reader's language. An unknown message is shown as it is. */
export function localizeSupportError(message: string, locale: Locale): string {
  if (locale !== 'en') return message;
  for (const [french, english] of ERRORS_EN) {
    if (french.test(message)) return message.replace(french, english);
  }
  return message;
}
