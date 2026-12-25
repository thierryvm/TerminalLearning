/**
 * The school part of the teachers' guide (/guide-enseignant): who does what
 * when a school manages its own teachers (migration 060). The button names
 * quoted here are guarded by src/test/classGuide.test.tsx.
 */
import type { Locale } from './locale';

export interface GuideRole {
  title: string;
  when: string;
  steps: string[];
}

export interface SchoolGuideCopy {
  title: string;
  intro: string;
  roles: GuideRole[];
}

const fr: SchoolGuideCopy = {
  title: 'Ton école a plusieurs enseignants',
  intro:
    'L’école peut gérer elle-même ses enseignants : elle les invite, accepte leurs demandes et retire ceux qui partent. C’est gratuit. Tu es seul à utiliser Terminal Learning dans ton école ? Passe cette partie, les étapes ci-dessus suffisent, et celles de Moodle plus bas si ton école l’utilise.',
  roles: [
    {
      title: 'La personne qui gère l’école',
      when: 'Une fois pour toute l’école',
      steps: [
        'Crée un compte gratuit avec ton adresse professionnelle et confirme-la. Écris-nous avec « Aide & feedback », dans le menu : ton nom, ta fonction, le nom de l’école et son site.',
        'Nous envoyons deux codes par e-mail : un à l’adresse officielle affichée sur le site de l’école, un à l’adresse de ton compte. Déconnecte-toi, reconnecte-toi à ce compte, puis renvoie les deux avec « Aide & feedback ». Ces deux contrôles évitent que quelqu’un d’autre se fasse passer pour l’école.',
        'Ouvre « Mon institution » dans le menu et clique sur « Copier un message prêt à envoyer ». Envoie-le à tes collègues : il contient le code de l’école et la marche à suivre.',
        'Quand une demande arrive, vérifie le nom et l’adresse e-mail, puis clique sur « Approuver » ou « Refuser ». Tu ne connais pas cette personne ? Refuse : un élève peut avoir trouvé le code.',
      ],
    },
    {
      title: 'Chaque enseignant',
      when: 'Une seule fois',
      steps: [
        'Crée ton compte, ouvre ton profil et clique sur « Je suis enseignant ».',
        'Écris ton nom et ce que tu enseignes, colle le code de l’école et envoie ta demande. La personne qui gère l’école la reçoit.',
        'Une fois ta demande acceptée, crée tes classes : elles appartiennent à l’école. Celles que tu avais créées avant restent à toi.',
      ],
    },
    {
      title: 'Quand un enseignant s’en va',
      when: 'Le jour de son départ',
      steps: [
        'Dans « Mon institution », la personne qui gère l’école clique sur « Retirer » à côté du nom. L’accès aux élèves s’arrête tout de suite, et le code de l’école change.',
        'Les classes de l’école se ferment et restent à l’école, avec leurs élèves. Elle choisit un nouvel enseignant et clique sur « Confier la classe ».',
        'Le nouvel enseignant rouvre la classe depuis « Mes classes » et donne le nouveau code d’invitation aux élèves qui doivent encore la rejoindre. Les autres n’ont rien à faire.',
      ],
    },
  ],
};

const en: SchoolGuideCopy = {
  title: 'Your school has several teachers',
  intro:
    'The school can manage its own teachers: it invites them, accepts their requests and removes those who leave. It is free. Are you the only one using Terminal Learning at your school? Skip this part, the steps above are enough, with the Moodle ones below if your school uses it.',
  roles: [
    {
      title: 'The person who manages the school',
      when: 'Once for the whole school',
      steps: [
        'Create a free account with your work address and confirm it. Write to us with “Help & feedback”, in the menu: your name, your role, the name of the school and its website.',
        'We send two codes by email: one to the official address shown on the school’s website, one to the address of your account. Sign out, sign back in to that account, then send both back with “Help & feedback”. These two checks keep someone else from passing themselves off as the school.',
        'Open “My institution” in the menu and click “Copy a message ready to send”. Send it to your colleagues: it holds the school code and what to do.',
        'When a request arrives, check the name and the email address, then click “Approve” or “Decline”. You do not know this person? Decline: a student may have found the code.',
      ],
    },
    {
      title: 'Each teacher',
      when: 'Only once',
      steps: [
        'Create your account, open your profile and click “I am a teacher”.',
        'Write your name and what you teach, paste the school code and send your request. The person who manages the school receives it.',
        'Once your request is accepted, create your classes: they belong to the school. The ones you had created before stay yours.',
      ],
    },
    {
      title: 'When a teacher leaves',
      when: 'On the day they leave',
      steps: [
        'In “My institution”, the person who manages the school clicks “Remove” next to the name. Access to the students stops right away, and the school code changes.',
        'The classes of the school are closed and stay with the school, with their students. That person chooses a new teacher and clicks “Hand over the class”.',
        'The new teacher reopens the class from “My classes” and gives the new invitation code to the students who still have to join. The others have nothing to do.',
      ],
    },
  ],
};

export const CLASS_GUIDE_SCHOOL: Record<Locale, SchoolGuideCopy> = { fr, en };
