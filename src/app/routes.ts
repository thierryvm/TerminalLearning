import { createElement } from 'react';
import { createBrowserRouter, redirect } from 'react-router';
import { lazyWithRetry } from './lib/lazyWithRetry';
import { RouteError } from './components/RouteError';
import { RootLayout } from './components/RootLayout';
import { EnglishRoutes } from './i18n/EnglishRoutes';

// Route-level code splitting — each route loads its own JS chunk on demand.
// Layout is lazy so that Sidebar → curriculum.ts is excluded from the main bundle,
// improving TBT/INP for Landing-page visitors who never enter /app.
const Layout = lazyWithRetry(() =>
  import('./components/Layout').then(({ Layout }) => ({ default: Layout }))
);

/**
 * Loads the home page's code ahead of the first render (main.tsx only: a later
 * call would swap the component of a page on screen). A React.lazy component
 * shows its fallback even when its module is already there, hence HomePage.
 */
let preloaded: typeof import('./components/Landing') | undefined;
export const preloadLanding = async () => {
  preloaded = await import('./components/Landing');
};
export const isHomePath = (pathname: string) => /^\/(en\/?)?$/.test(pathname);

const Landing = lazyWithRetry(() =>
  import('./components/Landing').then(({ Landing }) => ({ default: Landing }))
);
const EnglishLanding = lazyWithRetry(() =>
  import('./components/Landing').then(({ EnglishLanding }) => ({ default: EnglishLanding }))
);
const HomePage = () => createElement(preloaded?.Landing ?? Landing);
const EnglishHomePage = () => createElement(preloaded?.EnglishLanding ?? EnglishLanding);
const PrivacyPolicy = lazyWithRetry(() =>
  import('./components/PrivacyPolicy').then(({ PrivacyPolicy }) => ({ default: PrivacyPolicy }))
);
const LegalNotice = lazyWithRetry(() =>
  import('./components/LegalPage').then(({ LegalNotice }) => ({ default: LegalNotice }))
);
const TermsOfUse = lazyWithRetry(() =>
  import('./components/LegalPage').then(({ TermsOfUse }) => ({ default: TermsOfUse }))
);
const AuthCallback = lazyWithRetry(() =>
  import('./components/auth/AuthCallback').then(({ AuthCallback }) => ({ default: AuthCallback }))
);
const Dashboard = lazyWithRetry(() =>
  import('./components/Dashboard').then(({ Dashboard }) => ({ default: Dashboard }))
);
const LessonPage = lazyWithRetry(() =>
  import('./components/LessonPage').then(({ LessonPage }) => ({ default: LessonPage }))
);
const CommandReference = lazyWithRetry(() =>
  import('./components/CommandReference').then(({ CommandReference }) => ({ default: CommandReference }))
);
const AiSettings = lazyWithRetry(() =>
  import('./components/AiSettings').then(({ AiSettings }) => ({ default: AiSettings }))
);
const ProfilePage = lazyWithRetry(() =>
  import('./components/ProfilePage').then(({ ProfilePage }) => ({ default: ProfilePage }))
);
const AdminPanel = lazyWithRetry(() =>
  import('./components/AdminPanel').then(({ AdminPanel }) => ({ default: AdminPanel }))
);
const AdminTicketsPage = lazyWithRetry(() =>
  import('./components/admin/AdminTicketsPage').then(({ AdminTicketsPage }) => ({ default: AdminTicketsPage }))
);
const InstitutionAdminPanel = lazyWithRetry(() =>
  import('./components/InstitutionAdminPanel').then(({ InstitutionAdminPanel }) => ({ default: InstitutionAdminPanel }))
);
const TeacherDashboard = lazyWithRetry(() =>
  import('./components/TeacherDashboard').then(({ TeacherDashboard }) => ({ default: TeacherDashboard }))
);
const TeacherClassPage = lazyWithRetry(() =>
  import('./components/teacher/TeacherClassPage').then(({ TeacherClassPage }) => ({ default: TeacherClassPage }))
);
const JoinClass = lazyWithRetry(() =>
  import('./components/JoinClass').then(({ JoinClass }) => ({ default: JoinClass }))
);
const MySupportTickets = lazyWithRetry(() =>
  import('./components/support/MySupportTickets').then(({ MySupportTickets }) => ({ default: MySupportTickets }))
);
const CommandPage = lazyWithRetry(() =>
  import('./components/reference/CommandPage').then(({ CommandPage }) => ({ default: CommandPage }))
);
const CareerPathIndex = lazyWithRetry(() =>
  import('./components/paths/CareerPathPage').then(({ CareerPathIndex }) => ({ default: CareerPathIndex }))
);
const ExamPage = lazyWithRetry(() =>
  import('./components/paths/ExamPage').then((m) => ({ default: m.ExamPage }))
);
const CareerPathPage = lazyWithRetry(() =>
  import('./components/paths/CareerPathPage').then(({ CareerPathPage }) => ({ default: CareerPathPage }))
);
const MachinePage = lazyWithRetry(() =>
  import('./components/machine/MachinePage').then(({ MachinePage }) => ({ default: MachinePage }))
);
const NextSteps = lazyWithRetry(() =>
  import('./components/NextSteps').then(({ NextSteps }) => ({ default: NextSteps }))
);
const ReelTips = lazyWithRetry(() =>
  import('./components/ReelTips').then(({ ReelTips }) => ({ default: ReelTips }))
);
const ClassGuide = lazyWithRetry(() =>
  import('./components/ClassGuide').then(({ ClassGuide }) => ({ default: ClassGuide }))
);
// The public check of a certificate (phase 3, brique 4): the link is the proof.
const CertificatePage = lazyWithRetry(() =>
  import('./components/certificates/CertificatePage').then(({ CertificatePage }) => ({ default: CertificatePage }))
);
const Changelog = lazyWithRetry(() =>
  import('./components/Changelog').then(({ Changelog }) => ({ default: Changelog }))
);
// The English entries are a file of their own: one language per visit.
const ChangelogEn = lazyWithRetry(() =>
  import('./components/ChangelogEn').then(({ ChangelogEn }) => ({ default: ChangelogEn }))
);
const Story = lazyWithRetry(() =>
  import('./components/Story').then(({ Story }) => ({ default: Story }))
);
const LtiLinkPage = lazyWithRetry(() =>
  import('./components/lti/LtiLinkPage').then(({ LtiLinkPage }) => ({ default: LtiLinkPage }))
);
const NotFound = lazyWithRetry(() =>
  import('./components/NotFound').then(({ NotFound }) => ({ default: NotFound }))
);

export const router = createBrowserRouter([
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
]);
