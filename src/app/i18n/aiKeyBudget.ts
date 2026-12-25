import type { BudgetReset, KeyBudgetErrorCode } from '@/lib/ai/keyBudget';
import type { Locale } from './locale';

/** The words of the « Crédit de la clé » block of the AI settings page. */
export interface AiKeyBudgetCopy {
  show: string;
  /** Who receives the key, said next to the button. */
  recipient: string;
  refresh: string;
  cancel: string;
  loading: string;
  passphraseLabel: string;
  passphraseWrong: string;
  /** The key is gone (forgotten in another tab, storage blocked). */
  noKey: string;
  /** Labels before an amount, with their colon. */
  used: string;
  left: string;
  ofLimit: (limit: string) => string;
  resets: Record<BudgetReset, string>;
  noLimit: string;
  accountNote: string;
  accountLink: string;
  /** For a provider that does not give this amount to an ordinary key. */
  onlyOnSite: (provider: string) => string;
  siteLink: (provider: string) => string;
  newTab: string;
  errors: Record<KeyBudgetErrorCode, string>;
  lessThanCent: string;
}

export const AI_KEY_BUDGET_COPY: Record<Locale, AiKeyBudgetCopy> = {
  fr: {
    show: 'Voir ce qu’il reste',
    recipient: 'Le bouton envoie ta clé à OpenRouter, et à personne d’autre.',
    refresh: 'Actualiser',
    cancel: 'Annuler',
    loading: 'Lecture du crédit…',
    passphraseLabel: 'Ta phrase de passe, pour lire la clé chiffrée',
    passphraseWrong: 'Cette phrase de passe n’ouvre pas la clé. Vérifie-la et réessaie.',
    noKey: 'La clé n’est plus lisible dans ce navigateur. Enregistre-la à nouveau.',
    used: 'Utilisé avec cette clé :',
    left: 'Reste sur cette clé :',
    ofLimit: (limit) => `sur un plafond de ${limit}`,
    resets: {
      daily: 'remis à zéro chaque jour',
      weekly: 'remis à zéro chaque semaine',
      monthly: 'remis à zéro chaque mois',
    },
    noLimit: 'Cette clé n’a pas de plafond : seul le crédit de ton compte la limite.',
    accountNote: 'Le crédit de ton compte est compté à part, et il peut être plus bas.',
    accountLink: 'Voir le crédit du compte',
    onlyOnSite: (provider) => `${provider} ne donne le crédit restant que sur son site.`,
    siteLink: (provider) => `Voir mon crédit chez ${provider}`,
    newTab: '(nouvel onglet)',
    errors: {
      invalid_key: 'OpenRouter refuse cette clé. Elle est peut-être supprimée ou expirée.',
      rate_limited: 'Trop de demandes à la suite. Réessaie dans une minute.',
      network: 'OpenRouter n’a pas répondu. Vérifie ta connexion et réessaie.',
      unavailable: 'OpenRouter n’a pas donné de montant lisible. Réessaie plus tard.',
    },
    lessThanCent: 'moins de 0,01 $',
  },
  en: {
    show: 'See what is left',
    recipient: 'The button sends your key to OpenRouter, and to nobody else.',
    refresh: 'Refresh',
    cancel: 'Cancel',
    loading: 'Reading the credit…',
    passphraseLabel: 'Your passphrase, to read the encrypted key',
    passphraseWrong: 'This passphrase does not open the key. Check it and try again.',
    noKey: 'The key can no longer be read in this browser. Save it again.',
    used: 'Spent with this key:',
    left: 'Left on this key:',
    ofLimit: (limit) => `out of a limit of ${limit}`,
    resets: {
      daily: 'starts again every day',
      weekly: 'starts again every week',
      monthly: 'starts again every month',
    },
    noLimit: 'This key has no limit: only the credit of your account limits it.',
    accountNote: 'The credit of your account is counted separately, and it may be lower.',
    accountLink: 'See the account credit',
    onlyOnSite: (provider) => `${provider} only shows the remaining credit on its own site.`,
    siteLink: (provider) => `See my credit at ${provider}`,
    newTab: '(new tab)',
    errors: {
      invalid_key: 'OpenRouter refuses this key. It may have been deleted or have expired.',
      rate_limited: 'Too many requests in a row. Try again in a minute.',
      network: 'OpenRouter did not answer. Check your connection and try again.',
      unavailable: 'OpenRouter did not give a readable amount. Try again later.',
    },
    lessThanCent: 'less than $0.01',
  },
};

/** An amount in US dollars, the currency of the providers: `2,98 $` or `$2.98`. */
export function formatUsd(amount: number, locale: Locale): string {
  if (amount > 0 && amount < 0.01) return AI_KEY_BUDGET_COPY[locale].lessThanCent;
  const digits = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return locale === 'fr'
    ? `${amount.toLocaleString('fr-FR', digits)}\u00a0$`
    : `$${amount.toLocaleString('en-GB', digits)}`;
}
