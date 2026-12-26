import type { Locale } from './locale';
import type { EmailLink } from '../../lib/auth/emailLink';

/**
 * The words of signing in: the sign-in window, the date-of-birth step, the
 * return from GitHub or Google, and the pages that ask to sign in first.
 * French is the original; the components read this dictionary in the
 * language of the page.
 */
export interface AuthCopy {
  login: {
    titleLogin: string;
    titleSignup: string;
    close: string;
    checkInbox: string;
    haveAccount: string;
    noAccount: string;
    signIn: string;
    createAccount: string;
    /** Under the sign-in form: creating an account accepts the terms. */
    terms: { before: string; link: string; between: string; privacy: string; after: string };
    createTheAccount: string;
    back: string;
    redirecting: string;
    continueWith: (provider: string) => string;
    orByEmail: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    invalidEmail: string;
    forgotPassword: string;
    nothingReceived: string;
  };
  /** Asking for the link, choosing the new password, and a link that does not work. */
  reset: {
    title: string;
    intro: string;
    emailLabel: string;
    send: string;
    sentTitle: string;
    sentIfAccount: string;
    sentOnce: string;
    sentNothing: string;
  };
  /** The page our emails open: a password to type, then the account opens. */
  password: Record<
    EmailLink['kind'],
    { title: string; intro: string; label: string; button: string; notYou: string; savedTitle: string; saved: string }
  > & {
    account: string;
    replaces: (address: string) => string;
    rule: string;
    show: string;
    hide: string;
    savedElsewhere: string;
    continue: string;
    noneTitle: string;
    none: string;
    notMine: string;
  };
  /** The button that proposes a password, under the field of a new one. */
  suggest: {
    ask: string;
    another: string;
    anotherLabel: string;
    copy: string;
    copyLabel: string;
    copied: string;
    copyRefused: string;
    hide: string;
    show: string;
    keep: string;
    filled: string;
    replaced: string;
  };
  failedLink: {
    title: string;
    reason: string;
    next: string;
    askAgain: string;
    continueAs: (address: string) => string;
  };
  errors: {
    passwordMissing: string;
    passwordTooShort: string;
    passwordTooLong: string;
    wrongCredentials: string;
    notConfirmed: string;
    weakPassword: string;
    samePassword: string;
    tooMany: string;
    sessionOver: string;
    offline: string;
    generic: string;
  };
  ageGate: {
    invalidDate: string;
    canLearn: string;
    whyNot: string;
    nothingLostBefore: string;
    nothingLostStrong: string;
    nothingLostAfter: string;
    continueWithout: string;
    whyLimit: string;
    birthDate: string;
    day: string;
    month: string;
    year: string;
    /** Greyed out in the boxes: shows the order and the four digits of the year. */
    example: { day: string; month: string; year: string };
    help: string;
    next: string;
  };
  callback: { signingIn: string };
  guard: {
    loading: string;
    mustSignIn: string;
    signIn: string;
    backHome: string;
    signedOutTitle: string;
    lessonsStayOpen: string;
    toDashboard: string;
    restricted: string;
    adminsOnly: string;
    backToDashboard: string;
  };
}

export const AUTH_COPY: Record<Locale, AuthCopy> = {
  fr: {
    login: {
      titleLogin: 'Connexion',
      titleSignup: 'Créer un compte',
      close: 'Fermer',
      checkInbox: 'Clique sur le lien reçu par e-mail pour confirmer ton adresse. Ton mot de passe te sera redemandé. Si tu l’ouvres sur un autre appareil, reviens ensuite te connecter ici.',
      haveAccount: 'Déjà un compte ? ',
      noAccount: 'Pas encore de compte ? ',
      signIn: 'Se connecter',
      createAccount: 'Créer un compte',
      terms: { before: "Créer un compte, c'est accepter les ", link: "conditions d'utilisation", between: '. Tes données : ', privacy: 'politique de confidentialité', after: '.' },
      createTheAccount: 'Créer le compte',
      back: 'Retour',
      redirecting: 'Redirection…',
      continueWith: (provider) => `Continuer avec ${provider}`,
      orByEmail: 'ou par e-mail',
      emailPlaceholder: 'email@exemple.com',
      passwordPlaceholder: 'Mot de passe',
      invalidEmail: 'Adresse e-mail invalide',
      forgotPassword: 'Mot de passe oublié ?',
      nothingReceived:
        'Rien reçu ? Regarde dans les courriers indésirables. Si tu as déjà un compte avec cette adresse, aucun message ne part : connecte-toi.',
    },
    reset: {
      title: 'Mot de passe oublié',
      intro: 'Écris l’adresse de ton compte. Tu recevras un lien pour choisir un nouveau mot de passe.',
      emailLabel: 'Ton adresse e-mail',
      send: 'Recevoir le lien',
      sentTitle: 'Regarde ta boîte mail',
      sentIfAccount: 'Si un compte existe avec cette adresse, un lien vient de partir.',
      sentOnce: 'Ouvre-le sur l’appareil que tu veux. Il ne sert qu’une fois.',
      sentNothing:
        'Rien après quelques minutes ? Regarde dans les courriers indésirables, ou réessaie plus tard. Et si ton compte vient de GitHub ou de Google, reviens en arrière et utilise ce bouton.',
    },
    password: {
      signup: {
        title: 'Confirme ton adresse',
        intro: 'Écris ton mot de passe, et ton compte Terminal Learning est ouvert. Tu ne le connais pas ? Choisis-en un autre : l’ancien ne marchera plus.',
        label: 'Mot de passe',
        button: 'Confirmer mon adresse',
        notYou: 'Tu n’as pas créé de compte ? Ferme cette page : rien ne sera confirmé.',
        savedTitle: 'Ton compte est prêt',
        saved: 'La prochaine fois, connecte-toi avec ce mot de passe.',
      },
      recovery: {
        title: 'Choisis un nouveau mot de passe',
        intro: 'Il remplacera l’ancien, et tes autres appareils seront déconnectés.',
        label: 'Nouveau mot de passe',
        button: 'Enregistrer',
        notYou: 'Tu n’as rien demandé ? Ferme cette page : ton mot de passe ne change pas.',
        savedTitle: 'Mot de passe enregistré',
        saved: 'La prochaine fois, connecte-toi avec celui-ci.',
      },
      account: 'Compte :',
      replaces: (address) => `Un compte est déjà ouvert ici (${address}). Il laissera la place à celui de l’e-mail.`,
      rule: 'Au moins 16 caractères, avec ou sans symboles. Le plus simple à retenir : plusieurs mots au hasard, que tu n’utilises nulle part ailleurs.',
      show: 'Afficher',
      hide: 'Masquer',
      savedElsewhere: 'Tes autres appareils ont été déconnectés.',
      continue: 'Continuer',
      noneTitle: 'Te voilà de retour',
      none: 'Ce compte n’a pas de mot de passe, et celui que tu viens d’écrire n’est pas gardé : on y entre avec GitHub ou Google. La prochaine fois, utilise ce bouton.',
      notMine: 'Ce n’est pas mon compte : me déconnecter',
    },
    suggest: {
      ask: 'Propose-moi un mot de passe',
      another: 'Un autre',
      anotherLabel: 'Un autre mot de passe',
      copy: 'Copier',
      copyLabel: 'Copier le mot de passe',
      copied: 'Copié',
      copyRefused: 'Ton navigateur refuse la copie. Sélectionne les mots, puis copie-les.',
      hide: 'Cacher les mots',
      show: 'Revoir les mots',
      keep: 'Il est déjà dans la case. Avant de continuer, note-le sans accents et avec ses tirets, ou garde-le dans un gestionnaire de mots de passe. Sur un ordinateur partagé, ne le copie pas : note-le.',
      filled: 'Un mot de passe est proposé. Il est dans la case, et écrit juste en dessous.',
      replaced: 'Un autre mot de passe a pris la place du précédent, dans la case et en dessous.',
    },
    failedLink: {
      title: 'Ce lien n’est plus valable',
      reason: 'Il a déjà servi, il a expiré, ou un lien plus récent l’a remplacé.',
      next: 'Tu viens de créer ton compte ? Essaie d’abord de te connecter. Si ça ne marche pas, ou si tu as oublié ton mot de passe, demande un nouveau lien.',
      askAgain: 'Recevoir un nouveau lien',
      continueAs: (address) => `Continuer avec ${address}`,
    },
    errors: {
      passwordMissing: 'Écris ton mot de passe.',
      passwordTooShort: 'Il faut au moins 16 caractères : ajoute un mot, tout simplement.',
      passwordTooLong: 'Ce mot de passe est trop long : raccourcis-le.',
      wrongCredentials: 'Adresse ou mot de passe incorrect.',
      notConfirmed: 'Ton adresse n’est pas encore confirmée : clique sur le lien reçu par e-mail.',
      weakPassword: 'Ce mot de passe est trop facile à deviner. Prends plutôt plusieurs mots au hasard.',
      samePassword: 'C’est déjà ton mot de passe actuel. Choisis-en un autre.',
      tooMany: 'Trop d’essais. Attends quelques minutes, puis recommence.',
      sessionOver: 'Le lien a expiré. Demande-en un nouveau.',
      offline: 'Pas de réponse. Vérifie ta connexion à Internet, puis réessaie.',
      generic: 'Ça n’a pas marché. Réessaie dans un moment.',
    },
    ageGate: {
      invalidDate: 'Cette date ne semble pas valide. Vérifie-la : le jour, le mois, puis l’année avec ses quatre chiffres.',
      canLearn: 'Tu peux apprendre sans compte.',
      whyNot:
        "La création d'un compte n'est pas possible avant 13 ans — c'est l'âge du consentement numérique en Belgique.",
      nothingLostBefore: "Rien n'est perdu : ",
      nothingLostStrong: 'tout Terminal Learning fonctionne sans compte',
      nothingLostAfter:
        " — les leçons, le terminal, les exercices. Le compte ne sert qu'à retrouver ta progression sur un autre appareil.",
      continueWithout: 'Continuer sans compte',
      whyLimit: 'Pourquoi cette limite ?',
      birthDate: 'Ta date de naissance',
      day: 'Jour',
      month: 'Mois',
      year: 'Année',
      example: { day: 'JJ', month: 'MM', year: 'AAAA' },
      help: "Elle sert à savoir si un compte peut être créé et n'est jamais envoyée à nos serveurs. Elle peut t'être redemandée dans un nouvel onglet.",
      next: 'Continuer',
    },
    callback: { signingIn: 'Connexion en cours…' },
    guard: {
      loading: 'Chargement…',
      mustSignIn: 'Cette page a besoin d’un compte, gratuit.',
      signIn: 'Se connecter',
      backHome: "Retour à l'accueil",
      signedOutTitle: 'Connecte-toi pour continuer',
      lessonsStayOpen: 'Les leçons, la Référence et ta progression locale restent ouvertes sans compte.',
      toDashboard: 'Tableau de bord',
      restricted: 'Accès réservé',
      adminsOnly: 'Cette page est accessible aux administrateurs uniquement.',
      backToDashboard: 'Retour au tableau de bord',
    },
  },
  en: {
    login: {
      titleLogin: 'Sign in',
      titleSignup: 'Create an account',
      close: 'Close',
      checkInbox: 'Click the link received by email to confirm your address. You will be asked for your password again. If you open it on another device, come back and sign in here afterwards.',
      haveAccount: 'Already have an account? ',
      noAccount: 'No account yet? ',
      signIn: 'Sign in',
      createAccount: 'Create an account',
      terms: { before: 'By creating an account, you accept the ', link: 'terms of use', between: '. Your data: ', privacy: 'privacy policy', after: '.' },
      createTheAccount: 'Create account',
      back: 'Back',
      redirecting: 'Redirecting…',
      continueWith: (provider) => `Continue with ${provider}`,
      orByEmail: 'or by email',
      emailPlaceholder: 'email@example.com',
      passwordPlaceholder: 'Password',
      invalidEmail: 'Invalid email address',
      forgotPassword: 'Forgot your password?',
      nothingReceived:
        'Nothing received? Look in your spam folder. If you already have an account with this address, no message is sent: sign in.',
    },
    reset: {
      title: 'Forgot your password',
      intro: 'Type the address of your account. You will receive a link to choose a new password.',
      emailLabel: 'Your email address',
      send: 'Get the link',
      sentTitle: 'Check your inbox',
      sentIfAccount: 'If an account exists with this address, a link has just been sent.',
      sentOnce: 'Open it on any device. It works only once.',
      sentNothing:
        'Nothing after a few minutes? Look in your spam folder, or try again later. And if your account comes from GitHub or Google, go back and use that button.',
    },
    password: {
      signup: {
        title: 'Confirm your address',
        intro: 'Type your password, and your Terminal Learning account is open. You do not know it? Choose another one: the old one will stop working.',
        label: 'Password',
        button: 'Confirm my address',
        notYou: 'You did not create an account? Close this page: nothing will be confirmed.',
        savedTitle: 'Your account is ready',
        saved: 'Next time, sign in with this password.',
      },
      recovery: {
        title: 'Choose a new password',
        intro: 'It will replace the old one, and your other devices will be signed out.',
        label: 'New password',
        button: 'Save',
        notYou: 'You did not ask for anything? Close this page: your password does not change.',
        savedTitle: 'Password saved',
        saved: 'Next time, sign in with this one.',
      },
      account: 'Account:',
      replaces: (address) => `An account is already open here (${address}). It will give way to the one from the email.`,
      rule: 'At least 16 characters, with or without symbols. The easiest to remember: several random words that you do not use anywhere else.',
      show: 'Show',
      hide: 'Hide',
      savedElsewhere: 'Your other devices have been signed out.',
      continue: 'Continue',
      noneTitle: 'Welcome back',
      none: 'This account has no password, and the one you have just typed is not kept: you sign in with GitHub or Google. Next time, use that button.',
      notMine: 'This is not my account: sign out',
    },
    suggest: {
      ask: 'Suggest a password',
      another: 'Another one',
      anotherLabel: 'Another one, a different password',
      copy: 'Copy',
      copyLabel: 'Copy the password',
      copied: 'Copied',
      copyRefused: 'Your browser does not allow the copy. Select the words, then copy them.',
      hide: 'Hide the words',
      show: 'Show the words',
      keep: 'It is already in the box. Before you go on, write it down with its hyphens, or keep it in a password manager. On a shared computer, do not copy it: write it down.',
      filled: 'A password is suggested. It is in the box, and written just below.',
      replaced: 'Another password has taken the place of the previous one, in the box and below.',
    },
    failedLink: {
      title: 'This link is no longer valid',
      reason: 'It has already been used, it has expired, or a newer link has replaced it.',
      next: 'Just created your account? Try signing in first. If that does not work, or if you forgot your password, ask for a new link.',
      askAgain: 'Get a new link',
      continueAs: (address) => `Continue with ${address}`,
    },
    errors: {
      passwordMissing: 'Type your password.',
      passwordTooShort: 'It takes at least 16 characters: just add a word.',
      passwordTooLong: 'This password is too long: make it shorter.',
      wrongCredentials: 'Wrong address or password.',
      notConfirmed: 'Your address is not confirmed yet: click the link received by email.',
      weakPassword: 'This password is too easy to guess. Take several random words instead.',
      samePassword: 'This is already your current password. Choose another one.',
      tooMany: 'Too many attempts. Wait a few minutes, then try again.',
      sessionOver: 'The link has expired. Ask for a new one.',
      offline: 'No answer. Check your Internet connection, then try again.',
      generic: 'That did not work. Try again in a moment.',
    },
    ageGate: {
      invalidDate: 'This date does not look valid. Check it: the day, the month, then the year with its four digits.',
      canLearn: 'You can learn without an account.',
      whyNot:
        'Creating an account is not possible before the age of 13 — that is the age of digital consent in Belgium.',
      nothingLostBefore: 'Nothing is lost: ',
      nothingLostStrong: 'all of Terminal Learning works without an account',
      nothingLostAfter:
        ' — the lessons, the terminal, the exercises. The account is only there so you can pick up your progress on another device.',
      continueWithout: 'Continue without an account',
      whyLimit: 'Why this limit?',
      birthDate: 'Your date of birth',
      day: 'Day',
      month: 'Month',
      year: 'Year',
      example: { day: 'DD', month: 'MM', year: 'YYYY' },
      help: 'It tells us whether an account can be created and is never sent to our servers. You may be asked again in a new tab.',
      next: 'Continue',
    },
    callback: { signingIn: 'Signing in…' },
    guard: {
      loading: 'Loading…',
      mustSignIn: 'This page needs an account, which is free.',
      signIn: 'Sign in',
      backHome: 'Back to the home page',
      signedOutTitle: 'Sign in to continue',
      lessonsStayOpen: 'The lessons, the Reference and your local progress stay open without an account.',
      toDashboard: 'Dashboard',
      restricted: 'Restricted access',
      adminsOnly: 'This page is open to administrators only.',
      backToDashboard: 'Back to the dashboard',
    },
  },
};
