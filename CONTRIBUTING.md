# Contributing to Terminal Learning

Thank you for your interest in contributing! Volunteer, open source, 100% free.

## Getting Started

```bash
git clone https://github.com/thierryvm/TerminalLearning.git
cd TerminalLearning
npm install
cp .env.example .env.local   # fill in VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
npm run dev
```

**Env vars** (see `.env.example`):

- `VITE_SUPABASE_URL` — Supabase dashboard → Settings → API
- `VITE_SUPABASE_ANON_KEY` — same location (public anon key, safe for client)
- `VITE_SENTRY_DSN` — optional, Sentry project DSN

**Trying the site with an account:** `node docker/stack.mjs up` starts a complete copy in Docker, with
its own Supabase and one test account per role. See [`docker/README.md`](docker/README.md).

## Quality Gates (must pass before every commit)

```bash
npm run type-check   # zero TypeScript errors
npm run lint         # zero ESLint errors
npm run test         # all tests pass
npm run build        # production build succeeds
```

## Public Content

A change that a visitor can see also updates what describes it: README, landing page, FAQ in
`index.html`, `public/llms*.txt`. Tests compare the counters, the versions and the README GIFs with
the code. If the terminal output shown in a GIF changes, film it again with `npm run generate-demo`.

## Development Workflow

- Branch from `main` → `feature/THI-XX-description` or `fix/THI-XX-description`
- Follow [Conventional Commits](https://www.conventionalcommits.org/)
- Open a PR — CI must pass before merge

See [docs/CONVENTIONS.md](docs/CONVENTIONS.md) for full branch/commit/PR conventions.

## Critical Files — Touch With Care

| File | Risk |
|------|------|
| `src/app/data/curriculum.ts` | Modifying breaks tests + user progress |
| `src/app/context/ProgressContext.tsx` | Bug = data loss for users |
| `src/app/data/terminalEngine.ts` | Each new command needs a test |
| `vercel.json` | Loosening CSP is a security regression |

## Adding Terminal Commands

New commands go in `src/app/data/terminalEngine.ts` inside `executeCommand`.
Each command **must** have a test in `src/test/terminalEngine.test.ts`.

## Adding Lessons

Lessons live in `src/app/data/curriculum.ts`. Each lesson needs:

- A unique `id` (slug), `title`, `description`, `blocks` (content), optional `exercise`

## Auth-Gated Features (Phase 3+)

Use `useAuth()` from `src/app/context/AuthContext.tsx` to access session/user.
Use `useProgress()` from `src/app/context/ProgressContext.tsx` for synced progress.

**Roles:** `useUserRole()` (`src/lib/hooks/useUserRole.ts`) exposes the user's role
(`super_admin`, `institution_admin`, `teacher`, `pending_teacher`, `student`). It only drives the
interface: Row Level Security in the database is the real boundary.

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for source structure, data flow, and DB schema.

## Reporting Issues

[GitHub Issues](https://github.com/thierryvm/TerminalLearning/issues) for bugs.
For security vulnerabilities → [SECURITY.md](SECURITY.md).

## License

By contributing, your code is released under the [MIT License](LICENSE).
