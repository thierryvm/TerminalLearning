# Architecture — Terminal Learning

> Last updated: 22 December 2026

## Stack

| Layer | Technology | Notes |
|-------|-----------|-------|
| Framework | React 19 + Vite 8 | SPA; public pages and lessons are prerendered at build time |
| Routing | React Router v8 | Hash-free, SPA rewrites via Vercel |
| Styling | Tailwind CSS v4 + shadcn/ui | Design tokens in `docs/GUIDELINES.md` |
| Animations | CSS keyframes + IntersectionObserver | 150–300ms micro-interactions |
| Auth | Supabase Auth | Email + GitHub OAuth + Google OAuth (PKCE) |
| Database | Supabase PostgreSQL + RLS | `eu-west-1` (Ireland) |
| State | React Context | ProgressContext (hybrid local/remote) |
| Error tracking | Sentry (free tier) | Browser errors, sent through `/api/sentry-tunnel` |
| Analytics | Vercel Analytics | Cookieless |
| Tests | Vitest + Testing Library, Playwright | Unit, integration, E2E; SQL tests replay the migrations |
| CI/CD | GitHub Actions → Vercel | lint → type-check → test → build → deploy |

## Route Structure

```
/                        → Landing.tsx          (public, SEO)
/privacy                 → PrivacyPolicy.tsx     (GDPR)
/mentions-legales        → LegalPage.tsx         (legal notice)
/conditions              → LegalPage.tsx         (terms of use)
/changelog               → Changelog.tsx         (public release notes)
/story                   → Story.tsx             (public project story)
/bd                      → comic/ComicFr.tsx     (the story as a comic; /en/bd → comic/ComicEn.tsx)
/parcours[/:pathSlug]    → paths/CareerPathPage.tsx (career paths)
/et-apres                → NextSteps.tsx         (moving to the real terminal)
/guide-enseignant        → ClassGuide.tsx        (using the site with a class, for teachers)
/reels                   → ReelTips.tsx          (the Instagram tips, each with its lesson)
/attestation/:id         → certificates/CertificatePage.tsx (public certificate)
/en/...                  → the same pages and the app in English (i18n/EnglishRoutes)
/auth/callback           → AuthCallback.tsx      (OAuth PKCE exchange)
/app                     → Layout.tsx            (app shell)
/app/                    → Dashboard.tsx         (progress overview)
/app/learn/:id/:lessonId → LessonPage.tsx        (lesson + terminal)
/app/epreuve/:examId     → paths/ExamPage.tsx    (exam of a career path level)
/app/reference[/:slug]   → CommandReference.tsx, reference/CommandPage.tsx
/app/settings            → AiSettings.tsx        (AI tutor)
/app/profile             → ProfilePage.tsx
/app/teacher[/classes/:classId] → TeacherDashboard.tsx, teacher/TeacherClassPage.tsx
/app/join                → JoinClass.tsx         (invitation code)
/app/institution         → InstitutionAdminPanel.tsx
/app/admin               → AdminPanel.tsx
/app/support             → support/MySupportTickets.tsx
*                        → NotFound.tsx          (404)
```

Backward-compatible redirects from pre-v1 routes (`/learn/...`, `/reference`) are handled in `routes.ts`.

## Source Structure

Main files only; browse `src/` for the full list.

```
src/
├── lib/                          # Infrastructure / external service clients
│   ├── supabase.ts               # Typed Supabase client (null-safe)
│   └── sentry.ts                 # Sentry init + error boundary
├── app/
│   ├── App.tsx                   # Root: ErrorBoundary > AuthProvider > ProgressProvider
│   ├── routes.ts                 # React Router config
│   ├── components/
│   │   ├── auth/
│   │   │   ├── LoginModal.tsx    # Email + OAuth modal (Zod validation)
│   │   │   ├── UserMenu.tsx      # Avatar + sync status + logout
│   │   │   └── AuthCallback.tsx  # /auth/callback PKCE handler
│   │   ├── ui/                   # shadcn/ui primitives (generated)
│   │   ├── figma/                # Figma Make–generated assets
│   │   ├── Landing.tsx           # Public landing page
│   │   ├── Layout.tsx            # /app shell + sidebar (eager — not lazy)
│   │   ├── Dashboard.tsx         # Progress overview
│   │   ├── LessonPage.tsx        # Lesson content + exercises
│   │   ├── TerminalEmulator.tsx  # Interactive terminal
│   │   ├── CommandReference.tsx  # Command cheat sheet
│   │   ├── PrivacyPolicy.tsx     # GDPR policy page
│   │   ├── PageLoader.tsx        # Accessible spinner — Suspense fallback for lazy routes
│   │   └── NotFound.tsx          # 404 page
│   ├── context/
│   │   ├── AuthContext.tsx       # Session, user, signOut
│   │   ├── ProgressContext.tsx   # Progress state (local + Supabase sync)
│   │   └── EnvironmentContext.tsx # Selected env (linux/macos/windows) + persistence
│   ├── lib/
│   │   └── progressSync.ts       # mergeProgress() + getDelta() utilities
│   ├── types/
│   │   ├── curriculum.ts         # ENVIRONMENTS, LEVELS, ROADMAP_PRIORITIES, EnvId
│   │   └── database.ts           # Supabase DB types (Phases 3+)
│   ├── data/
│   │   ├── curriculum.ts         # ⚠️ Critical — all modules + lessons (140 lessons, 19 modules)
│   │   ├── terminalEngine.ts     # Terminal command interpreter (env-aware), split over `commands/*.ts`
│   │   ├── commandCatalogue.ts   # Command catalogue with level + prerequisites metadata
│   │   ├── validators.ts         # 44 exercise validation functions (extracted from curriculum)
│   │   └── landingContent.ts     # Static data for Landing page (MODULE_PREVIEWS)
│   └── hooks/
│       └── useLessonSEO.ts       # SEO meta tags hook for lesson pages
├── test/
│   ├── setup.ts
│   ├── progress.test.tsx         # ProgressContext tests
│   ├── progressSync.test.ts      # mergeProgress + getDelta (10 tests)
│   ├── terminalEngine.test.ts    # Terminal command tests
│   ├── validators.test.ts        # Exercise validator tests
│   ├── curriculumTypes.test.ts   # Curriculum structure + catalogue consistency
│   ├── curriculumEnvAwareness.test.ts # Multi-env coverage tests
│   ├── unlocking.test.ts         # Module unlock / prerequisite logic
│   ├── auth.test.tsx             # Auth context tests
│   ├── terminalPreview.test.tsx  # Terminal preview component tests
│   └── landing.test.tsx          # Landing page module cards
├── styles/
│   ├── index.css                 # Entry CSS
│   ├── tailwind.css              # Tailwind directives
│   ├── theme.css                 # CSS custom properties (design tokens)
│   └── fonts.css                 # Self-hosted Inter + JetBrains Mono
└── main.tsx                      # App entry point
```

## Data Flow

```
curriculum.ts          terminalEngine.ts      commandCatalogue.ts
     │                       │                       │
     ▼                       ▼                       ▼
LessonPage.tsx      TerminalEmulator.tsx    CommandReference.tsx
     │                       │                       │
     └──────────┬────────────┘               EnvironmentContext.tsx
                ▼                                    │
         ProgressContext.tsx   ← AuthContext.tsx      │
                │                     │              │
                ├── localStorage       └── Supabase  └── localStorage
                │   (offline cache)       Auth           (selected env)
                └── Supabase DB        ← progressSync.ts
                    (source of truth       (mergeProgress, getDelta)
                     when connected)
```

**Merge strategy** (Phase 3): completed lessons are never downgraded — `local ∨ remote`.  
**Sync status**: `'local' | 'syncing' | 'synced' | 'error'` exposed via `useProgress().syncStatus`.  
**Environment**: `'linux' | 'macos' | 'windows'` — persisted in localStorage, propagated via `useEnvironment()`.  
Content blocks, command help, and reference entries all resolve env-specific variants at render time via `contentByEnv?.[env] ?? content` fallback pattern.

## Database Schema (Supabase — Phase 3)

```sql
-- profiles: extends auth.users
profiles (id uuid PK, username text, created_at timestamptz)

-- progress: lesson completion records
progress (user_id uuid FK, lesson_id text, completed bool,
          completed_at timestamptz, score int 0-100)
          PK: (user_id, lesson_id)
```

RLS policies: users read and write their own rows; a teacher reads the progress of their own classes. The current schema is the sum of `supabase/migrations/`.

## Security Architecture

| Mechanism | Implementation |
|-----------|---------------|
| CSP / Security headers | `vercel.json` |
| Python of the terminal | `src/lib/python/` (worker, driver), `src/app/data/commands/python.ts`, `scripts/build-python.mjs`. Python itself is [Pyodide](https://github.com/pyodide/pyodide), MPL-2.0, served unmodified |
| Failure log | `src/lib/failures/` (report, export), `src/app/components/admin/FailuresSection.tsx`, migration 063. Anonymous counters, read by `super_admin` in `/app/admin` |
| Sign-ups from Instagram | `src/lib/signUpSource.ts`, `src/app/components/admin/SignUpsSection.tsx`, migration 065. One anonymous number per week, read by `super_admin` in `/app/admin` |
| Auth | Supabase Auth — PKCE flow, no implicit flow |
| JWT | Access 1h + refresh 7d + auto-rotation |
| RLS | Enabled on all Supabase tables |
| Input validation | Zod on the account forms (LoginModal, ProfilePage) |
| No client secrets | Zero API keys in frontend — anon key only |
| Rate limiting | Supabase Auth built-in (5 attempts → lockout) |
| Dependency audit | `npm audit` every week (`security-sentinel.yml`) |
| GDPR | Cookieless analytics, privacy page at `/privacy` |

## Multi-Agent Development Model

```
┌──────────────────────────────────────────────────┐
│              ORCHESTRATOR AGENT                  │
│  Thierry (decision) + Claude Code (coordination) │
│  → map, plan, validate, merge, PR                │
└──────┬──────────┬────────────┬────────────┬──────┘
       │          │            │            │
  ┌────▼───┐ ┌───▼─────┐ ┌───▼────┐ ┌─────▼──────┐
  │FRONTEND│ │BACKEND  │ │SECURITY│ │CURRICULUM  │
  │ Agent  │ │Supabase │ │ Agent  │ │  Agent     │
  │        │ │ Agent   │ │ + TS ↓ │ │            │
  └────────┘ └─────────┘ └────────┘ └────────────┘
       │           │          │            │
       └───────────┴──────────┴────────────┘
                          │
              ┌───────────▼──────────────┐
              │      QA / TEST Agent     │
              │  Vitest + Playwright     │
              │  Lighthouse CI           │
              └──────────────────────────┘

TS = Terminal Sentinel — periodic security audit feeding Security Center (Phase 9)
```

| Agent | Responsibility |
|-------|---------------|
| Orchestrator | Plan, coordination, review, merge |
| Frontend | UI/UX, components, design tokens, charts |
| Backend/Supabase | SQL schema, RLS, Edge Functions, migrations |
| Security | OWASP audit, CSP, RLS review, Terminal Sentinel |
| Curriculum | Lessons, exercises, command catalogue |
| QA | Vitest unit tests, Playwright E2E, Lighthouse |

## Database Schema

**Phase 3 (live):**

```sql
profiles (id uuid PK, username text, created_at timestamptz)
progress (user_id uuid FK, lesson_id text, completed bool,
          completed_at timestamptz, score int 0-100) PK: (user_id, lesson_id)
```

**Phase 7 (live — RBAC, migrations 005+006, 12 April 2026):**

```sql
institutions (id, name, domain_whitelist[], admin_id)         -- ✅ live
classes (id, teacher_id, institution_id, name)                -- ✅ live (teacher_id null once the teacher left the school: 060)
class_enrollments (class_id, student_id)  -- PK composite    -- ✅ live
-- profiles extensions: role, institution_id, display_name, preferred_env  -- ✅ live
admin_audit_log (id, actor_id, action, target_type, target_id, metadata jsonb, created_at)
-- insert-only — RLS: SELECT for super_admin only            -- ✅ live
-- get_my_role() security definer — prevents RLS recursion   -- ✅ live
-- prevent_role_escalation trigger                            -- ✅ live
```

**Phase 7+ (planned):**

```sql
-- progress extensions: time_spent_seconds, attempts_count, hints_used
badges (user_id, badge_id, earned_at)
teacher_notes (id, teacher_id, student_id, note)
tracks (id, title, module_ids[], cefr_target, description)
security_reports (id, run_at, score int, findings jsonb, component text)
```

## Roadmap

| Phase | Status | Scope |
|-------|--------|-------|
| 0 | ✅ | Build, Vercel config, CI/CD |
| 1 | ✅ | Landing, routing, GDPR, SEO, CI |
| 2 | ✅ | Vercel Analytics + Sentry |
| 3 | ✅ | Supabase Auth + progress persistence |
| 4 | ✅ | Curriculum v2 + multi-environment + terminal profiles (192 tests) |
| 5 | 🔄 | Curriculum expansion — 19 modules, 140 lessons |
| 5.5 | ✅ | Terminal Sentinel — automated security audit (THI-36, PR #90) |
| 6 | 🔮 | Terminal multi-session (tabs) |
| 7 | 🔄 | Member space, full RBAC — student/teacher/institution/admin + RLS (THI-37, PR #92) |
| 7c | ✅ | LTI 1.3 for Moodle — open in production since 23 December 2026, launch, account link and grade tried on a real Moodle on 25 December 2026 |
| 8 | ✅ | Ticket system — in-app reports with written replies |
| 9 | 🔄 | Admin Panel — usage, activity, reports and Moodle registration live; Security Center planned |
| 10 | 🔮 | Automated content scheduler (new commands every 2 weeks) |
| 11 | 🔄 | Changelog & Community — /changelog + /story live (THI-84) |
| Final | 🔮 | PWA advanced — installable, offline, push notifications |
