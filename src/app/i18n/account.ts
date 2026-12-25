import type { SupportTicketStatus, SupportTicketType } from '@/app/types/database';
import type { Locale } from './locale';

/**
 * The words of the account pages, in each language: « Mon profil »
 * (/app/profile), its classes and teacher-access block, and « Mes
 * signalements » (/app/support).
 *
 * The messages that lib/hooks/useMyClassesAndRequest.ts and
 * lib/hooks/useMySupportTickets.ts answer are French: ACCOUNT_ERRORS_EN gives
 * the English of each one, and a test reads those files to refuse a message
 * without translation.
 */
export interface AccountCopy {
  /** BCP 47 tag used to write dates. */
  dateLocale: string;
  profile: {
    viaGithub: string;
    viaGoogle: string;
    viaEmail: string;
    mustSignIn: string;
    backHome: string;
    user: string;
    nameEmpty: string;
    nameTooLong: string;
    nameInvalid: string;
    unavailable: string;
    network: string;
    pageTitle: string;
    pageDescription: string;
    backDashboard: string;
    heading: string;
    intro: string;
    introSoon: string;
    identity: string;
    displayName: string;
    saving: string;
    save: string;
    cancel: string;
    editAria: string;
    edit: string;
    terminalName: {
      heading: string;
      label: string;
      hint: string;
      unusable: string;
      preview: string;
      save: string;
      saving: string;
      saved: string;
      error: string;
    };
    envHeading: string;
    envHint: string;
    settings: string;
    aiSettings: string;
    aiSettingsText: string;
    advanced: string;
    advancedText: string;
  };
  teaching: {
    myClasses: string;
    noClassBefore: string;
    joinLink: string;
    joinedOn: (day: string) => string;
    closed: string;
    confirmLeaveAria: (name: string) => string;
    confirmLeave: string;
    stayAria: (name: string) => string;
    cancel: string;
    leaveAria: (name: string) => string;
    leave: string;
    leaveNote: string;
    teacherSpace: string;
    hasAccess: string;
    myTeacherClasses: string;
    runsInstitution: string;
    institutionSpace: string;
    pending: (day: string | null) => string;
    yourNote: (note: string) => string;
    confirmWithdraw: string;
    withdraw: string;
    pitch: string;
    iAmTeacher: string;
    nameLabel: string;
    nameHelp: string;
    requestSent: string;
    schoolJoined: string;
    noteLabel: string;
    notePlaceholder: string;
    noteHelp: (min: number, max: number, count: number) => string;
    send: string;
    school: (name: string) => string;
    pendingAt: (school: string) => string;
    codeLabel: string;
    codeHelp: string;
    joinSchoolLabel: string;
    joinSchoolHelp: string;
    joinSchool: string;
  };
  tickets: {
    mustSignIn: string;
    backHome: string;
    pageTitle: string;
    heading: string;
    intro: string;
    loading: string;
    empty: string;
    emptyHint: string;
    attached: string;
    resolvedOn: (when: string) => string;
    isNew: string;
    /** One sentence on where the report stands. */
    progress: Record<SupportTicketStatus, string>;
    reply: string;
    repliedOn: (when: string) => string;
    types: Record<SupportTicketType, string>;
    statuses: Record<SupportTicketStatus, string>;
  };
}

export const ACCOUNT_COPY: Record<Locale, AccountCopy> = {
  fr: {
    dateLocale: 'fr-FR',
    profile: {
      viaGithub: 'Connecté via GitHub',
      viaGoogle: 'Connecté via Google',
      viaEmail: 'Connecté par email',
      mustSignIn: 'Ta page de profil a besoin d’un compte, gratuit.',
      backHome: "Retour à l'accueil",
      user: 'Utilisateur',
      nameEmpty: 'Le nom ne peut pas être vide',
      nameTooLong: 'Maximum 50 caractères',
      nameInvalid: 'Nom invalide',
      unavailable: 'Service indisponible.',
      network: 'Erreur réseau, réessayez.',
      pageTitle: 'Mon profil — Terminal Learning',
      pageDescription: 'Profil utilisateur Terminal Learning — identité, environnement, paramètres IA.',
      backDashboard: 'Retour au tableau de bord',
      heading: 'Mon profil',
      intro: 'Informations de compte, environnement actif et paramètres.',
      introSoon: 'Export de données et suppression de compte bientôt disponibles.',
      identity: 'Identité',
      displayName: 'Nom affiché',
      saving: 'Enregistrement…',
      save: 'Enregistrer',
      cancel: 'Annuler',
      editAria: 'Modifier le nom affiché',
      edit: 'Modifier',
      terminalName: {
        heading: 'Pseudo dans le terminal',
        label: 'Ton nom dans le terminal (facultatif)',
        hint: "Lettres sans accent, chiffres et tirets, 16 caractères au plus. Laisse vide pour utiliser ton prénom. Il ne change pas le nom de tes attestations.",
        unusable: 'Il faut au moins une lettre de a à z, et un autre nom que « user ».',
        preview: 'Ton terminal affichera :',
        save: 'Enregistrer le pseudo',
        saving: 'Enregistrement…',
        saved: 'Pseudo enregistré.',
        error: "Le pseudo n'a pas pu être enregistré. Réessaie dans un instant.",
      },
      envHeading: 'Environnement actif',
      envHint: 'Modifier dans la barre latérale',
      settings: 'Paramètres',
      aiSettings: 'Paramètres IA',
      aiSettingsText: 'Gérer les clés API par fournisseur et le consentement RGPD',
      advanced: 'Préférences avancées',
      advancedText: 'Notifications, langue, danger zone — bientôt disponible',
    },
    teaching: {
      myClasses: 'Mes classes',
      noClassBefore: "Tu n'as rejoint aucune classe. Ton enseignant te donne un code ou un lien : ",
      joinLink: 'rejoindre une classe',
      joinedOn: (day) => `Rejointe le ${day}`,
      closed: 'Fermée',
      confirmLeaveAria: (name) => `Confirmer : quitter la classe ${name}`,
      confirmLeave: 'Confirmer : quitter',
      stayAria: (name) => `Rester dans la classe ${name}`,
      cancel: 'Annuler',
      leaveAria: (name) => `Quitter la classe ${name}`,
      leave: 'Quitter',
      leaveNote: 'Quitter une classe retire ton nom de son suivi. Ta progression à toi ne bouge pas.',
      teacherSpace: 'Espace enseignant',
      hasAccess: "Tu as accès à l'espace enseignant.",
      myTeacherClasses: 'Mes classes enseignant',
      runsInstitution: 'Tu administres un établissement.',
      institutionSpace: 'Espace établissement',
      pending: (day) => `Ta demande est en cours d'examen${day ? ` depuis le ${day}` : ''}.`,
      yourNote: (note) => `Ta note : « ${note} »`,
      confirmWithdraw: 'Confirmer le retrait de la demande',
      withdraw: 'Retirer ma demande',
      pitch: "Tu enseignes ou tu formes ? Demande l'accès enseignant pour créer des classes et suivre tes élèves.",
      iAmTeacher: 'Je suis enseignant',
      nameLabel: 'Ton nom',
      nameHelp: 'Prénom et nom, comme tes collègues les connaissent. Il s’affiche aussi dans ta page Profil.',
      requestSent: 'Ta demande est envoyée.',
      schoolJoined: 'Ton compte est relié à l’école.',
      noteLabel: 'Où et quoi enseignes-tu ?',
      notePlaceholder: 'Ex. : professeure d’informatique, Athénée de Liège, 5e et 6e secondaire',
      noteHelp: (min, max, count) =>
        `${min} à ${max} caractères (${count}). Cette note et ton nom sont lus par la personne qui valide les demandes (l'équipe Terminal Learning, ou l'administrateur de ton établissement s'il est inscrit). N'y mets ni adresse ni numéro de téléphone.`,
      send: 'Envoyer ma demande',
      school: (name) => `Ton école : ${name}`,
      pendingAt: (school) => `C’est l’administrateur de ${school} qui l’examine.`,
      codeLabel: 'Code de l’école (facultatif)',
      codeHelp:
        'Il commence par EC et vient de la personne qui gère Terminal Learning dans ton école. Ta demande lui arrive alors directement : elle voit ton adresse e-mail tant que ta demande attend, et pourra te retirer l’accès enseignant si tu quittes l’école. Sans code, laisse vide.',
      joinSchoolLabel: 'Code de l’école',
      joinSchoolHelp:
        'Ton école t’a donné un code qui commence par EC ? Il relie ton compte à l’école : les classes que tu créeras ensuite lui appartiendront, et la personne qui la gère pourra te retirer l’accès enseignant. Si ta demande attend encore, elle voit ton adresse e-mail et ta note jusqu’à sa réponse.',
      joinSchool: 'Rejoindre l’école',
    },
    tickets: {
      mustSignIn: 'Tes signalements sont liés à ton compte, gratuit.',
      backHome: "Retour à l'accueil",
      pageTitle: 'Mes signalements — Terminal Learning',
      heading: 'Mes signalements',
      intro: 'Les bugs, suggestions et questions que tu nous as envoyés, leur statut et nos réponses.',
      loading: 'Chargement…',
      empty: "Aucun signalement pour l'instant.",
      emptyHint: 'Utilise « Aide & feedback » dans le menu pour nous signaler un bug ou une idée.',
      attached: 'Capture jointe',
      resolvedOn: (when) => `Résolu le ${when}`,
      isNew: 'Nouveau',
      progress: {
        open: 'Bien reçu. Tu verras ici quand on le prend en compte.',
        in_progress: "C'est pris en compte, on s'en occupe.",
        resolved: "C'est réglé. Merci pour ton aide !",
        closed: 'Ce signalement est clos.',
      },
      reply: 'Notre réponse',
      repliedOn: (when) => `le ${when}`,
      types: { bug: 'Bug', suggestion: 'Suggestion', question: 'Question' },
      statuses: { open: 'En attente', in_progress: 'En cours', resolved: 'Résolu', closed: 'Fermé' },
    },
  },
  en: {
    dateLocale: 'en-GB',
    profile: {
      viaGithub: 'Signed in with GitHub',
      viaGoogle: 'Signed in with Google',
      viaEmail: 'Signed in by email',
      mustSignIn: 'Your profile page needs an account, which is free.',
      backHome: 'Back to the home page',
      user: 'User',
      nameEmpty: 'The name cannot be empty',
      nameTooLong: 'Maximum 50 characters',
      nameInvalid: 'Invalid name',
      unavailable: 'Service unavailable.',
      network: 'Network error, try again.',
      pageTitle: 'My profile — Terminal Learning',
      pageDescription: 'Terminal Learning user profile — identity, environment, AI settings.',
      backDashboard: 'Back to the dashboard',
      heading: 'My profile',
      intro: 'Account information, active environment and settings.',
      introSoon: 'Data export and account deletion coming soon.',
      identity: 'Identity',
      displayName: 'Display name',
      saving: 'Saving…',
      save: 'Save',
      cancel: 'Cancel',
      editAria: 'Edit the display name',
      edit: 'Edit',
      terminalName: {
        heading: 'Terminal nickname',
        label: 'Your name in the terminal (optional)',
        hint: 'Unaccented letters, digits and hyphens, 16 characters at most. Leave it empty to use your first name. It does not change the name on your certificates.',
        unusable: 'It needs at least one letter from a to z, and a name other than “user”.',
        preview: 'Your terminal will show:',
        save: 'Save the nickname',
        saving: 'Saving…',
        saved: 'Nickname saved.',
        error: 'The nickname could not be saved. Try again in a moment.',
      },
      envHeading: 'Active environment',
      envHint: 'Change it in the sidebar',
      settings: 'Settings',
      aiSettings: 'AI settings',
      aiSettingsText: 'Manage API keys by provider and GDPR consent',
      advanced: 'Advanced preferences',
      advancedText: 'Notifications, language, danger zone — coming soon',
    },
    teaching: {
      myClasses: 'My classes',
      noClassBefore: 'You have not joined any class. Your teacher will give you a code or a link: ',
      joinLink: 'join a class',
      joinedOn: (day) => `Joined on ${day}`,
      closed: 'Closed',
      confirmLeaveAria: (name) => `Confirm: leave the class ${name}`,
      confirmLeave: 'Confirm: leave',
      stayAria: (name) => `Stay in the class ${name}`,
      cancel: 'Cancel',
      leaveAria: (name) => `Leave the class ${name}`,
      leave: 'Leave',
      leaveNote: 'Leaving a class removes your name from its tracking. Your own progress does not change.',
      teacherSpace: 'Teacher space',
      hasAccess: 'You have access to the teacher space.',
      myTeacherClasses: 'My classes as a teacher',
      runsInstitution: 'You administer an institution.',
      institutionSpace: 'Institution space',
      pending: (day) => (day ? `Your request has been under review since ${day}.` : 'Your request is under review.'),
      yourNote: (note) => `Your note: “${note}”`,
      confirmWithdraw: 'Confirm withdrawal of the request',
      withdraw: 'Withdraw my request',
      pitch: 'Do you teach or train? Request teacher access to create classes and track your students.',
      iAmTeacher: 'I am a teacher',
      nameLabel: 'Your name',
      nameHelp: 'First and last name, as your colleagues know them. It also shows on your Profile page.',
      requestSent: 'Your request is sent.',
      schoolJoined: 'Your account is linked to the school.',
      noteLabel: 'Where and what do you teach?',
      notePlaceholder: 'E.g. computing teacher, Athénée de Liège, 5th and 6th year of secondary school',
      noteHelp: (min, max, count) =>
        `${min} to ${max} characters (${count}). This note and your name are read by the person who approves requests (the Terminal Learning team, or the administrator of your institution if it is registered). Do not put an address or a phone number in it.`,
      send: 'Send my request',
      school: (name) => `Your school: ${name}`,
      pendingAt: (school) => `The administrator of ${school} is reviewing it.`,
      codeLabel: 'School code (optional)',
      codeHelp:
        'It starts with EC and comes from the person who manages Terminal Learning at your school. Your request then goes straight to them: they see your email address while your request is waiting, and can remove your teacher access if you leave the school. No code? Leave it empty.',
      joinSchoolLabel: 'School code',
      joinSchoolHelp:
        'Did your school give you a code starting with EC? It links your account to the school: the classes you create afterwards will belong to it, and the person who manages it can remove your teacher access. If your request is still waiting, they see your email address and your note until they answer.',
      joinSchool: 'Join the school',
    },
    tickets: {
      mustSignIn: 'Your reports are tied to your account, which is free.',
      backHome: 'Back to the home page',
      pageTitle: 'My reports — Terminal Learning',
      heading: 'My reports',
      intro: 'The bugs, suggestions and questions you sent us, their status and our replies.',
      loading: 'Loading…',
      empty: 'No reports yet.',
      emptyHint: 'Use “Help & feedback” in the menu to tell us about a bug or an idea.',
      attached: 'Screenshot attached',
      resolvedOn: (when) => `Resolved on ${when}`,
      isNew: 'New',
      progress: {
        open: 'Received. You will see here when we take it on.',
        in_progress: 'We have taken it on and are working on it.',
        resolved: 'It is sorted. Thank you for your help!',
        closed: 'This report is closed.',
      },
      reply: 'Our reply',
      repliedOn: (when) => `on ${when}`,
      types: { bug: 'Bug', suggestion: 'Suggestion', question: 'Question' },
      statuses: { open: 'Pending', in_progress: 'In progress', resolved: 'Resolved', closed: 'Closed' },
    },
  },
};

/**
 * English of each message the account hooks can answer. A message that is
 * not in this table (one sent by the database service) is shown as it is.
 */
export const ACCOUNT_ERRORS_EN: readonly (readonly [RegExp, string])[] = [
  [/^L’action n’a pas abouti\. Vérifie ta connexion, puis réessaie\.$/, 'That did not work. Check your connection, then try again.'],
  [
    /^Impossible de charger tes classes et ta demande\. Recharge la page pour réessayer\.$/,
    'Your classes and your request could not be loaded. Reload the page to try again.',
  ],
  [/^Ta note doit faire entre (\d+) et (\d+) caractères\.$/, 'Your note must be between $1 and $2 characters.'],
  [
    /^Ce code d’école n’existe pas, ou a été remplacé\. Demande le code actuel à ton école\.$/,
    'This school code does not exist, or was replaced. Ask your school for the current one.',
  ],
  [
    /^Ton compte est déjà relié à une autre école\. Demande-lui de te retirer, puis réessaie\.$/,
    'Your account is already linked to another school. Ask that school to remove you, then try again.',
  ],
  [/^Écris ton nom, en 50 caractères au plus\.$/, 'Write your name, in 50 characters at most.'],
  [/^Chargement des signalements impossible$/, 'The reports could not be loaded'],
];

/** The message in the language of the page; French is returned untouched. */
export function localizeAccountError(message: string, locale: Locale): string {
  if (locale === 'fr') return message;
  for (const [french, english] of ACCOUNT_ERRORS_EN) {
    if (french.test(message)) return message.replace(french, english);
  }
  return message;
}

/** Day and time of a ticket, written in the language of the page. */
export function formatTicketDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(ACCOUNT_COPY[locale].dateLocale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}
