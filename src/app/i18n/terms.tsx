/**
 * The terms of use (/conditions and /en/conditions) in each language.
 * The French text is the reference; the English one is its translation.
 * Written for learners from 13: short sentences, no jargon (GDPR art. 12, DSA art. 14).
 * A sentence promises only what the application, or its author, really does.
 * Guarded by src/test/i18n/legalPages.test.tsx.
 */
import type { Locale } from './locale';
import { A, B, Mail, P, type LegalCopy } from './legalMarkup';

const REPO = 'https://github.com/thierryvm/TerminalLearning';
const LICENSE = `${REPO}/blob/main/LICENSE`;
const SECURITY = `${REPO}/blob/main/SECURITY.md`;

const fr: LegalCopy = {
  title: "Conditions d'utilisation",
  updated: 'Dernière mise à jour : 26 décembre 2026',
  intro: "Les règles pour utiliser Terminal Learning, en mots simples. Elles s'appliquent quand tu utilises le site, et tu les acceptes quand tu crées un compte.",
  sections: [
    {
      title: '1. Le service',
      body: [
        <>Terminal Learning apprend à se servir d'un terminal, avec des leçons, des exercices et des épreuves. Il est publié par la personne nommée dans les <P to="/mentions-legales">mentions légales</P>.</>,
        <>L'apprentissage est <B>gratuit</B> et ne demande pas de compte. Le compte est facultatif : il sert à retrouver ta progression sur tes appareils, à rejoindre une classe et à créer une attestation.</>,
      ],
    },
    {
      title: '2. Ton âge',
      body: [
        <>Sans compte, le site est ouvert à tous. Pour créer un compte, il faut avoir <B>au moins 13 ans</B>.</>,
        <>Si tu as entre 13 et 17 ans, lis ces conditions avec un parent ou la personne qui s'occupe de toi, et demande son accord avant de créer ton compte. Cette personne peut nous écrire à tout moment pour poser une question ou faire supprimer ton compte.</>,
        <>Le tuteur IA est réservé aux personnes de <B>18 ans ou plus</B>. Tout le reste fonctionne sans lui.</>,
      ],
    },
    {
      title: '3. Ton compte',
      body: [
        <>Ton compte est à toi seul. Garde ton mot de passe secret, déconnecte-toi sur un ordinateur partagé, et préviens-nous si tu penses que quelqu'un d'autre s'en sert.</>,
        <>Tu peux arrêter quand tu veux. Pour faire supprimer ton compte et ses données, écris à <Mail />.</>,
      ],
    },
    {
      title: "4. Ce qu'il ne faut pas faire",
      body: [<>Le site est fait pour essayer et se tromper. Quelques limites protègent tout le monde :</>],
      list: [
        <>ne pas attaquer, surcharger ou contourner la protection du site, ni entrer dans le compte de quelqu'un d'autre&nbsp;;</>,
        <>ne pas utiliser ce que tu apprends ici sur un appareil, un réseau ou un compte <B>sans l'autorisation de son propriétaire</B> : c'est puni par la loi&nbsp;;</>,
        <>ne pas se faire passer pour quelqu'un d'autre, et ne pas fabriquer ou falsifier une réussite ou une attestation&nbsp;;</>,
        <>ne pas écrire de contenu illégal, haineux ou blessant dans un nom, un commentaire, une évaluation ou un signalement&nbsp;;</>,
        <>ne pas publier ou nous envoyer les données d'une autre personne sans son accord.</>,
      ],
      end: <>Tu cherches des failles pour nous aider ? Suis notre <A href={SECURITY}>politique de sécurité</A>.</>,
    },
    {
      title: '5. Ce que tu écris',
      body: [
        <>Ton nom, tes signalements, tes commentaires et tes captures restent à toi. Tu nous autorises seulement à les garder et à les montrer aux personnes prévues dans la <P to="/privacy">politique de confidentialité</P>, pour faire fonctionner le service.</>,
        <>Une attestation peut être vue par toute personne qui a son lien. Tu peux la supprimer.</>,
      ],
    },
    {
      title: "6. Si une règle n'est pas respectée",
      body: [
        <>Nous pouvons retirer un contenu, une attestation ou un accès enseignant et, si c'est grave ou si cela se répète, suspendre ou supprimer un compte. C'est toujours <B>une personne qui décide</B>, jamais un programme, et la mesure reste proportionnée au problème.</>,
        <>Nous t'expliquons pourquoi par e-mail, sauf si la loi l'interdit. Tu peux répondre à <Mail /> pour contester : ton cas est alors relu.</>,
      ],
    },
    {
      title: '7. Un terminal pour apprendre, pas une garantie',
      body: [
        <>Le terminal des leçons est une simulation, et la machine Linux reste enfermée dans ton navigateur : tu peux tout y casser. <B>Sur ton propre ordinateur, une commande peut supprimer des fichiers pour de bon</B> : lis-la avant de l'exécuter, garde une copie de ce qui compte et, au travail ou à l'école, demande l'accord du responsable.</>,
        <>Nous relisons et testons les leçons, mais une erreur ou une panne reste possible. Les attestations montrent les leçons et les épreuves vérifiées par notre serveur : ce ne sont ni des diplômes, ni des certifications officielles, ni la promesse d'un emploi.</>,
        <>Les sites vers lesquels nous faisons des liens ont leurs propres règles.</>,
      ],
    },
    {
      title: '8. Responsabilité',
      body: [
        <>Le service est gratuit, tenu par une personne bénévole, et fourni tel qu'il est, sans promesse qu'il soit toujours disponible ou sans erreur. Dans les limites permises par la loi, nous ne sommes pas responsables des dommages liés à son utilisation, par exemple la perte de fichiers sur ton ordinateur, une interruption du site ou la perte de ta progression.</>,
        <>Cette limite ne s'applique <B>jamais</B> en cas de faute intentionnelle ou de faute grave, d'atteinte à la vie ou à l'intégrité physique d'une personne, ni aux droits que la loi te garantit, notamment comme consommateur ou sur tes données personnelles.</>,
      ],
    },
    {
      title: '9. Enseignants et écoles',
      body: [
        <>Si tu enseignes, n'invite que tes propres élèves, n'écris dans une évaluation que ce qui sert à leur apprentissage, et protège les fichiers que tu exportes. La note d'un cours et la décision qui en découle restent les tiennes : Terminal Learning ne remplace pas ton jugement.</>,
        <>Une école qui fait utiliser le site dans ses cours décide de cet usage : c'est à elle d'informer les élèves et leurs parents. Le RGPD demande alors un accord écrit entre elle et nous (article 28). <B>Qu'elle nous écrive avant de commencer</B>, à <Mail />.</>,
      ],
    },
    {
      title: '10. Le tuteur IA',
      body: [
        <>Le tuteur est facultatif et fonctionne avec <B>ta propre clé</B>, chez le fournisseur que tu choisis. C'est lui qui facture tes questions, selon ses propres conditions, que tu dois respecter. Ne partage jamais ta clé.</>,
        <>Une IA peut se tromper : vérifie ses réponses, surtout avant d'exécuter une commande.</>,
      ],
    },
    {
      title: '11. Dons',
      body: [
        <>Un don est libre et passe par Ko-fi ou GitHub, selon leurs conditions. Il n'achète rien : ni accès, ni service, ni priorité.</>,
      ],
    },
    {
      title: '12. Réutiliser le code et les leçons',
      body: [
        <>Ils sont publiés sous <A href={LICENSE}>licence MIT</A>, qui a ses propres règles. Les présentes conditions concernent le site terminallearning.dev, pas les copies que d'autres en font.</>,
      ],
    },
    {
      title: '13. Changements',
      body: [
        <>Le site évolue, et ces conditions aussi. La date en haut de la page indique la dernière version, et chaque changement important est annoncé dans le <P to="/changelog">changelog</P>. Si une nouvelle règle ne te convient pas, tu peux arrêter et faire supprimer ton compte.</>,
        <>Si le site devait fermer, nous l'annoncerions sur sa page d'accueil dès que possible, pour te laisser le temps de demander une copie de tes données.</>,
      ],
    },
    {
      title: '14. Droit applicable',
      body: [
        <>Ces conditions suivent le <B>droit belge</B>. En cas de désaccord, écris-nous d'abord : beaucoup de choses se règlent par un message. Sinon, les tribunaux belges sont compétents.</>,
        <>Si tu vis dans un autre pays, tu gardes la protection des règles obligatoires de ce pays, et le droit d'y saisir un juge quand la loi le prévoit.</>,
      ],
    },
  ],
  seo: {
    title: "Conditions d'utilisation — Terminal Learning",
    description: "Les règles pour utiliser Terminal Learning, en mots simples : gratuité, âge minimum, compte, ce qui est interdit, responsabilité, écoles, tuteur IA et droit applicable.",
  },
};

const en: LegalCopy = {
  title: 'Terms of use',
  updated: 'Last updated: 26 December 2026. Translated from the French version, which prevails.',
  intro: 'The rules for using Terminal Learning, in plain words. They apply when you use the site, and you accept them when you create an account.',
  sections: [
    {
      title: '1. The service',
      body: [
        <>Terminal Learning teaches how to use a terminal, with lessons, exercises and exams. It is published by the person named in the <P to="/en/mentions-legales">legal notice</P>.</>,
        <>Learning is <B>free</B> and needs no account. The account is optional: it lets you find your progress on all your devices, join a class and create a certificate.</>,
      ],
    },
    {
      title: '2. Your age',
      body: [
        <>Without an account, the site is open to everyone. To create an account, you must be <B>at least 13 years old</B>.</>,
        <>If you are between 13 and 17, read these terms with a parent or the person who looks after you, and ask for their agreement before you create your account. That person can write to us at any time to ask a question or have your account deleted.</>,
        <>The AI tutor is reserved for people aged <B>18 or over</B>. Everything else works without it.</>,
      ],
    },
    {
      title: '3. Your account',
      body: [
        <>Your account is yours alone. Keep your password secret, sign out on a shared computer, and tell us if you think someone else is using it.</>,
        <>You can stop whenever you want. To have your account and its data deleted, write to <Mail />.</>,
      ],
    },
    {
      title: '4. What you must not do',
      body: [<>The site is made for trying things and getting them wrong. A few limits protect everyone:</>],
      list: [
        <>do not attack or overload the site, get around its protection, or enter someone else's account;</>,
        <>do not use what you learn here on a device, a network or an account <B>without the permission of its owner</B>: the law punishes it;</>,
        <>do not pretend to be someone else, and do not make up or falsify a pass or a certificate;</>,
        <>do not write illegal, hateful or hurtful content in a name, a comment, an assessment or a report;</>,
        <>do not publish or send us another person's data without their agreement.</>,
      ],
      end: <>Are you looking for flaws to help us? Follow our <A href={SECURITY}>security policy</A>.</>,
    },
    {
      title: '5. What you write',
      body: [
        <>Your name, your reports, your comments and your screenshots remain yours. You only allow us to keep them and to show them to the people listed in the <P to="/en/privacy">privacy policy</P>, to run the service.</>,
        <>A certificate can be seen by anyone who has its link. You can delete it.</>,
      ],
    },
    {
      title: '6. If a rule is broken',
      body: [
        <>We can remove content, a certificate or a teacher access and, if it is serious or happens again, suspend or delete an account. It is always <B>a person who decides</B>, never a program, and the measure stays in proportion to the problem.</>,
        <>We explain why by email, unless the law forbids it. You can reply to <Mail /> to contest it: your case is then reviewed.</>,
      ],
    },
    {
      title: '7. A terminal for learning, not a guarantee',
      body: [
        <>The terminal of the lessons is a simulation, and the Linux machine stays locked inside your browser: you can break anything in it. <B>On your own computer, a command can delete files for good</B>: read it before you run it, keep a copy of what matters and, at work or at school, ask the person in charge first.</>,
        <>We review and test the lessons, but an error or a failure is always possible. Certificates show the lessons and exams verified by our server: they are neither diplomas, nor official certifications, nor the promise of a job.</>,
        <>The sites we link to have their own rules.</>,
      ],
    },
    {
      title: '8. Liability',
      body: [
        <>The service is free, run by a volunteer, and provided as it is, with no promise that it is always available or free of errors. Within the limits allowed by law, we are not liable for damage linked to its use, for example the loss of files on your computer, an interruption of the site or the loss of your progress.</>,
        <>This limit <B>never</B> applies to intentional or gross fault, to harm to a person's life or physical integrity, or to the rights that the law guarantees you, in particular as a consumer or over your personal data.</>,
      ],
    },
    {
      title: '9. Teachers and schools',
      body: [
        <>If you teach, invite only your own students, write in an assessment only what helps them learn, and protect the files you export. The grade of a course and the decision that follows remain yours: Terminal Learning does not replace your judgement.</>,
        <>A school that has the site used in its lessons decides on that use: it is up to the school to inform the students and their parents. The GDPR then requires a written agreement between the school and us (Article 28). <B>Please write to us before you start</B>, at <Mail />.</>,
      ],
    },
    {
      title: '10. The AI tutor',
      body: [
        <>The tutor is optional and works with <B>your own key</B>, from the provider you choose. The provider charges you for your questions, under its own terms, which you must respect. Never share your key.</>,
        <>An AI can be wrong: check its answers, above all before you run a command.</>,
      ],
    },
    {
      title: '11. Donations',
      body: [
        <>A donation is optional and goes through Ko-fi or GitHub, under their terms. It buys nothing: no access, no service, no priority.</>,
      ],
    },
    {
      title: '12. Reusing the code and the lessons',
      body: [
        <>They are published under the <A href={LICENSE}>MIT license</A>, which has its own rules. These terms are about the site terminallearning.dev, not the copies that others make of it.</>,
      ],
    },
    {
      title: '13. Changes',
      body: [
        <>The site changes, and so do these terms. The date at the top of the page shows the latest version, and every important change is announced in the <P to="/en/changelog">changelog</P>. If a new rule does not suit you, you can stop and have your account deleted.</>,
        <>If the site had to close, we would announce it on its home page as soon as possible, to give you time to ask for a copy of your data.</>,
      ],
    },
    {
      title: '14. Applicable law',
      body: [
        <>These terms follow <B>Belgian law</B>. If we disagree, write to us first: many things are settled with a message. Otherwise, the Belgian courts have jurisdiction.</>,
        <>If you live in another country, you keep the protection of the mandatory rules of that country, and the right to go to court there when the law provides for it.</>,
      ],
    },
  ],
  seo: {
    title: 'Terms of use — Terminal Learning',
    description: 'The rules for using Terminal Learning, in plain words: free access, minimum age, account, what is forbidden, liability, schools, AI tutor and applicable law.',
  },
};

export const TERMS_COPY: Record<Locale, LegalCopy> = { fr, en };
