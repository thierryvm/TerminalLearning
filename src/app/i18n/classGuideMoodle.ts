/**
 * The Moodle part of the teachers' guide (/guide-enseignant): who does what to
 * launch Terminal Learning from a Moodle course (LTI 1.3), and what to do when
 * a message blocks. Launch, account link and grade tried on a real Moodle 5.3 on
 * 25 December 2026; linking a course to a class was not.
 * The quoted messages are guarded by src/test/classGuide.test.tsx.
 */
import type { GuideRole } from './classGuideSchool';
import type { Locale } from './locale';

/** Who does what to launch Terminal Learning from a Moodle course (LTI 1.3), and what to do when a message blocks. */
export interface MoodleGuideCopy {
  title: string;
  intro: string;
  /** Labels of the values to paste in Moodle; the values come from toolSettings(). */
  settings: Record<'toolUrl' | 'loginUrl' | 'redirectUri' | 'keysetUrl', string> & { title: string };
  /** The first role is the Moodle administrator: its card also shows `settings`. */
  roles: GuideRole[];
  problems: {
    title: string;
    intro: string;
    /** `message` is the start of a sentence the site really shows (guarded by src/test/classGuide.test.tsx). */
    items: { message: string; fix: string }[];
  };
}

const fr: MoodleGuideCopy = {
  title: 'Ton école utilise Moodle',
  intro:
    'Terminal Learning s’ouvre depuis un cours Moodle, et la note de chaque élève revient dans le carnet de notes. C’est gratuit et ouvert à toutes les écoles : le lancement, la liaison du compte et le retour de la note ont été essayés sur un vrai Moodle 5.3 le 25 décembre 2026. Relier un cours à une classe n’y a pas encore été essayé, et aucune école pilote ne s’en sert. Trois personnes interviennent.',
  settings: {
    title: 'À coller dans Moodle',
    toolUrl: 'URL de l’outil',
    loginUrl: 'URL de connexion',
    redirectUri: 'URI de redirection',
    keysetUrl: 'URL du jeu de clés publiques',
  },
  roles: [
    {
      title: 'L’administrateur du Moodle',
      when: 'Une fois pour toute l’école',
      steps: [
        'Dans Moodle, ouvre Administration du site › Plugins › Modules d’activité › Outil externe › Gérer les outils, puis configure un outil manuellement.',
        'Choisis la version LTI 1.3 et le type de clé URL du jeu de clés, puis colle les quatre adresses de l’encadré.',
        'Affiche l’outil dans le sélecteur d’activités et ouvre-le dans une nouvelle fenêtre. Pour les services, garde seulement la synchronisation des notes. Ne partage jamais le nom ni l’adresse e-mail des participants : Terminal Learning n’en a pas besoin.',
        'Enregistre, puis ouvre les détails de configuration de l’outil. Crée un compte gratuit sur Terminal Learning et envoie-nous avec « Aide & feedback » : ton nom, ta fonction, l’école, l’adresse du Moodle, l’identifiant client et l’identifiant de déploiement.',
        'Nous envoyons un code à l’adresse e-mail officielle affichée sur le site de l’école. Renvoie-nous ce code avec « Aide & feedback », depuis le même compte : nous activons alors ton Moodle et nous te répondons avec le code de l’école, à donner à tes enseignants. Le RGPD demande aussi un accord écrit entre l’école et nous : parles-en dans ton message. Avant ça, chaque lancement est refusé. Nous ne demandons jamais de mot de passe, de compte administrateur ni de clé privée.',
      ],
    },
    {
      title: 'Toi, l’enseignant',
      when: 'Une fois par cours Moodle',
      steps: [
        'Aie un compte enseignant validé et une classe ouverte : ce sont les étapes 1 et 2 ci-dessus. La classe doit appartenir à l’école de ce Moodle : demande le code de l’école à l’administrateur du Moodle et entre-le dans ton profil avant de créer la classe.',
        'Dans ton cours Moodle, ajoute l’activité Terminal Learning avec une note sur 100.',
        'Ouvre l’activité toi-même. Connecte-toi à Terminal Learning et clique sur « Relier mon compte Moodle ».',
        'Plus bas sur la même page, clique sur le bouton qui porte le nom de ta classe. Le cours Moodle est relié à cette classe : tu n’as plus de code d’invitation à donner.',
      ],
    },
    {
      title: 'Tes élèves',
      when: 'La première fois qu’ils ouvrent l’activité',
      steps: [
        'Ils cliquent sur l’activité dans Moodle : Terminal Learning s’ouvre dans un nouvel onglet.',
        'Ils se connectent ou créent un compte gratuit, puis cliquent sur « Relier mon compte Moodle ». Si tu as déjà relié le cours, ils entrent dans ta classe. Compte tout neuf ? Ils confirment leur adresse e-mail, puis rouvrent l’activité depuis Moodle.',
        'La première note part à la première leçon vérifiée par le serveur après la liaison, puis chaque leçon vérifiée la met à jour. La note est la part des leçons vérifiées sur toutes les leçons du site, pas seulement celles du devoir.',
      ],
    },
  ],
  problems: {
    title: 'Si un message bloque',
    intro: 'Le message affiché, et quoi faire.',
    items: [
      { message: 'Lancement LTI refusé.', fix: 'Le Moodle de l’école n’est pas encore activé, ou une valeur ne correspond pas. L’administrateur du Moodle vérifie l’URL de l’outil, l’adresse du Moodle, l’identifiant client et l’identifiant de déploiement, puis nous écrit.' },
      { message: 'Ce lien ne marche que dans le navigateur où tu as ouvert l’activité Moodle.', fix: 'Tu as attendu plus de 10 minutes, ou changé de navigateur. Rouvre l’activité depuis Moodle et relie ton compte tout de suite.' },
      { message: 'Ce lancement a déjà servi.', fix: 'Chaque ouverture ne sert qu’une fois. Rouvre l’activité depuis Moodle.' },
      { message: 'Ce compte Terminal Learning est déjà relié à un autre compte Moodle de la même école.', fix: 'Regarde d’abord le compte affiché sur la page. Ce n’est pas le tien (session restée ouverte sur un PC de l’école) ? Déconnecte-toi, rouvre l’activité depuis Moodle et connecte-toi avec ton compte. C’est bien le tien ? Dans ton profil, section « Mes comptes Moodle », clique sur « Défaire le lien », puis rouvre l’activité.' },
      { message: 'Ce compte Moodle est relié à un autre compte Terminal Learning.', fix: 'Souvent une session restée ouverte sur un PC de l’école : déconnecte-toi, rouvre l’activité depuis Moodle et connecte-toi avec ton compte. Si le compte affiché est bien le tien, utilise le bouton de la page qui relie ton compte Moodle à ton adresse.' },
      { message: 'Pour relier ce cours à une classe, il faut un compte enseignant validé.', fix: 'Demande l’espace enseignant depuis ton profil et attends la validation, puis rouvre l’activité.' },
      { message: 'Ce cours appartient à un établissement dont cette classe ne fait pas partie.', fix: 'Demande le code de l’école à la personne qui la gère, ou à l’administrateur du Moodle, et entre-le dans ton profil, section « Espace enseignant ». Crée ensuite une nouvelle classe : une classe créée avant ne change pas d’école. Rouvre l’activité et choisis cette classe.' },
      { message: 'Ton enseignant n’a pas encore relié ce cours à une classe.', fix: 'Le compte de l’élève est bien relié. L’enseignant ouvre l’activité et relie le cours à une classe ouverte. Ensuite l’élève rouvre l’activité et clique de nouveau sur « Relier mon compte Moodle » : il entre dans la classe.' },
    ],
  },
};

const en: MoodleGuideCopy = {
  title: 'Your school uses Moodle',
  intro:
    'Terminal Learning opens from a Moodle course, and each student’s grade comes back to the gradebook. It is free and open to every school: the launch, the account link and the grade coming back were tried on a real Moodle 5.3 on 25 December 2026. Linking a course to a class has not been tried there yet, and no pilot school uses it. Three people take part.',
  settings: {
    title: 'To paste in Moodle',
    toolUrl: 'Tool URL',
    loginUrl: 'Initiate login URL',
    redirectUri: 'Redirection URI',
    keysetUrl: 'Public keyset URL',
  },
  roles: [
    {
      title: 'The Moodle administrator',
      when: 'Once for the whole school',
      steps: [
        'In Moodle, open Site administration › Plugins › Activity modules › External tool › Manage tools, then configure a tool manually.',
        'Choose LTI version 1.3 and the Keyset URL key type, then paste the four addresses from the box.',
        'Show the tool in the activity chooser and open it in a new window. For services, keep only grade synchronisation. Never share participants’ names or email addresses: Terminal Learning does not need them.',
        'Save, then open the tool’s configuration details. Create a free account on Terminal Learning and send us with “Help & feedback”: your name, your role, the school, the Moodle address, the client ID and the deployment ID.',
        'We send a code to the official email address shown on the school’s website. Send us that code back with “Help & feedback”, from the same account: we then turn your Moodle on and reply with the school code, to give to your teachers. The GDPR also requires a written agreement between the school and us: mention it in your message. Until then, every launch is refused. We never ask for a password, an administrator account or a private key.',
      ],
    },
    {
      title: 'You, the teacher',
      when: 'Once per Moodle course',
      steps: [
        'Have an approved teacher account and an open class: these are steps 1 and 2 above. The class must belong to the school of this Moodle: ask the Moodle administrator for the school code and enter it in your profile before creating the class.',
        'In your Moodle course, add the Terminal Learning activity with a grade out of 100.',
        'Open the activity yourself. Sign in to Terminal Learning and click “Link my Moodle account”.',
        'Further down the same page, click the button that bears your class’s name. The Moodle course is linked to that class: you no longer have an invitation code to hand out.',
      ],
    },
    {
      title: 'Your students',
      when: 'The first time they open the activity',
      steps: [
        'They click the activity in Moodle: Terminal Learning opens in a new tab.',
        'They sign in or create a free account, then click “Link my Moodle account”. If you have already linked the course, they join your class. Brand-new account? They confirm their email address, then open the activity again from Moodle.',
        'The first grade is sent with the first lesson verified by the server after linking, then each verified lesson updates it. The grade is the share of verified lessons out of all the lessons on the site, not only those of the assignment.',
      ],
    },
  ],
  problems: {
    title: 'If a message blocks',
    intro: 'The message shown, and what to do.',
    items: [
      { message: 'LTI launch refused.', fix: 'The school’s Moodle is not turned on yet, or a value does not match. The Moodle administrator checks the tool URL, the Moodle address, the client ID and the deployment ID, then writes to us.' },
      { message: 'This link only works in the browser where you opened the Moodle activity.', fix: 'You waited more than 10 minutes, or changed browser. Open the activity again from Moodle and link your account straight away.' },
      { message: 'This launch was already used.', fix: 'Each opening works only once. Open the activity again from Moodle.' },
      { message: 'This Terminal Learning account is already linked to another Moodle account of the same school.', fix: 'First look at the account shown on the page. Not yours (a session left open on a school computer)? Sign out, open the activity again from Moodle and sign in with your own account. It is yours? In your profile, section “My Moodle accounts”, click “Undo the link”, then open the activity again.' },
      { message: 'This Moodle account is linked to another Terminal Learning account.', fix: 'Often a session left open on a school computer: sign out, open the activity again from Moodle and sign in with your own account. If the account shown is yours, use the button on the page that links your Moodle account to your address.' },
      { message: 'Linking this course to a class takes an approved teacher account.', fix: 'Ask for the teacher space from your profile and wait for approval, then open the activity again.' },
      { message: 'This course belongs to a school that this class is not part of.', fix: 'Ask the person who manages the school, or the Moodle administrator, for its code and enter it in your profile, section “Teacher space”. Then create a new class: a class created before does not change school. Open the activity again and choose that class.' },
      { message: 'Your teacher has not linked this course to a class yet.', fix: 'The student’s account is linked. The teacher opens the activity and links the course to an open class. The student then opens the activity again and clicks “Link my Moodle account” once more: they join the class.' },
    ],
  },
};

export const CLASS_GUIDE_MOODLE: Record<Locale, MoodleGuideCopy> = { fr, en };
