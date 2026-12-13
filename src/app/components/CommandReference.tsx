import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Search, Terminal, ChevronDown, ChevronRight } from 'lucide-react';
import { useEnvironment } from '../context/EnvironmentContext';
import {
  allCommands, categories, categoryColors, commandForEnv, commandSlug, CommandDetails,
  OS_DIM, OS_META, OS_ORDER, type FlatCommand,
} from './reference/CommandDetails';
import { usePageSEO } from '../hooks/useLessonSEO';
import { PAGE_SEO } from '../data/pageSeo';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { AiTutorPanel } from './ai/AiTutorPanel';
import { useUserRole } from '@/lib/hooks/useUserRole';

/**
 * Command reference page (/app/reference).
 *
 * SINGLE SOURCE OF TRUTH — this page derives its entire command list from
 * `commandCatalogue.ts` (the canonical catalogue). There is intentionally NO
 * local command array here: the two-sources divergence that used to exist
 * (a separate hardcoded list) is guarded against by
 * `src/test/commandReferenceSource.test.ts`. To add or edit a command, edit
 * the catalogue — it flows through here automatically.
 */

export function CommandReference() {
  const { selectedEnv } = useEnvironment();
  const { role } = useUserRole();
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Tous');
  const [expanded, setExpanded] = useState<string | null>(null);

  usePageSEO(PAGE_SEO.reference);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return allCommands.filter((cmd) => {
      // Only show commands available on the selected OS (replaces hideOn/showOnly).
      if (!cmd.compatibility.includes(selectedEnv)) return false;
      const matchesCategory = activeCategory === 'Tous' || cmd.categoryLabel === activeCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      const envCmd = commandForEnv(cmd, selectedEnv).command.toLowerCase();
      return (
        cmd.name.toLowerCase().includes(q) ||
        cmd.summary.toLowerCase().includes(q) ||
        cmd.syntax.toLowerCase().includes(q) ||
        envCmd.includes(q)
      );
    });
  }, [search, activeCategory, selectedEnv]);

  const grouped = useMemo(
    () =>
      filtered.reduce<Record<string, FlatCommand[]>>((acc, cmd) => {
        (acc[cmd.categoryLabel] ??= []).push(cmd);
        return acc;
      }, {}),
    [filtered],
  );

  const envMeta = OS_META[selectedEnv] ?? OS_META.linux;

  return (
    // md:pr-32 reserves the FAB clear zone (cf. Dashboard).
    <div className="@container min-h-full bg-[var(--github-bg)] text-[var(--github-text-primary)] p-6 lg:p-8 md:pr-32">
      {/* AI tutor panel — surfaced on the command reference too because it's
          a natural place to ask "how does X compare to Y?" follow-up questions. */}
      <AiTutorPanel lang="fr" role={role} />
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20">
            <Terminal size={22} className="text-blue-400" />
          </div>
          <div>
            <h1 className="text-[var(--github-text-primary)]">Référence des commandes</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`text-xs px-2 py-0.5 rounded-full border ${envMeta.lit}`}>{envMeta.label}</span>
              <p className="text-[var(--github-text-secondary)] text-sm">
                {filtered.length} commande{filtered.length > 1 ? 's' : ''} sur ton environnement
              </p>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative mt-4">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--github-text-secondary)]" />
          <Input
            type="text"
            placeholder="Rechercher une commande..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] rounded-xl pl-9 pr-4 py-2.5 text-base md:text-sm text-[var(--github-text-primary)] placeholder-[#8b949e] outline-none focus:border-[#58a6ff] transition-colors font-mono"
          />
        </div>
      </div>

      {/* Category filters — one scrollable row while the content area is narrow
          (14 wrapped pills used to fill the first screen: a phone, or a desktop
          window squeezed by the sidebar), wrapped rows once it is 48rem wide. A
          container query, not a viewport breakpoint: the sidebar eats the width.
          The thin scrollbar tells mouse users the row scrolls. */}
      <div className="flex gap-2 mb-6 pb-1 overflow-x-auto snap-x scroll-px-6 [scrollbar-width:thin] -mx-6 px-6 @3xl:flex-wrap @3xl:overflow-visible @3xl:mx-0 @3xl:px-0 @3xl:pb-0">
        {categories.map((cat) => (
          <Button
            key={cat}
            type="button"
            variant={activeCategory === cat ? 'tl-filter-pill-active' : 'tl-filter-pill'}
            size="tl-filter-pill-size"
            className="shrink-0 snap-start whitespace-nowrap"
            onClick={() => setActiveCategory(cat)}
            aria-pressed={activeCategory === cat}
          >
            {cat}
          </Button>
        ))}
      </div>

      {/* Commands by category */}
      {Object.entries(grouped).map(([category, cmds]) => (
        <div key={category} className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <span
              className={`text-xs px-2.5 py-1 rounded-full border ${categoryColors[category] ?? 'text-gray-400 bg-gray-500/10 border-gray-500/20'}`}
            >
              {category}
            </span>
            <span className="text-xs text-[var(--github-text-secondary)]">{cmds.length}</span>
          </div>

          <div className="space-y-2">
            {cmds.map((cmd) => {
              const key = `${category}-${cmd.id}`;
              const isOpen = expanded === key;
              const envCmd = commandForEnv(cmd, selectedEnv);
              const panelId = `reference-${cmd.id}`;

              return (
                <div
                  key={key}
                  className="bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] rounded-xl overflow-hidden hover:border-[#58a6ff]/30 has-[:focus-visible]:border-[#58a6ff] transition-colors"
                >
                  {/* Only the header toggles: selecting an example or following a
                      documentation link inside the details must not close the card. */}
                  <Button
                    type="button"
                    variant="tl-sidebar-row"
                    size="tl-list-row"
                    aria-expanded={isOpen}
                    aria-controls={`${panelId}-details`}
                    className="gap-3 font-normal"
                    onClick={() => setExpanded(isOpen ? null : key)}
                  >
                    {/* Phrasing content only inside a <button>: spans, not divs or ps. */}
                    <code className="text-emerald-400 font-mono text-sm shrink-0 w-28 truncate">{envCmd.command}</code>
                    <span className="block flex-1 min-w-0">
                      <span className="block text-[var(--github-text-primary)] text-sm truncate">{cmd.summary}</span>
                      {!isOpen && (
                        <span className="block text-[var(--github-text-secondary)] text-xs font-mono truncate mt-0.5">
                          {cmd.syntax}
                        </span>
                      )}
                    </span>
                    {/* OS compatibility badges — at a glance, which OS supports this */}
                    <span className="hidden sm:flex items-center gap-1 shrink-0">
                      {OS_ORDER.map((os) => {
                        const supported = cmd.compatibility.includes(os);
                        return (
                          <span
                            key={os}
                            className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${supported ? OS_META[os].lit : OS_DIM}`}
                            title={supported ? `Disponible sur ${OS_META[os].label}` : `Indisponible sur ${OS_META[os].short}`}
                          >
                            {OS_META[os].short}
                          </span>
                        );
                      })}
                    </span>
                    {isOpen ? (
                      <ChevronDown size={16} className="text-[var(--github-text-secondary)] shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight size={16} className="text-[var(--github-text-secondary)] shrink-0" aria-hidden="true" />
                    )}
                  </Button>

                  {isOpen && (
                    <div className="border-t border-[var(--github-border-primary)] px-4 py-3 space-y-3">
                      <CommandDetails id={`${panelId}-details`} cmd={cmd} selectedEnv={selectedEnv} />
                      <Link
                        to={`/app/reference/${commandSlug(cmd)}`}
                        className="inline-flex items-center gap-1 min-h-11 text-sm text-emerald-400 hover:text-emerald-300 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50"
                      >
                        Fiche complète de {cmd.name}
                        <ChevronRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {filtered.length === 0 && (
        <div className="text-center py-16 text-[var(--github-text-secondary)]">
          <Search size={32} className="mx-auto mb-3 opacity-30" />
          <p>Aucune commande trouvée pour &ldquo;{search}&rdquo;</p>
        </div>
      )}
    </div>
  );
}
