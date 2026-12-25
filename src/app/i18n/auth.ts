import type { Locale } from './locale';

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
    sentSameBrowser: string;
    sentNothing: string;
    chooseTitle: string;
    chooseFor: string;
    newPassword: string;
    rule: string;
    show: string;
    hide: string;
    save: string;
    keepOld: string;
    savedTitle: string;
    saved: string;
    savedElsewhere: string;
    continue: string;
    noPasswordTitle: string;
    noPassword: string;
    failedTitle: string;
    failedIntro: string;
    failedExpired: string;
    failedBrowser: string;
    askAgain: string;
  };
  errors: {
    passwordTooShort: string;
    passwordTooLong: string;
    wrongCredentials: string;
    notConfirmed: string;
    weakPassword: string;
    samePassword: string;
    tooMany: string;
    sessionOver: string;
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
      checkInbox: 'Clique sur le lien reçu par e-mail pour confirmer ton adresse, puis connecte-toi.',
      haveAccount: 'Déjà un compte ? ',
      noAccount: 'Pas encore de compte ? ',
      signIn: 'Se connecter',
      createAccount: 'Créer un compte',
      createTheAccount: 'Créer le compte',
      back: 'Retour',
      redirecting: 'Redirection…',
      continueWith: (provider) => `Continuer avec ${provider}`,
      orByEmail: 'ou par email',
      emailPlaceholder: 'email@exemple.com',
      passwordPlaceholder: 'Mot de passe (8 car. min.)',
      invalidEmail: 'Email invalide',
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
      sentSameBrowser: 'Ouvre-le ici, dans ce navigateur : ailleurs, il ne marchera pas.',
      sentNothing:
        'Rien après quelques minutes ? Regarde dans les courriers indésirables. Et si ton compte vient de GitHub ou de Google, reviens en arrière et utilise ce bouton.',
      chooseTitle: 'Choisis un nouveau mot de passe',
      chooseFor: 'Pour le compte',
      newPassword: 'Nouveau mot de passe',
      rule: 'Au moins 8 caractères. Prends-en un que tu n’utilises nulle part ailleurs.',
      show: 'Afficher',
      hide: 'Masquer',
      save: 'Enregistrer',
      keepOld: 'Garder l’ancien mot de passe',
      savedTitle: 'Mot de passe changé',
      saved: 'Ton compte est ouvert. La prochaine fois, utilise le nouveau.',
      savedElsewhere: 'Tes autres appareils ont été déconnectés.',
      continue: 'Continuer',
      noPasswordTitle: 'Ton compte est ouvert',
      noPassword:
        'Ce compte s’ouvre avec GitHub ou Google : il n’a pas de mot de passe. La prochaine fois, utilise ce bouton.',
      failedTitle: 'Ce lien ne marche pas ici',
      failedIntro: 'Il y a deux raisons possibles :',
      failedExpired: 'il a expiré, ou il a déjà servi ;',
      failedBrowser: 'il a été demandé depuis un autre appareil ou un autre navigateur.',
      askAgain: 'Recevoir un nouveau lien',
    },
    errors: {
      passwordTooShort: 'Minimum 8 caractères',
      passwordTooLong: 'Ce mot de passe est trop long : reste sous 70 caractères.',
      wrongCredentials: 'Adresse ou mot de passe incorrect.',
      notConfirmed: 'Ton adresse n’est pas encore confirmée : clique sur le lien reçu par e-mail.',
      weakPassword: 'Ce mot de passe est trop facile à deviner. Choisis-en un autre.',
      samePassword: 'C’est déjà ton mot de passe actuel. Choisis-en un autre, ou garde l’ancien.',
      tooMany: 'Trop d’essais. Attends quelques minutes, puis recommence.',
      sessionOver: 'Le lien a expiré. Demande-en un nouveau.',
      generic: 'Ça n’a pas marché. Vérifie ta connexion à Internet, puis réessaie.',
    },
    ageGate: {
      invalidDate: 'Cette date ne semble pas valide. Vérifie-la et réessaie.',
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
      help: "Demandée une seule fois, pour savoir si un compte peut être créé. Elle n'est jamais envoyée à nos serveurs.",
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
      checkInbox: 'Click the link received by email to confirm your address, then sign in.',
      haveAccount: 'Already have an account? ',
      noAccount: 'No account yet? ',
      signIn: 'Sign in',
      createAccount: 'Create an account',
      createTheAccount: 'Create account',
      back: 'Back',
      redirecting: 'Redirecting…',
      continueWith: (provider) => `Continue with ${provider}`,
      orByEmail: 'or by email',
      emailPlaceholder: 'email@example.com',
      passwordPlaceholder: 'Password (min. 8 characters)',
      invalidEmail: 'Invalid email',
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
      sentSameBrowser: 'Open it here, in this browser: it will not work anywhere else.',
      sentNothing:
        'Nothing after a few minutes? Look in your spam folder. And if your account comes from GitHub or Google, go back and use that button.',
      chooseTitle: 'Choose a new password',
      chooseFor: 'For the account',
      newPassword: 'New password',
      rule: 'At least 8 characters. Pick one you do not use anywhere else.',
      show: 'Show',
      hide: 'Hide',
      save: 'Save',
      keepOld: 'Keep the old password',
      savedTitle: 'Password changed',
      saved: 'Your account is open. Next time, use the new one.',
      savedElsewhere: 'Your other devices have been signed out.',
      continue: 'Continue',
      noPasswordTitle: 'Your account is open',
      noPassword:
        'This account opens with GitHub or Google: it has no password. Next time, use that button.',
      failedTitle: 'This link does not work here',
      failedIntro: 'There are two possible reasons:',
      failedExpired: 'it has expired, or it has already been used;',
      failedBrowser: 'it was requested from another device or another browser.',
      askAgain: 'Get a new link',
    },
    errors: {
      passwordTooShort: 'Minimum 8 characters',
      passwordTooLong: 'This password is too long: stay under 70 characters.',
      wrongCredentials: 'Wrong address or password.',
      notConfirmed: 'Your address is not confirmed yet: click the link received by email.',
      weakPassword: 'This password is too easy to guess. Choose another one.',
      samePassword: 'This is already your current password. Choose another one, or keep the old one.',
      tooMany: 'Too many attempts. Wait a few minutes, then try again.',
      sessionOver: 'The link has expired. Ask for a new one.',
      generic: 'That did not work. Check your Internet connection, then try again.',
    },
    ageGate: {
      invalidDate: 'This date does not look valid. Check it and try again.',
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
      help: 'Asked only once, to check whether an account can be created. It is never sent to our servers.',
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
