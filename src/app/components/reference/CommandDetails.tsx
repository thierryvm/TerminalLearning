import { ExternalLink, BookOpen, Info } from 'lucide-react';
import { commandCatalogue } from '../../data/commandCatalogue';
import type { CommandExample, EnrichedCommand, EnvironmentId } from '../../types/curriculum';
import { useLocale } from '../../i18n/locale';
import { REFERENCE_COPY } from '../../i18n/reference/copy';

/**
 * What a command card shows once opened, shared by the reference list
 * (/app/reference) and the page of a single command (/app/reference/:slug).
 */

export type SelectedEnv = Exclude<EnvironmentId, 'wsl'>;

export interface FlatCommand extends EnrichedCommand {
  /** Id of the category in the catalogue: the same in every language. */
  categoryId: string;
  categoryLabel: string;
}

// Flatten the catalogue → one list with the parent category attached.
export const allCommands: FlatCommand[] = commandCatalogue.flatMap((cat) =>
  cat.commands.map((cmd) => ({ ...cmd, categoryId: cat.id, categoryLabel: cat.label })),
);

// Filter pills follow the catalogue order so new categories appear automatically.
export const categories: { id: string; label: string }[] = commandCatalogue.map(({ id, label }) => ({ id, label }));

// Keyed by the id of the category, never by its label: the label is translated.
export const categoryColors: Record<string, string> = {
  navigation: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  fichiers: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  lecture: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
  search: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
  systeme: 'text-gray-400 bg-gray-500/10 border-gray-500/20',
  permissions: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  processus: 'text-red-400 bg-red-500/10 border-red-500/20',
  redirection: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  archives: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
  variables: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  reseau: 'text-sky-400 bg-sky-500/10 border-sky-500/20',
  git: 'text-rose-400 bg-rose-500/10 border-rose-500/20',
  'github-collaboration': 'text-violet-400 bg-violet-500/10 border-violet-500/20',
};

// Per-OS metadata. `lit` is used when the command supports the OS, `dim` when not.
// Same hues as the system picker and the landing (ENV_META): amber Linux, violet macOS, sky Windows.
export const OS_META: Record<SelectedEnv, { short: string; label: string; lit: string }> = {
  linux: { short: 'Linux', label: 'Linux / bash', lit: 'text-amber-300 bg-amber-500/15 border-amber-500/30' },
  macos: { short: 'macOS', label: 'macOS / zsh', lit: 'text-violet-300 bg-violet-500/15 border-violet-500/30' },
  windows: { short: 'Win', label: 'Windows / PowerShell', lit: 'text-sky-300 bg-sky-500/15 border-sky-500/30' },
};
export const OS_DIM = 'text-[var(--github-text-secondary)]/40 bg-transparent border-[var(--github-border-primary)]';
export const OS_ORDER: SelectedEnv[] = ['linux', 'macos', 'windows'];

/** Resolve the command string to show for a given environment. */
export function commandForEnv(cmd: EnrichedCommand, env: SelectedEnv): { command: string; shell?: string } {
  const variant = cmd.variants.find((v) => v.environment === env);
  if (variant) return { command: variant.command, shell: variant.shell };
  // No env-specific variant → the canonical (Unix) form. `name` may bundle
  // alternatives ("echo / Write-Output"); the first token is the native command.
  return { command: cmd.name.split(' / ')[0] };
}

/** Examples written for the learner's OS: PowerShell forms on Windows, bash / zsh ones elsewhere. */
export function examplesForEnv(cmd: EnrichedCommand, env: SelectedEnv): CommandExample[] {
  return cmd.examples.filter((ex) => !ex.environments || ex.environments.includes(env));
}

/** URL segment of a command: its catalogue id with hyphens (git_commit → git-commit). */
export function commandSlug(cmd: Pick<EnrichedCommand, 'id'>): string {
  return cmd.id.replace(/_/g, '-');
}

export function findCommandBySlug(slug: string): FlatCommand | undefined {
  return allCommands.find((c) => commandSlug(c) === slug);
}

export function CommandDetails({
  cmd,
  selectedEnv,
  id,
  className = 'space-y-3',
}: {
  cmd: FlatCommand;
  selectedEnv: SelectedEnv;
  id?: string;
  className?: string;
}) {
  const t = REFERENCE_COPY[useLocale()];
  const envMeta = OS_META[selectedEnv] ?? OS_META.linux;
  const envCmd = commandForEnv(cmd, selectedEnv);
  const examples = examplesForEnv(cmd, selectedEnv);
  const notSimulated = cmd.notSimulatedOn?.includes(selectedEnv) ?? false;
  const prompt = selectedEnv === 'windows' ? 'PS>' : '$';

  return (
    <div id={id} className={className}>
      {/* The command as it's written on the user's current OS */}
      <div>
        <p className="text-xs text-[var(--github-text-secondary)] mb-1">
          {t.onYourEnvironment(envMeta.label)}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          <code className="text-emerald-300 font-mono text-sm bg-[var(--github-bg)] rounded px-2 py-1">
            {envCmd.command}
          </code>
          {envCmd.shell && (
            <span className="text-[11px] px-1.5 py-0.5 rounded border border-[var(--github-border-primary)] text-[var(--github-text-secondary)]">
              {envCmd.shell}
            </span>
          )}
        </div>
      </div>

      {/* Compatibility + recommended OS badges */}
      <div className="flex flex-wrap gap-4">
        <div>
          <p className="text-xs text-[var(--github-text-secondary)] mb-1">{t.compatibility}</p>
          <div className="flex items-center gap-1.5">
            {OS_ORDER.map((os) => {
              const supported = cmd.compatibility.includes(os);
              return (
                <span
                  key={os}
                  className={`text-[11px] px-2 py-0.5 rounded-full border ${supported ? OS_META[os].lit : OS_DIM}`}
                >
                  {OS_META[os].short}
                </span>
              );
            })}
          </div>
        </div>
        {cmd.recommendedFor.length > 0 && (
          <div>
            <p className="text-xs text-[var(--github-text-secondary)] mb-1">{t.recommendedFor}</p>
            <div className="flex items-center gap-1.5">
              {cmd.recommendedFor
                .filter((os): os is SelectedEnv => os !== 'wsl')
                .map((os) => (
                  <span key={os} className={`text-[11px] px-2 py-0.5 rounded-full border ${OS_META[os].lit}`}>
                    {OS_META[os].short}
                  </span>
                ))}
            </div>
          </div>
        )}
      </div>

      <div>
        <p className="text-xs text-[var(--github-text-secondary)] mb-1">{t.syntax}</p>
        <code className="text-blue-300 font-mono text-sm">{cmd.syntax}</code>
      </div>

      {notSimulated && (
        <p className="flex items-start gap-2 text-sm text-amber-300 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
          <Info size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{t.notSimulated}</span>
        </p>
      )}

      {examples.length > 0 && (
        <div>
          <p className="text-xs text-[var(--github-text-secondary)] mb-1">{t.examples}</p>
          <ul className="space-y-2">
            {examples.map((ex, i) => (
              <li key={`${i}-${ex.command}`}className="bg-[var(--github-bg)] rounded-lg px-3 py-2">
                {/* Wrap rather than scroll: on a phone the end of a long command
                    (often the option the explanation is about) must stay visible. */}
                <pre className="whitespace-pre-wrap break-words text-sm font-mono">
                  <span className={selectedEnv === 'windows' ? 'text-cyan-400' : 'text-emerald-400'} aria-hidden="true">
                    {prompt}{' '}
                  </span>
                  <code className="text-[var(--github-text-primary)]">{ex.command}</code>
                </pre>
                <p className="text-[var(--github-text-secondary)] text-sm mt-1">{ex.explanation}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Full per-OS variants — the multi-OS picture in one place */}
      {cmd.variants.length > 0 && (
        <div>
          <p className="text-xs text-[var(--github-text-secondary)] mb-1">{t.variants}</p>
          <div className="space-y-1">
            {cmd.variants.map((v, i) => (
              <div key={`${v.environment}-${i}`} className="flex items-center gap-2 flex-wrap text-sm">
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded border shrink-0 ${v.environment !== 'wsl' ? OS_META[v.environment as SelectedEnv].lit : OS_DIM}`}
                >
                  {v.environment !== 'wsl' ? OS_META[v.environment as SelectedEnv].short : 'WSL'}
                </span>
                <code className="text-[#a5d6ff] font-mono">{v.command}</code>
                {v.shell && (
                  <span className="text-[11px] text-[var(--github-text-secondary)]">({v.shell})</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {cmd.commonErrors.length > 0 && (
        <div>
          <p className="text-xs text-[var(--github-text-secondary)] mb-1">{t.commonErrors}</p>
          <ul className="list-disc list-inside space-y-0.5">
            {cmd.commonErrors.map((err, i) => (
              <li key={i} className="text-[var(--github-text-secondary)] text-sm">
                {err}
              </li>
            ))}
          </ul>
        </div>
      )}

      {cmd.officialDocs && cmd.officialDocs.length > 0 && (
        <div>
          <p className="text-xs text-[var(--github-text-secondary)] mb-1 flex items-center gap-1">
            <BookOpen size={12} aria-hidden="true" />
            {t.officialSources}
          </p>
          <ul className="space-y-0.5">
            {cmd.officialDocs.map((doc, i) => (
              <li key={i}>
                <a
                  href={doc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t.opensInNewTab(doc.label)}
                  className="inline-flex items-center gap-1 text-sm text-emerald-400 hover:text-emerald-300 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--github-bg)] focus-visible:ring-emerald-500/50 rounded"
                >
                  {doc.label}
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
