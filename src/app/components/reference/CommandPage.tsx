import { Link, Navigate, useParams } from 'react-router';
import { Terminal } from 'lucide-react';
import { useEnvironment } from '../../context/EnvironmentContext';
import { usePageSEO } from '../../hooks/useLessonSEO';
import { commandPageSeo } from '../../data/pageSeo';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { useAlternates } from '../../i18n/useAlternates';
import { localizeFlatCommand } from '../../i18n/reference';
import { REFERENCE_COPY } from '../../i18n/reference/copy';
import { allCommands, commandSlug, commandSlug as toSlug, CommandDetails, findCommandBySlug, OS_META, type FlatCommand, type SelectedEnv } from './CommandDetails';
import { BackLink } from '../BackLink';
import { CommandLessons } from './CommandLessons';
import { NotFound } from '../NotFound';

/**
 * The page of one command, without browser hooks: also rendered at build time
 * (scripts/prerender-entry.tsx). Takes the command as the catalogue holds it
 * (French) and shows it in the language of the page.
 */
export function CommandPageContent({ cmd: source, selectedEnv }: { cmd: FlatCommand; selectedEnv: SelectedEnv }) {
  const locale = useLocale();
  const t = REFERENCE_COPY[locale];
  const cmd = localizeFlatCommand(source, locale);
  const envMeta = OS_META[selectedEnv] ?? OS_META.linux;
  return (
    <div className="min-h-full bg-[var(--github-bg)] text-[var(--github-text-primary)] p-6 lg:p-8 md:pr-32">
      <div className="max-w-3xl">
        <div className="flex items-start gap-5">
          <BackLink look="page" />
          <Link
            to={localizePath('/app/reference', locale)}
            className="inline-flex items-center min-h-11 text-sm text-[var(--github-text-secondary)] hover:text-[var(--github-text-primary)] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
          >
            {t.allCommands}
          </Link>
        </div>

        <div className="flex items-center gap-3 mt-2 mb-6">
          <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20">
            <Terminal size={22} className="text-blue-400" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-[var(--github-text-primary)] font-mono">{cmd.name}</h1>
            <p className="text-[var(--github-text-secondary)] text-sm">
              {cmd.summary} · <span className="whitespace-nowrap">{cmd.categoryLabel}</span>
            </p>
          </div>
        </div>

        <div className="tl-card rounded-xl px-4 py-4">
          <CommandDetails cmd={cmd} selectedEnv={selectedEnv} />
        </div>

        <CommandLessons commandId={source.id} />

        <p className="text-xs text-[var(--github-text-secondary)] mt-4">
          {t.shownFor(envMeta.label)}
        </p>
      </div>
    </div>
  );
}

export function CommandPage() {
  const { commandSlug = '' } = useParams();
  const { selectedEnv } = useEnvironment();
  const locale = useLocale();
  const cmd = findCommandBySlug(commandSlug);

  // Hooks run unconditionally; an unknown command keeps the reference's tags.
  usePageSEO(
    cmd
      ? commandPageSeo(localizeFlatCommand(cmd, locale), locale)
      : { title: REFERENCE_COPY[locale].notFoundTitle, description: '', path: localizePath(`/app/reference/${commandSlug}`, locale) },
  );
  useAlternates(cmd ? `/app/reference/${toSlug(cmd)}` : '/app/reference');

  if (!cmd) {
    // Old links used the catalogue id (zip_unzip) instead of the slug (zip-unzip).
    const legacy = findCommandBySlug(commandSlug.replace(/_/g, '-'));
    if (legacy) return <Navigate to={localizePath(`/app/reference/${toSlug(legacy)}`, locale)} replace />;
    return <NotFound />;
  }
  return <CommandPageContent cmd={cmd} selectedEnv={selectedEnv} />;
}

/**
 * Plain list of every command with a link to its page. Served as the HTML of
 * /app/reference before JavaScript runs (scripts/prerender-entry.tsx), so a
 * crawler finds each command page; the interactive reference replaces it.
 */
export function CommandIndexContent() {
  const locale = useLocale();
  return (
    <div className="min-h-full bg-[var(--github-bg)] text-[var(--github-text-primary)] p-6 lg:p-8">
      <h1 className="text-[var(--github-text-primary)] mb-4">{REFERENCE_COPY[locale].title}</h1>
      <ul className="space-y-1">
        {allCommands.map((source) => localizeFlatCommand(source, locale)).map((cmd) => (
          <li key={cmd.id}>
            <Link to={localizePath(`/app/reference/${commandSlug(cmd)}`, locale)} className="text-emerald-400 font-mono">{cmd.name}</Link>
            <span className="text-[var(--github-text-secondary)] text-sm"> — {cmd.summary}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
