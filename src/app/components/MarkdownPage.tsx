import { isValidElement, useEffect, useMemo, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate, Link } from 'react-router';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Terminal, ArrowLeft, ArrowUp } from 'lucide-react';
import type { Components } from 'react-markdown';
import { Button } from './ui/button';
import { usePageSEO } from '../hooks/useLessonSEO';
import type { PageSeo } from '../data/pageSeo';
import { useLocale, type Locale } from '../i18n/locale';
import { localizePath } from '../i18n/paths';
import { MARKDOWN_PAGE_COPY } from '../i18n/story';
import { LanguageSwitch } from '../i18n/LanguageSwitch';

// Maps repo-root markdown filenames to their SPA route.
// Narrative docs at the repo root (CHANGELOG.md, STORY.md) are rendered at
// /changelog and /story — so cross-links in their markdown must resolve to
// those routes instead of the raw .md file (which would 404 on the SPA).
// Keep in sync with src/app/routes.ts.
// Exported so src/test/markdownLinks.test.ts can use it as single source of truth.
export const MARKDOWN_ROUTE_MAP: Record<string, string> = {
  'STORY.md': '/story',
  'CHANGELOG.md': '/changelog',
};

/**
 * The id GitHub gives a heading (lower case, punctuation dropped, each space a
 * hyphen), so a table of contents like STORY.md's works on /story and on GitHub.
 * Exported for src/test/markdownLinks.test.ts.
 */
export function headingId(text: string): string {
  return text.toLowerCase().replace(/[^\p{L}\p{N}_\s-]/gu, '').replace(/\s/g, '-');
}

/** The plain text of a heading's children (inline code and emphasis included). */
function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children);
  return '';
}

/** A link of the document. One to STORY.md or CHANGELOG.md opens that page in the language read. */
function MarkdownLink({ href, children }: { href?: string; children?: ReactNode }) {
  const locale = useLocale();
  const linkClass = 'text-emerald-400 hover:text-emerald-300 underline underline-offset-2 transition-colors';
  const mappedRoute = href ? MARKDOWN_ROUTE_MAP[href] : undefined;

  if (mappedRoute) {
    return (
      <Link to={localizePath(mappedRoute, locale)} className={linkClass}>
        {children}
      </Link>
    );
  }

  const isExternal = href?.startsWith('http');
  return (
    <a
      href={href}
      target={isExternal ? '_blank' : undefined}
      rel={isExternal ? 'noopener noreferrer' : undefined}
      className={linkClass}
    >
      {children}
    </a>
  );
}

const mdComponents: Components = {
  h1: ({ children }) => (
    <h1 className="text-3xl font-bold text-[var(--github-text-primary)] mb-4 mt-8 first:mt-0">{children}</h1>
  ),
  h2: ({ children }) => (
    <h2 id={headingId(textOf(children)) || undefined} className="scroll-mt-6 text-xl font-bold text-[var(--github-text-primary)] mb-3 mt-10 pb-2 border-b border-[var(--github-border-primary)]/50">{children}</h2>
  ),
  h3: ({ children }) => (
    <h3 className="text-base font-semibold text-[var(--github-text-primary)] mb-2 mt-6">{children}</h3>
  ),
  h4: ({ children }) => (
    <h4 className="text-sm font-semibold text-[var(--github-text-primary)] mb-2 mt-5">{children}</h4>
  ),
  p: ({ children }) => (
    <p className="text-[var(--github-text-primary)] leading-relaxed mb-4">{children}</p>
  ),
  strong: ({ children }) => (
    <strong className="text-[var(--github-text-primary)] font-semibold">{children}</strong>
  ),
  em: ({ children }) => (
    <em className="text-[var(--github-text-secondary)] italic">{children}</em>
  ),
  a: MarkdownLink,
  pre: ({ children }) => (
    <div className="my-4 bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] rounded-lg p-4 overflow-x-auto">
      {children}
    </div>
  ),
  code: ({ className, children }) => {
    // Block code has a language-* className injected by remark; inline code has none
    if (className) {
      return (
        <code className="block font-mono text-sm text-[var(--github-text-primary)] whitespace-pre">
          {children}
        </code>
      );
    }
    return (
      <code className="px-1.5 py-0.5 bg-[#21262d] text-emerald-400 rounded text-sm font-mono">
        {children}
      </code>
    );
  },
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-emerald-500/40 pl-4 my-4 text-[var(--github-text-secondary)] italic">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="border-[var(--github-border-primary)]/50 my-8" />,
  ul: ({ children }) => (
    <ul className="list-disc list-inside space-y-1 mb-4 text-[var(--github-text-primary)] marker:text-emerald-500">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal list-inside space-y-1 mb-4 text-[var(--github-text-primary)]">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-relaxed pl-1">{children}</li>,
  table: ({ children }) => (
    <div className="overflow-x-auto my-6">
      <table className="w-full text-sm border-collapse">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead>{children}</thead>,
  tbody: ({ children }) => <tbody>{children}</tbody>,
  tr: ({ children }) => (
    <tr className="border-b border-[var(--github-border-primary)]/50 last:border-0">{children}</tr>
  ),
  th: ({ children }) => (
    <th className="text-left px-3 py-2 text-[var(--github-text-secondary)] font-semibold bg-[var(--github-border-secondary)] first:rounded-tl-lg last:rounded-tr-lg">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-3 py-2 text-[var(--github-text-primary)] align-top">{children}</td>
  ),
};

interface MarkdownPageProps {
  content: string;
  title: string;
  subtitle?: string;
  seo: PageSeo;
  /**
   * Level-2 sections shown as they are; the older ones go into a closed
   * "Archives" block rendered only when opened (lighter page, faster first
   * paint). Leave it out to show everything.
   */
  recentSections?: number;
}

const WORDS_PER_MINUTE = 230;

/**
 * Splits a markdown document for the page: the leading `# title` is dropped
 * (the page shows its own h1), then the body is cut before the
 * `recentSections + 1`-th level-2 heading. Exported for tests.
 */
export function splitMarkdown(content: string, recentSections?: number): { recent: string; archive: string; archiveCount: number } {
  const body = content.replace(/^# [^\n]*\n+/, '');
  if (!recentSections) return { recent: body, archive: '', archiveCount: 0 };
  const starts = [...body.matchAll(/^## /gm)].map((m) => m.index ?? 0);
  if (starts.length <= recentSections) return { recent: body, archive: '', archiveCount: 0 };
  const cut = starts[recentSections];
  return { recent: body.slice(0, cut), archive: body.slice(cut), archiveCount: starts.length - recentSections };
}

/** The section named by the address (#…), decoded; '' when none or malformed. */
function hashId(): string {
  if (typeof window === 'undefined') return '';
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return '';
  }
}

/** "≈ 12 min de lecture" ("≈ 12 min read") for the whole document. */
export function readingTime(content: string, locale: Locale = 'fr'): string {
  const words = content.split(/\s+/).filter(Boolean).length;
  return MARKDOWN_PAGE_COPY[locale].readingTime(Math.max(1, Math.round(words / WORDS_PER_MINUTE)));
}

export function MarkdownPage({ content, title, subtitle, seo, recentSections }: MarkdownPageProps) {
  const navigate = useNavigate();
  const locale = useLocale();
  const t = MARKDOWN_PAGE_COPY[locale];
  const home = localizePath('/', locale);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const { recent, archive, archiveCount } = useMemo(() => splitMarkdown(content, recentSections), [content, recentSections]);
  // Ids of the archived sections, to open the archives when an address names one.
  const archiveIds = useMemo(
    () => new Set([...archive.matchAll(/^## (.*)$/gm)].map((m) => headingId(m[1].replace(/`/g, '')))),
    [archive],
  );
  const [archiveOpen, setArchiveOpen] = useState(() => archiveIds.has(hashId()));

  useEffect(() => {
    // A link to a section (/story#partie-viii-…) lands on it; any other visit starts at the top.
    const hash = window.location.hash.slice(1);
    let id = hash;
    try {
      id = decodeURIComponent(hash);
    } catch {
      // A malformed escape (`#%E0%A4%A`) names no heading: keep it as typed.
    }
    const target = id ? document.getElementById(id) : null;
    if (target) target.scrollIntoView();
    else window.scrollTo(0, 0);
  }, []);

  // A link to an archived section, followed from the page itself: open the
  // archives first so the heading exists, then land on it.
  useEffect(() => {
    if (!archiveIds.size) return;
    const onHash = () => {
      const id = hashId();
      if (!archiveIds.has(id)) return;
      flushSync(() => setArchiveOpen(true));
      document.getElementById(id)?.scrollIntoView();
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [archiveIds]);

  useEffect(() => {
    const onScroll = () => setShowScrollTop(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // The head tags already exist in index.html: update them in place. A second
  // canonical (as Helmet added) left Google with two candidates, the home page
  // first, and /story and /changelog were treated as copies of the home page.
  usePageSEO(seo);

  return (
    <div lang={locale} className="min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)]">
      {/* Nav */}
      <nav className="border-b border-[var(--github-border-primary)]/50 px-6 pb-4 pt-[max(1rem,var(--inset-top))] flex items-center justify-between max-w-4xl mx-auto">
        <div className="flex items-center gap-2.5">
          <Terminal size={18} className="text-emerald-400" />
          <span className="font-mono text-sm text-[var(--github-text-primary)]">Terminal Learning</span>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="nav-link"
            size="link-inline"
            onClick={() => navigate(home)}
          >
            <ArrowLeft size={14} className="size-[14px]" aria-hidden="true" />
            {t.back}
          </Button>
          <LanguageSwitch />
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-[var(--github-text-primary)] mb-2">{title}</h1>
          {subtitle && <p className="text-[var(--github-text-secondary)] text-sm">{subtitle}</p>}
          <p className="text-[var(--github-text-secondary)] text-xs mt-2">{readingTime(content, locale)}</p>
        </div>

        {/* Markdown content */}
        <article>
          <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
            {recent}
          </ReactMarkdown>
          {archive && (
            <details
              open={archiveOpen}
              onToggle={(e) => setArchiveOpen(e.currentTarget.open)}
              className="mt-10 rounded-xl border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]"
            >
              <summary className="cursor-pointer select-none min-h-11 flex items-center px-4 text-sm text-[var(--github-text-primary)] rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60">
                {t.archives(archiveCount)}
              </summary>
              {/* Rendered only once opened: thousands of nodes the first paint does not need. */}
              {archiveOpen && (
                <div className="px-4 pb-4">
                  <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                    {archive}
                  </ReactMarkdown>
                </div>
              )}
            </details>
          )}
        </article>
      </main>

      {/* Scroll to top */}
      {showScrollTop && (
        <Button
          type="button"
          variant="floating"
          size="icon-round"
          onClick={() => {
            const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
          }}
          aria-label={t.scrollTop}
          className="fixed right-6 bottom-[max(1.5rem,env(safe-area-inset-bottom))] w-11 h-11 focus-visible:ring-emerald-500/60"
        >
          <ArrowUp size={18} aria-hidden="true" />
        </Button>
      )}

      {/* Footer */}
      <footer className="border-t border-[var(--github-border-primary)]/50 px-6 py-6 mt-12">
        <div className="max-w-4xl mx-auto flex items-center justify-between text-[var(--github-text-secondary)] text-xs">
          <span className="font-mono flex items-center gap-1.5">
            <Terminal size={12} className="text-emerald-400" />
            Terminal Learning · MIT License
          </span>
          <Button
            variant="nav-link"
            size="link-inline"
            onClick={() => navigate(home)}
            className="text-xs"
          >
            {t.home}
          </Button>
        </div>
      </footer>
    </div>
  );
}
