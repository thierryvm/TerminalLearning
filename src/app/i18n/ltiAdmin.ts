import type { Locale } from './locale';

/** The words of the « Moodle » section of the admin panel (/app/admin), in each language. */
export interface LtiAdminCopy {
  heading: string;
  intro: string;
  settingsHeading: string;
  settingsIntro: string;
  settings: Record<'toolUrl' | 'loginUrl' | 'redirectUri' | 'keysetUrl', string>;
  settingsOther: string;
  copy: (what: string) => string;
  copied: string;
  listHeading: string;
  loading: string;
  empty: string;
  readFailed: string;
  on: string;
  off: string;
  turnOn: (label: string) => string;
  enable: string;
  disable: string;
  copyFailed: string;
  turnOff: (label: string) => string;
  toggleFailed: string;
  remove: string;
  removeLabel: (label: string) => string;
  removeConfirm: (label: string) => string;
  removeYes: string;
  removeNo: string;
  removed: (label: string) => string;
  removeFailed: string;
  formHeading: string;
  formIntro: string;
  school: string;
  schoolChoose: string;
  schoolHint: string;
  ofSchool: (name: string) => string;
  noSchool: string;
  fields: Record<'label' | 'moodleUrl' | 'clientId' | 'deploymentId', { label: string; hint: string }>;
  submit: string;
  added: (label: string) => string;
  errors: Record<'schoolId' | 'label' | 'moodleUrl' | 'clientId' | 'deploymentId' | 'duplicate' | 'refused', string>;
}

export const LTI_ADMIN_COPY: Record<Locale, LtiAdminCopy> = {
  fr: {
    heading: 'Moodle des écoles (LTI 1.3)',
    intro: 'Moodle est le site de cours en ligne utilisé par beaucoup d\'écoles. Une école ne peut lancer Terminal Learning depuis son Moodle qu\'une fois inscrite ici et activée.',
    settingsHeading: 'À donner à l\'école',
    settingsIntro: 'L\'administrateur du Moodle ajoute un outil externe (Administration du site › Plugins › Modules d\'activité › Outil externe › Gérer les outils) avec ces valeurs :',
    settings: {
      toolUrl: 'URL de l\'outil',
      loginUrl: 'URL de connexion (Initiate login URL)',
      redirectUri: 'URI de redirection',
      keysetUrl: 'URL du jeu de clés publiques',
    },
    settingsOther: 'Version LTI 1.3, type de clé « URL du jeu de clés », services de notes « pour la synchronisation des notes seulement », partage du nom et de l\'adresse : jamais.',
    copy: (what) => `Copier ${what}`,
    copied: 'Copié',
    listHeading: 'Moodle inscrits',
    loading: 'Chargement…',
    empty: 'Aucun Moodle inscrit pour l\'instant.',
    readFailed: 'La liste n\'a pas pu être lue. Recharge la page.',
    on: 'Activé',
    off: 'Désactivé',
    turnOn: (label) => `Activer ${label}`,
    enable: 'Activer',
    disable: 'Désactiver',
    copyFailed: 'La copie a échoué : sélectionne la valeur à la main.',
    turnOff: (label) => `Désactiver ${label}`,
    toggleFailed: 'Le changement a été refusé.',
    remove: 'Retirer',
    removeLabel: (label) => `Retirer ${label}`,
    removeConfirm: (label) => `Retirer ${label} pour de bon ? Les comptes Moodle reliés, les cours reliés aux classes et l'envoi des notes de cette école seront effacés, avec l'historique des réparations de liens. Si l'école revient, un élève que son enseignant avait retiré peut rentrer dans la classe. Les classes et la progression restent. Pour suspendre l'école, ou pendant un incident, utilise plutôt « Désactiver ».`,
    removeYes: 'Oui, retirer',
    removeNo: 'Annuler',
    removed: (label) => `${label} a été retiré.`,
    removeFailed: 'Le retrait a été refusé.',
    formHeading: 'Inscrire un Moodle',
    formIntro: 'Moodle donne l\'identifiant client et l\'identifiant de déploiement une fois l\'outil ajouté (bouton « Détails de configuration »). Le Moodle est inscrit désactivé.',
    school: 'École',
    schoolChoose: 'Choisir…',
    schoolHint: 'Elle n\'est pas dans la liste ? Crée-la d\'abord, dans « Écoles ».',
    ofSchool: (name) => `École : ${name}`,
    noSchool: 'Relié à aucune école. Pour en choisir une, retire-le puis inscris-le de nouveau.',
    fields: {
      label: { label: 'Nom affiché', hint: 'Montré aux élèves sur la page de liaison.' },
      moodleUrl: { label: 'Adresse du Moodle', hint: 'L\'adresse de la page d\'accueil du Moodle, par exemple https://moodle.ecole.be (pas celle d\'un cours).' },
      clientId: { label: 'Identifiant client (Client ID)', hint: '' },
      deploymentId: { label: 'Identifiant de déploiement (Deployment ID)', hint: '' },
    },
    submit: 'Inscrire',
    added: (label) => `${label} est inscrit, désactivé. Active-le quand l'école est prête.`,
    errors: {
      schoolId: 'Choisis l\'école de ce Moodle.',
      label: 'Donne un nom de 1 à 120 caractères.',
      moodleUrl: 'Donne l\'adresse https de la page d\'accueil du Moodle, sans port, paramètres ni page en .php.',
      clientId: 'Colle l\'identifiant client donné par Moodle.',
      deploymentId: 'Colle l\'identifiant de déploiement donné par Moodle.',
      duplicate: 'Ce Moodle est déjà inscrit avec cet identifiant client.',
      refused: 'L\'inscription a été refusée par la base.',
    },
  },
  en: {
    heading: 'School Moodle sites (LTI 1.3)',
    intro: 'Moodle is the online course site many schools use. A school can launch Terminal Learning from its Moodle only once its Moodle is registered here and turned on.',
    settingsHeading: 'To give to the school',
    settingsIntro: 'The Moodle administrator adds an external tool (Site administration › Plugins › Activity modules › External tool › Manage tools) with these values:',
    settings: {
      toolUrl: 'Tool URL',
      loginUrl: 'Initiate login URL',
      redirectUri: 'Redirection URI',
      keysetUrl: 'Public keyset URL',
    },
    settingsOther: 'LTI version 1.3, public key type « Keyset URL », grade services « for grade sync only », share name and email: never.',
    copy: (what) => `Copy ${what}`,
    copied: 'Copied',
    listHeading: 'Registered Moodle sites',
    loading: 'Loading…',
    empty: 'No Moodle registered yet.',
    readFailed: 'The list could not be read. Reload the page.',
    on: 'On',
    off: 'Off',
    turnOn: (label) => `Turn on ${label}`,
    enable: 'Turn on',
    disable: 'Turn off',
    copyFailed: 'Copying failed: select the value by hand.',
    turnOff: (label) => `Turn off ${label}`,
    toggleFailed: 'The change was refused.',
    remove: 'Remove',
    removeLabel: (label) => `Remove ${label}`,
    removeConfirm: (label) => `Remove ${label} for good? The linked Moodle accounts, the courses linked to classes and the grade sending of this school will be erased, along with the history of link repairs. If the school comes back, a student their teacher had removed can join the class again. Classes and progress stay. To suspend the school, or during an incident, use “Turn off” instead.`,
    removeYes: 'Yes, remove',
    removeNo: 'Cancel',
    removed: (label) => `${label} was removed.`,
    removeFailed: 'The removal was refused.',
    formHeading: 'Register a Moodle',
    formIntro: 'Moodle gives the client ID and the deployment ID once the tool is added (« View configuration details » button). The Moodle is registered turned off.',
    school: 'School',
    schoolChoose: 'Choose…',
    schoolHint: 'Not in the list? Create it first, in “Schools”.',
    ofSchool: (name) => `School: ${name}`,
    noSchool: 'Linked to no school. To choose one, remove it, then register it again.',
    fields: {
      label: { label: 'Displayed name', hint: 'Shown to learners on the linking page.' },
      moodleUrl: { label: 'Moodle address', hint: 'The address of the Moodle home page, for example https://moodle.school.org (not a course page).' },
      clientId: { label: 'Client ID', hint: '' },
      deploymentId: { label: 'Deployment ID', hint: '' },
    },
    submit: 'Register',
    added: (label) => `${label} is registered, turned off. Turn it on when the school is ready.`,
    errors: {
      schoolId: 'Choose the school of this Moodle.',
      label: 'Give a name of 1 to 120 characters.',
      moodleUrl: 'Give the https address of the Moodle home page, with no port, parameters or .php page.',
      clientId: 'Paste the client ID that Moodle gave.',
      deploymentId: 'Paste the deployment ID that Moodle gave.',
      duplicate: 'This Moodle is already registered with this client ID.',
      refused: 'The database refused the registration.',
    },
  },
};
