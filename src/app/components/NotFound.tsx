import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router';
import { Terminal, Home, BookOpen, Zap, Shield, Heart, Clock, type LucideIcon } from 'lucide-react';
import { Github } from '@/app/components/icons/GithubIcon';
import { TOTAL_LESSONS, TOTAL_COMMANDS, ACTIVE_ENVIRONMENTS_COUNT } from '../data/landingContent';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { useLocale } from '../i18n/locale';
import { localizePath } from '../i18n/paths';
import { NOT_FOUND_COPY, type NotFoundCopy } from '../i18n/notFound';
import { useNoIndex } from '../hooks/useNoIndex';
import { Helmet } from 'react-helmet-async';

const terminalLines = (t: NotFoundCopy['terminal']) => [
  { prompt: '$', command: t.cd, delay: 0 },
  { prompt: null, command: t.error, delay: 600, error: true },
  { prompt: '$', command: t.ls, delay: 1200 },
  { prompt: null, command: t.listing, delay: 1800, highlight: true },
];
const LINE_DELAYS = [0, 600, 1200, 1800];

type PillVariant = 'pill-emerald' | 'pill-blue' | 'pill-amber' | 'pill-purple';

const pills = (t: NotFoundCopy['pills']): Array<{ icon: LucideIcon; label: string; variant: PillVariant }> => [
  { icon: BookOpen, label: t.lessons(TOTAL_LESSONS), variant: 'pill-emerald' },
  { icon: Terminal, label: t.commands(TOTAL_COMMANDS), variant: 'pill-blue' },
  { icon: Zap, label: t.environments(ACTIVE_ENVIRONMENTS_COUNT), variant: 'pill-amber' },
  { icon: Shield, label: t.free, variant: 'pill-purple' },
];

const usefulLinks = (t: NotFoundCopy['links']): Array<{ icon: LucideIcon; to: string; label: string; desc: string }> => [
  { icon: BookOpen, to: '/reference', ...t.reference },
  { icon: Heart, to: '/story', ...t.story },
  { icon: Clock, to: '/changelog', ...t.changelog },
  { icon: Shield, to: '/privacy', ...t.privacy },
];

/** Animated terminal line — types character by character */
function TerminalLine({ prompt, command, error, highlight, startTyping }: {
  prompt: string | null;
  command: string;
  error?: boolean;
  highlight?: boolean;
  startTyping: boolean;
}) {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    if (!startTyping) return;
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayed(command.slice(0, i));
      if (i >= command.length) clearInterval(interval);
    }, 28);
    return () => clearInterval(interval);
  }, [startTyping, command]);

  if (!startTyping) return null;

  return (
    <div className="flex items-start gap-1 font-mono text-sm leading-relaxed">
      {prompt && <span className="text-emerald-400 shrink-0">{prompt}</span>}
      <span className={
        error ? 'text-red-400' :
        highlight ? 'text-blue-400' :
        'text-[var(--github-text-primary)]'
      }>
        {displayed}
        {displayed.length < command.length && (
          <span className="inline-block w-[7px] h-[14px] bg-emerald-400 animate-pulse align-middle ml-0.5" />
        )}
      </span>
    </div>
  );
}

/** 404 page — with animated terminal and app showcase */
export function NotFound() {
  const navigate = useNavigate();
  const locale = useLocale();
  const t = NOT_FOUND_COPY[locale];
  const [activeLine, setActiveLine] = useState(0);
  useNoIndex();

  useEffect(() => {
    const timers = LINE_DELAYS.map((delay, i) =>
      setTimeout(() => setActiveLine(i + 1), delay)
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <div
      lang={locale}
      className="min-h-dvh bg-[var(--github-bg)] text-[var(--github-text-primary)] flex flex-col items-center justify-center p-6 relative overflow-hidden"
    >
      <Helmet>
        <title>{t.pageTitle}</title>
      </Helmet>
      {/* Background glow — top center */}
      <div className="absolute inset-0 flex items-start justify-center pointer-events-none" aria-hidden="true">
        <div className="w-[300px] h-[300px] sm:w-[500px] sm:h-[400px] bg-emerald-500/8 rounded-full blur-3xl mt-[-80px]" />
      </div>
      {/* Glow under terminal */}
      <div className="absolute top-1/3 left-1/2 -translate-x-1/2 pointer-events-none" aria-hidden="true">
        <div className="w-[280px] h-[60px] sm:w-[420px] sm:h-[80px] bg-emerald-500/15 rounded-full blur-2xl" />
      </div>

      <div className="relative z-10 w-full max-w-lg">

        {/* Terminal mock */}
        <div
          className="animate-fade-in-up bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] rounded-xl overflow-hidden mb-8 shadow-xl shadow-black/40"
        >
          {/* Window chrome */}
          <div className="flex items-center gap-1.5 px-4 py-3 border-b border-[var(--github-border-primary)] bg-[var(--github-bg)]/50">
            <span className="w-3 h-3 rounded-full bg-[#ff5f57]" aria-hidden="true" />
            <span className="w-3 h-3 rounded-full bg-[#febc2e]" aria-hidden="true" />
            <span className="w-3 h-3 rounded-full bg-[#28c840]" aria-hidden="true" />
            <span className="flex-1 text-center text-xs text-[#484f58] font-mono">terminal — bash</span>
          </div>

          {/* Terminal content */}
          <div className="p-4 space-y-1.5 min-h-[110px]">
            {terminalLines(t.terminal).map((line, i) => (
              <TerminalLine
                key={i}
                prompt={line.prompt}
                command={line.command}
                error={line.error}
                highlight={line.highlight}
                startTyping={activeLine > i}
              />
            ))}
          </div>
        </div>

        {/* 404 + message */}
        <div
          className="animate-fade-in-up text-center mb-8"
          style={{ animationDelay: '200ms' }}
        >
          <h1 className="mb-2">
            <span className="block text-[clamp(3rem,10vw,3.75rem)] font-bold text-[var(--github-text-primary)] tracking-tight leading-none" aria-hidden="true">
              4<span className="text-emerald-400">0</span>4
            </span>
            <span className="sr-only">{t.heading}</span>
          </h1>
          <p className="text-[var(--github-text-secondary)] text-base">
            {t.message}
          </p>
        </div>

        {/* Stats pills */}
        <div
          className="animate-fade-in-up flex flex-wrap gap-2 justify-center mb-8"
          style={{ animationDelay: '350ms' }}
        >
          {pills(t.pills).map(({ icon: Icon, label, variant }) => (
            <Badge key={label} variant={variant}>
              <Icon size={12} aria-hidden="true" className="size-[12px]" />
              {label}
            </Badge>
          ))}
        </div>

        {/* CTA */}
        <div
          className="animate-fade-in-up flex flex-col sm:flex-row gap-3 justify-center"
          style={{ animationDelay: '500ms' }}
        >
          <Button variant="emerald" size="cta-pill" onClick={() => navigate(localizePath('/', locale))}>
            <Home size={15} aria-hidden="true" className="size-[15px]" />
            {t.home}
          </Button>
          <Button variant="ghost-gh" size="cta-pill" onClick={() => navigate(localizePath('/app', locale))}>
            <Terminal size={15} aria-hidden="true" className="size-[15px]" />
            {t.start}
          </Button>
        </div>

        {/* Useful links — nav de secours (SEO crawlable + UX) */}
        <nav
          aria-label={t.navAria}
          className="animate-fade-in-up mt-8"
          style={{ animationDelay: '650ms' }}
        >
          <h2 className="text-center text-[var(--github-text-secondary)] text-xs font-mono mb-4 uppercase tracking-wider">
            {t.usefulPages}
          </h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 list-none p-0 m-0">
            {usefulLinks(t.links).map(({ icon: Icon, to, label, desc }) => (
              <li key={to}>
                <Link
                  to={localizePath(to, locale)}
                  className="flex items-start gap-3 p-3 rounded-lg border border-[var(--github-border-primary)] bg-[var(--github-border-secondary)]/50 hover:border-emerald-500/40 hover:bg-[var(--github-border-secondary)] transition-all"
                >
                  <Icon size={16} aria-hidden="true" className="size-[16px] text-emerald-400 shrink-0 mt-0.5" />
                  <span className="flex-1 min-w-0">
                    <span className="block text-[var(--github-text-primary)] text-sm font-medium">{label}</span>
                    <span className="block text-[var(--github-text-secondary)] text-xs mt-0.5">{desc}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* Open source mention */}
        <div
          className="animate-fade-in text-center mt-8"
          style={{ animationDelay: '800ms' }}
        >
          <a
            href="https://github.com/thierryvm/TerminalLearning"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[var(--github-text-secondary)] hover:text-[var(--github-text-primary)] text-xs font-mono transition-colors"
          >
            <Github size={12} aria-hidden="true" />
            {t.openSource}
          </a>
        </div>

      </div>
    </div>
  );
}
