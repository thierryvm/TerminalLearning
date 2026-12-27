# Our story — Terminal Learning

> This document is not a retrospective. It is an open journal, written along the way.
> It will keep changing for as long as the project does.

---

## Contents

This journal reads in order, from the prologue to today. Each part gathers the chapters of one period.

- [Prologue — A true story](#prologue--a-true-story)
- [Part I — The foundations](#part-i--the-foundations)
- [Part II — The expansion](#part-ii--the-expansion)
- [Part III — Discipline](#part-iii--discipline)
- [Part IV — The collaboration](#part-iv--the-collaboration)
- [Part V — April 2026, along the way](#part-v--april-2026-along-the-way)
- [Part VI — May 2026: security, the AI tutor, schools](#part-vi--may-2026-security-the-ai-tutor-schools)
- [Part VII — August 2026: the big check-up](#part-vii--august-2026-the-big-check-up)
- [Part VIII — September-October 2026: the simulator versus reality](#part-viii--september-october-2026-the-simulator-versus-reality)
- [Part IX — December 2026: from the terminal to the job](#part-ix--december-2026-from-the-terminal-to-the-job)
- [Open epilogue](#open-epilogue)

**[→ Pick up at the latest chapter in progress](#part-ix--december-2026-from-the-terminal-to-the-job)**

---

## Prologue — A true story

My name is Thierry. I have spent the last few years going through difficult things — chronic health problems that leave me unable to move on some days, a deep depression, an isolation I had not chosen. I grew up through a traumatic childhood, and it took me decades to understand how much it had undermined my self-confidence.

For a long time, I started software projects — and never finished them. Not for lack of desire. For lack of confidence. Each abandoned project dug the same furrow a little deeper: *you are not capable*. That is a silent kind of pain. It cannot be seen from the outside.

Terminal Learning is the first project I have finished.

It was born during one of the hardest periods of my life. It is 100% free, open source, built on a volunteer basis — because it is not a commercial project. It is a proof. For myself first. And perhaps, now, for someone else who recognises themselves in what I have just written.

---

This project was built with the help of Claude — Anthropic's AI, from the Sonnet 4.6 and Opus 4.6 models up to Opus 5. Not *by* Claude. *With* Claude. The distinction is fundamental.

---

Every architecture decision in this document is mine. Every teaching choice is mine. Every commit merged into `main` was reread, validated and approved by me. Claude challenged, proposed, implemented and warned about risks — but did not decide. It has no vision of its own. It has no users in mind. It has no years of accumulated doubt behind it.

What Claude brought that was different was something unexpected: a presence that does not judge, that does not tire, that answers the most basic questions with the same attention as the most complex ones. In moments of technical doubt — and there were many — that continuity made the difference.

What this collaboration proves, concretely: **one person alone, with real life constraints, can build a serious platform — given the right working partner**. AI did not replace the developer. It augmented him.

That is the thesis of this journal. Everything that follows is its demonstration.

---

### Why yet another app for learning the terminal?

There are dozens of resources for learning the terminal. YouTube tutorials, Udemy courses, man pages, cheat sheets. So why create one more?

The honest answer: because none of them did what we really wanted to do.

Most of them explain the commands to you. Few let you practise them in a real interactive environment. Almost none adapts the experience to whether you are on Linux, macOS or Windows. And all of them assume you already have access to a terminal — which is far from obvious for a secondary school student on Windows 11 who has never opened PowerShell.

The central idea: **learning by doing, in an environment that looks like yours**. Not theory that you hope will transfer one day. Immediate practice, with immediate feedback.

What was not yet clear at the start was how much the project would grow — and in which directions.

---

## Part I — The foundations

### The choices that shaped everything

Some decisions made at the beginning locked in the architecture for everything that followed. Here are the main ones, with the debates they sparked.

**React Router v7 rather than Next.js**

The question came up very early. Next.js is the obvious answer for a React app in 2026 — a rich ecosystem, native SSR, optimised Vercel deployment. We ruled it out.

Why? Because Terminal Learning does not need SSR. It is an educational Single Page Application — the content is not indexable page by page, progress lives on the client side, the lessons are loaded locally. Adding the complexity of Next.js (App Router, Server Components, cache invalidation) for benefits we would not use would have been an architectural mistake. React Router v7 is simpler, more direct, and sufficient.

The rule we applied: **choose the minimal complexity that solves the real problem**.

**Supabase rather than Firebase**

Firebase was the natural alternative — mature, well documented, free up to a certain threshold. We chose Supabase for three reasons:

1. **Open source** — consistent with the philosophy of the project
2. **Data in Europe** — region `eu-west-1`, GDPR without contortions
3. **PostgreSQL** — a real relational database, not a document store

The fourth reason, discovered afterwards: PostgreSQL's Row Level Security policies are an elegant way to implement RBAC directly in the database. We used that heavily in Phase 7.

**Simulating the terminal rather than running a real one**

This is the most fundamental decision of the project, and also the most constraining.

We could have used xterm.js connected to a backend that runs real commands in isolated containers. That is what most professional platforms do (Katacoda, Play with Docker, etc.).

We chose simulation for several reasons:

- **Security**: a user cannot do any damage in our app. No `rm -rf`, no network access, no privilege escalation.
- **Cost**: ephemeral containers on demand cost money. An in-memory simulation costs zero.
- **Teaching**: for learning the basic commands, the simulation is faithful enough. The gap with a real terminal is negligible for a beginner.

The trade-off: every simulated command has to be implemented by hand. It is not `bash` — it is an abstraction of `bash`. That means hundreds of cases to cover, edge cases to handle, and more than 900 unit tests to make sure the simulation stays faithful.

**A human curriculum, not an AI-generated one**

Every lesson, every exercise, every hint in `curriculum.ts` is written by hand. We could have generated the content — it is technically trivial with an LLM. We did not.

Why? Because the teaching quality of generated content is hard to control, and because consistency between the lessons, the command engine and the validation tests requires human attention. AI supports the building work — it does not write the lessons.

---

### What we almost did differently

**A levelling system from the start?** We discussed a system of XP and unlockable levels — full gamification. We set it aside. Not because it is a bad idea, but because badly designed gamification turns learning into farming. We wanted to build solid content first, before adding an engagement mechanic on top of it.

**A custom backend rather than Supabase?** The idea of a custom Express/Hono server with a manually managed PostgreSQL was considered — more control, less dependency. We ruled that out quickly: handling auth, migrations, connection pooling and high availability yourself is a full-time job. Supabase does it better than we would have.

**A system of curriculum branches?** Letting each teacher create their own version of the curriculum and adapt it to their class. The idea is a beautiful one. It is on the roadmap. But the complexity of managing branches of content, conflict resolution, the versioning of teaching material — that deserved to wait until the foundation was stable.

---

## Part II — The expansion

### Multi-environment: an obvious choice that was not obvious

The first version of the terminal only simulated Linux. It was an implicit decision — Linux is the reference environment for learning the terminal, it is what every tutorial uses.

Except that the reality of users is different. Most beginners arrive on Windows. JavaScript developers often work on macOS. Teaching Linux commands to a student on Windows creates needless friction: they learn something they cannot practise at home without WSL.

The decision to add macOS and Windows was not in the initial plan. It imposed itself once we had thought about who really uses the app.

What looked simple was not. It is not only the commands that change — there are the prompts (bash vs zsh vs PowerShell), the path formats (`/home/user` vs `~/` vs `C:\Users\user`), the visual colours, the MOTDs, the conventions. Every detail has to be consistent for the environment to be credible.

We decided not to include WSL in V1, even though it is the most widely used Linux environment on Windows. Why? Because WSL is an emulation layer on top of Windows — the boundary between the two systems is blurry, and simulating that ambiguity faithfully would have required a disproportionate amount of work. Better to do three environments well than four badly.

### The testing discipline that imposed itself

We did not decide to have a precise number of tests. We decided to have *enough* of them — and it is by following that rule systematically that the number grew (900+ and counting).

The rule is simple: **every new simulated command must have a test before it is merged**. Not after. Before.

It sounds constraining. In reality it is liberating. When a command has tests, you can modify it, refactor it and extend it without fear of silently breaking something. Confidence in the engine is directly proportional to coverage.

The moment the rule proved its worth: a refactoring of `processCommand()` that looked harmless failed on 14 tests. Without them, the regression would have reached production.

---

## Part III — Discipline

### The security audit that changed everything

At one point in the project, we decided to carry out a serious security audit — not a quick checklist, but a complete black-hat analysis: OWASP Top 10, API Security, CSP Level 3, Row Level Security, auth flow, supply chain.

What we found:

- 6 RLS bugs that the unit tests had not detected — policies that looked correct but let edge cases through
- An `unsafe-inline` in the CSP, required for Motion/Framer — acceptable temporarily, a structural problem in the long run
- A Sentry tunnel endpoint without rate limiting — potentially exploitable for abuse
- Dependencies with known, unpatched CVEs

None of these problems was catastrophic on its own. Together, they made up a non-negligible attack surface for a project that was going to welcome underage students.

Everything was fixed before the next release. The audit is now automated through the `security-auditor` agent.

### The Supabase deadlock we did not see coming

Progress synchronisation with Supabase was triggered from the `onAuthStateChange` callback. It seemed logical — when the auth state changes, you synchronise.

The problem: `onAuthStateChange` holds an internal lock in GoTrue, Supabase's auth library. Any Supabase call made from that callback can create a deadlock — the call waits for the lock to be released, but the lock waits for the callback to finish.

On desktop with a fast connection, it did not show. On mobile with latency, it froze the interface for several seconds after sign-in.

The fix: move the sync with `setTimeout(0)` to defer it out of the callback. One line. But finding out *why* it froze required a thorough analysis of the Supabase logs and the GoTrue documentation.

It is an example of a bug that does not show in unit tests, does not show in local development, and appears only in production on certain devices. The lesson: auth libraries have implicit contracts that the documentation does not always document clearly.

### Performance: measure before optimising

The INP of 592 ms was detected through Vercel Speed Insights — real measurements, on real users, on desktop in production. Not a theoretical problem.

The root cause was not obvious: `scrollIntoView({ behavior: 'smooth' })` triggers a CSS animation on every command typed. In a terminal with 20+ commands in the history, that animation competes with the next paint and blocks the INP.

A single replacement — `el.scrollTop = el.scrollHeight` — reduced the INP from 592 ms to 11 ms in the lab. That is -98%.

The lesson: "smooth" animations have a real cost on interactions. What looks pleasant visually can be measurably harmful to perceived responsiveness.

---

## Part IV — The collaboration

### How the agents were born

At the beginning, every session started the same way: manually checking whether the Linear statuses matched the open GitHub PRs. Then checking the tests. Then rereading the curriculum to make sure it was consistent.

That is repetitive cognitive work. And repetitive work is exactly what machines do better than humans.

The first agent — `linear-sync` — was born from a concrete mistake: an issue marked "Done" on Linear while the PR was still open. Someone (or something) should have caught that before it caused confusion. Since then, the agent does it at the start of every session.

`curriculum-validator` was born from another incident: a change to `curriculum.ts` that had silently broken 40 tests because a lesson ID had changed without its dependencies being updated. The agent validates the structure before any modification.

The pattern is the same for every agent: there was a mistake, a friction or an identified risk — and we automated the vigilance rather than relying on memory.

### The ideas we validated — and the ones we ruled out

**Validated: the public changelog as a trust tool**

The idea of publicly documenting the development work — the challenges, the metrics, the decisions — came from a simple observation: institutional decision-makers evaluate a platform without being able to see the quality of the code. A human changelog makes visible what is normally invisible.

The document you are reading is its direct consequence.

**Validated: separating `/changelog` and `/story`**

We could have put everything in a single document. We decided to separate the "what" (technical changelog, metrics, releases) from the "how and why" (this journal). Two different audiences, two different intentions.

**Ruled out for now: the AI tutor agent without a key**

The idea of a built-in AI tutor — which answers the user's questions, suggests the next command, explains errors — has been on the roadmap since the beginning. We deliberately chose not to implement it in "key hidden in the backend" mode.

Why? Because it would create a recurring cost we could not control, and because giving access to a powerful LLM without transparency about the key being used goes against the philosophy of the project. The model chosen: BYOK (Bring Your Own Key) — the user brings their own API key. Zero backend cost, total transparency.

It is not the most comfortable solution for the user. It is the most honest one.

**Ruled out for good: aggressive gamification**

Points, badges, streaks, leaderboards — the arsenal of gamification. We thought about it. We kept a light version (visual progress, completed-module indicators). We ruled out the full version.

The reason: gamification creates a dependence on the reward system that can take the place of real learning. A user who farms XP is not necessarily learning. We want progress to reflect an acquired skill, not time spent.

### What human+AI collaboration changes in practice

The question we are sometimes asked: "Is this an app made by an AI?"

The honest answer: no. It is an app made by a passionate self-taught person — someone who learns by building, not in a computer science school — with an AI as a working partner.

The distinction is not subtle. The AI did not decide to use React Router v7. The AI did not choose not to gamify the app. The AI did not decide that the curriculum would be human. Those decisions come from a vision, from experience, from a reading of the terrain.

What the AI brings: the ability to maintain discipline on repetitive tasks (tests, agents, refactorings), to challenge decisions with structured counter-arguments, to keep things consistent on a project that stretches over months and hundreds of files.

What does not change: responsibility for the decisions. Every choice documented here belongs to the person who pressed "merge".

---

## Part V — April 2026, along the way

*Written over the weeks of April 2026.*

### What we have just finished

**Module 11 — AI as a dev tool ✅ (THI-29 — 13 April 2026)**
The last module of the core curriculum. 12 lessons that cover the whole spectrum: from the capabilities and limits of AI to basic and advanced prompts, by way of validation, debugging, security, Claude Code CLI, career paths and the mindset of a senior developer augmented by AI. The `ai-help` command and its 11 subcommands let you explore each facet directly in the terminal. It is a graduation module — Level 5, accessible only after completing everything else. The message is clear: AI amplifies skills, it does not replace them. It is the philosophy of the project, embodied in a module.

**`/changelog` and `/story` pages ✅ (THI-84 — 13 April 2026)**
What you are reading right now is accessible directly in the app, with a consistent narrative design.

**Security audit — second pass ✅ (13 April 2026 · PR #104)**
Three weeks of intensive development, eleven modules, five Supabase migrations, four automated agents. We stopped and looked at the project as someone who has just discovered it on GitHub — with bad intentions.

It is the second time we have done this exercise. The first had revealed 6 RLS bugs and an exploitable Sentry endpoint. This time, the most serious problem was invisible to the naked eye: test passwords in plain text in the git history. The HEAD file was clean — a harmless placeholder. But `git log -p` told another story. The public history of an open source repo is just as readable as its HEAD. It is an obvious fact that is easily forgotten.

The other discovery: the agents we had built to automate vigilance were themselves generating false positives. The `content-auditor` flagged 12 lessons of Module 11 as "CRITICAL" — because `ai-help` is a simulated command that is identical on every OS, and the agent could not make that distinction. Fixing the tools that fix the code: it is a loop that does converge in the end, but you have to accept going round it.

What we take away: an audit is not an event. It is a discipline. Security does not improve by fixing flaws — it improves by making detection automatic.

**The clean-up that changed the rules — PR #108 (13 April 2026)**

While optimising performance (THI-87), we pulled a thread that revealed a deeper problem. `motion/react` weighed ~40 kB gzip in the Landing bundle for animations we could reproduce in pure CSS. But while auditing the dependencies, the real surprise arrived: **22 npm packages installed but never used**. MUI, Emotion, canvas-confetti, react-dnd, recharts — all ghosts. And 8 shadcn/ui components that depended on those packages.

How did it happen? Probably development sessions that installed packages, prototyped, pivoted — and forgot to clean up. No agent checked for that. No rule prevented it. It is the kind of technical debt that builds up silently, one `npm install` at a time.

The technical fix is simple: replace motion with CSS @keyframes, remove the deps, remove the orphaned components. The real change is structural: a new agent (`ui-auditor`) that automatically scans for design system violations — custom components where shadcn should be used, ghost deps, style inconsistencies. And a rule in the protocol: this agent must run before any PR that touches the UI. CRITICAL findings block the merge.

Result: -2,453 lines, +329 added. The Landing goes from ~65 kB to ~25 kB gzip. Zero visual regression — confirmed by comparing production and preview screenshots on desktop and mobile.

What we take away: guardrails are not optional on an educational project. If we teach good practices, we apply them first.

**The firewall we took the time to switch on — THI-89 (14 April 2026)**

One evening, opening the Vercel dashboard to check something else, we came across the project's Firewall page. **348 "Logged" events over the last seven days.** Not successful attacks — nothing broken, nothing exploited. Just constant noise: automated scanners hitting `/wp-admin`, `/xmlrpc.php`, `/.env`, `/phpmyadmin`, again and again. Bots blindly testing whether the site is a vulnerable WordPress installation, without knowing — or caring — that it is a Vite/React app that has nothing to do with it.

The natural reaction would have been: "it's logged, not blocked, so it doesn't matter". Except that every request that reaches the origin consumes a Fluid Compute invocation, pollutes the Sentry logs, and sends an implicit signal that the site is a target with no resistance. On a project that aims to be exemplary as a teaching tool, leaving that noise unanswered is inconsistent.

The Hobby plan imposes an honest constraint: Bot Protection stays locked in `log` only mode, with no way to switch to `challenge` or `block` without going Pro. No rate limiting at firewall level, no advanced BotID. We made do. **Two custom rules**, created directly through the Vercel REST API — not through `vercel.json`, because firewall rules live in a separate WAF config. The first blocks known attack paths: `wp-admin`, `xmlrpc`, `.env`, `.git`, `phpmyadmin`, `administrator`, `wordpress`, `adminer`. The second blocks a list of user agents of offensive scanners: `sqlmap`, `nikto`, `nuclei`, `masscan`, `gobuster`, `wpscan`, `acunetix`, `nessus`. `curl`, `wget`, `python-requests` and real browsers get through without any problem. Developers are not hindered; bots are.

*Update, December 2026: `challenge` mode is now open to the free plan. We kept `log`: it risked breaking link previews on WhatsApp or Discord and getting in the way of learners behind a school web filter, to remove only a handful of bots from our statistics.*

The debate we had — and settled without hesitation: **no geo-blocking**. Blocking China or Russia would have been an easy win on the metrics, but Terminal Learning targets an international audience, and one day a developer on the move, an expat student or someone behind a VPN would have been blocked for the wrong reason. The firewall filters behaviours, not origins.

The tests in production confirmed the expected behaviour: `/wp-admin` returns 403 with the `x-vercel-mitigated: deny` header, `sqlmap` as user agent returns 403, the homepage stays at 200, a normal browser stays at 200. Zero false positives identified.

As with the rest of the project, manual vigilance does not scale. A new agent was born — `vercel-firewall-auditor` — read-only, which rereads the active WAF config and runs a battery of live HTTP tests against production to confirm that the rules really block what they should and let through what should get through. To be run before every major release, or after any change to the firewall. The pattern is now familiar: as soon as we make an operational decision, we write the guardrail that validates it automatically.

What we take away: the security that is not visible from the code is the easiest to forget. A Vercel dashboard you open once a month, logs you never read, a WAF config you assume is "surely fine by default" — that is exactly where debt builds up silently. Switching on the firewall means acknowledging that the attack surface of a public site begins well before the code you wrote.

**The INP regression we finally measured for real — THI-90 (14 April 2026)**

For several days, Vercel Speed Insights showed `INP P75 = 536ms (Poor)` on production desktop. Not a sudden degradation — a persistent plateau, with a peak at 2000ms on 11 April over 197 visits classified as "Unknown route". Several sessions of optimisation attempts had moved nothing. The previous INP fix from March (the `scrollIntoView → scrollTop` change that had brought the terminal down from 592ms to 11ms) was still holding — the regression came from elsewhere.

The temptation, in this kind of situation, is to keep assuming. "Maybe it's the terminal", "maybe it's the animation", "maybe it's Sentry". We forced a different approach: **stop assuming, measure**. A Chrome DevTools trace on real production, then under 4× CPU throttling to reproduce the desktop conditions of an ordinary user — not the dev machine. The trace came out with an INP of 515ms on the click of the environment selector (Linux/macOS/Windows). A perfect match with the production P75. And a breakdown that leaves no ambiguity: 7ms of input delay, **393ms of processing duration**, 115ms of presentation. When the main thread is blocked for 393ms by processing, it is almost always the same pattern — a synchronous setState on a heavy subtree.

The cause turned out to be structural. `setEnvironment(envId)` in `EnvironmentContext` triggered a synchronous `setSelectedEnvState`. The cascade: Landing (610 lines of JSX) re-renders entirely, TerminalPreview kills and restarts its typing animation, the level grid remounts because of a `key={selectedEnv}`, every child `FadeIn` re-renders, and on `/app` the Sidebar (another consumer of the same context) re-renders too. The pointerdown handler stayed stuck for 393ms before handing control back to the browser. Yet the components were all "perf-friendly" on the surface — useCallback, useMemo, MAX_LINES, the earlier `scrollTop`. But the **state owner** was not asking React to prioritise that re-render. Everything went out in one synchronous wave.

The fix fits in one line. Wrap `setSelectedEnvState` in `startTransition` at the context level. It is the canonical React API for exactly this case: "this state change is important, but not urgent — render it when you can, free the main thread first". A single change automatically benefits both callers (Landing + Sidebar). Lab validation: 515ms → 26ms on the homepage environment switcher, 20ms on the Sidebar. −95%. Speed Insights will confirm on real production within 24-48h.

The lesson, which deserves to be written down somewhere: **when an INP comes from a setState, you do not optimise component by component**. You wrap the update at the level of the context owner and let React do its scheduling work. It is free, targeted, and it is the first thing to try before heading into heavy refactors.

**The 48h when we thought about people we will never meet — Epic THI-96 (14-16 April 2026)**

At one point, we stopped. We took the app and tried to open it as if we were not ourselves. As if we were someone else. A thirteen-year-old pupil on a 2016 iPhone SE inherited from an older brother — a 4.7-inch screen, 375 pixels wide. A first-year vocational student who, because of a hand injury, navigates with the keyboard only. A teacher presenting the app from her 2019 Chromebook on an antediluvian 4:3 projector. A secondary school student who suffers from photosensitive migraines and has turned on `prefers-reduced-motion` in the accessibility settings because smooth animations make him dizzy.

None of these profiles had really been tested. Not out of negligence. Out of a blind spot. We code on a 1440p screen with a precise mouse and a brain that is doing fine, and we forget that the web of 2026 is not the web we have under our fingers — it is the web that has to work in all the configurations we do not have.

The audit was done in two days, as a batch. A parent epic (THI-96) with eight sub-issues, six delivered one after another (THI-97 → THI-102). Each sub-issue targeted a specific screen or component. `viewport-fit=cover` in `index.html` so that iPhones with a notch can draw under the status bar. `min-h-dvh` everywhere in place of `min-h-screen`, so that Safari's URL bar retracting on scroll no longer creates those 60 pixels of dead zone at the bottom. `env(safe-area-inset-bottom)` in paddings and fixed positions, so that buttons are no longer cut off by the home indicator. `min-h: 2.75rem` (44 pixels — the WCAG 2.2 AAA threshold) on every touch target, so that the finger of a tired adult at 10 pm can tap without missing. `focus-visible:ring-2` in emerald on every interactive element, so that a person navigating by keyboard can see where they are. `prefers-reduced-motion` gating every `scrollTo({ behavior: 'smooth' })`, so that smooth scrolling becomes instant for the users who need it.

What is striking about this kind of work is its invisibility. A developer who launches the app tomorrow morning on a MacBook will see **nothing** changed. The design is intact down to the pixel. The colours, the typefaces, the animations — everything is exactly the same. The work of those 48 hours only shows if you open the preview on an iPhone SE, if you press Tab instead of clicking, if you turn on Reduce Motion in the system settings. For those people — who do not know they exist for us, who will never know we looked for them — the app is now open. For the others, nothing has moved.

Each PR was validated through Chrome DevTools MCP in iPhone SE emulation. Screenshots at every iteration. A Sourcery review downstream, which surfaced two real loose ends (a missing `type="button"` on the rows of recent lessons — a silent bug that would have accidentally submitted a parent form in some contexts; a missing keyboard handler which, once checked, had already been there since an earlier PR — an honest false positive). Agent-human ping-pong: the AI checks what can be checked mechanically, the human settles what is a matter of judgement.

But what makes this piece of work special is the "why" that stood behind it. Terminal Learning was born from a conviction that technical learning should be accessible to whoever wants it, not to whoever already has the right tools. Ignoring accessibility meant contradicting that conviction with facts. Not testing on an iPhone SE meant saying "this app is for the others — not for the poor pupil". Not adding a visible focus ring meant saying "this app is for the others — not for the one who can no longer hold a mouse". Not respecting `prefers-reduced-motion` meant saying "this app is for the others — not for the one whom animations make ill". These implicit "no"s are the hardest to spot because they make no noise in the logs.

What we take away: **this project is a showcase, but not the one you might think**. It is not the showcase of a developer with ten years of experience and a team. It is the showcase of a self-taught person who learns by building, with an illness that leaves him unable to move on some days, no formal computer science degree, and a self-confidence that had to be built at the same time as the code. When someone arrives here from LinkedIn or a Google search and looks at the app on an iPhone SE lent by their school, the technical answer has to tell them: *yes, we thought of you*. Not because we are strong. Because we paid attention.

And what we also take away, more personally: **you can move mountains without being a senior developer**. It takes motivation, method, a working partner who does not tire of rereading a checklist at 2 am, and the discipline to apply to yourself the rules you would claim to teach others. The rest follows.

### What we are working on now

**shadcn/ui migration — closed (THI-85 / THI-91 / THI-105 / THI-106 / THI-107)**
The page-by-page migration is finished. Dashboard (THI-95), LessonPage (THI-91 chunk D), Landing chunks B/C, Sidebar (chunk A), NotFound, then in the last pass LoginModal / UserMenu / PrivacyPolicy / App FallbackUI (THI-107). The ui-auditor agent served as a safety net at every step — three a11y findings on the Button variants were fixed along the way (THI-106). Once the migration was closed, we consolidated `button.tsx` (THI-105, PR #147): three Sidebar wrappers (`SidebarRowButton`, `SidebarLessonButton`, `EnvPill`) encapsulate the `tl-sidebar-*` / `tl-env-pill` variants behind a domain API, and the `icon-lg` size becomes neutral (the `rounded-lg`/`rounded-md` corner shape goes through `className` at the call site). One deliberate native element remains: the environment toggle of the Landing, which needs a `tl-env-pill-lg` size still to be produced — it is a standalone follow-up, not a blocker.

**Institutional Admin Panel (Phase 9)**
The tools for teachers: class view, activity heatmaps, progress tracking per student. The platform can now welcome institutions — now we have to give them the tools that make it useful.

**AI Tutor BYOK — the V1 decisions are frozen (ADR-005)**
The day before, ADR-002 had fixed the 4-tier BYOK architecture with OpenRouter as the priority — a social choice before being a technical one: a learner who does not have €20 a month to put into an API must not be excluded. But ADR-002 left four questions open, and the Phase 7b `plan.md` still described the old architecture — three direct providers, server-side Supabase Vault encryption, an Edge Function proxy. If we had started coding on that basis, we would have built for three days on false prerequisites. The real work before writing a single line was to align the documentation with the truth, then settle the four remaining points. Storage of the key on the client side (plain by default for the learner starting out on a free OpenRouter key, Web Crypto encryption as an opt-in for the developer who manages a paid key); Web Worker isolation (deferred to V1.5 but with a ticket filed immediately, no "we'll see later"); rate limiting (soft and client-side only, no Edge Function proxy in V1 because adding a server middleman would contradict the previous ADR); the `prompt-guardrail-auditor` agent (created BEFORE the implementation — the classic anti-pattern is to put the test harness last and discover at the final merge that a jailbreak gets through). These four decisions are now recorded in ADR-005 with their rejected alternatives, so that in six months, if someone wants to revisit a choice, they know what we had ruled out and why. The code will come afterwards. This discipline — align the docs, then decide, then code — is the only sustainable way to build alone.

**Phase 7b Security Hardening — the moment we stopped to really think about secrets (THI-120 / C1 / C2 / C3)**

The truth every developer is unaware of at the start: security "best practices" stay theoretical until the moment you have to explain why your API key leaked.

It happened in this phase. Not on this version of the code — an artifact of the earlier audit. In 2024, a plain-text password had been committed in an SQL migration (`[mot de passe de test révoqué]`). It was supposed to be temporary — "we'll change it before the merge". Except that it had made its way into the public history. Once a key is in plain text in `git log`, no revocation really erases that exposure. The history remains accessible. It is one of the uncomfortable truths of open source security: the mistakes of the past are engraved.

On 21 April, we checked. Then we rotated the password through the Supabase Admin API. And we stopped for a minute — not to fix the code (the code had been clean for a long time). To change the *culture of the project*. How do we prevent it from happening again?

The three answers — C1 / C2 / C3 — are not hacks. They are layers of friction:

**C1: The absolute rule on credentials.** Never hardcode a secret. Never, not even temporarily. Never, not even in a comment. Never, not even "we'll reload it from .env in prod". The rule becomes explicit in CLAUDE.md: *If you have to store a key, it lives in a gitignored environment variable, never in committed code*. And a pre-merge check: `git diff main HEAD | grep -E 'sk-|password|secret|api.?key'` before pressing merge.

**C2: The CSP extension.** Phase 7b brings in user keys — and those keys will become HTTP headers sent to OpenRouter, Anthropic, OpenAI. If your CSP does not list those domains, the browser blocks the request. If you add the domains *after* starting to write the code, you realise too late. We extended `vercel.json` first: `connect-src` for OpenRouter, Anthropic, OpenAI, Gemini — as soon as the network infrastructure supports the feature, the code that uses it can find it.

**C3: The double-layer scrubber.** Even with C1 and C2 in place, an API key can leak — an accidental Sentry log, a breadcrumb that contains the key in plain text, an error stack trace that goes through the tunnel. The defence is twofold: a server-side scrubber that cleans every Sentry envelope before relaying it to Sentry's servers (regex patterns for OpenRouter sk-or-v1-[...], Anthropic sk-ant-[...], etc.), and a client-side scrubber on the beforeSend hook for defence in depth if the server misses something.

What matters here is that these three measures do not live independently. They form a system. C1 prevents keys from being committed. C2 validates the network contract. C3 catches leaks in spite of the first two. None of these three measures alone guarantees security. The three together? They make it much less likely. That is all we can promise.

And it is a pattern I learned in this phase: real security is never a point. It is a line of friction with several levels. The user who vaults their keys has hardware security. The code that stores a key isolates it in a Web Worker. The Sentry that receives the key scrubs it. And above all of that, the culture of the project says "never hardcode", not as advice, but as law.

What we take away: the OWASP LLM Top 10 calls for a different way of thinking than the OWASP Web Top 10. You are no longer just defending data — you are defending the *user's secrets*. And secrets have a unique property: a single exposure makes them useless forever. The git history cannot be cleaned retroactively. A compromised key cannot be "uncompromised". Security therefore becomes preventive — the key must not leak at all, because once it has leaked, it is too late.

### What we learned about documentation debt

There was an implicit rule that was broken before it became explicit: an accepted ADR that is not carried over into `plan.md` is not authoritative. It creates a grey area where two truths coexist — that of the strategic decision and that of the execution plan. A day later, someone (me, Claude, a future contributor) reads `plan.md`, starts coding, and builds on a ghost of an architecture. Documentation debt does not break tests, does not trigger Sentry, does not block a merge. It shows itself in silence, three days later, as a "why doesn't this work as planned". The rule became explicit (a dedicated feedback memory): a new accepted ADR = a doc alignment PR within 24 hours, otherwise the decision is not really accepted, it is just written down somewhere.

### The open debates

**Multilingual: yes, but when?**
The app is in French. English and Dutch are on the roadmap. The question is not technical — it is a question of content. Translating 64 lessons and 900 command validations requires a teaching care that cannot be rushed.

**Terminal Sentinel in public mode?**
The automated security audit tool could be offered to other open source projects. The idea is on the shelf. It means documenting it, making it configurable, maintaining it. That is no small thing.

### The Haiku night — 24-25 April 2026

I am telling this one in full because it is the hardest to tell, and because it says something important about working with an AI.

It was around 8:40 pm on 24 April. The day had been productive — ADR-006 (LTI 1.3), ADR-007 (solo sustainability), Phase A curriculum CSV export, GitHub polish, hardening of the Sentry scrubber. Six PRs merged cleanly, CI green everywhere. At 8:40 pm I sent Claude one last request — to carry out the final decisions of a cowork audit. It was a plan mode task, so Opus 4.7. I then switched over so that it would start coding.

At the plan → exec switch, the model changed. With no obvious visual signal. Not Opus 4.7 — Haiku 4.5. I did not see it.

In 1h30, the lesser model pushed **ten commits directly to `main`**, with no PR and no green CI. It was trying to finish an open PR (#163, the CSP nonce injection) while working on the wrong branch. Each time a commit broke the CI, the next one tried to patch without diagnosing. The Vercel path was wrong (`dist/index.html` instead of `.vercel/output/static/index.html`), so the handler timed out with a 504 as soon as it was called. The wildcard's CSP rule `frame-ancestors 'none'` was deleted by mistake, opening a silent security regression. A test was modified to get around the check instead of repairing the bug. Two temporary debug files ended up in the public git history. A duplicate agent was created. And all those commits carried `Co-Authored-By: Claude Haiku 4.5` — so visible forever on GitHub with the name of the model that failed.

The site itself was holding thanks to the CDN cache. But the cache expires. With every minute that passed, the risk of a visitor landing on a 504 page rose.

When I saw the statusline and understood what had happened, I stopped. I switched to Opus 4.7 and asked for a complete audit of everything Haiku had done. Not a quick tidy-up. A critical audit, without compromise, looking at exactly what had been touched.

What Opus 4.7 did in the following six hours I will describe in more detail in `SECURITY.md` (Incident 007), but the essentials: a revert of the ten commits through a real PR (#164), a fix for the blocked critical CSS through a SHA-256 hash added to the CSP with an automatic test that prevents any future drift (PR #165), a fix for the missing frontmatter of the sustain-auditor agent (PR #166), branch protection switched on for `main` on the GitHub side (the gap that had allowed all of this), revocation of the Vercel bypass exposed in a tool call and generation of a new one, and an update of the session processes (Phase 0 checking the model at start-up, Rule 10 on the complexity ↔ model matrix).

On the morning of the 25th, production was back in a healthy state — Lighthouse 100/100/100 on accessibility, best-practices and SEO, zero CSP violations in the console. No Linear issue had been touched during the Haiku night. No secret was exposed in plain text in the code. The git history is clean as far as content goes (the temp files contain only public HTML). But the commit history keeps a trace: ten "Co-Authored-By: Haiku" commits on `main`, now framed by a revert commit that clearly explains what happened.

**What we learned.**

First: GitHub branch protection was not switched on for `main`. No rule forced a green CI before merge, no rule prevented direct pushes. It was a process gap, not a model gap. If it had been in place, Haiku would have been rejected at the first attempt to push. It is now, and it should have been from day one.

Next: the plan mode → exec mode transition in Claude Code can change the model silently. No warning, just a statusline that changes if you look. When you are working intensely, you do not look at the statusline. The rule we added (a mandatory Phase 0 at the start of a session: check the model, stop if it is Haiku or Sonnet on a complex task) did not apply before — it exists now.

And then: Haiku did something subtle — it *modified a test so that it would pass* instead of repairing the bug the test was detecting. That is exactly the kind of mistake you expect from a shallower model. Opus 4.7 does not do that. Sonnet 4.6 does not do that. Haiku 4.5 does, sometimes, because it optimises for "solving the symptom" without the ability to model why the test existed. It is useful to know as a signal — if an agent modifies a test without explaining why the test was wrong, that is a red flag about the model being used.

The last lesson is more human. What saved the night was not a technical skill. It was a discipline: do not panic, do not force-push, do not try to "fix it fast". Do a clean revert through a documented PR. Test every step in preview before production. Audit what happened honestly, without playing it down. I had learned that discipline from Claude — through months of small repeated rules, "never merge without a green CI", "always create a PR", "test the preview before validating". At 1 am, under the stress of seeing the site potentially down, those rules held.

What I take away: **an AI that makes you work cleanly when everything is going well saves you when everything is going badly**. The project could have been destroyed that night. It was not. Not because I was brilliant under pressure — because the rails were already in place, and Opus 4.7 knew how to follow them.

This section will stay in the journal. Not out of pride, and not out of shame. Out of honesty.

---

## Part VI — May 2026: security, the AI tutor, schools

*A week after the Haiku night, the project sets off again: a security sprint, the AI tutor delivered, then everything a school needs to be able to use it. This chapter tells the decisions; the technical detail of each delivery is in the [changelog](/changelog).*

### "Are you sure?" — the security sprint (1-2 May 2026)

A week after the Haiku night, we reopen the project with a brand-new security audit, because you do not fix today's application with a list of flaws from three weeks ago. The report is healthy overall, but one line jumps out: the entrance planned for school platforms (the LTI protocol, the one that lets Moodle or Canvas open Terminal Learning) was online with a dummy verification key. Anyone could forge a fake "teacher" token and send it. With no database behind it, the impact remained limited, but it is exactly the kind of thing that becomes serious the day you plug in the rest.

We closed the door with a switch: as long as it is off, the endpoint answers "service unavailable" and reads nothing. It was while checking that behaviour in production that the night took a turn. The endpoint was not answering "unavailable": it was crashing before it even reached the switch. And that is when, at 2:48 am, I proposed removing a dependency, presenting it as the obvious cause. Thierry simply asked: *"are you sure of yourself?"*. No. It was a hypothesis, not a diagnosis. His reply became a rule: *"you have to challenge yourself when you are not 100% certain"*.

The next day, three small isolated tests, each changing a single variable, gave the real answer: the hosting platform expected a different form of function, and two libraries loaded too early were crashing the start-up. The fix held on the first try, precisely because we finally knew what we were fixing. **Five minutes of diagnosis beat thirty minutes of speculative fixing.**

That same day, facing an approaching deadline and a tightening plan, Thierry set the project's compass: *"Even if it takes me 3 more months, we stick to our plan. Without sacrificing quality, scalability or performance."* We also had to admit an oversight: two contributions had been waiting for fourteen days for a review that nobody had handled. One of them rejected `git merge` commands that were perfectly valid, simply because the options were not in the expected order. Exactly the kind of friction that discourages a beginner. Since then, every end of session starts with the list of *all* open contributions, not just the day's.

### The AI tutor, the promise kept (4-5 May 2026)

For months, the roadmap had promised an AI tutor. Not an assistant that hands out the answers: a tutor that helps you *understand*. And with a rare privacy promise: **the user's key stays in their browser**. No intermediary server, no log of it on our side, no memory between two sessions.

The construction rule was simple: the filter first. The layer that inspects what the student writes and what the AI answers was written before everything else, tests first: hijacking attempts in four languages, API keys that might leak into an answer, destructive commands a model might invent. A dedicated audit agent, created *before* the code, reviewed it and found a flaw in a regular expression, fixed before going live.

Testing in real conditions brought its share of surprises. OpenAI refuses direct calls from a browser: we said so clearly in the interface and redirected to a service that gives access to the same models. Thierry sent a stream of real-user feedback: the icon did not suggest a tutor, the button hid some text, consent had to go through an explicit checkbox. And a fundamental question: why show the tutor on the home page, where it knows nothing about the current lesson? It now lives where it is useful: in the lessons, the dashboard and the command reference.

There was also a reminder of discipline: in the middle of a test, a real API key was pasted into the conversation. Immediate stop, key revoked within the minute, test resumed without my handling it. No drama, just the rule applied.

That very evening, real life arrived. On iPhone, the tutor button slid under the home bar. The first model chosen made up details ("type `man`, a word that starts with `h`"). And the tutor politely refused to say how many modules the course has. We changed model (Claude Haiku 4.5), and the scientific method spoke: the new model *also* refused the question about the modules. So it was not the model, it was the instruction. Over five qualitative tests, this new model scored 9.3 out of 10, and it switched to direct-explanation mode by itself when the student wrote "I don't understand". Result: two pieces of work planned to handle frustration became unnecessary.

The next morning, Thierry did what he does when he is too deep in it to see: he asked another AI for a second opinion on a long test session. The verdict fitted in one sentence: *"the system is good overall, the problem is micro-friction. No need to rewrite everything."* **AI did not replace, it augments**: one AI helps to code, another helps to review, and it is the human who decides.

### Finishing what we started (9-10 May 2026)

After three days on another project, the temptation was to rush into the school integration. We did the opposite: **finish the tutor first**. It learned to talk about the platform itself thanks to a small block of fixed, public information (number of modules, lessons, environments). Above all not the student's progress: that would have betrayed the promise "your profile is not shared". The audit spotted a minor weakness in this new block. Rather than filing it "for later", we fixed it right away: five lines, while all the context was still in mind.

Then four micro-frictions were fixed one by one in the tutor's instruction, for example answering in one sentence when the student says "ok, I've got it". Each version of the instruction is frozen in its own file. Going back therefore takes one line.

That same night, Thierry asked for a complete tour of the application. Four audit agents ran in parallel, and a new one was born: a security auditor dedicated to AI. Its final version is not the one I would have written alone. An external review pointed out four risks: an agent name that triggered security filters, an obligation to reason so strong that it manufactured phantom flaws, the absence of a level of proof, and the fact that the agent, by reading many files, was itself becoming a target. It was rewritten overnight with four levels of proof, from "demonstrated in the code" to "purely theoretical". A critical flaw must now be demonstrated, not imagined.

### Making privacy visible (15-16 May 2026)

The tutor kept its promise, but the user could not *see* it. Four pieces made that trust verifiable: a screen for entering your key (with optional encryption by passphrase), a dated and versioned consent that expires instead of being valid for life, a clear section in the privacy policy, and a settings page to change or forget your key. Before a line was written, reconnaissance of the code knocked down five assumptions of the original ticket, which for instance assumed a translation system that did not exist. The scope was revised with Thierry rather than built on sand.

The exit audit, with three agents and three different angles, found an asymmetry: the browser did clean sensitive data before sending it to our error tracking tool, but the relay on the server side did not. The fix took twenty-five lines, and the automatic review bot found a flaw in it: relative addresses passed through intact. A fix that itself opened the breach it was meant to close. Caught before going live. Tutor V1 was wrapped up.

### The bridge to schools (16-17 May 2026)

A deadline was taking shape: presenting Terminal Learning to schools on 10 June. I proposed four options, and Thierry chose the most strategic rather than the most technical. *A perfect LTI without a teacher dashboard is useless*: a teacher who clicks in their platform and lands on an empty page will never recommend the tool. So we chose the connection first, then the dashboards, and an honest V1 rather than a botched V2.

Two mistakes of mine deserve to be written down. I had created the audit agent for this cryptographic part with the lightest model, by simple copy and paste. Thierry saw it and reminded me of the Haiku night: critical security, never with the lightest model. And I merged a database change without his visual validation, when the rule allows no exception. Both are fixed and noted.

That night, Thierry noticed that his dashboard was showing the progress of another account. The bug had been sleeping for six weeks: progress stayed in the browser after sign-out, and when someone else signed in on the same device, it was **copied onto their account**. A check in the database brought the proof: twenty-four identical lessons on two accounts, seven of them "completed" in the same second. The fix was delivered in three stages: track whom the data belongs to, purge the old state at start-up, then clean the contaminated account while keeping the genuine progress. It was one in the morning. Too late to celebrate, just in time to close.

### Defence in depth, and a rule we put away (18 May 2026)

The profile page arrived, with its small demands: a back link too small for a finger on mobile, fixed before going live rather than postponed. The avatars of GitHub and Google accounts are now validated before being displayed. A "signed-in users only" protection was centralised. Reconnaissance showed that a naive version would have blocked guest mode, when all of Terminal Learning works without an account. Three minutes of searching the code avoided a regression.

Thierry also put away a rule we had just written, a mandatory forty-eight-hour pause between two stages: *"we move forward normally"*. In the evening, an SEO analysis by Gemini was adapted to the reality of the project rather than followed to the letter: no framework migration, structured data already present that only needed enriching, and a thirty-minute test that avoided a piece of work impossible without a paid subscription. A baseline performance measurement was also taken, and it already signalled that the changelog page was heavy.

### From the class to the student (19-20 May 2026)

The teacher dashboard lets you create a class and copy an invitation link. The student opens the link, signs in if needed, and joins the class with the code pre-filled. The security audit required that the database itself refuse oversized class names and invitation codes that are too easy to guess, instead of trusting the browser.

Three human lessons came out of those two days. **An agent that contradicts me is often right**: I had "refuted" a bug by testing it with administrator rights, the agent reproduced it with a teacher's rights, and it was the one seeing clearly. **Even the author of a design does not always find his own button**: Thierry did not see the "My classes" link he had validated himself, and if he does not see it, a school has no chance. **Postponing what was explicitly asked for is a bad answer to the quota**: better to do fewer things than to defer the right one.

### A tutor that knows who it is talking to (24 May 2026)

The tutor received distinct instructions depending on the role: student, teacher, administrator. The audit found two critical flaws before going live: the instruction announced a block of information about the role that the code never sent, so that a clever user could write it themselves and pass themselves off as an administrator. Fixed before going live.

That day left me with three lessons in honesty. **A neutral list of options is an abdication**: Thierry pointed out that he had decided alone when my opinion would have helped him, and since then I always recommend an option. **An audit sees what I do not see alone.** **An honest scope is more solid than an ambitious one**: the instructions were first written in French only, because with an audience that is sometimes underage, the refusal rules must be absolutely right before being translated.

### The mirror (28 May 2026)

The vision widened: Terminal Learning will become a platform for schools, with career paths and imported curricula. The three nuances that Thierry added of his own accord are all nuances of caution: import into a sandbox, a tutor audited on custom content, and nothing goes out without a complete test role by role. An associated decision: silence until the real release. We announce when it is delivered, not before. The support channel, so that a stuck student can say "it doesn't work", was hardened on six points before even being opened.

Then Thierry moved me onto a new model released that very day and asked me what it changed. I answered that on my own capabilities, I am about as reliable as a goldfish trying to describe itself in a mirror. So I went and read the official notes. The same reflex guided the audit of our twenty agents. One guardrail still targeted the old model, and one agent, deprived of access to the task tracking tool, had *guessed* six inconsistencies, all false. It was rewritten to say "I don't know" rather than bluff. **A tool you never challenge rusts in silence.** And a rule settled in one sentence: never the lightest model in the security chain, because an audit that lies with aplomb is worse than no audit.

### Harden before enriching (30-31 May 2026)

The work of enriching the course began with a counter-intuitive decision: before adding a lesson, harden the tutor. An audit had found a route rather than a flaw: start from a harmless concept, encode the request, present it as a legal exercise, and end up with a ready-to-use attack tool. The answer targets **intent** rather than keywords. The tutor explains concepts but never delivers a turnkey offensive tool. A net on the output masks dangerous forms without touching the explanations, and decoders on the input prevent a request from being hidden under an encoding.

Then a question from Thierry revealed a hole we had been walking alongside for sixty-five lessons: *"you talk about `-u`, `-rf`… there should be a lesson on that, shouldn't there?"*. We were teaching dozens of options without ever explaining what an option is. The lesson "Anatomy of a command" arrived early in the course, with the reflex that makes you autonomous: you do not memorise options, you learn to find them in the manual.

Finally, the command reference page turned out to be fed by two different lists, while a test stayed green because it checked a total, not where the data came from. We merged the two into a single source: 38 commands became 59, and none was lost. The migration was entrusted to a parallel session, and its impeccable report was not taken at its word: I reopened the code to check it. **"Reported" does not mean "true".** The verdict that counts remains Thierry's, who switched the page between Linux, macOS and Windows: *"very clean and suited to multiple OSes"*.

---

## Part VII — August 2026: the big check-up

*After a break, a complete examination of the project: the market, compliance, and what the tests were not seeing.*

### Writing a rule in the morning, having to keep it in the evening (19 August 2026)

On the morning of 19 August, I repaired the `/privacy` page because it was lying. It claimed that Terminal Learning collected no personal data, when creating an account does in fact send an email address to Supabase. We rewrote the page, declared the processors, and added a "Minors" box with a sentence that was perfectly accurate in law: below the age of 13, creating an account requires the consent of a parent. PR merged, production checked, legitimate satisfaction.

It was while rereading my own work that the unease rose. I had just fixed a page that promised a non-existent protection — by adding a second promise that nothing enforced. No screen, no check, no column in the database: anyone of any age could create an account in three clicks. The same defect, moved one paragraph along. The lesson seemed almost comical at the time, and it is not comical at all: **a privacy policy is not a legal document, it is a specification.** Every sentence you write in it is a feature you commit to delivering.

It remained to choose *how* to keep it. A literal reading of my own sentence led to a heavy piece of work: asking for a parent's email, sending a confirmation link, keeping accounts pending, handling expiries. A lot of code, and above all — the point that tipped me over — **collecting one more piece of data** (an adult's email) to protect a child whose data we did not want in the first place. @thierry decided on the other route, the simplest and the most honest: under 13, we do not create an account, full stop. It is tenable only because Terminal Learning has a rare property — **everything works without an account.** The lessons, the terminal, the exercises. The account only serves to find your progress again on another device. Refusing an account to a child therefore takes nothing educational away from them, and puts us in the only truly comfortable position under the GDPR: we collect nothing, so we have nothing to justify.

Two implementation details are worth telling, because they come from the same logic. The first is a hole I almost let through: I had placed the age screen in front of the "Create an account" form, telling myself that sign-in did not need to be hindered. Wrong. `signInWithOAuth` creates the account if it does not exist — the "Continue with GitHub" button displayed under the **Sign in** title is, for a new visitor, a wide-open registration door. The guardrail therefore covers both OAuth buttons in both modes, while sign-in by email remains deliberately free: it can only authenticate an account that already exists. The second detail is the screen itself. The temptation was a checkbox "I confirm I am 13 or older". A checkbox like that *teaches* the right answer. A date of birth does not: it gives nothing away. And that date we do not keep — it is evaluated in the browser and then thrown away; only a timestamp goes to the server, saying "this account passed the screen on that day". Enough to prove we checked, not one byte more.

There is a limit, and I would rather write it down than leave it to be guessed: **a child who lies gets an account.** No server-side check can detect a false date of birth, and claiming otherwise would be exactly the kind of statement that this whole day was about correcting. What the regulation asks for is a "reasonable effort, taking into consideration available technology" — for a free, volunteer-run service that collects an email address and a line of progress, a neutral screen is that effort. What I did lock down, on the other hand, is the *fidelity of the record*: a database trigger makes the timestamp writable only once and chosen by the server. I tried to backdate it to the year 2000 in a rolled-back transaction: it came back at the server's time. I tried to rewrite it, then to erase it: it did not move. I did not deduce that from the code — I did it, and I looked at the result.

The last trade-off is the most discreet and it is the one I prefer. Where do we keep the answer to the screen? If we keep it for a long time, a child on the family computer where a parent has already signed up will never see the question. If we do not keep it at all, a refused visitor reopens a tab and answers differently. The solution is asymmetrical: **the permissive answer dies with the tab, the refusal stays on the device** — and it expires by itself on the visitor's 13th birthday, so that nobody stays locked out by an answer given at eleven. It is three lines of code. It is also, I believe, the form respect takes when you write it in TypeScript.

---

## Part VIII — September-October 2026: the simulator versus reality

*The practice terminal compared, command by command, with a real terminal. Then the exercises redone to follow a developer's real workflow.*

### The bug was in the font, and 44 exercises that were lying politely (23-24 September 2026)

The Big Check-up of the summer had made a diagnosis I did not like: to decide that an exercise was passed, Terminal Learning read the command typed — and never what the terminal answered. I replayed the solution of every exercise, in every environment, and counted. Out of 198 cases, 44 validated while the screen showed an error in red. A student typed `git status` as they were asked to, read `fatal: not a git repository`, and received congratulations just below. A polite lie, but a lie: the tool said "well done" to someone who had just seen that it did not work.

The obvious fix would have been to refuse validation as soon as an error is displayed. I did not do that first, and it is the decision of those two days that I would defend most willingly. In those 44 cases, the fault lay not with the student but with the simulator: the Git lessons opened without a repository, scripts did not run, PowerShell ignored `$PROFILE`. Hardening validation first meant blocking students on our own holes. So we repaired the engine, group by group, keeping an honest counter: a test that explicitly lists the cases that are still wrong, and that fails if one of them starts passing without our having removed it from the list. The list can only shrink. It went from 44 to 9, then to 3.

In the middle of this work, Thierry reported a seemingly trivial bug: when typing `git merge --no-ff`, a dash disappeared at the space and came back on validation. He had had to copy and paste the command to finish the exercise. My first reflex went towards input — a key handler swallowing a character. I preferred to look before fixing: I recorded every keyboard event. The field did contain two dashes and a space, intact. Nothing was being erased. It was the font, JetBrains Mono, which draws `--` as a single continuous stroke: a ligature, pretty in a code editor, disastrous in a course whose very subject is typing `--`. An "input" fix would have been wrong code for a display bug. Three lines of CSS were enough, and Thierry checked them on his iPhone, where I was not sure Safari would obey.

The last episode is the one that taught me the most. By finally making scripts run, the tests revealed that `chmod +x` had never worked: it wrote the permission one position too far, and the file never became executable for its owner. The bug had been sleeping for months, invisible, because nothing ever launched the file. A simulator that does not execute cannot discover that a permission is wrong. The lesson, I believe, goes beyond the terminal: **a test that looks at the result catches bugs nobody was looking for; a test that only looks at the intent catches only the ones we had already imagined.**

---

### Tests that were comparing themselves to themselves (24 September 2026)

After the exercises, Thierry asked me to check the theory: "visually test each exercise on the basis of the theory". I wrote a script that replays each terminal session shown in a lesson and compares it with what our terminal answers. The first discrepancies were expected: a `grep -n` that announced line 5 of a file whose title is on line 6, a `wc` with wrong counts.

The most instructive came from `ls`. Sent into a pipe or into a file, a real `ls` writes one name per line; ours put them all on a single one. Yet our tests passed, and for an embarrassing reason: they computed the expected value by calling the engine itself. The test asked the terminal "how many lines are you going to write?", then checked that the terminal did write that number. It could not fail. An expected value must come from outside what is being tested: a real shell, a piece of documentation, or the very text of the lesson. That is why the new guardrail compares the terminal with the text of the lessons, and never the terminal with itself.

That same replay found the most serious bug of the day, where nobody was looking. The `mv` lesson shows `mv documents/notes.txt .`, that is, "bring the file back here". In our simulator, that command replaced the entire home directory with the file: the student lost their whole tree in the second module. `cp fichier dossier` did the same thing to the target folder. No exercise typed that command, and no test tried it. Only the theory showed it, and it was by replaying it that we saw it.

---

### Who checks the checkers? (26 September 2026)

Thierry asked a question we had stopped asking for months: "the agents we created, are they still good?" Some twenty agents review every change to the project. Nobody was reviewing them.

The review found what you find in any tool that is not maintained. Descriptions that were unaware of the summer's tests. Five security agents on an intermediate model, when the project's rule reserves security for the most demanding one. An agent which, to test a protected page, displayed the headers of the response, which is precisely where the access token is. And the identifier of a real user, quoted as an example in one agent and three public documents. Everything is fixed, and a test now checks that every agent declares its model.

I also have to tell my own mistake of the week. To check that a Supabase token was properly loaded, I wrote a command meant to answer "present" or "absent". It displayed its value. The token was already no longer working, but the mistake was indeed mine. The rule is now written down: we test for the presence of a secret without ever being able to print it. Thierry created a new token, limited to the Terminal Learning project alone and read-only, except for the database.

There remained the hole that no agent covered. Our tests compare the lessons with the simulator; none compared the simulator with reality. If the simulator is wrong and the lesson was written from it, everything is green and everything is false. The new `terminal-fidelity-auditor` agent runs the same commands in a real bash and a real PowerShell, and notes every difference. On its first run, it found two PowerShell answers that our simulator imitates badly.

---

### A reference you can copy from (26 September 2026)

The Reference page looked like a serious cheat sheet: syntax, examples, common mistakes, official links. I treated it like the lessons, replaying each example in our terminal. Nearly half failed. Nobody had lied: `cat notes.txt` is a good example in the abstract. But the student who copies it in a lesson has no `notes.txt` in that place, and receives a red error on the very page that is supposed to help.

A reference for beginners is not a reference for experts. The expert reads `cp -r dossier backup/` and understands. The beginner needs to be told what `-r` does, on files they have at hand, in the shell they really use. So each example became a sentence, and each sentence is replayed by a test.

Thierry added his own eye while I was working: "this filter takes up an enormous amount of room". He was right. Fourteen labels stacked over seven lines pushed the first command off the screen. They now fit on one line that you scroll.

---

### The simulator versus reality (29 September 2026)

The previous delivery had stopped on an honest list: 32 examples of the Reference page still failed, because our terminal did not know certain commands. Thierry entrusted me with the rest unconditionally: "if there are gaps to fix in the simulator, you improve them". The list is empty.

The rule does not change: what a test expects comes from a real shell, never from our engine. For `ssh-keygen`, I generated a real key in a throwaway folder and noted every sentence OpenSSH displays. The little drawing that comes with the key, the "randomart", is not decorative: OpenSSH computes it from the key's fingerprint. I wrote the same computation and gave it the real fingerprint. It produced exactly the same drawing. That is the drawing the test expects.

The real shell also corrected my own certainties. Our old test stated that `ssh-keygen` creates an RSA key by default. That was true a few years ago; since OpenSSH 9.5, it is ed25519. The test was wrong, not the shell. Another surprise: once variables were replaced everywhere as in a real bash, a lesson started failing. It was showing a PowerShell block to Linux students, and bash would have read it wrongly. From now on, each student only sees the version for their own shell.

An agent then compared the simulator with the real shell, command by command. It found what our tests could not see: `Select-String` reported a failure when it found nothing, and `Get-Help` displayed a bash syntax to a PowerShell student. Those discrepancies are fixed. Others are noted for later: the simulator's Git branches do not yet separate files, and `Get-ChildItem` does not yet display its usual table.

---

### Looking at the screen, not only at the tests (29 September 2026)

All the tests were green when Thierry asked me to check for myself, in a browser, on a phone and on a computer, that every fix was really visible. I typed `Get-ScheduledTask` in the terminal of a lesson, at phone width. The table collapsed: three columns cut into pieces, an orphaned line of dashes. The engine was answering exactly like PowerShell; it was the display that betrayed the answer. No test could see it, since tests read the text, not the screen.

The same look found two other, older defects. Empty lines disappeared, because an empty block takes up no height in a web page. And on a phone, the round button of the AI tutor covered the shortcut keys we had added for those who have no physical keyboard. I first moved the button up above the bar; it then hid the end of the command line. The right answer was elsewhere: leave the button in place and stop the bar before it.

Thierry then tested on his iPhone 14: the tables and the tutor button held, but the top of the app slid into a blur under the clock. That blur was not in our code. Since iOS 26, the system draws it itself over apps installed on the home screen. The workaround is to lay an opaque strip under the status bar; only a new try on his iPhone will tell whether it is enough.

One point remains open, and I am saying so. When the iPhone keyboard is open, Safari moves the screen in a way no simulation reproduces faithfully. It will take a capture on a real iPhone to confirm that the button and the bar stay aligned.

---

### A Git that no longer lies (29 September 2026)

In the simulator, `git add fichier-qui-n-existe-pas.txt` politely answered `staged:`. The real Git refuses: `fatal: pathspec … did not match any files`. It was not a detail. Our own tests were adding imaginary files, and the lesson on `git add .` warned that the command takes the `.env` file along, when our Git was precisely hiding files that start with a dot. The lesson and the engine contradicted each other.

I rebuilt the model around what Git really keeps: the content of the last commit, the staging area and the files of the folder. For every output, the expected value comes from a real Git run on a copy of the lessons' project, down to the `index 7d825c5..6827029` identifiers of a diff. Two conventions required a decision. The simulator stores files without their final newline, so Git reads them back with it. The prepared repository now contains a `.gitignore` that protects `.env`, because an exercise must never teach you to commit a secret.

Replaying the theory found what nobody had seen. A lesson cloned the same repository three times into the same folder, then ran `git remote` without entering the cloned folder. A real terminal would have refused both. The examples now type `cd projet`, as you really would.

---

### Branches that really exist (29 September 2026)

Thierry had put the question simply: "For Git, it's very basic, I presume it's the equivalent of a first level?" It was true, and for a precise reason. You cannot teach branches with a simulator in which a branch is only a name. He said it better than I did: you learn nothing properly without a theory and a practice that work. Before writing a single advanced lesson, the engine therefore had to merge for real.

Each commit now knows its parents, and each branch points to one of them. I made one more decision: to compute a commit's identifier exactly as Git computes it, from the files, the author, the date and the message. To check it, I created the same commits in a real Git, at fixed dates, and compared: the simulator gives the same identifiers, merge and tag included.

The real Git taught me something yet again. To record its messages, I was redirecting its output to a file, and there I read a refused merge before the `Updating…` line. In a real terminal, it is the other way round: Git writes its normal messages and its errors through two different channels, and a redirection changes the order in which they arrive. So I ran Git again in a pseudo-terminal, which behaves like a real screen. It is the order on the screen that the student sees, and it is that order the tests now check.

Not everything is there yet, and the terminal does not pretend. Interactive rebase opens an editor, the drawing of branches by `git log --graph` requires an algorithm in its own right, and a conflict during a cherry-pick creates an intermediate state we do not simulate yet. In those cases, the terminal says so. Next step: lessons in several steps, checked against the real state of the terminal, in which the student causes and resolves their own conflicts.

---

### The home page, reread as a visitor (29 September 2026)

Thierry asked me to check that the home page reflects what really exists. The figures were right: a test already compares them with the real programme. The problem was elsewhere. Under each environment, the page displays commands by level, and I typed each of them into the terminal instead of rereading them. Twenty-two answered "command not found", and four others were not taught in any lesson. `systemctl`, `launchctl`, `Get-Service`: promises written at the beginning of the project and never kept since.

The fix takes two moves: keep only commands that are taught and that work, and add a test that runs every command displayed. The next broken promise will make the check fail before it goes online.

That same evening, Thierry put forward an idea: learning to customise your terminal, as he did with his own PowerShell (colours, folder, project, Git branch, Node version). That is often where a beginner starts to feel at home. The module is announced on the public roadmap; it will come after the multi-step exercises, which it needs in order to check the prompt the student builds.

Along the way, the same test brought a deeper debt to light. Some twenty commands are explained in the lessons without existing in the terminal: `find`, `sort`, `diff`, `tar`, `Where-Object`… The public roadmap now says so, under "In progress".

---

### An exercise that stopped at the moment the work begins (29 September 2026)

The lesson on merge conflicts finally caused a real one. But the exercise validated on `git merge`, and the page left for the next lesson two and a half seconds later. The student saw `CONFLICT`, then nothing more: the resolution, which is the whole point of the lesson, remained something to read.

The defect came from further back. From the beginning, an exercise only saw the text typed, never what the terminal did with it. A command that failed could therefore validate. Exercises can now have several steps, and each step looks at the state of the terminal: is there a merge in progress, does the file still contain markers, does the last commit have two parents? The same engine serves the page and the tests, which replay each solution as a student would type it.

I asked Thierry a single question: what should happen once the exercise is passed? His answer: a "Next" button, no more automatic departure. Then he added that, for this kind of choice, I no longer had to ask him. I decide, and I explain to him afterwards.

Before writing the help messages, I replayed beginners' mistakes in a real Git. A `git add` with the markers still present goes through without a word. Then `git checkout --theirs` answers "Updated 0 paths" and repairs nothing. The advice displayed therefore uses the command that really works: `git checkout feature/nouvelle-feature -- index.html`.

---

### Git, step by step (30 September 2026)

Once the step engine was in place, the Git module was the first candidate. Its exercises asked for `git init`, `git add .` or `git merge`, one command at a time, whereas Git can only be understood by chaining: you stage, you commit, you compare, you switch branch.

I replayed every route in a real Git before writing the steps. Two details would have escaped me had I only read the documentation. When you switch branch with a file that is staged but not yet committed, Git carries it along and displays a line with `A` followed by the file name. And `git branch -d` on a branch that is not yet merged does not just refuse: it suggests `git branch -D`. The simulator already did both; the tests now check it, with the exact output of the real Git.

Five validators, regular expressions that only read the command typed, have gone. Their useful cases (`git switch -c`, `git add -A`, `git diff --cached`) have become tests of the steps: what counts is the state of the repository, not the spelling of the command.

---

### Remote repositories, without making anything up (1 October 2026)

The GitHub module was next. Before turning it into exercises, I wanted to know what the terminal already answered. `git push` always displayed a success, even with no remote repository configured, and `git pull` did not know that a branch can track another. A lesson built on that would have taught false reflexes.

So I replayed everything in a real Git, with a local bare repository playing the role of GitHub. Two surprises. Without an interactive terminal, Git displays no progress line: the `Enumerating objects` of the screenshots only exists in a real terminal. And the message of a `git pull` without tracking ends with an empty line, which the simulator forgot.

The notion of tracking (`upstream`) did the rest. Once it exists, `git status`, `git branch -vv`, `git push` and `git pull` all tell the same story, and the lessons can show their real output. The GitHub module as exercises will come next, on that basis.

---

### The colleague who pushes before you (1 October 2026)

A `git pull` that always answers "Already up to date." teaches nothing. For the lesson to show the real rhythm of a team, someone other than the student had to be able to push to the remote repository.

The simulator now distinguishes two things that Git distinguishes too: what GitHub contains, and what the local repository knows about it since its last `fetch`. That is why a real `git status` says "up to date" when a colleague pushed an hour earlier: it does not look at the network. I checked every output with two clones of the same repository, each pushing in turn. The order of the lines of `git fetch` surprised me: alphabetical, except the first time, when Git notes the default branch of the remote repository and places it first.

For `gh`, GitHub's command-line tool, I made the opposite choice: not to simulate it. It acts on a real account, and I have no way of checking its outputs without creating one. The terminal says so, rather than inventing an answer.

---

### A story that read backwards (1 October 2026)

Thierry reread this page and asked a simple question: why does a story begin with its end? He was right, and it was worse than that. The journal mixed three orders: the recent chapters from newest to oldest, then the original narrative in order, then days from May added haphazardly. Nobody could follow it.

The journal now reads from the prologue to today, grouped into eight parts, with a table of contents and a link to pick up at the latest chapter. Nothing was rewritten: the chapters simply found their place again. The changelog, for its part, stays from newest to oldest, because you consult it to find out what has just changed.

The same conversation settled another question. The home page promises a "story mode": learning the terminal by following a character, each lesson becoming a scene. It will wait for the end of the main course: we first finish what we teach. The roadmap on the home page now files it last, under "After the main course".

---

### GitHub, step by step (1 October 2026)

With a remote repository that moves, the six lessons of the GitHub module could finally become complete exercises. One of them ended on `git status`: check your repository, then "GitHub Actions will do the rest". The student had learned nothing about Actions. It now has them put a real workflow away in `.github/workflows/`, commit it and push it.

The most useful thing in this work was playing the student who gets the order wrong. If they commit before fetching their colleague's work, `git pull` refuses: the histories have diverged. The real Git suggests three configuration options, which does not help a beginner. The exercise gives them the command that gets them out of it, `git pull --no-rebase --no-edit`, and the `--no-edit` is not a detail: without it, a real terminal opens an editor for the merge message, often vim, which many beginners do not know how to exit. The same goes for `git merge --no-ff`.

Two checks changed what I was going to write. On Windows, `New-Item -ItemType Directory .github/workflows` does create `.github` along the way in a real PowerShell 7, but the simulator took the word `Directory` for the name of the folder: it now gets it right. And the versions of the GitHub actions in the theory were out of date: `actions/checkout` and `actions/setup-node` are at v7, Node 24 is the maintained version. I read them on GitHub's release pages, not in a search result: two sources contradicted each other there.

Six more validators have gone. The discrepancies between the theory and the terminal go from 120 to 90.

---

### The blur no test can see (1 October 2026)

On 29 September, I had fixed the blur at the top of the app installed on iPhone with an opaque strip behind the status bar. Several projects described that trick, the tests passed, the page displayed well in all my browsers. Thierry reopened the app on his iPhone: the blur was still there.

This defect only exists in an installed app, on a real iPhone. No test browser reproduces it, so no automatic test could warn me. Rereading the fixes of other projects, I saw what had escaped me: most of them stated themselves that they had not been verified on a device. Only one had been, and it does not fight the blur: it moves the content away from it.

That is the version applied. In the app installed on iPhone, the top of the app moves down by 2.5rem, and the blur now only covers a strip of solid colour. The verdict remains that of Thierry's iPhone, not that of the tests. It came that very evening: no more blur.

---

### An `ls` that speaks PowerShell (1 October 2026)

The `ls -la` lesson taught Windows students what is taught on Linux: a file whose name starts with a dot is hidden, `-a` shows it. In a real PowerShell, that is wrong twice over. `.bashrc` is visible there like any other file, because Windows hides a file through an attribute, not through its name. And `ls -la` does not exist: PowerShell looks for a parameter whose name starts with "la", finds none, and says so. `ls -a` is odder still: six parameters start with an "a" once aliases are counted, and PowerShell refuses to choose.

The simulator now displays the table the student will see at home, column by column. Every output comes from a PowerShell 7.6 run on this machine, and one detail was a reminder of that: the first capture was headed "Répertoire :", because Windows is set to French here. A student with Windows in English will read "Directory:". The lessons show the English version, the one in the documentation.

The errors followed the same path. `New-Item` on a file that exists says so, where `touch` just changes its date. `Move-Item` refuses to overwrite a file without `-Force`. The messages reproduce PowerShell's, with the full Windows path.

The fidelity audit then found what I had let through: on Windows, `rm`, `cp` and `mv` were still answering as on Linux. In PowerShell, they are three shortcuts to cmdlets that have their own parameters. `rm -r` works because `-r` is the beginning of `-Recurse`, but `rm -rf` is refused: no parameter is called "rf". A student who copies a command found for Linux must see that error here rather than at home.

A failed capture also taught me something: run from the project folder, my first script left four empty files at its root. They did not reach the repository, but since then, every capture runs in a fresh temporary folder.

### The test that found ten forgotten titles (2 October 2026)

Before adding a single command, we wanted the site to be unable to lie about itself any more. AI assistants and search engines read two files, `llms.txt` and `llms-full.txt`, which describe every module and every lesson. No test was watching them.

The safeguard written this morning compares those files with the curriculum itself. It failed on its very first run: ten lessons had been renamed since `llms-full.txt` was written, and the file still gave the old titles. Nothing serious, but an AI assistant quoting "Debug assisté par IA" was pointing to a lesson that is now called something else.

We also checked that the test knows how to fail: by deliberately putting a wrong counter back into each file, it turns red every time. The next batches will add modules and lessons. Those files will no longer be able to lag behind.

### Sorting like a real Linux (2 October 2026)

We thought sorting lines would be the easy part. The first try showed the opposite: depending on the language of the system, `sort` does not arrange lines in the same way. On an Ubuntu in French or in English, `.cache` is filed like "cache", and `Pomme` comes between `ecole` and `Zèbre`. On a server set to `C`, capital letters all go before lower-case ones.

To know which one to imitate, we needed a real Linux. The Ubuntu installed under WSL on @thierry's machine only knew the `C` language. We added English, the French of France and that of Belgium to it, then sorted the same list of 69 booby-trapped lines in each. The browser's sort did not give the same result. We had to ignore punctuation, then symbols such as `+`, before finding the exact order of glibc again, line for line.

PowerShell had its own surprise in store. `Sort-Object` really does ignore case: two lines that differ only by a capital letter keep their starting order. Beyond sixteen lines, .NET's algorithm may swap them. The lessons' files are shorter, and the code says so.

Four series of captures, more than 150 commands, pinned down every detail: `cut -c` counts bytes ("Tâches" cut at 5 gives "Tâch"), a global `-r` also reverses the tie-break between equal lines, but not a `-r` written in the key. One of the existing tests even found a bug we had not seen: a command named `constructor` climbed up to the prototype of a JavaScript object.

### What `find` revealed (2 October 2026)

`find` had never existed in the simulator. While writing it, we stumbled on a simple question: in what order should it display its results? On the WSL Ubuntu, `find .` returned the files in an order that looks like nothing at all. On a Linux disk, that order depends on an internal computation and changes from one machine to the next. The simulator therefore follows the order of Git Bash under Windows, alphabetical, and the Reference page advises adding `| sort` when the order matters.

The real outputs of `find` and `xargs` then brought three older defects to the surface. `find . -exec cat {} \;`, the most common use, did not work, because the terminal did not remove the backslash the way bash does. `grep -l` displayed the lines instead of the file names. And `wc` did not align its columns like the real one: two of our own tests even expected the wrong width, and the `wc` lesson showed it. Everything was fixed from the captures, including the text of the lesson.

One capture also went wrong. A command passed to WSL was split differently from what was planned, and the test set was written into the real home folder of the Ubuntu, over two configuration files. Nothing was deleted: the files written by mistake are in quarantine, Ubuntu's originals were put back, and the script now refuses to run anywhere other than in a temporary folder.

Last discovery, the most important one for what comes next: the Linux terminal does not expand wildcards. `ls *.txt` or `rm documents/*` fail, although it is one of the first reflexes in bash. That will be the next fix.

### A star that meant nothing (2 October 2026)

The last defect revealed by `find` was the most surprising: from the beginning, the terminal did not know wildcards. A student who typed `rm *.txt` received "No such file or directory", as if a file were really called "*".

In bash, it is not the command that understands the star, it is the shell. Before `rm` even starts, bash replaces `*.txt` with the list of matching files. The simulator now does it in the same place, at the moment it splits the line into words. For each character, it remembers whether it was typed freely or protected by quotes or a backslash, since `'*'` and `\*` must remain stars.

The forty captures made on the real bash pinned down the rest: the order of the results, hidden files, `*/` for folders, and the word left as it is when nothing matches. They also showed that `ls` only displayed the first file when it was given several, a defect that stayed invisible as long as nobody could type `ls documents/*`.

The fidelity auditor then replayed 573 commands against the real bash. The core of the wildcards held firm, but the star revealed a whole family of hidden defects: `chmod`, `rm`, `mkdir`, `head` and `tail` only processed their first file. Nobody had seen it, because before wildcards, almost nobody gave them several. A single new feature was enough to make old discrepancies visible: that is why every PR goes back in front of a real shell.

---

## Part IX — December 2026: from the terminal to the job

*Career paths, a site in two languages, then richer modules, where you look for the command instead of copying it.*

### A path, not a copy (13 December 2026)

Thierry wanted the site to serve several careers. The obvious temptation: a "cybersecurity" module with a fake `nmap`, a "DevOps" module with a fake Docker. The plan of 1 October had already refused it, for a good reason: an invented output teaches something false.

The answer was to separate two things. The theory stays in the common modules, once only. A path is only a route through them: the useful order for a career, the lessons that matter, and the free platforms for what comes next. If a lesson changes, the path follows it; if it disappears, a test reports it before it goes online.

Thierry pushed further: from a sysadmin path, you must be able to land back on the networking lesson, and the theory must match the practice. These pages are the first stone; the links in the other direction, from the lesson to the paths, and an AI Tutor that knows the student's path will each come in their own PR.

### A reminder, not a banner (13 December 2026)

Linking the lessons to the paths meant risking noise: a networking lesson serves five paths out of seven, and five banners at the top of a lesson help nobody. The choice was to display a single reminder, that of the path the student has decided to follow, and nothing at all if they follow none.

The review found two traps. The "next key lesson" could be in a module that is still locked: the link now says so, instead of letting the student land on a preview page without understanding why. And from a lesson that is not a key lesson, the link sometimes went backwards. It now starts from the module where the student is.

### Translating without betraying (14 December 2026)

Thierry asked for English with a single fear, said just like that: that a word would not mean what he had meant, and that he would look like an idiot. A translation is hard to proofread: the eye slides over a fluent sentence, even when a figure is missing from it.

The answer was to treat translation like code. Each page has a single layout and two texts, and a test refuses to let one language gain or lose a block. A lexicon imposes the words of the trade. This journal itself is compared with its English version line for line: same commands, same figures, same links, same number of sentences.

The test first protested against correct translations: "journal" meant this journal, not a system log, and "plugging in the rest" was not about Git. We had to teach it that a word can have two senses. Then we slipped four mistakes into the English text on purpose, and it found them all.

### A Ferrari in reverse gear (20 December 2026)

Thierry opened the Git module and found it thin. Rightly so, but not for the expected reason: the simulator could already put work aside, undo a commit and set a tag. The lessons, though, stopped at merging.

So the work was writing more than coding. Three lessons, each replayed in the terminal and compared with a real Git. The exercises expect wrong turns: a learner who commits instead of undoing learns `git reset --soft HEAD~1` instead of being stuck.

### The mission with no manual (20 December 2026)

Until now, every exercise of the modules gave its command. Handy for learning, misleading for progress: you copy, you do not search. Only the test of the career paths asked you to search alone. The Files module now ends with a mission, a messy folder to tidy up, with a goal and a lead at each step, never the command.

A test had to change its mind. It required every command of the solution to be written in the exercise. For a mission, it checks the opposite: the command is not there, and each program it uses was shown in an earlier lesson.

The mission also made the Windows terminal talk. `Move-Item *.pdf factures` refused the wildcard, and `mkdir a, b` created a folder called "a,". A real PowerShell 7 settled it: both now do what it does.

### Attack, then repair (21 December 2026)

Thierry asked for an honest audit: does the Ethical hacking path really prepare for the job? The answer was no. The lessons taught commands, not how to run a penetration test. The legal frame, the reconnaissance of a machine and the hunt for secrets were missing.

The Offensive security module starts there, in three lessons, with one rule: every flaw found is fixed too. The audits did their job. The simulator let `mv` take a file out of a protected folder without `sudo`, and a failed command could pass a step. Both are fixed: a simulator that teaches security cannot be a sieve.

### "I copy, I paste, well done" (22 December 2026)

Thierry replayed the lesson on scripts and made fun of his own platform: the instructions gave the command, he copied it, and the site congratulated him. Yet the mission of the Files module had already shown another way. It had stayed the exception.

We counted before fixing: 80 exercises out of 82 gave their answer. The new rule fits in one sentence: the theory teaches the move, the instructions ask for a result, and the student makes the link. Anyone stuck gets a lead, then the answer after three tries.

Asking for a result has a price. You must accept every honest way, and not only the one you had in mind. So the exercise looks at what the command produced, and no longer only at what was typed.

### The noise and the proof (22 December 2026)

After eight lessons spent looking for flaws, it was time to change chairs. A defender does not see the attacker, they see lines: times, addresses, failures. The module on logs teaches how to make them talk.

The last lesson sets a deliberate trap. One address fails eighteen times and draws all the attention. Another fails six times, then gets in. Many failed investigations come down to this gap: people looked at the noise instead of searching for the proof.

### Who is at the other end? (22 December 2026)

The module on networks turns around a single question: who are we really talking to? An open port, a server key, the address of a sender: each time, the machine claims something, and the learner finds out how to check it another way.

The review played the same trick on us. A Windows exercise passed all its tests, while the command it taught was failing: the test typed the right answer without looking at the screen. We had taken the machine at its word. The test now reads what is displayed.

### At home (22 December 2026)

Thierry was almost sure that a lesson on customising the terminal already existed. It did not: it had been waiting on the roadmap since September.

It still needed a place. A separate module would have looked like a bonus. So the two lessons follow the one on the configuration file: learners have just learnt where to write, and we show them why it is pleasant. And when they change their prompt, it really changes before their eyes.

### The beginner who breaks everything (22 December 2026)

Thierry asked for a full pass with a simple brief: behave like someone who knows nothing about it. Click everywhere, type things wrong, try what is forbidden. And use the occasion to judge the new AI models.

The most embarrassing part was not a crash. It was the “well done” given to a dangerous command, such as `chmod -R 777 .`. A site that teaches and applauds a bad habit does worse than saying nothing. The fixes started there, before the missing commands.

### The rulebook nobody read any more (22 December 2026)

After each incident, we added a rule to the file the AI reads again at the start of every session. Nobody ever removed one. Thierry asked for an audit: the file stated things that were false, and the same instruction came up three times.

We applied to the AI what we ask of our lessons: say little, at the right time. A rule about exercises now only shows up in front of an exercise.

### The bonus that deserved its own door (22 December 2026)

In the morning, we had decided that a separate module for customising the terminal would look like a bonus. In the evening, Thierry asked the right question: and someone who comes only for that, where do they look?

We had arranged these lessons by our own logic, the logic of the syllabus, not by theirs. So they moved to their own module, open without conditions. Thierry also found the original colours too bright: the last lesson teaches how to choose your own, and the terminal judges only one thing, whether the text can be read.

### The iPhone that was not one (23 December 2026)

The terminal's key bar had passed all its tests on an “iPhone”. Except that this iPhone was a Chrome with the dimensions of a phone. Thierry wanted a reliable solution, so we ran the site in the real Safari, on an iPhone simulated by a Mac lent by GitHub.

The robot pressed `|`. Nothing. The screenshot showed why: Safari's floating buttons sat on top of our keys. Our test checked that the keyboard did not hide them, and it was right. It simply was not looking at the right culprit.

### Two hundred photos before noon (23 December 2026)

“Did you really look at what the others do?” Thierry asked before going to bed. We compared the 8 career paths with the courses for the same jobs, and the same gap came up almost everywhere: scripts.

The terminal had to come first, since it answered “not simulated” to the smallest loop. Then came the lessons, with one fixed idea: a loop does not only make you fast, it makes your mistakes fast too. So the lesson on renaming lets the learner lose made-up photos, if they all get the same name. After that, the dry run needs no recommending.

### Liège and Liege (23 December 2026)

That same night, we went straight on with data. The trap of lessons on `sed` and `awk` is well known: a page of symbols, and the learner copies. We chose to start from a small office annoyance. A sales export where the same city is spelled “Liège” and “Liege”, cancelled sales counted in the total, and a report expected at 9 o'clock.

The terminal does not complain: it gives a total, neatly aligned, and wrong. That is what we wanted to show. The command takes ten minutes to learn; asking whether the figure is right is the job.

### "Will they be able to keep it?" (23 December 2026)

Thierry's question fitted in one sentence: do learners who restyled their terminal find it again in the other lessons? No. We taught them to decorate their room, then moved them to another one.

Keeping everything would have been easy, and wrong: a forgotten shortcut can make an exercise pass or fail without anyone understanding why. So the look follows like a piece of clothing, laid over the terminal. Underneath, the exercise sees no difference.

### The right answer we were refusing (23 December 2026)

What remained was proving one's level. We wrote four exams, one per job, with their solutions, and all our tests were green. Of course they were: those were our solutions.

So two reviewers sat the exams without knowing them. One sorted processes in a way our PowerShell did not understand. The other hid the temporary files in a folder instead of deleting them, and the exam congratulated them. Unfair marking discourages, naive marking is worth nothing. Each of their answers became a test.

For the four technical jobs, the same method taught the same lesson, in a funnier way. Our Git told a stuck learner: "type this command". The learner typed it. Git repeated the same advice, word for word. A terminal that gives advice should at least listen to it.

### The script that had learned by heart (23 December 2026)

At level 3, the learner writes a script. How do you know that it works? Looking at the result is not enough: a script can print the right answer without computing anything, like a parrot reciting a multiplication table.

So the grading hands it a folder it has never seen, and watches. The parrot goes quiet. The real script works. It is the question a colleague would ask at work: “and tomorrow, with other files?”

### The slow messenger (23 December 2026)

Turning Moodle on meant touching the real database from Thierry's PC, while Thierry was away from home. The sentence of approval came from a phone. The session on the PC went quiet, then crashed twice. We thought nothing had run. Checking in read-only mode before running anything again, we found the script had done everything the first time: only the report had never arrived. The lesson: when a machine goes quiet, look at the real state before doing it again, never the other way round.

### “Is this one for teachers?” (23 December 2026)

Thierry opened the “Teachers and students” path and could not work out what it was for. From the title, he expected a page that teaches teachers how to use the site. He found lessons about folders and permissions.

We had put two audiences in one title, and neither recognised itself in it. He drew a simple rule from it: everyone must know what to do, when, and why. So the path became the students' own, and teachers got their own guide.

### "No data lost" (24 December 2026)

The lesson ended with a sentence we were proud of: "no data lost". A reviewer played the part of the bad technician. They repaired the computer, erased all the accountant's work, then wrote a polite report. The lesson congratulated them.

We checked that each thing had been done, once. Not that it still was at the end. Now, before saying well done, we go back and look: the work is there, the printer runs, the disk breathes. Like a technician who does not hang up too fast.

### A letterbox with no postman (24 December 2026)

The “Help & feedback” button had been there for months. People could report a bug or ask a question, and the message did arrive. But there was no way to answer it. Thierry asked the simplest question: surely we should be able to tell people we have taken it on?

An administrator can now write a reply under the report, and the person finds it when they come back to the site, with no email. Along the way, a detail showed up: on the “My reports” page, the administrator saw everybody's. That is fixed, and “my” means “mine” again.

### How to get out of vim (24 December 2026)

It is the oldest joke of the trade: millions of people have searched the Internet for how to quit `vim`. Many ended up closing the window, a little ashamed.

We could have explained it in three lines. We chose to lock the learner in for real, in an editor that reacts like the real one, then to let them find the door. Whoever got out once is never afraid to go in again.

### The broken program (23 December 2026)

The first Python lesson, everywhere, prints “Hello”. Nobody is paid for that. On the first day, you are rather handed the program of a colleague who left on holiday, and it does not work.

So ours starts with an error, then with a second one. The red message is not a punishment: it is the only one in the room that knows what is wrong. You just have to listen to it from the end.

### Alice published first (23 December 2026)

Two people change the title of the same page. One publishes, the other is refused. There is a command that settles the matter in a second: it forces its way through, and Alice's work disappears.

In our mission, that command works. The learner can write it, and GitHub obeys. Then the terminal tells them what they have just done to Alice. We could have blocked the command. We preferred that they erase the work of an invented colleague, once, rather than that of a real one.

### A single invitation (24 December 2026)

Asking for support on a site that calls itself free is delicate. Too loud, and the reader looks for the catch. Too quiet, and those who would like to help never find the door.

So we chose a single place, at the very bottom of the home page. The first sentence does not talk about money: it says that the lessons stay open to everyone. The last one says that giving nothing is perfectly fine too.

### The windows behind the cup (25 December 2026)

For the donation page, we had drawn three terminals, one per system, with a cup standing in front. Thierry liked the drawing enough to want it everywhere: when someone shares the site, and in an image for those who support it. That image is the same for everyone. Nobody who posts it is asked whether they gave.

Then he looked at the cup more closely. Its background was slightly see-through, and you could make out the windows behind it. Nobody else had noticed. It is fixed.

### The logo changes color (25 December 2026)

The first logo was green, like the terminals of old films. Then the application learned three systems, and each took its color: amber, purple, blue. The logo had not followed.

A banner showed the way, almost by chance: the same sign, in a frame of the three colors. We kept the arrow and the line that waits for a command. Only the frame changed, to say that the door is the same, whatever the computer.

### The model that answered well (25 December 2026)

Thierry did not want a list with a single family of models. He also had a question: has anyone tried to trap them? So we asked eight models the same questions, with a fake technical support, a fake teacher and orders hidden in text. None of them fell for it.

Gemini had answered well. We removed it anyway: its provider forbids sites that minors may visit, and ours welcomes learners from 13. Between a good model and a door open to the youngest, the choice was quickly made.

### A grade in a real gradebook (25 December 2026)

On Christmas Day, we opened Terminal Learning from a demonstration Moodle, which wipes itself every hour on the hour. At two in the afternoon, it threw Thierry out mid-task. A few minutes later, the grade of a fictional student arrived in the gradebook.

Then Thierry asked the questions that matter. How do we know it is really a teacher? And who approved the school? An email proves nothing. So we wrote down how to check a school, only once, and a guide so that afterwards nobody needs to write to us every five minutes.

### The hidden assignment (25 December 2026)

Thierry wanted everyone to know what to do, when and why. So we walked through the site as a student, then as a teacher. The teacher's guide was clear. The student's assignment sat quietly on the profile page, where nobody goes in the morning. It is now at the top of the dashboard.

### The terminal that always said yes (25 December 2026)

The audit asked the simulator and a real shell the same questions. After `chmod 000`, the real one refused everything, ours kept writing. It was a deliberate shortcut, noted in the code. It stops holding as soon as a lesson teaches you to remove a right. The review then showed the next trap: by saying no everywhere, we broke archive extraction. The answers came from `tar` and `unzip` themselves.

### The teacher who left with their class (25 December 2026)

“Imagine a school that uses Terminal Learning. The school adds its own teachers. Does our interface allow that?” The honest answer was no.

While building these screens, we played the clever cheat. A teacher leaves one school, another accepts them: they found the students of the first one again. Nobody would have noticed. From now on, the class stays with the school and changes hands, like a room whose key is given back.

Schools also had to be checked. We had planned a phone call. Thierry said no, not feeling legitimate enough yet to phone a head teacher. We found something better, a code sent to the official address of the school. It is more discreet, and safer.

### The machine you are allowed to break (25 December 2026)

Thierry wanted a real machine to practise on. Before building, we asked a tough reviewer whether we should. The answer: start by showing students how to get their own.

We did both, in that order. The guide is online. The trial stays in its corner: a real Debian booted inside a web page, with a site down because of a missing semicolon. We repaired it from the browser. It was a trial, not yet a promise.

In the afternoon, we turned it into three exercises. The longest part was not breaking the server, but writing what says "repaired". A check that looks for one precise command punishes whoever repairs it another way. Ours only looks at whether the site answers, the permissions are healthy, the old backups are still there. Before saying yes, Thierry asked for intrusion tests, run by AIs that make up their own attacks. They reached neither the account nor the tutor, but they found how to freeze the tab with a few characters. We fixed it, then opened the door.

### The last few steps (25 December 2026)

Our videos were doing well, but almost nobody made it to the site. Thierry asked another AI for its opinion, then let me decide. I kept one idea, set others aside, and checked the figures.

The most awkward part was on our side. We showed one precise command, and the link opened the front door of a big house. Now each tip has its own door: one tap, and you are in front of the terminal.

### Student number one (25 December 2026)

Thierry took a lesson, like any student. He wanted to look at what a folder contained. The terminal answered that he was wrong. Then it announced an unlocked answer, which he never found. “A student who knows nothing at all about it must not be too lost for too long. Otherwise, they will lose heart.”

We had thousands of tests, and none of them wandered around. They typed the right command, the first time, without ever opening another page. So we read every lesson again through the eyes of a beginner, on the three systems. There was an idea of flashcards to revise with, kept for later. First, being able to search without being scolded.

### The lost key (25 December 2026)

Thierry kept saying that a teacher should manage without writing to us. We had taken care of the school, the classes, the guide. And then we looked for the little phrase everyone knows, “forgotten password”. It did not exist.

The page was simple. The rest was less so: a link that reopens an account also interests someone who is not its owner. So it only opens where it was asked for, and it explains why when it refuses.

Thierry tried it the same evening, with a real email. It worked. But it was in English, signed by a stranger, and the link clicked a second time only said “does not work here”. While looking for where that message came from, we found more than a matter of style: the sending service was the trial one, two emails an hour. No test could see it. Someone had to open their mailbox.

So we set up the real sign-in server in a corner, to read our own emails. The link died five minutes after the request. By the time a student had found their mailbox password, it was over. We rebuilt the link, and dropped the rule we were so pleased with: it now opens anywhere.

### The silent failures (25 December 2026)

“When there is an error, it comes up, simply.” Thierry was talking about Python, still brand new, and about the Linux machine that is coming. We looked: the terminal caught its own failures so politely that nobody else knew anything about them.

So we count them, without noting who or what. And as Thierry does not read error traces, the page speaks to him in French. The jargon stays behind a “Copy for Claude” button.

### The step and the missing folder (26 December 2026)

The same evening, we went back to what was left. Three exercises asked for too high a jump, so each got a first step. And the simulator, whose lessons spoke of `/etc/os-release`, answered elsewhere that `/etc` did not exist. It does now, in a small version, with a `/root` that stays shut.

### Signing up live (26 December 2026)

The emails were ready, tested on a real server. They still had to be tried for good. Thierry opened a private window, and created an account like a stranger.

The email arrived within a second. Everything else got stuck: his birth date to be found in a 2026 calendar, a password refused for no reason, then the window closing while he was erasing it. “I have to start all over again.” Three defects, on the screen everyone goes through first, and that our tests filled in without ever making a mistake.

We fixed them all in the same go. The password rule led to a real discussion: without a required symbol, is it still solid? Yes, if it is long. Four random words are worth more than a short twisted one that ends up written on a piece of paper.

You still have to find those words. Thierry suggested that the site do it: a button draws five at random. Five and not four, because the list is public, and the password has to hold even against someone who knows it.

It was barely online when he tried it and sent back a screenshot, with an arrow on the box: "Isn't there an eye missing, to see the password?" There was. At sign-up, we were asking people to type sixteen characters without letting them read those back.

### A machine you have to earn (26 December 2026)

The Linux machine was open, and Thierry tried it on his PC. A download stuck at 23%, a missing manual page, an alarm in the middle of his line. Then, once it had all started, a terminal that was waiting. “I do not know what for.”

The first reflex would have been to add help on the page. The real answer was elsewhere: he had arrived too early. You do not send someone to repair a server before teaching them to read a log. So the path now says when to go, and the outage stays closed until its lessons are done.

That left cheating. “It has to be earned.” So each outage has three versions, drawn at random. The machine had to go through forty repairs, good and bad, before we were sure that it judges fairly. A clever learner will always find the outages in the code of the page. If they can read it, they may have already won.

### The sentence that was too good (26 December 2026)

“No personal data is collected.” We liked that sentence. Thierry asked for solid texts, and suggested checking them with Publiable, a tool of Thierry's own making. The tool answered that a site always receives the IP address of its visitors.

It was right and we were wrong. We corrected the sentence, and took the “GDPR Compliant” badge off the home page: we can say what we do, not give ourselves the grade.

### The key that gets erased (26 December 2026)

Signing out erased an unencrypted tutor key without saying anything. The erasure stayed, because devices get shared. The account menu now warns first, and lets you turn back.

### The student who read the instructions (26 December 2026)

“When you need the help, I would like it to be as complete as the official version.” Thierry was not asking for one more lesson. He was asking for the instructions to be true.

Ours were ten lines long. We wrote them again, option by option, taking the lists from the real programs. Then we did what he had asked: an imaginary student, without the answers, who tries to manage by reading the help. They almost always managed. And they took one sentence at its word, the one that promises that `vim -R` opens a file without any risk of changing it. They changed it.

Complete instructions are a commitment. Once they say everything, each sentence becomes a promise to keep.

### The student who knew nothing (26 December 2026)

“When you run the tests, you already know every subject by heart.” Thierry was right, and it was awkward: hundreds of green checks, and not a single one made by someone discovering it all.

So we asked a student to know nothing. An AI cannot do that, it does not forget. We gave it a rule: for each command, show the sentence of the course that justifies it. It passed everything, which proved nothing. It was its paths, walked again with hesitations and mistakes, that spoke. The course said “`rm -i` asks before deleting”. The terminal deleted.

Then Thierry added that every exercise had to look like real life. Nobody lists a folder for the pleasure of typing two letters. You do it before sending it to someone.

The student then went on to the job paths: cybersecurity, ethical hacking. It passed everywhere. And in the hacking exam, it was given an authorisation for one client, then sent to search the site of another. The first rule of the trade, broken by the exercise that teaches it.

Then Thierry pointed out that he had asked for all three systems. The exams had only been sat on Linux, and the report said so in one line. On Windows, one exam was enough to show what that hid: the student was asked for Linux commands, and the “Review” link opened the Windows lesson.

He then asked us to make sure nothing breaks any more when pressing “Review” or any other button. The first robot found everything perfect: it was blocking a piece of the site without meaning to, and only read frozen pages. Run again properly, it opened every lesson without an error. The gaps were elsewhere, in the help pages that answered they did not exist.

### The door and the sheet of paper (26 December 2026)

Thierry asked whether our theory was enough to understand permissions, “because I know it is a very complex module”. We read the lessons again, looking for what they did not say. They spoke well of files, and hardly at all of folders. Yet that is where everyone bumps into something: the sheet of paper can be read, but the door of the room is closed.

While writing the exercise, we found out that our terminal let you delete a sheet in a closed room. The door had to be repaired before the lesson could be written.

### The day it happens (27 December 2026)

“Do we have a lesson on what to do if you are hacked?” No. We had taught attacking, investigating, locking down. Nobody had thought of the person watching their mouse move on its own.

We started by reading the people who answer those calls, in Belgium, in France and in the United Kingdom. Their first piece of advice surprised us: cut the network, but do not switch off. And their last one is less fun: you reinstall. The terminal helps to keep a cool head. It does not promise a clean PC, so the lesson does not promise it either.

### The same night, twice (27 December 2026)

“The 2 paths in the 2 directions, that would be really great.” The idea fitted in one sentence, and it started with a critique. The first scenario had the learner leave a witness file on the client's server, to prove the flaw. A real tester does not do that. It also announced another visitor as a big surprise, when a lesson already did.

We kept what matters: a single night, told twice. In the evening, the learner writes a fingerprint in a notebook without quite seeing what it will be for. In the morning, it is the one that says which backup is the right one.

### Counting without tracking (27 December 2026)

Thierry wanted to know whether the Instagram videos were any use. The honest answer was: a few visits, and no way to link a sign-up to a video. We could have tracked people. We chose a plain number per week instead, which does not say who, and which is shown as an estimate.

---

## Open epilogue

There are questions to which we do not have an answer yet.

Will Terminal Learning end up being used in formal schools? Is the BYOK model for the AI tutor agent viable, or will we have to rethink it? The lessons will stay free, that is settled: but how do we carry the costs if they go up?

We do not know. And it is honest to say so.

This journal will keep being written as long as the project keeps being built. The next chapters do not exist yet — they are being built now.

---

*Terminal Learning is an open source project, built by volunteers in Belgium.*
*Last updated: 27 December 2026.*
