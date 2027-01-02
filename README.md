# Terminal Learning

> **Learn the terminal by doing — not just reading.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?style=flat-square&logo=vercel)](https://terminallearning.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald?style=flat-square)](LICENSE)
[![CI Status](https://img.shields.io/github/actions/workflow/status/thierryvm/TerminalLearning/ci.yml?style=flat-square&logo=github&label=CI)](https://github.com/thierryvm/TerminalLearning/actions)
[![Built with Vite](https://img.shields.io/badge/Built%20with-Vite%208-646cff?style=flat-square&logo=vite)](https://vitejs.dev)
[![React](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react)](https://react.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-38bdf8?style=flat-square&logo=tailwindcss)](https://tailwindcss.com)

---

![A lesson on listing files: the same steps typed on Linux, macOS and Windows, with the prompt and the commands of each system](public/demo.gif)

![A lesson terminal: moving into a folder passes the exercise, then a folder and a file are created and read back](public/demo-terminal.gif)

## The Problem

The terminal is powerful — but also frustrating to learn. Commands look different on Linux, macOS, and Windows. Most tutorials just show you code to copy-paste, with no feedback when something goes wrong. And switching between operating systems? That means starting over.

**Terminal Learning fixes this.** It's a free, open-source web platform where you practice real terminal commands in a simulated terminal — with exercises, validation, and contextual help adapted to *your* operating system.

No account required. No setup. Just open it and start learning.

🌐 **[Try it live →](https://terminallearning.dev)**

---

## ✨ Key Features

- 🖥️ **Interactive terminal** — type real commands in a simulated shell that answers like bash, zsh or PowerShell (nothing runs on your computer), with complete manuals (`man`, `--help`, `Get-Help`) for the most used commands, Git, `tar`, `curl` and `ssh` included
- 🌍 **Multi-environment** — learn on Linux, macOS, or Windows — the interface adapts
- 🔒 **Progressive curriculum** — 20 modules, 145 lessons, 111 documented commands, 4,000+ unit tests
- 🧭 **Career paths** — 8 job-oriented paths ([`/parcours`](https://terminallearning.dev/parcours)): developer, sysadmin/DevOps, data, cybersecurity, ethical hacking, IT support, creatives, starting computing studies — each one links the lessons it needs and the skills it validates
- 🇫🇷 🇬🇧 **French / English** — French first; the whole site, app and lessons included, also exists in English ([`/en`](https://terminallearning.dev/en))
- 🪪 **Feels like your own computer** — the real home folders of each system (`/home`, `/Users`, `C:\Users`), a signed-in learner sees their own name instead of `user`, and a whole module makes the terminal their own: aliases, prompt, themes, then a theme with their own colours (Starship, Oh My Zsh, Oh My Posh)
- 🛡️ **The defender's side** — read logs and find the intruder, check what a machine shows to the network, each module ending with a mission where no command is given
- 🤖 **AI as a dev tool** — an early module teaches to read a command before running it, whether it comes from an AI or the web; a later one covers using AI professionally (prompts, debugging, security)
- 🎯 **Offensive security** — attack to defend better, on simulated machines only: the legal frame of a penetration test, reconnaissance, the hunt for forgotten secrets, encoding vs encryption, privilege escalation, the web on the command line, hardening and the final report, each flaw fixed after it is found
- 💾 **Progress saved automatically** — locally, or synced to the cloud with a free account
- 📖 **Contextual help** — `help <command>` returns usage and examples for your environment
- 🧑‍🏫 **Optional AI tutor (BYOK)** — contextual help on the current lesson via your own key (OpenRouter, for Claude, GPT, Mistral and DeepSeek models, or Anthropic), for adults only because OpenRouter requires it; everything else is open from age 13; keys stay in your browser, never relayed through our servers
- 🏫 **Multi-role classroom** — teachers create classes & share invitation codes, give career paths as assignments, follow and evaluate each student; a school invites, approves and removes its own teachers — Row Level Security enforced at the database
- 📜 **Proof of work** — lessons are replayed and verified by the server, and a signed-in learner can create a public certificate of them, with the career path levels passed
- 🎓 **Designed for everyone** — schools, universities, self-taught developers
- 💸 **100% free, forever** — no paywall, no ads, no catch

---

## 🌍 Environment Switching

Most terminal tutorials assume you're on Linux. Terminal Learning doesn't.

Select your environment and everything adapts — the prompt style, the commands, the exercises, and the hints:

| | Linux | macOS | Windows |
|---|---|---|---|
| **Prompt** | `user@host:~$` | `user@host ~ %` | `PS C:\Users\user>` |
| **Shell** | bash | zsh | PowerShell |
| **Example** | `ls`, `chmod`, `apt` | `ls`, `chmod`, `brew` | `dir`, `Set-ExecutionPolicy`, `winget` |

This makes learning more realistic and less confusing — you practice the exact commands you'll actually use.

> WSL (Windows Subsystem for Linux) support is planned.

---

## 🛠 Tech Stack

| Layer | Technology | Version |
|-------|-----------|---------|
| Bundler | Vite | 8.x |
| UI Framework | React | 19.x |
| Routing | React Router | 8.x |
| Styling | Tailwind CSS | 4.x |
| Components | shadcn/ui (Radix UI) | latest |
| Animations | CSS keyframes + IntersectionObserver | — |
| Auth & Database | Supabase (PostgreSQL + RLS) | 2.x |
| Error Tracking | Sentry (free tier) | 11.x |
| Tests | Vitest + Playwright | — |
| Deployment | Vercel (free tier) | — |

---

## 📁 Architecture

Full architecture, data flow diagrams, and database schema are documented in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## 🔒 Security

Security is built in from day one. Scores given by the project's own AI audit agents in May 2026 (not an external certification):

- `security-auditor` (app-layer OWASP) : **8.8/10**
- `llm-security-auditor` (AI Tutor BYOK) : **9.4/10**
- `lti-auditor` (LTI 1.3 crypto chain) : **9.5/10**

- **Strict CSP** — no `unsafe-eval`, no `unsafe-inline`, SHA-256 hash for critical CSS, no third-party `vercel.live` in prod. WebAssembly is allowed in one place only: the worker that runs Python, served from this site with a policy of its own
- **Auth** — Supabase Auth with PKCE flow, JWT rotation, built-in rate limiting
- **Database** — Row Level Security on all tables, anon key only client-side
- **API** — sliding-window rate limiter (non-spoofable `x-vercel-forwarded-for`) on every `/api` endpoint: 50 requests/min per IP for `/api/sentry-tunnel` and the `/api/lti/*` endpoints, 20 for `/api/verify-lesson`, 10 for `/api/support/notify`
- **LTI endpoints** — open in production since 23 December 2026, for registered Moodle sites only (the `LTI_ENABLED` flag switches them all off): the launch verifies the platform's signature, then a single-use ticket bound to the browser links the account; no `service_role` key on the server
- **Sentry tunnel** — server-side scrubber redacts API keys / JWTs / PII from envelopes before forwarding (covers `event`, `transaction`, `profile`, `check_in` types)
- **GDPR** — cookieless analytics, privacy page at `/privacy`, legal notice at `/mentions-legales`, terms of use at `/conditions`, no PII in logs
- **Weekly checks** — `npm audit`, secret scanning (gitleaks) and HTTP headers, every Monday (`security-sentinel.yml`)
- **Specialized auditing agents** — `security-auditor` (app-layer), `route-attack-auditor` (HTTP-level), `vercel-firewall-auditor` (WAF), `prompt-guardrail-auditor` (LLM)

Full security policy and vulnerability reporting: [SECURITY.md](SECURITY.md). Internal audit log: [docs/security-audit-log.md](docs/security-audit-log.md).

---

## 🗺 Roadmap

| Phase | Status | Description |
|-------|--------|-------------|
| **Phase 0** | ✅ Done | Initial deployment on Vercel |
| **Phase 1** | ✅ Done | Landing page, routing, SEO/OpenGraph, GDPR |
| **Phase 2** | ✅ Done | Vercel Analytics + Sentry error monitoring + source maps |
| **Phase 3** | ✅ Done | Supabase Auth + user progress sync |
| **Phase 4** | ✅ Done | Curriculum v2 + multi-environment selection + terminal profiles |
| **Phase 5** | 🔄 In progress | Curriculum expansion: 20 modules, 145 lessons, 4,000+ unit tests, plus Playwright E2E on desktop, tablet and mobile |
| **Phase 5.5** | ✅ Done | Terminal Sentinel — automated security & content audit agents |
| **Phase 7** | 🔄 In progress | Roles and member space — student / teacher / institution_admin / super_admin roles, profile, certificates and evaluations are live; stats and badges are planned |
| **Phase 7b** | ✅ Done | AI Tutor V1 — optional BYOK contextual tutor (OpenRouter / Anthropic), client-side keys, live in production |
| **Phase 7c** | ✅ Done | LTI 1.3 for Moodle — open in production since 23 December 2026: verified launch, account and course-to-class linking, grades back to the Moodle gradebook; launch, account link and grade tried on a real Moodle 5.3 on 25 December 2026. Linking a course to a class is still to be tried on a real Moodle, with a pilot school |
| **B2B classroom** | ✅ Done | Teacher class management + invitation codes, student enrollment, career paths as assignments, progress and evaluations; a school manages its own teachers (staff code, requests, departures, classes handed over) |
| **Verified progress** | ✅ Done | Lessons replayed by the server, public certificates, with the career path levels passed |
| **Career path exams** | ✅ Done | Three levels for each of the 8 career paths, on random data, replayed by the server |
| **Reference** | ✅ Done | Unified command reference (`/app/reference`) — single source of truth, per-OS variants + official documentation links |
| **THI-29** | ✅ Done | Module 11 — AI as a dev tool (12 lessons, `ai-help` command) |
| **THI-84** | ✅ Done | Public changelog ([terminallearning.dev/changelog](https://terminallearning.dev/changelog)) + project story ([terminallearning.dev/story](https://terminallearning.dev/story)), also told as a comic ([terminallearning.dev/bd](https://terminallearning.dev/bd), [in English](https://terminallearning.dev/en/bd)) |
| **Security** | ✅ Done | Post-Phase 7 hardening — CSP, SHA-pinned CI, credential rotation, audit agents |
| **Maintenance** | 🔄 Ongoing | Security audits (OWASP/CSP/RLS), Sentry monitoring, dependency updates |
| **Phase 6** | 🔮 Planned | Terminal multi-session (tabs) |
| **Phase 8** | ✅ Done | Ticket system — reports sent from the app, with written replies |
| **Phase 9** | 🔄 In progress | Admin panel — usage figures, a year of activity, user reports, a log of the failures of Python, schools and their Moodle registration are live for the maintainer; the security center is planned |
| **Phase 10** | 🔮 Planned | Automated content — new commands unlocked every 2 weeks |

Full details in [docs/ROADMAP.md](docs/ROADMAP.md).

---

## ⚙️ Getting Started

### Prerequisites

- Node.js 26 (the version in `.nvmrc`, used by CI and production)
- npm (it comes with Node.js)

### Installation

```bash
git clone https://github.com/thierryvm/TerminalLearning.git
cd TerminalLearning
npm install
cp .env.example .env.local   # add your VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

> The app works without Supabase credentials — progress is saved locally. Auth and sync require a Supabase project.

### Build

```bash
npm run build        # Production build → dist/
npm run test         # Unit tests (Vitest)
npm run test:e2e     # E2E tests (Playwright)
```

---

## 🤝 Contributing

Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [docs/CONVENTIONS.md](docs/CONVENTIONS.md) before opening a pull request.

```bash
git checkout -b feature/my-feature
# ... make your changes
git commit -m "feat(scope): description"
gh pr create
```

All PRs must pass CI (type-check → lint → tests → build) before merge.

---

## 💜 Support the Project

Terminal Learning is a volunteer project — free now, free forever.

If it helped you or your students, here is how you can support it, only if you feel like it:

- ⭐ **Star the repo** — helps visibility on GitHub
- 🐛 **Report bugs** — [open an issue](https://github.com/thierryvm/TerminalLearning/issues)
- 🤝 **Contribute** — code, curriculum, translations, feedback
- ☕ **[Ko-fi](https://ko-fi.com/thierryvm)** — a one-time coffee
- 💜 **[GitHub Sponsors](https://github.com/sponsors/thierryvm)** — a one-time contribution from your GitHub account

Every lesson stays open to everyone, donation or not.

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.

---

## Acknowledgments

- UI components from [shadcn/ui](https://ui.shadcn.com/) (MIT)
- Initial design created with [Figma Make](https://www.figma.com/make/)
- Developed with [Claude Code](https://claude.com/claude-code) (Anthropic)
- Icons by [Lucide](https://lucide.dev/)

---

<p align="center">
  Made with ♥ in Belgium &nbsp;·&nbsp;
  <a href="https://terminallearning.dev">Live Demo</a> &nbsp;·&nbsp;
  <a href="https://github.com/thierryvm/TerminalLearning/issues">Report a Bug</a>
</p>
