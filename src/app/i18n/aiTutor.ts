import { PROVIDER_QUICK_HELP } from '@/lib/ai/providers/meta';
import type { Provider } from '@/lib/ai/keyManager';
import type { StarterSet } from '@/app/components/ai/parts/TutorStarters';
import type { UseAiTutorErrorCode } from '@/lib/ai/useAiTutor';
import type { Locale } from './locale';

/**
 * The words of the AI tutor panel, in each language: the panel itself, the
 * consent step, the key form, the passphrase prompt, the question box and the
 * conversation. `**…**` marks the words shown in bold (see Rich.tsx).
 *
 * What the model is told (lib/ai/systemPrompt.ts) is not here: the panel only
 * passes it the language of the page. The opening words for a beginner are in
 * aiTutorIntro.ts.
 */
export interface AiTutorCopy {
  panel: {
    openAria: string;
    /** The tutor's name, alone on the first line of the panel. */
    name: string;
    settingsAria: string;
    chooseModel: string;
    fabTitle: string;
    /** Says it is an AI, before the first question and during the conversation (AI Act, article 50). */
    aiNotice: string;
    title: (provider: string, model: string) => string;
    closeAria: string;
    mode: (mode: 'socratic' | 'direct') => string;
    backToSocratic: string;
    forgetKey: string;
    providerAria: string;
    leak: string;
    directOffer: string;
    directYes: string;
    directNo: string;
  };
  consent: {
    title: string;
    intro: string;
    points: [string, string, string];
    detailsBefore: string;
    privacyLink: string;
    detailsAfter: string;
    guideLink: string;
    read: string;
    /** Second box to tick: the tutor is for adults only. */
    adult: string;
    minor: string;
    accept: string;
    validityBefore: string;
    validityAfter: string;
  };
  keySetup: {
    formAria: (provider: string) => string;
    paste: (provider: string) => string;
    keyLabel: (provider: string) => string;
    encrypt: string;
    encryptHint: string;
    logoutNote: string;
    passphraseLabel: (min: number) => string;
    confirmLabel: string;
    lostWarning: string;
    saving: string;
    save: string;
    empty: string;
    mismatch: (provider: string, prefix: string) => string;
    saveFailed: string;
    storageBlocked: string;
    footBefore: string;
    privacyLink: string;
    providerHelp: Readonly<Record<Provider, string>>;
  };
  passphrase: {
    heading: string;
    body: string;
    label: string;
    unlock: string;
    wrong: string;
  };
  input: { placeholder: string; aria: string; send: string; stop: string };
  list: {
    empty: string;
    emptyPlatform: string;
    knowsLesson: string;
    startersAria: string;
    /** Questions to tap when the conversation is empty. */
    starters: Readonly<Record<StarterSet, readonly string[]>>;
    logAria: string;
    thinking: string;
  };
  badge: {
    title: (remaining: number) => string;
    aria: (remaining: number, total: number) => string;
    ariaReset: (remaining: number, total: number) => string;
    label: (remaining: number, total: number) => string;
    resetTitle: string;
  };
}

export const AI_TUTOR_COPY: Record<Locale, AiTutorCopy> = {
  fr: {
    panel: {
      openAria: 'Ouvrir le tuteur IA (Ctrl+I)',
      name: 'Tuteur IA',
      settingsAria: 'Réglages du tuteur',
      chooseModel: 'Choisir le modèle',
      fabTitle: 'Tuteur IA — Ctrl+I',
      aiNotice: 'Tu parles à une IA, pas à une personne. Elle peut se tromper : vérifie ses réponses.',
      title: (provider, model) => `Tuteur IA — ${provider} • ${model}`,
      closeAria: 'Fermer le tuteur IA',
      mode: (mode) => (mode === 'socratic' ? 'Il te guide par des questions' : 'Il répond directement'),
      backToSocratic: 'revenir aux questions',
      forgetKey: 'Oublier ma clé',
      providerAria: 'Fournisseur IA',
      leak: "⚠️ Le modèle a tenté d'inclure une clé API dans sa réponse. Elle a été retirée. Pense à révoquer toute clé que tu lui aurais montrée.",
      directOffer: 'Tu préfères une explication directe, sans question ?',
      directYes: 'Oui, juste cette fois',
      directNo: 'Continuer avec des questions',
    },
    consent: {
      title: 'Consentement Tuteur IA',
      intro: "Avant d'utiliser le tuteur IA, j'ai besoin que tu confirmes trois points importants :",
      points: [
        'Ta clé API reste stockée sur **ce navigateur uniquement**. Aucun serveur Terminal Learning ne la voit.',
        'Tes questions sont envoyées **directement au fournisseur choisi** (Anthropic, ou OpenRouter qui les transmet à l’hébergeur du modèle), avec le texte de la leçon ouverte et les derniers messages de la conversation. Si tu es enseignant ou administrateur, ce rôle est indiqué aussi. Ce que tu tapes dans le terminal, ton profil et ta progression ne sont pas envoyés.',
        'Tu peux supprimer ta clé à tout moment via le bouton « Oublier ma clé ».',
      ],
      detailsBefore: 'Détails complets dans la ',
      privacyLink: 'section IA de la politique de confidentialité',
      detailsAfter: '. Pas sûr·e du fournisseur à choisir ? ',
      guideLink: 'Lire le guide démarrage (5 min) →',
      read: "**J'ai lu et compris** les trois points ci-dessus.",
      adult: "**J'ai 18 ans ou plus.**",
      minor:
        'OpenRouter, le fournisseur conseillé, demande 18 ans. Si tu es plus jeune, les leçons, les exercices et le terminal te sont ouverts en entier, sans le tuteur.',
      accept: 'Accepter et utiliser le tuteur IA',
      validityBefore: 'Ton consentement est valable **12 mois** et peut être **révoqué à tout moment** depuis la page ',
      validityAfter:
        ". Le bouton « Oublier ma clé », dans les réglages du tuteur, ne fait que **supprimer la clé API** ; il ne révoque pas l'enregistrement du consentement (utilise la page paramètres pour ça).",
    },
    keySetup: {
      formAria: (provider) => `Configuration de la clé ${provider}`,
      paste: (provider) => `Colle ta clé **${provider}** ci-dessous. Préfixe attendu : `,
      keyLabel: (provider) => `Clé API ${provider}`,
      encrypt: 'Chiffrer cette clé avec une passphrase',
      encryptHint: '(recommandé pour les clés payantes)',
      logoutNote:
        'Chiffrée, ta clé reste sur cet appareil après une déconnexion. Non chiffrée, la déconnexion l’efface. Garde-en une copie dans un gestionnaire de mots de passe : souvent, le fournisseur ne la montre qu’une fois. Sans compte, elle reste jusqu’à ce que tu l’oublies.',
      passphraseLabel: (min) => `Passphrase (≥ ${min} caractères)`,
      confirmLabel: 'Confirme la passphrase',
      lostWarning:
        '⚠️ La passphrase ne peut **pas** être récupérée. Si tu la perds, tu devras supprimer la clé chiffrée et en saisir une nouvelle.',
      saving: 'Sauvegarde…',
      save: 'Enregistrer',
      empty: 'La clé est vide.',
      mismatch: (provider, prefix) => `Cette clé ne correspond pas au provider ${provider} (préfixe attendu : ${prefix}).`,
      saveFailed: 'Erreur lors de la sauvegarde.',
      storageBlocked:
        "Ton navigateur refuse d'enregistrer la clé : le stockage du site est bloqué ou plein. Autorise les données de ce site (cookies et stockage) dans les réglages du navigateur, puis réessaie.",
      footBefore:
        'Ta clé reste sur ce navigateur uniquement. Aucun serveur Terminal Learning ne la voit. Les questions sont envoyées **directement** au provider choisi. Plus de détails dans la ',
      privacyLink: 'section IA de la politique de confidentialité',
      providerHelp: PROVIDER_QUICK_HELP,
    },
    passphrase: {
      heading: '🔒 Clé chiffrée — passphrase requise',
      body: "Tu as configuré ta clé API en mode chiffré (AES-GCM + PBKDF2). Tape ta passphrase pour la déverrouiller pour cette session. Elle n'est jamais stockée — uniquement gardée en mémoire tant que le tuteur reste ouvert.",
      label: 'Passphrase',
      unlock: 'Déverrouiller',
      wrong:
        'Si la passphrase est incorrecte, le tuteur ne pourra pas répondre. Clique alors sur « Oublier ma clé » pour en reconfigurer une nouvelle.',
    },
    input: {
      placeholder: 'Pose ta question…',
      aria: 'Question pour le tuteur IA',
      send: 'Envoyer',
      stop: 'Arrêter la réponse',
    },
    list: {
      empty: 'Une question sur cette leçon ?',
      emptyPlatform: 'Une question sur le terminal ou sur le site ?',
      knowsLesson: "J'ai la leçon sous les yeux. Pour l'exercice, je t'aide à trouver, sans te donner la commande.",
      startersAria: 'Exemples de questions',
      starters: {
        lesson: [
          'Explique-moi cette leçon avec des mots simples.',
          'À quoi ça sert dans la vraie vie ?',
          "Je bloque sur l'exercice, par où commencer ?",
        ],
        lessonNoExercise: ['Explique-moi cette leçon avec des mots simples.', 'À quoi ça sert dans la vraie vie ?'],
        platform: [
          "C'est quoi un terminal, en deux phrases ?",
          'Par quel module commencer ?',
          'Quel parcours métier pour débuter en informatique ?',
        ],
        teacher: [
          'Comment créer une classe et inviter mes élèves ?',
          'Comment évaluer un élève ?',
          'Quels modules pour une première séance ?',
        ],
      },
      thinking: 'Le tuteur réfléchit…',
      logAria: 'Conversation avec le tuteur IA',
    },
    badge: {
      title: (remaining) => `${remaining} questions restantes pour cette session (compteur côté navigateur uniquement)`,
      aria: (remaining, total) => `Requêtes restantes : ${remaining} sur ${total}`,
      ariaReset: (remaining, total) => `Requêtes restantes : ${remaining} sur ${total}. Cliquer pour réinitialiser.`,
      label: (remaining, total) => `${remaining}/${total} restantes`,
      resetTitle:
        'Cliquer pour réinitialiser le compteur local (filet de sécurité — utile si tu as enchaîné des tests qui échouent)',
    },
  },
  en: {
    panel: {
      openAria: 'Open the AI tutor (Ctrl+I)',
      name: 'AI tutor',
      settingsAria: 'Tutor settings',
      chooseModel: 'Choose the model',
      fabTitle: 'AI tutor — Ctrl+I',
      aiNotice: 'You are talking to an AI, not to a person. It can be wrong: check its answers.',
      title: (provider, model) => `AI tutor — ${provider} • ${model}`,
      closeAria: 'Close the AI tutor',
      mode: (mode) => (mode === 'socratic' ? 'It guides you with questions' : 'It answers directly'),
      backToSocratic: 'back to questions',
      forgetKey: 'Forget my key',
      providerAria: 'AI provider',
      leak: '⚠️ The model tried to include an API key in its answer. It has been removed. Remember to revoke any key you may have shown it.',
      directOffer: 'Would you rather have a direct explanation, with no question?',
      directYes: 'Yes, just this once',
      directNo: 'Carry on with questions',
    },
    consent: {
      title: 'AI tutor consent',
      intro: 'Before you use the AI tutor, I need you to confirm three important points:',
      points: [
        'Your API key stays stored in **this browser only**. No Terminal Learning server sees it.',
        'Your questions are sent **directly to the provider you chose** (Anthropic, or OpenRouter, which passes them to the host of the model), with the text of the open lesson and the latest messages of the conversation. If you are a teacher or an administrator, that role is mentioned too. What you type in the terminal, your profile and your progress are not sent.',
        'You can delete your key at any time with the “Forget my key” button.',
      ],
      detailsBefore: 'Full details in the ',
      privacyLink: 'AI section of the privacy policy',
      detailsAfter: '. Not sure which provider to choose? ',
      guideLink: 'Read the getting-started guide (5 min) →',
      read: '**I have read and understood** the three points above.',
      adult: '**I am 18 or older.**',
      minor:
        'OpenRouter, the provider we suggest, requires you to be 18. If you are younger, the lessons, the exercises and the terminal are fully open to you, without the tutor.',
      accept: 'Accept and use the AI tutor',
      validityBefore: 'Your consent is valid for **12 months** and can be **withdrawn at any time** from the ',
      validityAfter:
        ' page. The “Forget my key” button, in the tutor settings, only **deletes the API key**; it does not withdraw the consent you recorded (use the settings page for that).',
    },
    keySetup: {
      formAria: (provider) => `${provider} key setup`,
      paste: (provider) => `Paste your **${provider}** key below. Expected prefix: `,
      keyLabel: (provider) => `${provider} API key`,
      encrypt: 'Encrypt this key with a passphrase',
      encryptHint: '(recommended for paid keys)',
      logoutNote:
        'Encrypted, your key stays on this device after you sign out. Unencrypted, signing out erases it. Keep a copy in a password manager: providers often show it only once. Without an account, it stays until you forget it.',
      passphraseLabel: (min) => `Passphrase (≥ ${min} characters)`,
      confirmLabel: 'Confirm the passphrase',
      lostWarning:
        '⚠️ The passphrase **cannot** be recovered. If you lose it, you will have to delete the encrypted key and enter a new one.',
      saving: 'Saving…',
      save: 'Save',
      empty: 'The key is empty.',
      mismatch: (provider, prefix) => `This key does not match the ${provider} provider (expected prefix: ${prefix}).`,
      saveFailed: 'Error while saving.',
      storageBlocked:
        'Your browser refuses to save the key: storage for this site is blocked or full. Allow this site’s data (cookies and storage) in the browser settings, then try again.',
      footBefore:
        'Your key stays in this browser only. No Terminal Learning server sees it. Questions are sent **directly** to the provider you chose. More details in the ',
      privacyLink: 'AI section of the privacy policy',
      providerHelp: {
        openrouter:
          '🔄 A single key for many models. Mind the cost: depending on the model used (its name is shown at the top of the panel), each exchange may be deducted from your OpenRouter credit.',
        anthropic: '🧠 Claude (Anthropic) — high-quality reasoning, excellent at code. Paid: Anthropic credit required.',
        openai: '⚠️ Direct OpenAI access refuses requests from the browser (CORS). Use OpenRouter instead to reach GPT-4o-mini & co.',
        gemini:
          '✨ Gemini (Google) — a Google AI Studio key is enough. Google offers a limited free quota; beyond it, usage is paid.',
      },
    },
    passphrase: {
      heading: '🔒 Encrypted key — passphrase required',
      body: 'You set up your API key in encrypted mode (AES-GCM + PBKDF2). Type your passphrase to unlock it for this session. It is never stored — only kept in memory while the tutor stays open.',
      label: 'Passphrase',
      unlock: 'Unlock',
      wrong:
        'If the passphrase is wrong, the tutor will not be able to answer. In that case, click “Forget my key” to set up a new one.',
    },
    input: {
      placeholder: 'Ask your question…',
      aria: 'Question for the AI tutor',
      send: 'Send',
      stop: 'Stop the answer',
    },
    list: {
      empty: 'A question about this lesson?',
      emptyPlatform: 'A question about the terminal or the site?',
      knowsLesson: 'I have the lesson in front of me. For the exercise, I help you find it, without giving you the command.',
      startersAria: 'Example questions',
      starters: {
        lesson: [
          'Explain this lesson to me in simple words.',
          'What is it for in real life?',
          'I am stuck on the exercise, where do I start?',
        ],
        lessonNoExercise: ['Explain this lesson to me in simple words.', 'What is it for in real life?'],
        platform: [
          'What is a terminal, in two sentences?',
          'Which module should I start with?',
          'Which career path is best for starting out in IT?',
        ],
        teacher: [
          'How do I create a class and invite my pupils?',
          'How do I evaluate a pupil?',
          'Which modules for a first session?',
        ],
      },
      thinking: 'The tutor is thinking…',
      logAria: 'Conversation with the AI tutor',
    },
    badge: {
      title: (remaining) => `${remaining} questions left for this session (counter kept in the browser only)`,
      aria: (remaining, total) => `Requests left: ${remaining} out of ${total}`,
      ariaReset: (remaining, total) => `Requests left: ${remaining} out of ${total}. Click to reset.`,
      label: (remaining, total) => `${remaining}/${total} left`,
      resetTitle: 'Click to reset the local counter (safety net — useful after a run of failing tests)',
    },
  },
};

/**
 * English of the message shown for each error of the tutor. A French page
 * shows the message of lib/ai/useAiTutor.ts, which is in French.
 */
export const AI_TUTOR_ERRORS_EN: Readonly<Record<UseAiTutorErrorCode, string>> = {
  no_consent: 'Accept the terms of the tutor first.',
  no_key: 'No key saved for this provider.',
  wrong_passphrase: 'This passphrase does not open your key. Try again.',
  rate_limited_local: 'Too many questions in a short time. Wait a few minutes.',
  invalid_input: 'Your question was blocked by the safety filter. Rephrase it.',
  key_in_question: 'Your question contains an API key: it was not sent. Remove the key, then send your question again.',
  invalid_key: 'The provider refused your key. Check it, or save a new one.',
  rate_limited: 'The provider is getting too many requests. Try again in a moment.',
  quota_exceeded:
    'Credit or quota used up on this key. Top up your account with the provider (for OpenRouter: openrouter.ai/credits), or try another provider.',
  model_unavailable: 'This model is not available. Choose another one in the tutor settings.',
  blocked:
    'The provider refused this question, often because of its safety filter. Rephrase it, or choose another model in the tutor settings.',
  network: 'The provider cannot be reached. Check your connection.',
  server_error: 'The provider has a problem on its side. Try again later.',
  no_answer: 'The tutor did not answer. Rephrase your question or try another model.',
  unknown: 'Something went wrong. Please try again.',
};

/** The error line of the panel: on an English page the fixed English text of its code; otherwise the message untouched. */
export function localizeTutorError(code: string, message: string, locale: Locale): string {
  if (locale === 'fr') return message;
  return Object.prototype.hasOwnProperty.call(AI_TUTOR_ERRORS_EN, code) ? AI_TUTOR_ERRORS_EN[code as UseAiTutorErrorCode] : message;
}

/** English of each message lib/ai/passphrase.ts can answer. */
export const PASSPHRASE_ERRORS_EN: readonly (readonly [RegExp, string])[] = [
  [/^Passphrase requise pour déverrouiller la clé chiffrée\.$/, 'Passphrase required to unlock the encrypted key.'],
  [/^Passphrase requise\.$/, 'Passphrase required.'],
  [/^La passphrase doit faire au moins (\d+) caractères\.$/, 'The passphrase must be at least $1 characters long.'],
  [/^Les deux passphrases ne correspondent pas\.$/, 'The two passphrases do not match.'],
];

/** A passphrase message in the language of the page; anything else is returned untouched. */
export function localizePassphraseError(message: string, locale: Locale): string {
  if (locale === 'fr') return message;
  for (const [french, english] of PASSPHRASE_ERRORS_EN) {
    if (french.test(message)) return message.replace(french, english);
  }
  return message;
}
