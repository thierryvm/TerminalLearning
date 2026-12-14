import { useEffect } from 'react';
import { Link } from 'react-router';
import { Terminal, ChevronRight, Github, BookOpen, Monitor, Shield, GraduationCap, Languages } from 'lucide-react';
import { usePageSEO } from '../hooks/useLessonSEO';
import { PAGE_SEO } from '../data/pageSeo';
import { useLandingAlternates } from '../hooks/useLandingAlternates';
import { TOTAL_LESSONS, TOTAL_COMMANDS, MODULE_PREVIEWS } from '../data/landingContent';

/**
 * English landing page (/en). The lessons are in French for now: this page
 * tells an English-speaking visitor what the project is, honestly, and where
 * to start. Self-contained (no auth or progress context), so it is also
 * rendered at build time (scripts/prerender-entry.tsx).
 */

const MODULES_EN = [
  'Navigation', 'Files & folders', 'Reading files', 'Permissions', 'Processes', 'Redirection & pipes',
  'Variables & scripts', 'Network & SSH', 'Git basics', 'GitHub & collaboration', 'AI as a dev tool',
];

const FEATURES_EN = [
  {
    icon: Terminal,
    title: 'A terminal to practise in',
    text: 'Type real commands in a simulated terminal, right in your browser. Nothing to install, nothing to break.',
  },
  {
    icon: Monitor,
    title: 'Linux, macOS and Windows',
    text: 'Pick your system once: every lesson shows the commands as they are written there, bash, zsh or PowerShell.',
  },
  {
    icon: BookOpen,
    title: `${TOTAL_COMMANDS}+ commands explained`,
    text: 'Syntax, worked examples, common mistakes and the variant for each system, with links to the official docs.',
  },
  {
    icon: Shield,
    title: 'Free and open source',
    text: 'No ads, no paywall, no account required. Your progress stays in your browser unless you choose to sync it.',
  },
];

const linkFocus =
  'rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)]';

export function EnglishLandingContent() {
  return (
    <div lang="en" className="min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)]">
      <nav className="border-b border-[var(--github-border-primary)]/50 px-4 sm:px-6 pb-4 pt-[max(1rem,var(--inset-top))] flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
            <Terminal size={18} className="text-emerald-400" aria-hidden="true" />
          </div>
          <span className="font-mono text-sm hidden sm:block">Terminal Learning</span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link to="/" hrefLang="fr" lang="fr" className={`inline-flex items-center gap-1.5 min-h-11 px-2 text-[var(--github-text-secondary)] hover:text-[var(--github-text-primary)] ${linkFocus}`}>
            <Languages size={16} aria-hidden="true" />
            Français
          </Link>
          <Link
            to="/app"
            className={`inline-flex items-center gap-1 min-h-11 px-4 rounded-full bg-emerald-500 text-[#0d1117] font-medium hover:bg-emerald-400 ${linkFocus}`}
          >
            Start <ChevronRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </nav>

      <main>
        <section className="max-w-4xl mx-auto px-6 pt-20 pb-12 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">
            Learn the terminal, <span className="text-emerald-400">step by step</span>
          </h1>
          <p className="text-lg text-[var(--github-text-secondary)] mb-6">
            {TOTAL_LESSONS} interactive lessons in {MODULE_PREVIEWS.length} modules, {TOTAL_COMMANDS}+ documented commands and a
            practice terminal in your browser. Free, open source, no sign-up.
          </p>
          <p className="inline-flex items-start gap-2 text-sm text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-4 py-2 text-left">
            <Languages size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              The lessons are written in French for now. The commands are the same in every language, and an English
              version is on the roadmap.
            </span>
          </p>
        </section>

        <section aria-labelledby="en-features" className="max-w-6xl mx-auto px-6 py-12 border-t border-[var(--github-border-primary)]/50">
          <h2 id="en-features" className="text-2xl font-bold text-center mb-8">What you get</h2>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FEATURES_EN.map(({ icon: Icon, title, text }) => (
              <li key={title} className="p-5 rounded-xl border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] flex gap-4">
                <Icon size={18} className="text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
                <div>
                  <h3 className="font-medium mb-1">{title}</h3>
                  <p className="text-sm text-[var(--github-text-secondary)] leading-relaxed">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="en-path" className="max-w-6xl mx-auto px-6 py-12 border-t border-[var(--github-border-primary)]/50">
          <h2 id="en-path" className="text-2xl font-bold text-center mb-2">The path</h2>
          <p className="text-center text-[var(--github-text-secondary)] mb-8">
            From your first <code className="text-emerald-400">pwd</code> to Git, GitHub and working with AI.
          </p>
          <ol className="flex flex-wrap justify-center gap-2">
            {MODULES_EN.map((m, i) => (
              <li key={m} className="text-sm px-3 py-1.5 rounded-full border border-[var(--github-border-primary)] text-[var(--github-text-secondary)]">
                <span className="font-mono text-emerald-400">{i + 1}.</span> {m}
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="en-teachers" className="max-w-6xl mx-auto px-6 py-12 border-t border-[var(--github-border-primary)]/50">
          <div className="p-6 rounded-xl border border-blue-500/20 bg-blue-500/5">
            <div className="flex items-center gap-2 mb-3 text-blue-400 text-sm font-semibold">
              <GraduationCap size={16} aria-hidden="true" />
              Teachers and schools
            </div>
            <h2 id="en-teachers" className="text-2xl font-bold mb-2">The terminal in class, with nothing to install</h2>
            <p className="text-[var(--github-text-secondary)]">
              Today, students can practise right away: no account, no install, every lesson open. Teacher and school
              spaces (classes with an invitation code, school-approved teachers) are being prepared.
            </p>
          </div>
        </section>

        <section aria-labelledby="en-open" className="max-w-3xl mx-auto px-6 py-12 border-t border-[var(--github-border-primary)]/50">
          <h2 id="en-open" className="text-2xl font-bold mb-4">An open project</h2>
          <p className="text-[var(--github-text-secondary)] leading-relaxed mb-4">
            Terminal Learning is a volunteer project from Belgium, built by a self-taught developer working with AI, in the
            open. Every decision is in the code, the changelog and the story of the project (both in French).
          </p>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <a href="https://github.com/thierryvm/TerminalLearning" target="_blank" rel="noopener noreferrer" className={`inline-flex items-center gap-1.5 min-h-11 text-emerald-400 hover:text-emerald-300 underline underline-offset-2 ${linkFocus}`}>
              <Github size={16} aria-hidden="true" />
              Source code on GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
            <Link to="/story" hrefLang="fr" className={`inline-flex items-center min-h-11 text-emerald-400 hover:text-emerald-300 underline underline-offset-2 ${linkFocus}`}>
              The story (French)
            </Link>
            <Link to="/changelog" hrefLang="fr" className={`inline-flex items-center min-h-11 text-emerald-400 hover:text-emerald-300 underline underline-offset-2 ${linkFocus}`}>
              Changelog (French)
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--github-border-primary)]/50 px-6 py-8 pb-[max(2rem,env(safe-area-inset-bottom))] text-center text-sm text-[var(--github-text-secondary)]">
        <span className="font-mono">Terminal Learning</span> · MIT License · Made with care in Belgium
      </footer>
    </div>
  );
}

export function EnglishLanding() {
  usePageSEO(PAGE_SEO.en);
  useLandingAlternates();
  useEffect(() => {
    // The rest of the site is French; the prerendered /en page starts with lang="en".
    document.documentElement.lang = 'en';
    return () => {
      document.documentElement.lang = 'fr';
    };
  }, []);
  return <EnglishLandingContent />;
}
