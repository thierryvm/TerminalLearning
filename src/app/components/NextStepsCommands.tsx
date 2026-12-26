/** Pieces shared by the sections of the "What next?" page. */
import { Card } from './ui/card';

export function CommandList({ label, prompt, items }: { label: string; prompt: string; items: { cmd: string; why: string }[] }) {
  return (
    <Card variant="tl-surface" className="p-4 min-w-0">
      <h3 className="text-sm font-semibold text-[var(--github-text-primary)] mb-3">{label}</h3>
      <ol className="space-y-2.5">
        {items.map(({ cmd, why }) => (
          <li key={cmd} className="min-w-0">
            <pre className="whitespace-pre-wrap break-words rounded-md bg-[var(--github-bg)] border border-[var(--github-border-primary)] px-3 py-2 font-mono text-sm text-emerald-300">
              <span aria-hidden="true" className="text-[var(--github-text-secondary)] select-none">{prompt} </span>
              <code>{cmd}</code>
            </pre>
            <p className="mt-1 text-xs text-[var(--github-text-secondary)]">{why}</p>
          </li>
        ))}
      </ol>
    </Card>
  );
}
