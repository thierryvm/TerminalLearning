# Roadmap — Terminal Learning

> **Decision (1 October 2026, @thierry):** Terminal Learning becomes **the reference for learning the terminal from scratch up to an intermediate level**, within what a faithful simulation can do. Job-specific tools (offensive security, network analysis, OSINT) are not simulated; the site points to the free platforms that already teach them. Ordered plan: [Phase 5d](#phase-5d--from-the-basics-to-an-intermediate-level--in-progress-planned-1-october-2026). Delivery checklist: [`docs/processes/curriculum-delivery-checklist.md`](processes/curriculum-delivery-checklist.md).
>
> **Last update:** 2 January 2027 — **Check before you run**: a new module right after pipes, for commands found on the web or suggested by an AI. Three new lessons (deleting too much, overwriting a file, a line to paste) and three lessons on AI moved there and made simpler; all eight career paths use it. Before that, on 28 December 2026: **Reading a long file**: a new lesson with `less` and `more`, a `jq` that reads JSON, the Tab key in the lesson on `cd`, a sheet for `tr`. Before that, the same day: **Git and GitHub, practised for real**: the drawing of the branches, a project with a history to clone, three lessons (joining a project, a refused push, reviewing a Pull Request), a conflict corrected by hand. Before that, on 27 December: **The same case, from both sides**: two missions on one night, the authorised tester in the evening and the defender the next morning. Before that, the same day: **Sign-ups that come from Instagram**: an anonymous weekly counter in the admin panel (migration 065). Before that, the same day: **My PC has been hacked, what do I do?**: a mission that ends the network security module, and a terminal that can cut the network. Before that, the same day: **Permissions, explained all the way**: a new lesson on the rights of a folder, the calculation of `755` step by step, inheritance on Windows. Before that: **Failure log**: when Python breaks in a visitor's browser, the admin panel says so in plain words, with an export (migration 063). Before that, on 25 December: **Your own Linux**: `/et-apres` now explains how to get a free virtual machine, break it and repair it; **The machine** (`/app/machine`) is open: a real Debian in the browser, with three outages for the System admin path, attacked by AIs before opening. Before that, the same day: **Exercises you can search in without getting stuck**: looking around is no longer a wrong answer, hint and answer stand above the terminal, the terminal of a lesson survives a visit to another page, reminders of earlier notions, texts of each system kept by a test. Before, the same day — **The tips from the Instagram reels lead to their lesson** (`/reels`, French and English). Before, the same day — **A school manages its own teachers** (migrations 060 to 062): the maintainer creates it once and names its admin after a written check, the admin gives a staff code, accepts requests, removes a teacher and hands their classes over; Moodle moves from trial to available. Before, the same day — **Moodle tried on a real Moodle 5.3** (launch, account link, grade back to the gradebook), a Moodle step-by-step in the teachers' guide, and a registered Moodle can be removed from `/app/admin`; linking a course to a class is still to be tried there, and there is no pilot school yet. Before, the same day — **AI tutor models chosen on their answers** (Claude, GPT, Mistral, DeepSeek), Gemini removed, 18+ for the tutor only (#628). Before, 24 December 2026 — **The certificate carries the career path levels** passed on the server, next to the verified lessons (migration 059), and **every module ends with a mission without a given command or a full project**: 8 new missions, 134 lessons. The same day — **A first lesson in real Python**, in the Data & calculations module (Pyodide, in the browser); 126 lessons. The same day — **Managing a system**: 6 lessons on the three systems (software, accounts, groups, `nano`, `vim`, a mission) and the level 3 exam of the System admin path; 19 modules, 125 lessons, and the eight paths have their three levels. The same day — **Replies to user reports** (#613): written by the administrator, read inside the app; and the existing design on the administration, profile and settings pages (#615). The same day — **Troubleshooting a computer**: 4 lessons on the three systems and the level 3 exam of the IT support path; 18 modules, 119 lessons. The same day — **Starting your computing studies**: the former "Teachers and students" path is now for students, teachers get their own guide (`/guide-enseignant`), and the 8 paths say what to do, when and why (#614). Before that, 23 December 2026, evening — **Moodle (LTI 1.3) is open in production, in its trial phase** (#611, #612): registry kept by the administrator, verified launch, account and class linking, grades back to the gradebook; a trial on a real demo Moodle comes next. **Being studied, no date:** a real Linux machine in the browser. Before that, the same day — **Moodle (LTI 1.3), phase 4**: verified launch (#529), account linking (#601), repair of a wrong link (#603), a Moodle course linked to a class whose students join it without a code (#605). **Level 2 exams** for the 8 career paths, on data drawn at random and replayed by the server; level 3 comes next. Before that, the same day: **Data & calculations module**: 4 lessons (replace text, choose columns, calculate, mission) with `sed`, `awk` and PowerShell's CSV commands, linked to 6 career paths; 17 modules, 115 lessons, 99 commands. Next: troubleshooting a Windows computer. Before that, **Scripts & automation module**: 6 lessons (conditions, loops, arguments, bulk renaming, reading a list, mission) on the three systems, linked to the 8 career paths. Before that, 22 December 2026 — **A module to make the terminal your own**: aliases, prompt and themes get a module open to everyone, with a fourth lesson, one's own theme and colours; 15 modules, 105 lessons. Before that, **Themes and plugins**: a third lesson on making the terminal your own (Starship, Oh My Zsh, Oh My Posh, the Git branch in the prompt), 104 lessons. Before that, **Beginner audit**: exercises that accepted dangerous or wrong answers now refuse them, everyday commands that failed now answer, and the learner's own name and real home folders show in the terminal. Before that, **Make the terminal your own**: 2 lessons in Variables & Scripts (aliases, prompt and colours, on the three systems), 14 modules, 103 lessons, 96 commands. Next: level 2 and 3 exams, certificate, defensive exam. Before: 22 December 2026 — **Network security** module (6 lessons): addresses, exposed ports, deceptive domains, fingerprints, firewall, audit. Next: level 2 and 3 exams, certificate, defensive exam. Before: 22 December 2026 — **Disk and archives**: 3 lessons in the Files module (`df`/`du`, `tar`, `zip`), 95 lessons, 93 commands, four career paths linked. Next: scripts and `sed`/`awk`. Before: **Exercises without the command** (batch 4/4, done): Offensive security and AI, the rule applies to every lesson. Before: 22 December 2026 — **Logs and detection** module (5 lessons, 13 modules, 92 lessons): system log, logins, brute force, web log, investigation. Next: network module for security, then exams. Before: 22 December 2026 — **Exercises without the command** (batch 3/4): Git and GitHub, each step checks the real state of the repository. Next: batch 4 (AI, Offensive security). Before: 22 December 2026 — **Sort, count, cut, compare**: Reading module from 4 to 9 lessons (`sort`, `uniq`, `cut`, `diff`, a mission), 87 lessons, seven career paths linked; `ForEach-Object` and `Sort-Object { [int]$_ }` simulated. Next: disk and archives. Before: 22 December 2026 — **Exercises without the command** (batch 2/4): Permissions, Processes, Redirection and Network. Next: batch 3 (Git, GitHub), batch 4 (AI, Offensive security). Before: 22 December 2026 — seven commands to observe a machine (`ss`, `lsof -i`, `who`, `last`, `journalctl`, `strings`, `xxd`) and their PowerShell equivalents, 91 documented commands. Before: 22 December 2026 — **Exercises without the command** (batch 1/4): Navigation, Files, Reading and Variables ask for a result, the hint gives a lead, the answer unlocks after 3 tries. Next: batch 2 (Permissions, Processes, Redirection, Network), batch 3 (Git, GitHub), batch 4 (AI, Offensive security). Before: 21 December 2026 — **Career paths**: 40 lesson links added to six paths and five competency frameworks written (8 out of 8, FR and EN). Next: `sort`/`uniq`/`cut`/`diff` lessons, then logs, disk and archives. Before: 21 December 2026 — **Offensive security** (3/3, module complete): "The web on the command line" (`curl -I`, `robots.txt`), "Hardening a machine" (`sshd -T`, `sudo tee`, `Set-NetFirewallProfile`) and "The report" (`grep -v`, `sha256sum`), 82 lessons. Next: `ss`, `last`, `journalctl`, then the Logs and Network security modules. Before: 21 December 2026 — **Offensive security** (2/3): "Encode, hash, encrypt" (`base64 -d`, `sha256sum`, `Get-FileHash`) and "Privilege escalation" (`/etc/crontab`, `chmod 755`, `icacls /remove:g`), 79 lessons. Next: web, hardening and the report. Before: 21 December 2026 — **New Offensive security module** (1/3): the method and the charter of a penetration test, reconnaissance (`id`, `/etc/passwd`), the hunt for secrets (`find -name "*.bak"`, `grep -ri pass`), 12 modules and 77 lessons; `id`, and `rm` refused in a protected folder. Next: encoding/encryption and privilege escalation, then web, hardening and the report. Before: 20 December 2026 — **Permissions and Variables**: "SUID, SGID and sticky bit" (`find -perm`, `sudo -l`) and "Shell history" (`history`, `.bash_history`, `chmod 600`), 74 lessons, for the Ethical hacking path. Before: 20 December 2026 — **Files module**: organise folders (`mkdir -p`, `cp -r`, `rmdir`), `find`, and a first mission with no command given, 72 lessons; wildcards of `Move-Item`/`Copy-Item`/`Remove-Item`. Before: 20 December 2026 — **Module content**: three Git lessons (undo with `git restore`/`git reset`, `git stash`, read the history with `git log --graph`, `git show`, `git tag`), 69 lessons. Next: rebase and forks, `commit --amend`/`revert`/`reflog`, a small offline `gh`, then `find`, `sort`/`uniq`/`cut`, `sed`/`awk` and one mission per module. Before: 13 December 2026 — **Career paths**: `/parcours` and one page per job (7 paths, direct links to the lessons), plan addendum (Lots 10a–10d). Before: 2 October 2026 — **Phase 5d, Lot 1, PR 2b** (#419): wildcards `*`, `?`, `[...]` expand as in bash; `ls` with several operands. Before: **PR 2** (#418): `find`, `xargs`, `rmdir`, GNU `wc` widths, `grep -l`; reference now 81 commands. Next: globbing (`ls *.txt`). Before: **PR 1** (#417): `sort`, `uniq`, `cut` faithful to GNU coreutils 9.4 (captured on WSL's Ubuntu), `Sort-Object`, `Get-Unique`, `Group-Object`; reference now 79 commands. Before: **Lot 0b** (#416): `llms.txt`, `llms-full.txt` and the `index.html` metadata are checked against the curriculum by a test; 10 stale lesson titles fixed. Next: Lot 1 (`sort`, `uniq`, `cut`).
>
> **Previous update:** 1 October 2026 CEST — 🩺 **Full check-up (P1 terminal fidelity, THI-353), continued**: #396 every reference example runs · #397 tables, blank lines and mobile keys · #398 the installed app clears iOS 26's edge blur · #399 git reads real files, outputs match Git 2.56 · **#400 real git branches** (commit graph, ids identical to real git, merges and real conflicts; two fidelity audits, two code reviews) · #401 the landing page only lists commands the terminal runs and the lessons teach, and its terminal preview prints what real shells print. Planned: a **customising the terminal** module (idea from @thierry, #402). **Multi-step exercises checked on the terminal state** (the conflict lesson now resolves a real conflict end to end; no more auto-advance, a « Suivant » button instead). **Git module as steps** (init, first commit, diff, branch, merge). **Remote repositories as in real git** (`push`, `pull`, `fetch`, `clone`, `remote`, branch tracking in `status` and `branch -vv`, #406). **A remote where a colleague pushes** (`fetch`/`pull` bring real commits, a push is rejected with "fetch first", `gh` says it is not simulated; theory gaps 146 → 120). **GitHub module as steps** (remote, push & pull, fetch, pull request, merge strategies, GitHub Actions; #410, theory gaps 120 → 90). **The top of the installed iPhone app is clear at last** (#411, confirmed on @thierry's iPhone). **#413 Windows fidelity** (`ls`/`Get-ChildItem` print PowerShell 7.6's real table, `rm`/`cp`/`mv` are the cmdlets with their parameters — `rm -rf` is refused —, PowerShell's error messages, reference page updated; bash shown on Windows 34 → 32). Next: the ~20 commands taught but not simulated yet (`find`, `sort`, `diff`, `tar`, `Where-Object`…) and the remaining Windows debt (`New-Item`'s table, case-insensitive paths).
>
> **Previous update (26 September 2026 CEST)**: 🩺 **Full check-up (P1 terminal fidelity, THI-353)**: #389 a real shell layer (`;` `&&` `||`, pipelines, every redirection) — **198/198 exercises validate with no red line**; #390 output matches a real shell (`pwd`, `cd -`, `ls` in a pipe, `wc`, `apt`); #391 permanent replay of every lesson's theory (754 commands); #392 `cp`/`mv` into a directory (a `mv file .` wiped the home directory) and native Windows paths in PowerShell — theory gaps **174 → 162**, bash shown on Windows **39 → 37**; #393 audit agents refreshed (13 Opus / 8 Sonnet) + new `terminal-fidelity-auditor` (simulator vs real bash / PowerShell). Public landing roadmap corrected (LTI is a disabled spike, OpenAI BYOK blocked by CORS). Next: PowerShell error messages, `/app/reference` pedagogy, remaining theory gaps (Git history, `gh`, jobs).
>
> **Previous update (6 June 2026 CEST)**: full pre-pause audit (security-auditor 9.4/10, 0 CRITICAL) — see CHANGELOG.
>
> **Sprint 2.A backlog** : THI-237 `classroom-workflow-auditor` agent (gate before step 3) · THI-238 `institution-rbac-auditor` (Sprint 2.B) · THI-239 Vitest tests `joinClassByCode` regression net (gate before step 3) · THI-240 Sidebar refactor "Mes outils" collapsible · THI-241 PostgREST error sanitization · THI-242 institution_admin invitation_code ADR.
>
> **Previous update (17 May 2026)** : 🚨 THI-186 Critical security fix shipped in 3 rounds (progress data leak via `localStorage` not cleared at signout, dormant since Phase 3, 6 weeks undetected). PRs #241/#242/#243. Test suite 1405 → 1417 (+12). THI-187 backlog (reset progression UX). Full chronological history → [Recent Updates Archive](#recent-updates-archive) (bottom of file).
>
> **Current scores (19 May 2026)** : `security-auditor` 9.4-9.5/10 · `llm-security-auditor` 9.4/10 · `lti-auditor` 9.5/10 · `mobile-responsive-auditor` 8.1/10 · `sustain-auditor` 5.5/10 (RED — sas 48h doctrine RETIRED by @thierry 18 May).

---

## Vision

An open-source, free, interactive terminal learning platform targeting **schools and universities**
as a pedagogical tool to train autonomous full-stack developers — from absolute beginners to
professionals who leverage AI as a tool, not a replacement.

---

## Phase 0 — Deployment ✅

- [x] Vite + React + TypeScript app deployed on Vercel
- [x] SPA routing + security headers
- [x] GitHub Actions CI (type-check → lint → test → build)

## Phase 1 — Landing + Content ✅

- [x] Landing page + routing (/, /app, /privacy)
- [x] Interactive terminal engine
- [x] Lesson curriculum + progress tracking
- [x] GDPR + SEO + OpenGraph image

## Phase 2 — Observability ✅

- [x] Vercel Analytics (cookieless)
- [x] Sentry error tracking (frontend) — EU endpoint (ingest.de.sentry.io)

## Phase 3 — User Accounts ✅

- [x] Supabase Auth — email/password + OAuth GitHub + Google
- [x] DB schema + RLS (profiles + progress tables)
- [x] Progress sync: localStorage + Supabase hybrid (never downgrades)
- [x] Security hardening: HSTS, CSP, rate limiting

## Phase 3.5 — UX & Auth upgrade ✅

- [x] Animated terminal hero
- [x] Sidebar auth (UserMenu, sync badge)
- [x] OAuth loading states, TOKEN_REFRESHED sync fix
- [x] Auth deadlock fix — defer Supabase sync outside onAuthStateChange lock (PR #78)
- [x] 160+ unit tests
- [x] Forgotten password (25 December 2026): link by email, other devices signed out, sign-in errors in French and English
- [x] Account emails in our own name, French and English, sent through Resend; links open on any device and say why when they fail (25 December 2026)
- [ ] **Password strength meter + generator (THI-79):** `<PasswordStrengthBar />` (zxcvbn, score 0–4, labels FR), générateur 16 chars via `crypto.getRandomValues()`, clipboard copy — signup uniquement. Policy : students 8 chars min, teachers/admins 12 chars (Phase 9). Tests dans `passwordStrength.test.ts`.

## Phase 4 — Curriculum v2 + Environment Selection ✅

- [x] Multi-environment support: Linux, macOS, Windows
- [x] Environment selector on landing + sidebar
- [x] Terminal engine: 30+ PowerShell aliases, macOS/Windows commands
- [x] Env-aware exercises: validate/hint/instruction per environment
- [x] Contextual help system: `help <cmd>` returns targeted help per env
- [x] Terminal profiles per env: prompt style, path format, MOTD
  - Linux: `user@hostname:~$` — bash green
  - macOS: `user@hostname ~ %` — zsh violet (the prompt of a new Mac)
  - Windows: `PS C:\Users\user>` — PowerShell cyan
- [x] 192 unit tests

## Phase 4b — Perf & Quality ✅

- [x] Google Fonts → self-hosted Geist — FCP 1.8s → 0.6s (PR #73)
- [x] Custom domain terminallearning.dev live (PR #74)
- [x] iOS zoom fix on terminal input — `font-size: 16px` mobile (PR #74)
- [x] Quick wins refactor: cmdHead/Tail merged, moduleIcons centralized, useLessonSEO hook (PR #75)
- [x] a11y: `<main>` landmark, contrast fixes, manifest dynamic injection, aria-label terminal (PR #76)
- [x] Lazy-load curriculum — main bundle 140kB → 16kB, FCP 2.96s → 0.6s (PR #77)
- [x] Sitemap — terminallearning.dev domain, 42 URLs (PR #79)

## Phase 4c — Bundle Optimization ✅

- [x] Remove curriculum from Landing critical path — −112 kB (PR #96, THI-81)
- [x] Defer Supabase SDK loading — −194 kB FCP (PR #96, THI-82)
- [x] Fix INP 592ms regression — instant scroll + MAX_LINES cap (PR #99, THI-83)
- [x] Remove motion/react (~40 kB gzip) — CSS animations + IntersectionObserver (PR #108, THI-87)
- [x] Remove 22 unused dependencies (MUI, Emotion, canvas-confetti, react-dnd, recharts, etc.)
- [x] Agent `ui-auditor` — design system compliance guard
- [x] INP fix — `setEnvironment` wrappé dans `startTransition` au context owner, lab CPU 4× : 515ms → 26ms (−95%) sur env switcher (PR #114, THI-90)

## Phase 4d — Design System Compliance ✅ Done (THI-85 / THI-91 / THI-105 / THI-106 / THI-107)

- [x] Migrate custom components to shadcn/ui — NotFound (THI-85), Dashboard (THI-95), LessonPage (THI-91 chunk D), Landing chunk B/C (THI-91 chunks B/C), Sidebar (THI-91 chunk A), LoginModal / UserMenu / PrivacyPolicy / App FallbackUI (THI-107)
- [x] `ui-auditor` agent integrated into mandatory session protocol (THI-86)
- [x] A11y harmonisation on Button CVA variants — focus-visible rings emerald, native `disabled` on Sidebar locked rows (THI-106)
- [x] **THI-105** — `button.tsx` consolidation post-migration (PR #147, 18 April 2026) : 3 Sidebar wrappers (`SidebarRowButton`, `SidebarLessonButton`, `EnvPill`) encapsulent les variantes `tl-sidebar-*` / `tl-env-pill` derrière une API métier ; size `icon-lg` neutre (remplace `tl-icon-44` + `tl-icon-44-md`, la corner shape passe par `className="rounded-lg|rounded-md"` au call-site). Encapsulation stricte vérifiée : les variantes dédiées ne sont jamais réutilisées hors de leur wrapper.
- [x] Zero native `<button>` in src/app/ except 2 intentional exceptions: `src/app/components/ui/sidebar.tsx` (shadcn internal) + `src/app/components/Landing.tsx:153` env toggle — ce dernier reste à migrer dans un follow-up dédié (nécessite une size `tl-env-pill-lg` non incluse dans THI-105)

## Phase 4e — Web 2026 Compliance 🔄 Epic THI-96 (14–16 April 2026)
>
> Full desktop + mobile conformance to 2026 web standards. 6/8 sub-issues shipped in 48h. Target users: iPhone SE 2016, Chromebook 2019, keyboard-only navigators (motor accessibility), photosensitive users.

- [x] **THI-97** — `viewport-fit=cover` + `min-h-dvh` — iPhone notch + iOS dynamic URL bar (PR #121, 14 April 2026)
- [x] **THI-98** — Sidebar mobile 2026 — `env(safe-area-inset-bottom)` with `max()` fallback, touch targets ≥44px (WCAG 2.2 AAA), focus-visible emerald rings (PR #123, 15 April 2026)
- [x] **THI-99** — LessonPage mobile 2026 — touch targets + focus-visible (PR #126, 15 April 2026)
- [x] **THI-100** — LoginModal mobile 2026 — `autoComplete="email"`, `inputMode="email"`, `type="button"`, touch targets (PR #122, 15 April 2026)
- [x] **THI-101** — MarkdownPage FAB scroll-top — touch + safe-area (PR #127, 16 April 2026)
- [x] **THI-102** — NotFound / Privacy / Dashboard / CommandReference batch — touch targets + focus-visible + `clamp(3rem,10vw,3.75rem)` fluid 404 typography (PR #128, 16 April 2026)
- [ ] **Desktop a11y** — keyboard-only navigation audit on landing + app shell
- [ ] **CSS moderne 2026** — container queries, `@property`, `color-mix()` where it simplifies the codebase

## Phase 5 — Curriculum Expansion 🔄 In progress

20 modules, 145 lessons (2 January 2027)

### Modules 1–7 ✅ (Phases 1–4)

- [x] Navigation, Fichiers & Dossiers, Lecture de fichiers, Permissions, Processus, Redirection & Pipes (Modules 1–6)
- [x] Variables & Scripts (Module 7) — `export`, `$PATH`, `.env`, bash scripts, cron — PR #36
- [x] Multi-environment: Linux / macOS / Windows — env-aware exercises + terminal profiles
- [x] 579 unit tests (12 test files) + 176 E2E tests (Playwright — 3 suites)

### Module 8 — Réseau & SSH ✅ THI-27 (PR #XX)

- [x] `ping`, `nslookup`, `dig` (`traceroute`/`tracert`: planned, lot 4 of the command audit)
- [x] `curl` (HTTP requests, headers, REST APIs), `wget`
- [x] SSH: key generation (`ssh-keygen`), `ssh`, `scp`, `rsync`
- [x] Per-environment: `ip`/`ifconfig`/`ipconfig`, `netstat`/`ss`

### Module 9 — Git Fondamentaux ✅ THI-28 (PR #72)

- [x] `init`, `add`, `commit`, `log`, `diff`, `status`
- [x] `.gitignore`, branches (`branch`, `checkout`, `merge`)
- [x] Conflict resolution, stash, tags

### Module 10 — GitHub & Collaboration ✅ THI-28 (PR #72, combined with Module 9)

- [x] Remotes, push/pull, PRs, Issues, forks
- [x] Clone a project with a history, refused push, conflict corrected by hand, `git log --graph` (28 December 2026)
- [x] Open and review a Pull Request in the terminal, with an offline `gh` (28 December 2026)
- [ ] `--amend` and `revert`, delete a remote branch
- [x] GitHub Actions CI basics
- [x] Linear workflow integration

### Module 11 — L'IA comme outil dev ✅ THI-29 (PR #103 — 13 April 2026)

- [x] 12 lessons: intro, capabilities, limits, basic prompts, advanced prompts, validation, debugging, security, Claude CLI, career paths, senior posture, complete workflow
- [x] `ai-help` command with 11 subcommands in terminal engine
- [x] 15 unit tests for ai-help command
- [x] Level 5 module — prerequisite: GitHub & Collaboration (Module 10)

### Modules 12–14 ✅ (21–22 December 2026)

- [x] Offensive security, on simulated machines only: legal frame, reconnaissance, secrets, privilege escalation, hardening and report
- [x] Logs and detection, the defender's side, with a final mission
- [x] Network security: what a machine shows to the network, with a final mission
- [x] Mission “My PC has been hacked, what do I do?” (26 December 2026): cut the network, note, stop, set the evidence aside, save the data, on Linux, macOS and Windows; last lesson of the network security module in the Cybersecurity and Ethical hacking paths
- [x] One case in two missions (27 December 2026), Atelier Verdier: the authorised tester finds a script everyone can change and touches nothing; the next morning, the defender tells the tester's traces from another visitor's, keeps the evidence, restores the right backup and closes the door

### Module « Données & calculs » ✅ (23 December 2026)

- [x] Four lessons on Linux, macOS and Windows: replace text in a file, choose the columns of a CSV, totals and averages, final mission
- [x] The terminal runs the beginner's subset of `sed` and `awk`, and `Import-Csv`, `Export-Csv`, `ConvertFrom-Csv`; beyond it, a message says so
- [x] Linked to 6 career paths and to their competency frameworks

### Permissions module, completed ✅ (27 December 2026)

- [x] New lesson on the rights of a folder (`r`, `w`, `x`, inheritance on Windows), with a closed folder to repair
- [x] Which letters concern me, the octal calculation step by step, `umask`, why never `777`
- [x] The terminal refuses what a closed folder contains, and runs `umask`

### Career path exams ✅ (24 December 2026)

- [x] Level 1, shared by the 8 career paths (20 December 2026)
- [x] Level 2 for Data, Creatives, Support and Teachers (23 December 2026), on Linux, macOS and Windows
- [x] Level 2 for Developer (three systems), Sysadmin & DevOps, Cybersecurity and Ethical hacking (Linux), 23 December 2026
- [x] Level 3 for the 8 career paths (24 December 2026)
- [x] The levels passed show on the public certificate (24 December 2026)

### Modules « Dépanner un poste » and « Administrer un système » ✅ (24 December 2026)

- [x] Troubleshooting a computer, 4 lessons on the three systems: the sheet of a computer, a network failure, services, final mission
- [x] Managing a system, 6 lessons on the three systems: software, accounts, groups, `nano`, `vim`, final mission
- [x] A first lesson in real Python, run in the browser, in the Data & calculations module
- [x] Every module ends with a mission without a given command or a full project (8 new missions)

### Module « Scripts & automatisation » ✅ (23 December 2026)

- [x] Six lessons on Linux, macOS and Windows: `if`, loops, arguments and exit codes, bulk renaming after a dry run, reading a list, final mission
- [x] Linked to the 8 career paths and to their competency frameworks

### Module « Personnaliser son terminal » ✅ (22 December 2026)

- [x] Placed after Variables & Scripts, without prerequisites: aliases, prompt, themes and plugins, one's own theme
- [x] The three lessons that were in Variables & Scripts keep their progress and their old links
- [x] "Keep this look" (23 December 2026): the prompt made in the module shows in the other lessons of the same system, without the aliases, always readable; one button goes back to the original terminal

### The machine — a real Linux to repair (pilot, 25 December 2026)

- [x] A real Debian 12 in the browser, sandboxed, without network or account
- [x] Three outages for the System admin path: a web server that no longer starts, access denied, a full backup disk
- [x] Attacked by AIs before opening, downloads limited per address, image and sources published, page open
- [x] Tried on a real iPhone; a step of the System administration path leads to each outage, which opens once its lessons are done
- [x] Three random variants of each outage: a copied answer no longer works every time
- [ ] Decide on outages for Cybersecurity

### Planned additions (next sprints)

- [ ] **Monitoring & System Tools**: a dedicated `htop` module remains an idea; disk space, services and troubleshooting have their lessons
- [ ] **Text Editors**: first lessons on nano and vim online (Lot 5 below); a full vim/neovim course remains an idea
  - vim, beyond the first lesson: config (`.vimrc`)
  - neovim: intro, plugin ecosystem (lazy.nvim), developer workflow
- [ ] **Full dedicated courses** (long-term vision): Git deep-dive, Docker, shell scripting masterclass
- [x] **Customising the terminal** (22 December 2026): a module of its own, "Personnaliser son terminal", four lessons open to everyone: aliases, prompt with colours, themes and plugins, then a theme with one's own colours (Starship, Oh My Zsh, Oh My Posh, nine themes and the default ones, with the Git branch); the practice terminal shows the learner's prompt. Not done: export of the profile. Original idea (@thierry, 29 September 2026): the profile file (`$PROFILE`, `~/.bashrc`, `~/.zshrc`), aliases and functions, writing one's own prompt (`PS1`, PowerShell's `prompt` function) with the folder, the git branch and the Node version, ANSI colours, then Starship (one config for bash, zsh and PowerShell) and Oh My Posh. The practice terminal shows the prompt the learner builds, live; an "export my config" button gives the real profile to copy. Includes the security lesson of `curl … | sh` / `iex (irm …)` installers. Needs multi-step exercises validated on the terminal state first. Installing Starship or Nerd Fonts cannot happen in the browser: the lessons simulate the configuration's effect.

## Phase 5d — From the basics to an intermediate level 🔄 In progress (planned 1 October 2026)

Full rationale and scope: [`docs/strategy/2026-10-01-bases-vers-intermediaire.md`](strategy/2026-10-01-bases-vers-intermediaire.md) (FR). One PR at a time, each following the [delivery checklist](processes/curriculum-delivery-checklist.md). Expected outputs come from real shells: Git Bash, PowerShell 7 (en-US) and Ubuntu under WSL 2.

- [x] **Lot 0** — this plan, roadmap and delivery checklist (#415)
- [x] **Lot 0b** — counter guards: `llms.txt`, `llms-full.txt` and `index.html` metadata checked by a test (`src/test/publicCounters.test.ts`, #416); 10 stale lesson titles fixed in `llms-full.txt`
- [x] **Lot 1** — search and sort: `sort`, `uniq`, `cut`, `find`, `xargs`, `diff`, useful `wc`/`grep` options; PowerShell `Sort-Object`, `Where-Object`, `Select-Object` (3–4 PRs)
  - [x] PR 1 (#417): `sort`, `uniq`, `cut` on files and pipes (GNU coreutils 9.4, en_US.UTF-8), `Sort-Object`, `Get-Unique`, `Select-Object -Unique`, `Group-Object`; reference 76 → 79 commands
  - [x] PR 2 (#418): `find` (tests, `-exec`, `-delete`, documented NTFS order), `xargs`, `rmdir`, `wc` with GNU widths, `grep -v/-c/-l/-L` on files, bash backslash removal; reference 79 → 81
  - [x] PR 2b (#419): pathname globbing (`*`, `?`, `[...]`) in the Linux/macOS terminal, as bash 5.2 does it; `ls` with several operands as GNU `ls`, and `ls -d`
  - [x] PR 3: `diff`, `Where-Object`, `Compare-Object` · PR 4: lesson(s) on searching, sorting, counting and cutting
- [x] **Lot 2** — archives and disk: `tar`, `zip`/`unzip`, `Compress-Archive`, `du`, `df` (`gzip` alone and `which`/`type`/`Get-Command` have no lesson yet)
- [x] **Lot 3** — `sed` and `awk`, the subset a beginner uses, with an honest note beyond it (1–2 PRs). Done on 23 December 2026, with PowerShell's CSV commands and a module of 4 lessons
- [x] **Lot 4** — "Logs and detection" module (22 December 2026): fictional auth and web server logs, and a final mission without the commands
- [x] **Lot 5** — editors: `nano`, and surviving `vim`. Done on 24 December 2026 in the "Managing a system" module: two lessons, the editors open full screen in the terminal, Edit on Windows
- [x] **Lot 6** — Scripts module: a small bash interpreter (`if`/`test`, loops, functions, arguments, exit codes), then lessons, then a PowerShell subset (4–6 PRs). Done on 23 December 2026: bash, zsh and PowerShell run loops and conditions, and the module has 6 lessons
- [x] **Lot 7** — Linux system: `apt`, accounts, groups, `systemctl`, `journalctl`, `free`. Done on 24 December 2026 with the "Troubleshooting a computer" and "Managing a system" modules, outputs captured on a real system
- [ ] **Lot 8** — final mission: a no-hint scenario across modules that unlocks what follows; can be taken directly to test out (1–2 PRs)
- [x] **Career paths (13 December 2026, addendum to the plan)** — `/parcours` and one page per job (7 paths), pointing at existing lessons and free external resources; part of Lot 9 brought forward
- [ ] **Lots 10a–10d (13 December 2026)** — job modules that can be simulated faithfully: CSV data, automating files, workstation hygiene and security, diagnosing a workstation. Automating files (10b) is done with the Scripts module (23 December 2026)
- [ ] **Lot 9** — bridges: the "Customising the terminal" lessons (done on 22 December 2026; installing WSL remains) and a "What next?" page that points each job to free external labs (OverTheWire, picoCTF, TryHackMe free rooms…) (2–3 PRs)

At every lot, not at the end: reference page, landing page (commands, counters, public roadmap; the landing tells the new path once Lots 4 and 8 ship), SEO and `llms*.txt`, CHANGELOG and STORY, plan and roadmap banners.

## Phase 5b — Exercise Quality Uplift + CBE Foundation 🔮

- [ ] 3–5 exercises per lesson (currently 1)
- [ ] New exercise types: `fill-flag`, `objective-result`, `error-fix`, `pipeline`, `scenario`
- [ ] Progressive hint system: after 2 attempts → partial hint, after 4 → suggested command
- [ ] Spaced repetition: commands from lesson N reused in N+1 and N+2
- [ ] Alternatives validation: accept equivalent commands (`rm` / `Remove-Item` / `del`)
- [ ] **Bloom's level** per exercise (Remember / Understand / Apply / Analyze / Evaluate / Create)
- [ ] **Mastery threshold** per exercise: 80% global, 95% for security modules (permissions, chmod, sudo)
- [ ] Write `score` + `attempts_count` + `hints_used` to Supabase `progress` table *(fields introduced in canonical DB schema — see Phase 7)*
- [ ] Track-aware lesson content: examples and exercises adapt to the student's active track
  - Full-Stack track → Node.js/web context; Sysadmin track → systemd/server context

## Phase 5c — Advanced Modules (fullstack → expert networks/servers) 🔮

> **Reframed on 1 October 2026:** editors, scripting and system tools move into [Phase 5d](#phase-5d--from-the-basics-to-an-intermediate-level--in-progress-planned-1-october-2026). Docker, security and server administration need a real environment and are not simulated; the Lot 9 "What next?" page points to external labs instead.

Full module track for senior fullstack + network/server expert + security fundamentals:

| Module | Title | Level |
|--------|-------|-------|
| 8 | Network & SSH | 3 |
| 9 | Git Fundamentals | 3 |
| 10 | GitHub & Collaboration | 3 |
| 11 | Monitoring & System Tools (htop, lsof, df) | 4 |
| 12 | Text Editors (nano + vim/neovim full course) | 3 |
| 13 | Advanced Shell Scripting | 4 |
| 14 | Docker CLI | 4 |
| 15 | Security Fundamentals (non-offensive) | 4 |
| 16 | Server Administration | 5 |
| 17 | AI as a Dev Tool | 3 | *(Note: Module 11 ia-dev already covers this at Level 5 — Phase 5c may refine or replace)* |

## Phase 5.5 — Terminal Sentinel ✅ THI-36 (PR #90 — 12 April 2026)
>
> Automated security audit tool — professional security showcase for schools and universities.

- [x] **Component A — GitHub Actions weekly** (`.github/workflows/security-sentinel.yml`)
  - npm audit, gitleaks (secret scanning), HTTP headers (CSP/HSTS/X-Frame), cookie flags
  - Cron Monday 06:00 UTC + `workflow_dispatch` — results stored in `security_audit_logs` Supabase table
- [x] **Component B — Playwright local script** (`scripts/security-audit.cjs`)
  - Generic auth error messages, rate limiting active, `/admin` routes blocked, no stack traces in prod
  - Output: JSON report + readable terminal summary
- [x] `src/lib/securityReport.ts` — pure parsing helpers (24 unit tests)
- [x] `supabase/migrations/004_security_audit_logs.sql` — RLS service_role only
- Results feed into Admin Panel Security Center (Phase 9)

## Phase 6 — Terminal Multi-Session 🔮

- [ ] Tab system: multiple independent terminal sessions
- [ ] Each session has its own isolated TerminalState
- [ ] Mobile: max 3 sessions, full-screen with compact tab switcher
- [ ] Desktop: optional split-pane view

## Phase 6b — Embedded IDE + Mobile-First Refactor 🔮
>
> Required for Full-Stack Developer and Automation tracks. Biggest UX challenge of the project.

### Embedded IDE (sandboxed code editor)

- [ ] Code editor with syntax highlighting — Bash, Python, JS/TS, HTML/CSS, JSON, YAML
  *(current preference: CodeMirror 6 — mobile-native, tree-sitter, lightweight; to be validated at implementation time)*
- [ ] **Sandboxed execution** — 100% client-side, never server-side execution of student code
  - Python: WASM interpreter *(first lesson online since 24 December 2026, with Pyodide in the Data & calculations module, now that scripts, `sed`/`awk` and CSV are online; see [`docs/strategy/2026-12-23-parcours-et-formations.md`](strategy/2026-12-23-parcours-et-formations.md))*
  - JavaScript: WASM sandbox with no DOM access *(current preference: QuickJS)*
  - Bash: existing terminal emulator (already sandboxed)
  - *Final library choices confirmed during IDE Agent analysis in Phase 6b*
- [ ] Output panel: stdout, stderr, exit code, execution time
- [ ] Student file persistence: Supabase Storage per user (project portfolio)
- [ ] IDE exercises: new exercise type `code-project` linked to Bloom "Create" level
- [ ] Integration with track Full-Stack Developer and Automation & Scripting

### Mobile-First Refactor (transversal — affects all components)

- [ ] **Virtual keyboard bar** above native keyboard: Tab, ↑↓, Ctrl+C, `|`, `>`, `"`, `$`
- [ ] **Adaptive layout**: mobile = terminal fullscreen + slide-up lesson panel
- [ ] **Swipe navigation**: lesson ↔ terminal ↔ exercise on mobile
- [ ] **Touch-only interactions**: no hover states, minimum tap target 44px
- [ ] IDE on mobile: simplified toolbar replaces keyboard shortcuts
- [ ] Responsive breakpoints *(current preference: mobile <640px, tablet 640–1024px, desktop >1024px — confirmed at implementation time)*
- [ ] Playwright mobile suite (existing e2e/mobile.spec.ts) extended to cover all new components
- [ ] Dedicated **Mobile UX Agent** validates every PR touching layout components

## Phase 7 — Member Space + Full RBAC + Pedagogical Platform 🔄 THI-37
>
> **State on 24 December 2026:** the roles are live, with classes and invitation codes, career paths as assignments, progress per student with a CSV export, teacher evaluations, teacher approval by the school, and public certificates. The unticked lists below are the original April 2026 design: what is still unticked there is an idea, not a promise.
>
> DB layer ✅ Done 12 April 2026 (PR #92). UI (teacher pages, student profile, admin panel) = Phase 9.
> Role model validated 10 April 2026. Prerequisite for Admin Panel and school/university rollout.
> Extended 10 April 2026: CEFR levels, tracks, predictive analytics, institutional management pages.

**Role model:**
| Role | Scope | Notes |
|------|-------|-------|
| `super_admin` | Global | Thierry only — full control |
| `institution_admin` | Own institution | Approves teachers, views students |
| `teacher` | Own classes | Verified via approval flow |
| `student` | Own progress | Self-register or teacher invitation |
| `public` | Read-only curriculum | No account required |

**Teacher verification flow:** self-declare → `pending_teacher` → admin approval → `teacher` active *(no document upload — GDPR + complexity; optional v2: email domain whitelist per institution)*

### CEFR Competency Levels (hybrid display)

- [ ] Add `cefrLevel` to each module in `curriculum.ts` (A1–C2)
- [ ] Student-facing label: "B1 · Praticien" — institutional export label: "B1 (CEFR)"
- [ ] EQF alignment: A1-A2 = EQF L3, B1 = EQF L4, B2-C1 = EQF L5
- [ ] Certificate auto-issued on CEFR level-up (stored in `badges` table)

### Learning Tracks

- [ ] New file `src/app/data/tracks.ts` — 3 initial tracks:
  - **Full-Stack Developer**: Navigation → Fichiers → Lecture → Variables → Git → GitHub → Réseau
  - **System Administrator**: Navigation → Permissions → Processus → Redirection → Variables → Réseau → SSH
  - **Automation & Scripting**: Redirection → Variables → Scripts → Cron → Git → CI/CD
- [ ] Track selector in Dashboard — assigns active track to student profile
- [ ] Lesson content adapts to active track (context-relevant examples per track)
- [ ] Teacher can assign a track to the entire class

### Student Pages (`/app/profile`, `/app/my-progress`)

- [ ] CEFR level display + progress to next level
- [ ] Active track + progression in chosen path
- [ ] Progress heatmap (GitHub-style calendar)
- [ ] Skill radar chart (per module, Recharts)
- [ ] Badge collection + LinkedIn/CV share link
- [ ] Exercise attempt history (score, attempts, hints used)

### Teacher Pages (`/app/teacher/class/:classId`)

- [ ] **Class dashboard**: CEFR level per student, real-time
- [ ] **Mastery heatmap**: who is stuck on which module, for how long (color = duration)
- [ ] **Automatic alerts**: students inactive >7 days, score stuck <50% after 3 attempts
- [ ] **Predictive assessment analytics**:
  - Estimated certification date per student (based on current velocity)
  - Success probability for end-of-module assessment
  - Recommendation: "Alice at risk of not finishing track before end of semester"
- [ ] **Rubric view**: % of class that has mastered each competency
- [ ] Private teacher notes per student
- [ ] Export: CSV/PDF of certified competencies (for official school reports)

### Institution Admin Pages (`/app/admin/institution/:id`)

- [ ] All classes of institution + teachers
- [ ] Aggregate metrics: completion rate, average CEFR level, badges distributed
- [x] Teacher approval queue (pending_teacher flow), live at `/app/institution`
- [x] Staff code, list and removal of teachers, classes without a teacher handed over (25 December 2026)
- [ ] EQF export for institutional accreditation

### Badge System

- [ ] Badge types: first-command, module-complete, streak, speed-runner, no-hints, explorer, track-complete, cefr-level-up
- [ ] Internal badges (visual) first — schema is natively compatible with Open Badges 3.0
- [ ] Open Badges 3.0 export: Phase 11 (no data migration needed — schema-ready from day 1)
- [ ] Shareable URL per badge (public verification page)

### DB Schema — Canonical Reference (Phase 7)
>
> Single source of truth for all new tables and column extensions introduced in Phase 7+.
> Later phases (5b, 11b) reference this section rather than redefining fields.

- [x] **Test kit (migration 006 — applied 12 April 2026):** 5 test users (one per role) + institution "École de Test" + class "Terminal 101" + enrollments — THI-76 ✅
- [x] **New tables (migration 005 — applied 12 April 2026):**
  - `institutions (id, name, domain_whitelist[], admin_id)` ✅
  - `classes (id, teacher_id, institution_id, name)` ✅
  - `class_enrollments (class_id, student_id)` — composite PK ✅
  - `admin_audit_log (id, actor_id, action, target_type, target_id, metadata jsonb, created_at)` — insert-only ✅
- [x] **Extended tables:**
  - `profiles` + `role`, `institution_id`, `display_name`, `preferred_env`, `sector`, `bio`, `role_requested_at` ✅
- [x] RLS on all new tables — principle of least privilege ✅
- [x] `get_my_role()` security definer — prevents RLS recursion ✅
- [x] `prevent_role_escalation` trigger — blocks unauthorized role changes ✅
- [ ] **Remaining (future sprints):**
  - `tracks (id, title, module_ids[], cefr_target, description)`
  - `badges (id, user_id, badge_type, earned_at, evidence_url, ob3_metadata jsonb)` — OB3-compatible
  - `teacher_notes (id, teacher_id, student_id, note, created_at)`
  - `progress` + `time_spent_seconds`, `attempts_count`, `hints_used`
- [x] `support_tickets` (migration 028) — Phase 8 ✅
- [ ] `security_reports (id, run_at, score, findings jsonb, component)` — Phase 5.5/9

## Phase 8 — Ticket System ✅ (written replies: 24 December 2026)

- [x] Report form in the app, stored in the `support_tickets` table (migration 028)
- [x] Status workflow: open → in progress → resolved / closed
- [x] Users follow their own reports at `/app/support`, with the administrator's written reply and a notice in the app (#613)
- [x] A page of its own for the administrator, `/app/admin/signalements`, with a badge for the waiting ones (#618)

## Phase 9 — Admin Panel 🔄 In progress
>
> **State on 25 December 2026:** `/app/admin` is live for the maintainer: accounts and lessons in figures, a year of activity, user reports, schools and their admins, registration of school Moodle sites, and a log of the failures of Python in visitors' browsers. The list below is the original design; what is unticked is not built.
>
> After Phase 7 (RBAC) + meaningful traffic signal. Inspired by Grafana, Sentry, Linear.
> Visual stack: Recharts + Supabase Realtime + dark theme `#0d1117`.

- [ ] `/admin` route — 8-layer security (RBAC + 2FA TOTP + audit log + CSP nonce)
- [ ] **Health Dashboard** — uptime, API latency p50/p95, error rate, CI last run, active alerts
- [ ] **Security Center** *(fed by Terminal Sentinel)* — weekly audit reports, failed logins, rate-limit hits, terminal anomalies, `audit_log` viewer
- [ ] **Analytics** — DAU/MAU, completion funnels, command heatmap, env distribution (Linux/macOS/Windows)
- [ ] **User Manager** — teacher approval flow, roles, suspension, teacher-student assignment
- [ ] **Content Manager** — module activation, lesson editor, command catalogue CRUD
- [ ] **Ticket Board** — Kanban view, priority, assignment (the list of reports is live, see Phase 8)
- [ ] **Health Monitor** — Supabase quotas, Vercel bandwidth, Sentry issues, npm audit
- [ ] **Activity Heatmaps** (THI-77 + THI-78):
  - THI-77: `<StudentActivityHeatmap />` — GitHub-style grid (week × day), nb leçons/jour, palette emerald, vue classe + individuelle — teacher-facing
  - THI-78: `<TeacherAdoptionHeatmap />` — adoption plateforme par enseignant, métriques d'engagement institution — super_admin/institution_admin-facing
- [ ] **Classroom View** — per-institution stats, teacher notes, student progress
- [ ] Weekly security report (Edge Function → email)

## Phase 10 — Automated Content Updates 🔮

- [ ] Command catalogue versioned in Supabase DB
- [ ] Content scheduler: unlock new commands/lessons every 2 weeks (Edge Function + cron)
- [ ] In-app notification when new content available
- [ ] Source: exhaustive command lists (Linux `man -k`, macOS man pages, PowerShell Get-Command, tldr, SS64)
- [ ] Admin can manually adjust release schedule

## Phase 11 — Changelog & Community 🔄 Partial (THI-84 — 13 avril 2026)

- [x] Public changelog page `/changelog` — structured release notes with metrics (PR #101–102)
- [x] Project story page `/story` — living narrative journal, human+AI collaboration (PR #101–102)
- [x] The story as a comic, `/bd` and `/en/bd` — 69 plates, one plate at a time on a computer, panel by panel on a phone; six plates reworked on 2 January 2027 after a reader's review
- [x] Trust badges on landing — A+ Security Rating, 876 tests CI green (PR #100)
- [ ] Hall of Fame (opt-in contributors list)
- [ ] School/university partnership program

## Phase 11b — Career Branches + Open Credentials 🔮
>
> Full professional track system + verifiable credentials for employers and institutions.
>
> **On hold since 1 October 2026:** internal career branches are replaced by the Phase 5d Lot 9 orientation page (jobs → external labs). **13 December 2026:** that page now exists as career paths (`/parcours`), a layer over the shared modules, with no simulated job tools. Credentials wait for the final mission (Lot 8). To be reopened only if a partner (school, lab platform) brings a real environment.

**6 Career Branches:**
| Branch | Level | Target Audience |
|--------|-------|----------------|
| 🖥️ Full-Stack Developer | A1→C1 | Web/app students |
| 🔧 System Administrator | A1→C2 | Infrastructure students |
| ⚙️ DevOps / Cloud Engineer | B1→C2 | DevOps juniors |
| 🔒 Security Analyst | B1→C2 | Cybersecurity students |
| 📊 Data Engineer | B1→C1 | Data pipeline specialists |
| 🤖 AI-Assisted Developer | B2→C1 | AI-tooling proficiency |

Each branch = set of tracks + branch certificate + student portfolio (IDE projects) + EQF-aligned export.

- [ ] **Open Badges 3.0** full export (IMS Global standard) — schema already ready from Phase 7
- [ ] **Student portfolio**: exported scripts + terminal transcripts + IDE projects
- [ ] **EQF institutional export**: PDF certificate readable by Belgian/EU school records
- [ ] **LinkedIn integration**: one-click badge publish to LinkedIn profile
- [ ] Branch selector in onboarding flow

## Phase 12 — Story mode (after the main track) 🔮
>
> Decided with @thierry on 1 October 2026: started only once the main track is finished.

- [ ] Learn by following a character: one module = one episode, one lesson = one scene (a few panels before the exercise, one after it succeeds)
- [ ] The story moves on only when the command really worked (multi-step exercises check the terminal state)
- [ ] Vertical panels for phones; speech-bubble text stays HTML (translatable, screen readers, zoom); the mode can be turned off
- [ ] Pilot on one module before drawing the rest; who draws is still open (no illustrator, no budget for paid image generation)

---

## Multi-Agent Architecture (implementation governance)
>
> Required to manage complexity without drift. Each domain has a dedicated agent with strict scope.

| Agent | Scope | Hard constraints |
|-------|-------|-----------------|
| Curriculum Agent | curriculum.ts, tracks.ts, exercises | No UI changes |
| Frontend Agent | UI components, pages, design tokens | Mobile-first mandatory |
| IDE Agent | CodeMirror, WASM sandbox | Client-side only, no server execution |
| Mobile UX Agent | Layout, touch, virtual keyboard | Playwright mobile on every PR |
| Backend Agent | Supabase schema, RLS, Edge Functions | RLS on all tables |
| Security Agent | OWASP audit, sandbox, RLS review | Gate before auth/data PRs |
| Analytics Agent | Predictive model, metrics, exports | Aggregated data only, GDPR |
| QA Agent | Vitest + Playwright (desktop + mobile) | 80%+ critical coverage |

## Non-Goals

- No hosted videos, no advertising, no paywall on core content
- No desktop app (web-first, mobile-compatible)
- No offensive security tools or CTF-style hacking challenges
- No server-side execution of student code (all sandboxed client-side)

---

## Recent Updates Archive

> Chronological inverse list of project milestones. Full narrative in [CHANGELOG.md](../CHANGELOG.md).
> **Convention** : 1 paragraph = 1 dated update. Never stack into a single block.

- **17 May 2026** — 🚨 **THI-186 Critical security fix** shipped in 3 rounds (PRs [#241](https://github.com/thierryvm/TerminalLearning/pull/241) + [#242](https://github.com/thierryvm/TerminalLearning/pull/242) + [#243](https://github.com/thierryvm/TerminalLearning/pull/243)) : progress data leak between users via `localStorage` not cleared at signout, dormant since Phase 3 (6 weeks undetected). Prod Supabase data cleanup (Google contaminated rows DELETE, Hotmail preserved). 1405 → **1417 tests**. THI-187 backlog (UX reset progression). PR [#245](https://github.com/thierryvm/TerminalLearning/pull/245) codifies 17 May doctrine : Voie A/B/C visual validation, token bypass input/output, STOP graduation, sequential PR↔branch discipline.

- **16 May 2026 ~19h30 CEST** — Sprint 2 step 3/N — **THI-131 + THI-180** : PR [#236](https://github.com/thierryvm/TerminalLearning/pull/236) LTI 1.3 Phase 7c Auth MVP (jose@6 verifyJwt + nonce store + new `lti-auditor` agent MVP 10 checks) + PR [#237](https://github.com/thierryvm/TerminalLearning/pull/237) chirurgical REVOKE EXECUTE on 3 trigger-only SECURITY DEFINER (senior reverse course après vérification empirique). Score `security-auditor` 8.8/10 maintained, `llm-security-auditor` stable 9.4/10. Lighthouse prod Landing 100/100/100/100 (LCP 332ms, CLS 0.00, TTFB 23ms). 4 backlog tickets : THI-182, THI-183, THI-184, THI-185. Sprint 2 locked order : THI-118 ✅ → THI-153 ✅ → THI-131 ✅ → THI-42 (next) → THI-77/78.

- **16 May 2026 ~14h30 CEST** — Sprint 2 step 2/N — **THI-153** : PR [#234](https://github.com/thierryvm/TerminalLearning/pull/234) UI bundle cleanup (umbrella audit post-Sprint 1). 4 cherry-picked items : 3 red palettes consolidated into `--github-red`, UserMenu logout focus ring → emerald, shadcn dead slots documented, `sonner` uninstalled (-45 kB). Brand fix "Terminal Master" → "Terminal Learning" in `/app` mobile Layout header. 3 backlog tickets : THI-177, THI-178, THI-179.

- **16 May 2026 ~10h45 CEST** — Sprint 2 started (deadline 10 June, schools + admin panel) — **THI-118** : PR [#232](https://github.com/thierryvm/TerminalLearning/pull/232) landing LCP regression fix (Sentry weekly 3.87s → 9.31s poor zone resolved). Chrome DevTools MCP diagnosis : LCP element = hero `<p>` sub-heading TEXT, 98.9% render delay, leaks landingContent.ts + UserMenu/LoginModal/PWAInstallModal eager. Fix : hardcode counts + drift guard test + `React.lazy` modals. Landing chunk **27.29 → 7.33 kB gzip (−73%)**.

- **16 May 2026 ~10h CEST** — Sprint 1 Phase 7b lockdown CLOSED at 4/4 — **THI-113** : PR [#230](https://github.com/thierryvm/TerminalLearning/pull/230) triple final audit (3 agents in parallel) + H1 fix sentry-tunnel symmetric scrub (URL query + Authorization/X-API-Key/*token* headers aligned with client `beforeSend`, plus string-based fallback for relative URLs after Sourcery security review). Verdict ALL CLEAR : `security-auditor` 9.4/10, `prompt-guardrail-auditor` 9.3/10, `ui-auditor` SHIP-READY. Full report : [`docs/audits/ai-tutor-v1-2026-05-16.md`](audits/ai-tutor-v1-2026-05-16.md). AI score trajectory : 8.7 → 9.0 → 9.1 → 9.3 → **9.4/10**.

- **16 May 2026 ~01h CEST** — Sprint 1 step 3/4 — **THI-112** : PR [#228](https://github.com/thierryvm/TerminalLearning/pull/228) AiKeySetup standalone + AiConsentModal extraction + AiSettings page `/app/settings` + PrivacyPolicy `#ai-processing` section + M3-AI VERIFIED closed (consent storage `'true'` → JSON `{version, acceptedAt, expiresAt}` TTL 365d). `llm-security-auditor` re-baseline 9.3/10. Sourcery round 2 : provider meta module + `handleAccept` defense-in-depth + revocation copy.

- **10 May 2026 ~12h CEST** — Sprint 1 step 2/4 — **THI-144** : PR [#222](https://github.com/thierryvm/TerminalLearning/pull/222) system prompt v1.1.0 + ADR-008 + hybrid eval suite (a)+(b) + M4-AI LOW VERIFIED fix + R1 symmetric follow-up. `llm-security-auditor` re-baseline 9.1/10. 4 ChatGPT cross-validation frictions resolved (compound questions / over-explanation / repeated hints / satisfaction signal).

- **10 May 2026 ~03h CEST** — Session marathon closed : 11 PRs livrées #208 → #217. Agent `ai-pentester-pro` renamed to **`llm-security-auditor`** (PR [#212](https://github.com/thierryvm/TerminalLearning/pull/212), Evidence confidence framework VERIFIED/STRONG_INDICATOR/SPECULATIVE/RESEARCH_ONLY). 14ᵉ agent **`session-orchestrator`** créé. 1ʳᵉ baseline `llm-security-auditor` 8.7/10.

- **9 May 2026** — Audit global multi-agents post-Sprint 1 étape 1/4 + nouvel agent `llm-security-auditor` (7 couches séquentielles, Opus 4.7, portable cross-projet). 9 findings consolidés en THI-153 umbrella. Reminder Terminal Sentinelle V2 capturé.

- **~9 May 2026** — Sprint 1 Phase 7b lockdown started — **THI-148** PR [#208](https://github.com/thierryvm/TerminalLearning/pull/208) : tutor prompt bump v1.0.0 → v1.0.1 + nouveau bloc `<platform_context>` statique + defense-in-depth C1 fix (DELIMITER_RX étendu, escapeDelimiters exporté, module titles wrappés). Décision *finish what started* : Phase 7b lockdown complète AVANT pivot Phase 7c LTI (qui reste en SPIKE pur).

- **5 May 2026** — **Phase 7c THI-152 sprint mobile recovery COMPLETE** : 9 mini-PRs + 1 hotfix livrés sur 1 journée (#196 → #205). 3 bugs empiriques @thierry éradiqués (drawer overflow, header /app PWA, Landing nav PWA). FAB Sparkles size/opacity/position recalibrated. PWA apple-touch-icon PNG + standalone metas. Touch targets ≥44/≤40. Tap-highlight transparent universel. 12ᵉ agent `mobile-responsive-auditor` créé.

- **24 April 2026** — **Phase 7b AI Tutor V1 COMPLETE** : THI-111 cœur fonctionnel BYOK livré (PR #188 — sanitizer + 4 providers OpenRouter/Anthropic/OpenAI/Gemini + panel + 287 AI tests, audits guardrail 9.4/10 + security 8.8/10 + ui A11y exemplary). THI-147 fix safe-area iPhone PWA standalone livré (PR #189). Panel actif en Production avec env vars BYOK + Haiku 4.5 par défaut. 6 tickets V1.5 backlog créés.

- **1-2 May 2026** — **Sprint sécurité CLOSED** : audit `security-auditor` frais 8.1/10 → ~8.6/10 post-sprint, 11 PRs livrées #168 → #178, 5 issues Done (THI-133/134/135/137/140). Agent `route-attack-auditor` créé pour combler la zone HTTP-level (status fingerprinting, verb tampering, cache poisoning, slowloris, CORS).

- **Strategic milestones (Apr 2026)** — **Phase 7b Security Hardening** complete THI-120 (CLAUDE.md credential protection + CSP extension + Sentry scrubber double-layer). **Strategic vision** consolidée (ADRs 001-005 : LTI-first, OpenRouter BYOK 4-tiers, TTFR KPI, Classroom Composer, AI Tutor V1). **Epic THI-96 Web 2026 Compliance** 6/8 sub-issues shipped. **shadcn/ui migration ✅** (THI-91 umbrella). **INP fix THI-90** lab 515ms → 26ms (−95%). **Phase 4c Bundle Optimization ✅**.
