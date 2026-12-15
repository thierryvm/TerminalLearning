import { Link, Navigate, useParams } from 'react-router';
import { ChevronLeft, Terminal } from 'lucide-react';
import { useEnvironment } from '../../context/EnvironmentContext';
import { usePageSEO } from '../../hooks/useLessonSEO';
import { commandPageSeo } from '../../data/pageSeo';
import { allCommands, commandSlug, commandSlug as toSlug, CommandDetails, findCommandBySlug, OS_META, type FlatCommand, type SelectedEnv } from './CommandDetails';
import { NotFound } from '../NotFound';

/** The page of one command, without hooks: also rendered at build time (scripts/prerender-entry.tsx). */
export function CommandPageContent({ cmd, selectedEnv }: { cmd: FlatCommand; selectedEnv: SelectedEnv }) {
  const envMeta = OS_META[selectedEnv] ?? OS_META.linux;
  return (
    <div className="min-h-full bg-[var(--github-bg)] text-[var(--github-text-primary)] p-6 lg:p-8 md:pr-32">
      <div className="max-w-3xl">
        <Link
          to="/app/reference"
          className="inline-flex items-center gap-1 min-h-11 text-sm text-[var(--github-text-secondary)] hover:text-[var(--github-text-primary)] rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
        >
          <ChevronLeft size={14} aria-hidden="true" />
          Toutes les commandes
        </Link>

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

        <div className="bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] rounded-xl px-4 py-4">
          <CommandDetails cmd={cmd} selectedEnv={selectedEnv} />
        </div>

        <p className="text-xs text-[var(--github-text-secondary)] mt-4">
          Affiché pour {envMeta.label}. Change d&apos;environnement dans le menu pour voir les autres variantes.
        </p>
      </div>
    </div>
  );
}

export function CommandPage() {
  const { commandSlug = '' } = useParams();
  const { selectedEnv } = useEnvironment();
  const cmd = findCommandBySlug(commandSlug);

  // Hooks run unconditionally; an unknown command keeps the reference's tags.
  usePageSEO(cmd ? commandPageSeo(cmd) : { title: 'Commande introuvable — Terminal Learning', description: '', path: `/app/reference/${commandSlug}` });

  if (!cmd) {
    // Old links used the catalogue id (zip_unzip) instead of the slug (zip-unzip).
    const legacy = findCommandBySlug(commandSlug.replace(/_/g, '-'));
    if (legacy) return <Navigate to={`/app/reference/${toSlug(legacy)}`} replace />;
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
  return (
    <div className="min-h-full bg-[var(--github-bg)] text-[var(--github-text-primary)] p-6 lg:p-8">
      <h1 className="text-[var(--github-text-primary)] mb-4">Référence des commandes</h1>
      <ul className="space-y-1">
        {allCommands.map((cmd) => (
          <li key={cmd.id}>
            <Link to={`/app/reference/${commandSlug(cmd)}`} className="text-emerald-400 font-mono">{cmd.name}</Link>
            <span className="text-[var(--github-text-secondary)] text-sm"> — {cmd.summary}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
