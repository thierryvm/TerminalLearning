/**
 * The legal notice (/mentions-legales and /en/mentions-legales) in each language.
 * The French text is the reference; the English one is its translation.
 * Never write here a fact about the publisher that is not already public by their own choice.
 * Guarded by src/test/i18n/legalPages.test.tsx.
 */
import type { Locale } from './locale';
import { A, B, Mail, P, type LegalCopy } from './legalMarkup';

const REPO = 'https://github.com/thierryvm/TerminalLearning';
const LICENSE = `${REPO}/blob/main/LICENSE`;
const RELEASES = `${REPO}/releases`;
const ADVISORY = `${REPO}/security/advisories/new`;

const fr: LegalCopy = {
  title: 'Mentions légales',
  updated: 'Dernière mise à jour : 26 décembre 2026',
  intro: "Qui publie ce site, comment le joindre, et qui l'héberge.",
  sections: [
    {
      title: '1. Éditeur',
      body: [
        <><B>Thierry Vanmeeteren</B>, personne physique, Belgique, également responsable de la publication.</>,
        <>Terminal Learning est un projet personnel, bénévole et open source. Il n'est pas géré par une société, il ne vend rien et n'affiche aucune publicité. Les dons sont libres et ne donnent droit à rien de plus : toutes les leçons sont ouvertes à tous.</>,
      ],
    },
    {
      title: '2. Contact',
      body: [
        <>Par e-mail : <Mail />, en français ou en anglais. Cette adresse sert à tout le monde : élèves, parents, écoles et autorités.</>,
        <>Si tu as un compte, tu peux aussi écrire depuis « Aide & feedback » dans l'application.</>,
        <>Le site est tenu par un particulier : son adresse postale est celle d'un domicile, elle n'est donc pas affichée. Elle est communiquée par e-mail à une autorité, ou à une personne qui en a besoin pour faire valoir un droit.</>,
      ],
    },
    {
      title: '3. Hébergement',
      body: [
        <>Le site est hébergé par <B>Vercel Inc.</B>, 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis (<A href="https://vercel.com">vercel.com</A>).</>,
        <>Les comptes et la progression sont gardés par <B>Supabase Pte. Ltd.</B>, Singapour (<A href="https://supabase.com">supabase.com</A>), dans une base de données située en Irlande.</>,
      ],
    },
    {
      title: '4. Propriété intellectuelle',
      body: [
        <>Le code et les leçons sont publiés sous <A href={LICENSE}>licence MIT</A> : tu peux les réutiliser, même modifiés, à condition de garder la mention de la licence et de son auteur.</>,
        <>La machine Linux contient des programmes libres, dont Debian, qui gardent leurs propres licences. Leur code source est publié <A href={RELEASES}>avec elle</A>.</>,
        <>Linux, macOS, Windows, PowerShell, Git, GitHub, Moodle et les autres noms cités sont les marques de leurs propriétaires. Terminal Learning n'est ni affilié à eux ni approuvé par eux.</>,
      ],
    },
    {
      title: '5. Signaler un problème',
      body: [
        <><B>Un contenu illégal, blessant ou qui te concerne</B> : écris à <Mail /> en donnant l'adresse de la page et ce qui pose problème. Une personne lit chaque message, et te répond.</>,
        <><B>Une faille de sécurité</B> : préviens-nous en privé par <A href={ADVISORY}>GitHub</A>, jamais dans une issue publique.</>,
      ],
    },
    {
      title: '6. Tes données et les règles du site',
      body: [
        <>Ce que le site fait de tes données est décrit dans la <P to="/privacy">politique de confidentialité</P>. Les règles à respecter sont dans les <P to="/conditions">conditions d'utilisation</P>.</>,
      ],
    },
  ],
  seo: {
    title: 'Mentions légales — Terminal Learning',
    description: "Qui publie Terminal Learning, comment le joindre, qui héberge le site, quelle licence s'applique au code et aux leçons, et comment signaler un contenu ou une faille.",
  },
};

const en: LegalCopy = {
  title: 'Legal notice',
  updated: 'Last updated: 26 December 2026. Translated from the French version, which prevails.',
  intro: 'Who publishes this site, how to reach them, and who hosts it.',
  sections: [
    {
      title: '1. Publisher',
      body: [
        <><B>Thierry Vanmeeteren</B>, a private individual, Belgium, also responsible for what is published.</>,
        <>Terminal Learning is a personal, volunteer and open source project. It is not run by a company, sells nothing and shows no advertising. Donations are optional and give no extra rights: every lesson is open to everyone.</>,
      ],
    },
    {
      title: '2. Contact',
      body: [
        <>By email: <Mail />, in French or in English. This address is for everyone: learners, parents, schools and authorities.</>,
        <>If you have an account, you can also write from “Help & feedback” in the application.</>,
        <>The site is run by a private individual: the postal address is that of a home, so it is not shown here. It is given by email to an authority, or to a person who needs it to assert a right.</>,
      ],
    },
    {
      title: '3. Hosting',
      body: [
        <>The site is hosted by <B>Vercel Inc.</B>, 440 N Barranca Avenue #4133, Covina, CA 91723, United States (<A href="https://vercel.com">vercel.com</A>).</>,
        <>Accounts and progress are kept by <B>Supabase Pte. Ltd.</B>, Singapore (<A href="https://supabase.com">supabase.com</A>), in a database located in Ireland.</>,
      ],
    },
    {
      title: '4. Intellectual property',
      body: [
        <>The code and the lessons are published under the <A href={LICENSE}>MIT license</A>: you can reuse them, even modified, as long as you keep the notice of the license and its author.</>,
        <>The Linux machine contains free software, Debian included, which keeps its own licences. Its source code is published <A href={RELEASES}>with it</A>.</>,
        <>Linux, macOS, Windows, PowerShell, Git, GitHub, Moodle and the other names mentioned are the trademarks of their owners. Terminal Learning is neither affiliated with them nor endorsed by them.</>,
      ],
    },
    {
      title: '5. Reporting a problem',
      body: [
        <><B>Content that is illegal, hurtful or about you</B>: write to <Mail /> with the address of the page and what is wrong. A person reads every message and answers you.</>,
        <><B>A security flaw</B>: tell us in private through <A href={ADVISORY}>GitHub</A>, never in a public issue.</>,
      ],
    },
    {
      title: '6. Your data and the rules of the site',
      body: [
        <>What the site does with your data is described in the <P to="/en/privacy">privacy policy</P>. The rules to follow are in the <P to="/en/conditions">terms of use</P>.</>,
      ],
    },
  ],
  seo: {
    title: 'Legal notice — Terminal Learning',
    description: 'Who publishes Terminal Learning, how to reach them, who hosts the site, which license covers the code and the lessons, and how to report content or a security flaw.',
  },
};

export const LEGAL_NOTICE_COPY: Record<Locale, LegalCopy> = { fr, en };
