import { MODEL_CHOICES } from '@/lib/ai/providers/modelChoices';
import type { Locale } from './locale';

/**
 * The words of the « Paramètres IA » page, in each language. The page reads
 * and writes this browser only, except the credit of a key (aiKeyBudget.ts).
 *
 * The model names and their French hints live in lib/ai/providers/
 * modelChoices.ts, which is not touched: `MODEL_HINTS_EN` gives the English
 * of each hint, and a test checks that none is missing.
 */
export interface AiSettingsCopy {
  /** Locale given to `toLocaleDateString`. */
  dateLocale: string;
  backAria: string;
  title: string;
  introBefore: string;
  privacyLink: string;
  introAfter: string;
  keysTitle: string;
  modelUsed: string;
  modelUsedWith: (provider: string) => string;
  /** Label before the key status, with its colon. */
  status: string;
  configured: string;
  encrypted: string;
  plain: string;
  notConfigured: string;
  edit: string;
  configure: string;
  forget: string;
  modelNotSaved: string;
  payNote: string;
  /** Shown while no key is saved here: a key never follows from one device to another. */
  deviceNote: string;
  /** For a key saved before its provider was withdrawn from the tutor. */
  withdrawn: Readonly<Record<'openai' | 'gemini', string>>;
  consentTitle: string;
  consentActive: string;
  consentVersion: (version: string | number) => string;
  acceptedOn: string;
  expiresOn: string;
  daysLeft: (days: number) => string;
  revoke: string;
  noConsent: string;
}

export const AI_SETTINGS_COPY: Record<Locale, AiSettingsCopy> = {
  fr: {
    dateLocale: 'fr-FR',
    backAria: 'Retour au tableau de bord',
    title: 'Paramètres IA',
    introBefore:
      'Gestion locale de tes clés API et de ton consentement pour le tuteur IA. Rien ne quitte ce navigateur depuis cette page, sauf si tu demandes le crédit d’une clé : elle part alors chez son fournisseur, sans passer par nos serveurs. Détails complets dans la ',
    privacyLink: 'section IA de la politique de confidentialité',
    introAfter: '.',
    keysTitle: 'Clés API par fournisseur',
    modelUsed: 'Modèle utilisé',
    modelUsedWith: (provider) => `avec ${provider}`,
    status: 'Statut :',
    configured: 'Configurée',
    encrypted: 'chiffrée (AES-GCM)',
    plain: 'en clair',
    notConfigured: 'Non configurée',
    edit: 'Changer la clé',
    configure: 'Configurer',
    forget: 'Oublier',
    modelNotSaved:
      'Ton choix n’a pas pu être enregistré : ce navigateur bloque le stockage local. Le modèle coché reste celui qui est utilisé.',
    payNote: 'Tu paies les questions avec ta propre clé, au tarif du fournisseur.',
    deviceNote:
      'Une clé reste sur l’appareil où tu l’ajoutes : ajoute-la aussi sur ton téléphone ou ton ordinateur. La déconnexion efface une clé non chiffrée.',
    withdrawn: {
      openai:
        'OpenAI refuse les appels faits depuis un navigateur : cette clé ne peut pas servir ici, tu peux l’oublier. Les modèles GPT passent par OpenRouter.',
      gemini:
        'Gemini n’est plus proposé : Google interdit son service sur un site que des mineurs peuvent fréquenter. Ta clé n’est plus utilisée ici, tu peux l’oublier.',
    },
    consentTitle: 'Consentement',
    consentActive: 'Consentement actif',
    consentVersion: (version) => `(version ${version})`,
    acceptedOn: 'Accepté le',
    expiresOn: 'expire le',
    daysLeft: (days) => `(${days} jours restants).`,
    revoke: 'Révoquer le consentement',
    noConsent:
      'Aucun consentement actif. Le tuteur IA te le redemandera à la prochaine ouverture du panel.',
  },
  en: {
    dateLocale: 'en-GB',
    backAria: 'Back to the dashboard',
    title: 'AI settings',
    introBefore:
      'Manage your API keys and your consent for the AI tutor locally. Nothing leaves this browser from this page, unless you ask for the credit of a key: it then goes to its provider, without passing through our servers. Full details in the ',
    privacyLink: 'AI section of the privacy policy',
    introAfter: '.',
    keysTitle: 'API keys by provider',
    modelUsed: 'Model in use',
    modelUsedWith: (provider) => `with ${provider}`,
    status: 'Status:',
    configured: 'Configured',
    encrypted: 'encrypted (AES-GCM)',
    plain: 'unencrypted',
    notConfigured: 'Not configured',
    edit: 'Change the key',
    configure: 'Set up',
    forget: 'Forget',
    modelNotSaved:
      'Your choice could not be saved: this browser blocks local storage. The selected model is still the one in use.',
    payNote: 'You pay for the questions with your own key, at the provider’s rate.',
    deviceNote:
      'A key stays on the device where you add it: add it on your phone or computer too. Signing out erases an unencrypted key.',
    withdrawn: {
      openai:
        'OpenAI refuses calls made from a browser: this key cannot be used here, you can forget it. GPT models go through OpenRouter.',
      gemini:
        'Gemini is no longer offered: Google forbids its service on a site that minors may visit. Your key is no longer used here, you can forget it.',
    },
    consentTitle: 'Consent',
    consentActive: 'Consent active',
    consentVersion: (version) => `(version ${version})`,
    acceptedOn: 'Accepted on',
    expiresOn: 'expires on',
    daysLeft: (days) => `(${days} ${days === 1 ? 'day' : 'days'} left).`,
    revoke: 'Withdraw consent',
    noConsent: 'No active consent. The AI tutor will ask you again the next time you open the panel.',
  },
};

/** English of each French model hint of lib/ai/providers/modelChoices.ts. */
export const MODEL_HINTS_EN: Readonly<Record<string, string>> = {
  'Rapide et précis · choix par défaut': 'Fast and accurate · default choice',
  'Le plus économique · environ 20 fois moins cher, suffisant pour les questions simples':
    'Most economical · about 20 times cheaper, enough for simple questions',
  'Réponses plus poussées · bien plus cher : tarif doublé, et il réfléchit davantage':
    'More thorough answers · far more expensive: double the rate, and it thinks longer',
  'OpenAI · réponses claires et courtes': 'OpenAI · clear, short answers',
  'Mistral AI, entreprise française · très bon marché, réponses plus sèches':
    'Mistral AI, a French company · very cheap, drier answers',
  'Entreprise chinoise, hébergeurs américains · très bon marché, indices parfois proches de la solution':
    'Chinese company, US hosts · very cheap, hints sometimes close to the solution',
  'Le moins cher · choix par défaut': 'Cheapest · default choice',
  'Meilleures réponses · plusieurs fois plus cher': 'Better answers · several times more expensive',
};

/** The hint of a model for a reader of `locale`; the French one when no English is known. */
export function localizeModelHint(hint: string, locale: Locale): string {
  if (locale === 'fr') return hint;
  return Object.prototype.hasOwnProperty.call(MODEL_HINTS_EN, hint) ? MODEL_HINTS_EN[hint] : hint;
}

/** Every French hint the page can show (for the tests). */
export function allModelHints(): string[] {
  return Object.values(MODEL_CHOICES).flatMap((choices) => (choices ?? []).map((c) => c.hint));
}

export function formatSettingsDate(ts: number, locale: Locale): string {
  return new Date(ts).toLocaleDateString(AI_SETTINGS_COPY[locale].dateLocale, {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}
