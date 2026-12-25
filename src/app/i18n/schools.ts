import type { SchoolError } from '@/lib/institution/errors';
import type { Locale } from './locale';

/**
 * The words of the two school screens: « Écoles » in the admin panel
 * (/app/admin) and the staff of a school (/app/institution), in each language.
 */
export interface SchoolsCopy {
  dateLocale: string;
  errors: Record<SchoolError, string>;
  unnamed: string;
  cancel: string;
  admin: {
    heading: string;
    intro: string;
    createLabel: string;
    createHint: string;
    create: string;
    created: (name: string) => string;
    loading: string;
    empty: string;
    readFailed: string;
    counts: (teachers: number, pending: number) => string;
    noAdmin: string;
    adminsOf: (school: string) => string;
    accountCreated: (day: string) => string;
    revoke: string;
    revokeLabel: (name: string, school: string) => string;
    revokeConfirm: (name: string, school: string) => string;
    revokeYes: string;
    revoked: (name: string) => string;
    nameAdmin: string;
    nameAdminLabel: (school: string) => string;
    emailLabel: string;
    emailHint: string;
    look: string;
    /** Looking an address up: more precise than the general messages. */
    lookErrors: Partial<Record<SchoolError, string>>;
    found: string;
    checkIntro: string;
    checks: (day: string, methods: string, lastSignIn: string) => string[];
    /** In place of the last sign-in of an account that never signed in. */
    never: string;
    /** More than one way to sign in: this account cannot get the role. */
    mixed: (methods: string) => string;
    methods: Record<'google' | 'github' | 'email', string>;
    confirmName: (name: string) => string;
    named: (name: string, school: string) => string;
    remove: string;
    removeLabel: (school: string) => string;
    removeConfirm: (school: string) => string;
    removeYes: string;
    removed: (school: string) => string;
  };
  staff: {
    loading: string;
    readFailed: string;
    codeHeading: string;
    codeIntro: string;
    codeLabel: string;
    codeUnread: string;
    copyCode: string;
    copyMessage: string;
    message: (school: string, code: string) => string;
    copied: string;
    copyFailed: string;
    renew: string;
    renewConfirm: string;
    renewYes: string;
    renewed: string;
    teachersHeading: string;
    teachersIntro: string;
    noTeacher: string;
    unclearNames: string;
    openClasses: (n: number) => string;
    remove: string;
    removeLabel: (name: string) => string;
    removeConfirm: (name: string) => string;
    removeYes: string;
    removed: (name: string) => string;
    classesHeading: string;
    classesIntro: string;
    students: (n: number) => string;
    chooseTeacher: (className: string) => string;
    choose: string;
    assign: string;
    assignLabel: (className: string) => string;
    assigned: (className: string, name: string) => string;
    needTeacher: string;
  };
}

const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
const pluralEn = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const SCHOOLS_COPY: Record<Locale, SchoolsCopy> = {
  fr: {
    dateLocale: 'fr-BE',
    errors: {
      PERMISSION_DENIED: 'Ton compte n’a pas ce droit.',
      INVALID_NAME: 'Donne un nom de 2 à 120 caractères.',
      DUPLICATE_NAME: 'Une école porte déjà ce nom.',
      SCHOOL_NOT_FOUND: 'Cette école n’existe plus. Recharge la page.',
      NOT_FOUND: 'Introuvable. Recharge la page : la liste a peut-être changé.',
      INVALID_STATE: 'Le rôle de ce compte a changé entre-temps. Recharge la page.',
      OTHER_INSTITUTION: 'Ce compte appartient déjà à une autre école.',
      IN_USE: 'Cette école a encore des membres, des classes ou un Moodle inscrit : retire-les d’abord.',
      INVALID_CODE: 'Ce code n’existe pas, ou a été remplacé.',
      REFUSED: 'L’action n’a pas abouti. Vérifie ta connexion, puis réessaie.',
    },
    unnamed: 'Compte sans nom',
    cancel: 'Annuler',
    admin: {
      heading: 'Écoles',
      intro: 'Une école inscrite gère elle-même ses enseignants. Tu la crées, puis tu nommes la personne qui l’administre, après la preuve écrite.',
      createLabel: 'Nom de l’école',
      createHint: 'Son nom officiel et sa ville, comme sur son site.',
      create: 'Créer l’école',
      created: (name) => `${name} est créée. Nomme maintenant son administrateur.`,
      loading: 'Chargement…',
      empty: 'Aucune école pour l’instant.',
      readFailed: 'La liste n’a pas pu être lue. Recharge la page.',
      counts: (t, p) => `${plural(t, 'enseignant', 'enseignants')} · ${plural(p, 'demande en attente', 'demandes en attente')}`,
      noAdmin: 'Pas encore d’administrateur : personne ne traite les demandes de cette école, à part toi. Un seul enseignant dans l’école ? Donne-lui le code, cela suffit.',
      adminsOf: (school) => `Administrateurs de ${school}`,
      accountCreated: (day) => `compte créé le ${day}`,
      revoke: 'Retirer le rôle',
      revokeLabel: (name, school) => `Retirer le rôle d’administrateur à ${name} (${school})`,
      revokeConfirm: (name, school) => `Retirer à ${name} l’administration de ${school} ? Son compte redevient un compte d’élève tout de suite, et le code de l’école change. Les autres enseignants et leurs classes ne bougent pas ; les classes que cette personne donnait restent à l’école, sans enseignant.`,
      revokeYes: 'Oui, retirer le rôle',
      revoked: (name) => `${name} n’administre plus d’école.`,
      nameAdmin: 'Nommer un administrateur',
      nameAdminLabel: (school) => `Nommer un administrateur pour ${school}`,
      emailLabel: 'Adresse e-mail de son compte Terminal Learning',
      emailHint: 'La personne doit déjà avoir un compte et avoir confirmé cette adresse.',
      look: 'Voir le compte',
      lookErrors: {
        NOT_FOUND: 'Aucun compte avec cette adresse confirmée. La personne doit créer son compte et cliquer sur le lien reçu par e-mail.',
        INVALID_STATE: 'Ce compte a déjà un rôle d’administrateur.',
      },
      found: 'Compte trouvé',
      checkIntro: 'Avant de donner le rôle, vérifie ces points. Un élève peut avoir créé un compte avec l’adresse d’un adulte.',
      checks: (day, methods, lastSignIn) => [
        'Le code envoyé à l’adresse officielle de l’école est revenu par « Aide & feedback », depuis ce compte.',
        'Le second code, envoyé par e-mail à l’adresse de ce compte, est revenu avec le premier.',
        `La personne s’est déconnectée puis reconnectée après avoir reçu ce second code. Dernière connexion : ${lastSignIn}.`,
        `Rien ne te surprend ici : compte créé le ${day}, connexion par ${methods}.`,
      ],
      never: 'jamais',
      mixed: (methods) => `Ce compte s’ouvre de plusieurs façons (${methods}). Quelqu’un d’autre a pu garder un de ces accès : ne le nomme pas. Demande à la personne un compte neuf, avec une autre adresse de l’école, ou l’effacement de celui-ci.`,
      methods: { google: 'Google', github: 'GitHub', email: 'e-mail et mot de passe' },
      confirmName: (name) => `Tout est vérifié, nommer ${name}`,
      named: (name, school) => `${name} administre maintenant ${school}.`,
      remove: 'Supprimer l’école',
      removeLabel: (school) => `Supprimer ${school}`,
      removeConfirm: (school) => `Supprimer ${school} ? C’est définitif. La base refuse si l’école a encore un membre, une classe ou un Moodle.`,
      removeYes: 'Oui, supprimer',
      removed: (school) => `${school} est supprimée.`,
    },
    staff: {
      loading: 'Chargement…',
      readFailed: 'Les informations de ton école n’ont pas pu être lues. Recharge la page.',
      codeHeading: 'Inviter tes enseignants',
      codeIntro: 'Donne ce code à tes enseignants seulement. Il ne donne aucun accès à lui seul : chaque nouvelle demande passe par toi, plus bas. Un enseignant que l’équipe de Terminal Learning a déjà accepté rejoint l’école directement.',
      codeLabel: 'Code de l’école',
      codeUnread: 'Le code actuel n’a pas pu être lu. Recharge la page avant de le donner.',
      copyCode: 'Copier le code',
      copyMessage: 'Copier un message prêt à envoyer',
      message: (school, code) =>
        `Bonjour,\n\n${school} utilise Terminal Learning pour apprendre le terminal. Pour recevoir ton accès enseignant :\n1. Crée ton compte sur https://terminallearning.dev.\n2. Ouvre ta page Profil, puis « Espace enseignant ».\n3. Clique sur « Je suis enseignant », écris ton nom, ce que tu enseignes, et colle ce code : ${code}\n\nJe reçois ta demande et je la valide. Garde ce code entre collègues.`,
      copied: 'Copié.',
      copyFailed: 'La copie a échoué : sélectionne le code à la main.',
      renew: 'Changer le code',
      renewConfirm: 'Changer le code de l’école ? L’ancien ne marchera plus. Les enseignants déjà acceptés et les demandes déjà reçues ne bougent pas.',
      renewYes: 'Oui, changer le code',
      renewed: 'Le code est changé. Donne le nouveau aux enseignants que tu attends encore.',
      teachersHeading: 'Enseignants de l’école',
      teachersIntro: 'Retire une personne dès qu’elle quitte l’école : elle ne voit alors plus les élèves.',
      noTeacher: 'Aucun enseignant pour l’instant. Envoie le code ci-dessus pour commencer.',
      unclearNames: 'Un nom manque ou peut se confondre avec un autre : quatre caractères les distinguent. Demande à ces personnes d’écrire leur nom complet dans leur page Profil.',
      openClasses: (n) => (n === 0 ? 'aucune classe ouverte' : plural(n, 'classe ouverte', 'classes ouvertes')),
      remove: 'Retirer',
      removeLabel: (name) => `Retirer ${name} de l’école`,
      removeConfirm: (name) => `Retirer ${name} de l’école ? Son accès enseignant s’arrête tout de suite et le code de l’école change. Ses classes de l’école se ferment et restent ici : tu pourras les confier à quelqu’un d’autre. Les élèves gardent leur progression.`,
      removeYes: 'Oui, retirer',
      removed: (name) => `${name} n’a plus accès à l’école. Le code a changé.`,
      classesHeading: 'Classes sans enseignant',
      classesIntro: 'Leur enseignant a quitté l’école. Confie-les à une autre personne : la classe arrive fermée, avec un nouveau code d’invitation, et cette personne la rouvre depuis « Mes classes ».',
      students: (n) => plural(n, 'élève', 'élèves'),
      chooseTeacher: (className) => `Nouvel enseignant de ${className}`,
      choose: 'Choisir…',
      assign: 'Confier la classe',
      assignLabel: (className) => `Confier la classe ${className}`,
      assigned: (className, name) => `${className} est confiée à ${name}.`,
      needTeacher: 'Il faut d’abord un enseignant dans l’école.',
    },
  },
  en: {
    dateLocale: 'en-GB',
    errors: {
      PERMISSION_DENIED: 'Your account is not allowed to do this.',
      INVALID_NAME: 'Give a name of 2 to 120 characters.',
      DUPLICATE_NAME: 'A school already has this name.',
      SCHOOL_NOT_FOUND: 'This school no longer exists. Reload the page.',
      NOT_FOUND: 'Not found. Reload the page: the list may have changed.',
      INVALID_STATE: 'The role of this account has changed in the meantime. Reload the page.',
      OTHER_INSTITUTION: 'This account already belongs to another school.',
      IN_USE: 'This school still has members, classes or a registered Moodle: remove them first.',
      INVALID_CODE: 'This code does not exist, or was replaced.',
      REFUSED: 'That did not work. Check your connection, then try again.',
    },
    unnamed: 'Unnamed account',
    cancel: 'Cancel',
    admin: {
      heading: 'Schools',
      intro: 'A registered school manages its own teachers. You create it, then name the person who runs it, after the written proof.',
      createLabel: 'Name of the school',
      createHint: 'Its official name and its town, as on its website.',
      create: 'Create the school',
      created: (name) => `${name} is created. Now name its administrator.`,
      loading: 'Loading…',
      empty: 'No school yet.',
      readFailed: 'The list could not be read. Reload the page.',
      counts: (t, p) => `${pluralEn(t, 'teacher', 'teachers')} · ${pluralEn(p, 'pending request', 'pending requests')}`,
      noAdmin: 'No administrator yet: nobody handles the requests of this school, apart from you. A single teacher at the school? Give them the code, that is enough.',
      adminsOf: (school) => `Administrators of ${school}`,
      accountCreated: (day) => `account created on ${day}`,
      revoke: 'Remove the role',
      revokeLabel: (name, school) => `Remove the administrator role from ${name} (${school})`,
      revokeConfirm: (name, school) => `Take the administration of ${school} away from ${name}? Their account becomes a student account again right away, and the school code changes. The other teachers and their classes do not move; the classes this person taught stay with the school, without a teacher.`,
      revokeYes: 'Yes, remove the role',
      revoked: (name) => `${name} no longer runs a school.`,
      nameAdmin: 'Name an administrator',
      nameAdminLabel: (school) => `Name an administrator for ${school}`,
      emailLabel: 'Email address of their Terminal Learning account',
      emailHint: 'The person must already have an account and have confirmed this address.',
      look: 'See the account',
      lookErrors: {
        NOT_FOUND: 'No account with this confirmed address. The person must create their account and click the link received by email.',
        INVALID_STATE: 'This account already has an administrator role.',
      },
      found: 'Account found',
      checkIntro: 'Before giving the role, check these points. A student may have created an account with an adult’s address.',
      checks: (day, methods, lastSignIn) => [
        'The code sent to the official address of the school came back through “Help & feedback”, from this account.',
        'The second code, sent by email to the address of this account, came back with the first.',
        `The person signed out and back in after receiving that second code. Last sign-in: ${lastSignIn}.`,
        `Nothing surprises you here: account created on ${day}, sign-in by ${methods}.`,
      ],
      never: 'never',
      mixed: (methods) => `This account opens in several ways (${methods}). Someone else may have kept one of them: do not name it. Ask the person for a new account, with another address of the school, or to have this one erased.`,
      methods: { google: 'Google', github: 'GitHub', email: 'email and password' },
      confirmName: (name) => `All checked, name ${name}`,
      named: (name, school) => `${name} now runs ${school}.`,
      remove: 'Delete the school',
      removeLabel: (school) => `Delete ${school}`,
      removeConfirm: (school) => `Delete ${school}? This is final. The database refuses if the school still has a member, a class or a Moodle.`,
      removeYes: 'Yes, delete',
      removed: (school) => `${school} is deleted.`,
    },
    staff: {
      loading: 'Loading…',
      readFailed: 'The details of your school could not be read. Reload the page.',
      codeHeading: 'Invite your teachers',
      codeIntro: 'Give this code to your teachers only. It gives no access by itself: every new request goes through you, further down. A teacher the Terminal Learning team has already accepted joins the school directly.',
      codeLabel: 'School code',
      codeUnread: 'The current code could not be read. Reload the page before giving it.',
      copyCode: 'Copy the code',
      copyMessage: 'Copy a message ready to send',
      message: (school, code) =>
        `Hello,\n\n${school} uses Terminal Learning to learn the terminal. To get your teacher access:\n1. Create your account on https://terminallearning.dev/en.\n2. Open your Profile page, then “Teacher space”.\n3. Click “I am a teacher”, write your name, what you teach, and paste this code: ${code}\n\nI receive your request and approve it. Keep this code among colleagues.`,
      copied: 'Copied.',
      copyFailed: 'Copying failed: select the code by hand.',
      renew: 'Change the code',
      renewConfirm: 'Change the school code? The old one will stop working. Teachers already accepted and requests already received do not move.',
      renewYes: 'Yes, change the code',
      renewed: 'The code is changed. Give the new one to the teachers you are still waiting for.',
      teachersHeading: 'Teachers of the school',
      teachersIntro: 'Remove a person as soon as they leave the school: they then no longer see the students.',
      noTeacher: 'No teacher yet. Send the code above to get started.',
      unclearNames: 'A name is missing or can be mistaken for another: four characters tell them apart. Ask these people to write their full name on their Profile page.',
      openClasses: (n) => (n === 0 ? 'no open class' : pluralEn(n, 'open class', 'open classes')),
      remove: 'Remove',
      removeLabel: (name) => `Remove ${name} from the school`,
      removeConfirm: (name) => `Remove ${name} from the school? Their teacher access stops right away and the school code changes. Their classes at the school are closed and stay here: you can hand them to someone else. The students keep their progress.`,
      removeYes: 'Yes, remove',
      removed: (name) => `${name} no longer has access to the school. The code has changed.`,
      classesHeading: 'Classes without a teacher',
      classesIntro: 'Their teacher left the school. Hand them to someone else: the class arrives closed, with a new invitation code, and that person reopens it from “My classes”.',
      students: (n) => pluralEn(n, 'student', 'students'),
      chooseTeacher: (className) => `New teacher of ${className}`,
      choose: 'Choose…',
      assign: 'Hand over the class',
      assignLabel: (className) => `Hand over the class ${className}`,
      assigned: (className, name) => `${className} is handed to ${name}.`,
      needTeacher: 'The school needs a teacher first.',
    },
  },
};
