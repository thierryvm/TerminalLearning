import { createBrowserRouter, matchRoutes, redirect, type RouteObject } from 'react-router';
import { lazyPage, type LazyPage } from './lib/lazyWithRetry';
import { preloadCurriculumBundle } from './context/ProgressContext';
import { preloadEnglish } from './i18n/useAppLanguage';
import { RouteError } from './components/RouteError';
import { RootLayout } from './components/RootLayout';
import { EnglishRoutes } from './i18n/EnglishRoutes';

// Route-level code splitting — each route loads its own JS chunk on demand.
// Layout is lazy so that Sidebar → curriculum.ts is excluded from the main bundle,
// improving TBT/INP for Landing-page visitors who never enter /app.
const Layout = lazyPage(() =>
  import('./components/Layout').then(({ Layout }) => ({ default: Layout }))
);

const HomePage = lazyPage(() =>
  import('./components/Landing').then(({ Landing }) => ({ default: Landing }))
);
const EnglishHomePage = lazyPage(() =>
  import('./components/Landing').then(({ EnglishLanding }) => ({ default: EnglishLanding }))
);
const PrivacyPolicy = lazyPage(() =>
  import('./components/PrivacyPolicy').then(({ PrivacyPolicy }) => ({ default: PrivacyPolicy }))
);
const LegalNotice = lazyPage(() =>
  import('./components/LegalPage').then(({ LegalNotice }) => ({ default: LegalNotice }))
);
const TermsOfUse = lazyPage(() =>
  import('./components/LegalPage').then(({ TermsOfUse }) => ({ default: TermsOfUse }))
);
const AuthCallback = lazyPage(() =>
  import('./components/auth/AuthCallback').then(({ AuthCallback }) => ({ default: AuthCallback }))
);
const Dashboard = lazyPage(() =>
  import('./components/Dashboard').then(({ Dashboard }) => ({ default: Dashboard }))
);
const LessonPage = lazyPage(() =>
  import('./components/LessonPage').then(({ LessonPage }) => ({ default: LessonPage }))
);
const CommandReference = lazyPage(() =>
  import('./components/CommandReference').then(({ CommandReference }) => ({ default: CommandReference }))
);
const AiSettings = lazyPage(() =>
  import('./components/AiSettings').then(({ AiSettings }) => ({ default: AiSettings }))
);
const ProfilePage = lazyPage(() =>
  import('./components/ProfilePage').then(({ ProfilePage }) => ({ default: ProfilePage }))
);
const AdminPanel = lazyPage(() =>
  import('./components/AdminPanel').then(({ AdminPanel }) => ({ default: AdminPanel }))
);
const AdminTicketsPage = lazyPage(() =>
  import('./components/admin/AdminTicketsPage').then(({ AdminTicketsPage }) => ({ default: AdminTicketsPage }))
);
const InstitutionAdminPanel = lazyPage(() =>
  import('./components/InstitutionAdminPanel').then(({ InstitutionAdminPanel }) => ({ default: InstitutionAdminPanel }))
);
const TeacherDashboard = lazyPage(() =>
  import('./components/TeacherDashboard').then(({ TeacherDashboard }) => ({ default: TeacherDashboard }))
);
const TeacherClassPage = lazyPage(() =>
  import('./components/teacher/TeacherClassPage').then(({ TeacherClassPage }) => ({ default: TeacherClassPage }))
);
const JoinClass = lazyPage(() =>
  import('./components/JoinClass').then(({ JoinClass }) => ({ default: JoinClass }))
);
const MySupportTickets = lazyPage(() =>
  import('./components/support/MySupportTickets').then(({ MySupportTickets }) => ({ default: MySupportTickets }))
);
const CommandPage = lazyPage(() =>
  import('./components/reference/CommandPage').then(({ CommandPage }) => ({ default: CommandPage }))
);
const CareerPathIndex = lazyPage(() =>
  import('./components/paths/CareerPathPage').then(({ CareerPathIndex }) => ({ default: CareerPathIndex }))
);
const ExamPage = lazyPage(() =>
  import('./components/paths/ExamPage').then((m) => ({ default: m.ExamPage }))
);
const CareerPathPage = lazyPage(() =>
  import('./components/paths/CareerPathPage').then(({ CareerPathPage }) => ({ default: CareerPathPage }))
);
const MachinePage = lazyPage(() =>
  import('./components/machine/MachinePage').then(({ MachinePage }) => ({ default: MachinePage }))
);
const NextSteps = lazyPage(() =>
  import('./components/NextSteps').then(({ NextSteps }) => ({ default: NextSteps }))
);
const ReelTips = lazyPage(() =>
  import('./components/ReelTips').then(({ ReelTips }) => ({ default: ReelTips }))
);
const ClassGuide = lazyPage(() =>
  import('./components/ClassGuide').then(({ ClassGuide }) => ({ default: ClassGuide }))
);
// The public check of a certificate (phase 3, brique 4): the link is the proof.
const CertificatePage = lazyPage(() =>
  import('./components/certificates/CertificatePage').then(({ CertificatePage }) => ({ default: CertificatePage }))
);
const Changelog = lazyPage(() =>
  import('./components/Changelog').then(({ Changelog }) => ({ default: Changelog }))
);
// The English entries are a file of their own: one language per visit.
const ChangelogEn = lazyPage(() =>
  import('./components/ChangelogEn').then(({ ChangelogEn }) => ({ default: ChangelogEn }))
);
const Story = lazyPage(() =>
  import('./components/Story').then(({ Story }) => ({ default: Story }))
);
// The comic: about 60 KB of words per language, so one file per language here too.
const ComicFr = lazyPage(() =>
  import('./components/comic/ComicFr').then(({ ComicFr }) => ({ default: ComicFr }))
);
const ComicEn = lazyPage(() =>
  import('./components/comic/ComicEn').then(({ ComicEn }) => ({ default: ComicEn }))
);
const LtiLinkPage = lazyPage(() =>
  import('./components/lti/LtiLinkPage').then(({ LtiLinkPage }) => ({ default: LtiLinkPage }))
);
const NotFound = lazyPage(() =>
  import('./components/NotFound').then(({ NotFound }) => ({ default: NotFound }))
);

const routes: RouteObject[] = [
  // Pathless root: one French error screen (and stale-chunk auto-reload) for
  // every route, instead of React Router's raw "Unexpected Application Error!".
  {
    Component: RootLayout,
    ErrorBoundary: RouteError,
    children: [
      // Public pages
      { path: '/', Component: HomePage },
      { path: '/privacy', Component: PrivacyPolicy },
      { path: '/mentions-legales', Component: LegalNotice },
      { path: '/conditions', Component: TermsOfUse },
      { path: '/changelog', Component: Changelog },
      { path: '/story', Component: Story },
      { path: '/bd', Component: ComicFr },
      { path: '/parcours', Component: CareerPathIndex },
      { path: '/parcours/:pathSlug', Component: CareerPathPage },
      { path: '/et-apres', Component: NextSteps },
      { path: '/guide-enseignant', Component: ClassGuide },
      { path: '/reels', Component: ReelTips },
      { path: '/attestation/:certificateId', Component: CertificatePage },
      // The same pages in English: one entry here and one in i18n/paths.ts per translated page.
      {
        path: '/en',
        Component: EnglishRoutes,
        children: [
          { index: true, Component: EnglishHomePage },
          { path: 'parcours', Component: CareerPathIndex },
          { path: 'parcours/:pathSlug', Component: CareerPathPage },
          { path: 'et-apres', Component: NextSteps },
          { path: 'guide-enseignant', Component: ClassGuide },
          { path: 'reels', Component: ReelTips },
          { path: 'privacy', Component: PrivacyPolicy },
          { path: 'mentions-legales', Component: LegalNotice },
          { path: 'conditions', Component: TermsOfUse },
          { path: 'story', Component: Story },
          { path: 'bd', Component: ComicEn },
          { path: 'changelog', Component: ChangelogEn },
          { path: 'attestation/:certificateId', Component: CertificatePage },
          // The application in English: the pages listed in i18n/paths.ts. A
          // page missing here stays French only, and every link to it goes to
          // the French page.
          {
            path: 'app',
            Component: Layout,
            children: [
              { index: true, Component: Dashboard },
              { path: 'learn/:moduleId/:lessonId', Component: LessonPage },
              { path: 'epreuve/:examId', Component: ExamPage },
              { path: 'reference', Component: CommandReference },
              { path: 'reference/:commandSlug', Component: CommandPage },
              { path: 'settings', Component: AiSettings },
              { path: 'profile', Component: ProfilePage },
              { path: 'admin', Component: AdminPanel },
              { path: 'admin/signalements', Component: AdminTicketsPage },
              { path: 'institution', Component: InstitutionAdminPanel },
              { path: 'join', Component: JoinClass },
              { path: 'machine', Component: MachinePage },
              { path: 'lti', Component: LtiLinkPage },
              { path: 'support', Component: MySupportTickets },
              { path: 'teacher', Component: TeacherDashboard },
              { path: 'teacher/classes/:classId', Component: TeacherClassPage },
            ],
          },
          { path: '*', Component: NotFound },
        ],
      },
      { path: '/auth/callback', Component: AuthCallback },

      // App — all learning routes under /app
      {
        path: '/app',
        Component: Layout,
        children: [
          { index: true, Component: Dashboard },
          { path: 'learn/:moduleId/:lessonId', Component: LessonPage },
          { path: 'epreuve/:examId', Component: ExamPage },
          { path: 'reference', Component: CommandReference },
          { path: 'reference/:commandSlug', Component: CommandPage },
          { path: 'settings', Component: AiSettings },
          { path: 'profile', Component: ProfilePage },
          { path: 'admin', Component: AdminPanel },
          { path: 'admin/signalements', Component: AdminTicketsPage },
          { path: 'institution', Component: InstitutionAdminPanel },
          { path: 'teacher', Component: TeacherDashboard },
          { path: 'teacher/classes/:classId', Component: TeacherClassPage },
          { path: 'join', Component: JoinClass },
          { path: 'machine', Component: MachinePage },
          { path: 'lti', Component: LtiLinkPage },
          { path: 'support', Component: MySupportTickets },
        ],
      },

      // Backward-compatibility redirects (old routes without /app prefix)
      {
        path: '/learn/:moduleId/:lessonId',
        loader: ({ params }) => redirect(`/app/learn/${params.moduleId}/${params.lessonId}`),
      },
      {
        path: '/reference',
        loader: () => redirect('/app/reference'),
      },

      // Catch-all 404
      { path: '*', Component: NotFound },
    ],
  },
];

export const router = createBrowserRouter(routes);

/** The parts of the app that show nothing of their page before the English texts are there. */
const NEEDS_ENGLISH_PACK = /^\/en\/app(\/?$|\/(learn|epreuve)\/)/;

/**
 * The page at this address, and its layout. Read in `routes`: the router's own
 * copy turns each Component into an element, which hides its `preload`.
 */
export function pagesAt(pathname: string): LazyPage[] {
  return (matchRoutes(routes, pathname) ?? []).flatMap(({ route }) =>
    route.Component && 'preload' in route.Component ? [route.Component as LazyPage] : []);
}

/** The locked modules are worth a short wait only: the provider loads them anyway. (A page that names lessons has the outline in its own code, and waits for it.) */
const OUTLINE_WAIT_MS = 3000;

/** Loads the code of the page at this address, with its layout and its language (main.tsx, first page only), and says whether it arrived. */
export async function preloadPage(pathname: string): Promise<boolean> {
  const pages = pagesAt(pathname).map((page) => page.preload());
  if (NEEDS_ENGLISH_PACK.test(pathname)) pages.push(preloadEnglish());
  const outline = preloadCurriculumBundle();
  const arrived = await Promise.all(pages);
  await Promise.race([outline, new Promise((resolve) => { setTimeout(resolve, OUTLINE_WAIT_MS); })]);
  return arrived.every(Boolean);
}
