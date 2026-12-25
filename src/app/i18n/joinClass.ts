import type { Locale } from './locale';

/**
 * The words of the « Rejoindre une classe » page (/app/join), in each
 * language. The invitation link a teacher shares stays `/app/join?code=…`;
 * a reader who came from an English page gets the English page after login.
 *
 * The French messages of lib/hooks/useJoinClass.ts are not touched:
 * `JOIN_ERRORS_EN` gives their English, and a test reads the hook to check
 * that none is missing.
 */
export interface JoinClassCopy {
  metaTitle: string;
  metaDescription: string;
  title: string;
  intro: string;
  codeLabel: string;
  codeHelp: string;
  /** Added to the help line when the link already carried the code. */
  codeHelpConfirm: string;
  privacy: string;
  joining: string;
  join: string;
  cancel: string;
  welcomeTitle: string;
  welcomeText: string;
  alreadyTitle: string;
  alreadyText: string;
  joinedClass: string;
  toDashboard: string;
  joinAnother: string;
}

export const JOIN_COPY: Record<Locale, JoinClassCopy> = {
  fr: {
    metaTitle: 'Rejoindre une classe — Terminal Learning',
    metaDescription:
      'Rejoins la classe de ton enseignant avec le code d’invitation que tu as reçu.',
    title: 'Rejoindre une classe',
    intro: "Entre le code d'invitation que ton enseignant t'a partagé.",
    codeLabel: "Code d'invitation",
    codeHelp: 'Le code fait 12 caractères (lettres et chiffres).',
    codeHelpConfirm: ' Clique sur « Rejoindre » pour confirmer.',
    privacy:
      "En rejoignant la classe, ton enseignant verra ton nom d'affichage (celui de ton compte GitHub ou Google si tu t'es connecté ainsi), les leçons que tu as réussies et leurs dates. Si la classe dépend d'un établissement, son responsable peut le voir aussi. Personne ne voit ton adresse e-mail.",
    joining: 'Rejoindre…',
    join: 'Rejoindre la classe',
    cancel: 'Annuler',
    welcomeTitle: 'Bienvenue dans la classe !',
    welcomeText: 'Ton enseignant voit maintenant les leçons que tu réussis. S’il te donne un devoir, il apparaît sur ton tableau de bord.',
    alreadyTitle: 'Tu fais déjà partie de cette classe',
    alreadyText: 'Pas de problème — tu peux continuer ton apprentissage là où tu t’étais arrêté.',
    joinedClass: 'Classe rejointe',
    toDashboard: 'Voir le tableau de bord',
    joinAnother: 'Rejoindre une autre classe',
  },
  en: {
    metaTitle: 'Join a class — Terminal Learning',
    metaDescription: 'Join your teacher’s class by entering the invitation code they shared with you.',
    title: 'Join a class',
    intro: 'Enter the invitation code your teacher shared with you.',
    codeLabel: 'Invitation code',
    codeHelp: 'The code is 12 characters long (letters and digits).',
    codeHelpConfirm: ' Click “Join the class” to confirm.',
    privacy:
      'When you join the class, your teacher will see your display name (the one from your GitHub or Google account if you signed in that way), the lessons you have passed and their dates. If the class belongs to an institution, the person in charge of it can see this too. Nobody sees your email address.',
    joining: 'Joining…',
    join: 'Join the class',
    cancel: 'Cancel',
    welcomeTitle: 'Welcome to the class!',
    welcomeText: 'Your teacher now sees the lessons you pass. If you get an assignment, it appears on your dashboard.',
    alreadyTitle: 'You are already in this class',
    alreadyText: 'No problem: you can carry on learning where you left off.',
    joinedClass: 'Class joined',
    toDashboard: 'Go to the dashboard',
    joinAnother: 'Join another class',
  },
};

/** What an English reader sees for a message that has no English line. */
const GENERAL_ERROR_EN = 'The class cannot be joined right now. Try again in a moment.';

/** English of each French message of useJoinClass.ts. */
export const JOIN_ERRORS_EN: readonly (readonly [RegExp, string])[] = [
  [/^Connecte-toi pour rejoindre une classe\.$/, 'Sign in to join a class.'],
  [
    /^Entre le code d’invitation que ton prof t’a partagé\.$/,
    'Enter the invitation code your teacher shared with you.',
  ],
  [
    /^Ce code est invalide ou expiré\. Vérifie avec ton enseignant\.$/,
    'This code is invalid or has expired. Check with your teacher.',
  ],
  [
    /^Impossible de rejoindre la classe pour le moment\. Réessaie dans un instant\.$/,
    GENERAL_ERROR_EN,
  ],
  [
    /^Service indisponible pour le moment\. Réessaie dans un instant\.$/,
    'The service is unavailable right now. Try again in a moment.',
  ],
];

/** The message for a reader of `locale`; an unknown message gets the general English line. */
export function localizeJoinError(message: string, locale: Locale): string {
  if (locale === 'fr') return message;
  const rule = JOIN_ERRORS_EN.find(([re]) => re.test(message));
  return rule ? rule[1] : GENERAL_ERROR_EN;
}
