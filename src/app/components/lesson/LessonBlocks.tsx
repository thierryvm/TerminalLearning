import type { CSSProperties } from 'react';
import { Lightbulb, AlertTriangle, Info } from 'lucide-react';
import type { ContentBlock, EnvId } from '@/app/data/curriculum';
import { renderInlineMarkdown } from '@/lib/renderInlineMarkdown';

type Accent = CSSProperties & { '--tl-accent': string };
const TIP: Accent = { '--tl-accent': '#10b981' };
const WARNING: Accent = { '--tl-accent': '#f59e0b' };
const INFO: Accent = { '--tl-accent': '#38bdf8' };

/** One block of a lesson's theory. Shared by the lesson page and its prerendered reading view. */
export function BlockRenderer({ block, env = 'linux' }: { block: ContentBlock; env?: EnvId }) {
  // Resolve env-specific content/label, falling back to defaults
  const content = block.contentByEnv?.[env] ?? block.content;
  const label = block.labelByEnv?.[env] ?? block.label;

  // Inline markdown (code + bold) shared with tests — see renderInlineMarkdown.
  const renderText = (text: string) => renderInlineMarkdown(text);

  switch (block.type) {
    case 'text':
      return (
        <p className="text-[var(--github-text-primary)] leading-relaxed text-sm">{renderText(content)}</p>
      );

    case 'code':
      return (
        <div className="tl-example rounded-xl overflow-hidden">
          {label && (
            <div className="tl-example-head flex items-center gap-2 px-3 py-2">
              {/* A window's three lights, as on the landing's terminal. */}
              <span aria-hidden="true" className="flex gap-1.5 mr-1">
                <span className="size-2 rounded-full bg-[#ff5f57]/80" />
                <span className="size-2 rounded-full bg-[#febc2e]/80" />
                <span className="size-2 rounded-full bg-[#28c840]/80" />
              </span>
              <span className="text-[var(--github-text-secondary)] text-xs font-mono">{label}</span>
            </div>
          )}
          <pre className="bg-[var(--github-bg)] p-4 overflow-x-auto text-sm font-mono leading-relaxed max-w-full">
            {content.split('\n').map((line, i) => {
              if (line.startsWith('$') || line.startsWith('PS>')) {
                const promptEnd = line.startsWith('PS>') ? 3 : 1;
                return (
                  <div key={i}>
                    <span className="text-emerald-400">{line.slice(0, promptEnd)}</span>
                    <span className="text-[var(--github-text-primary)]">{line.slice(promptEnd)}</span>
                  </div>
                );
              }
              if (line.startsWith('#')) {
                return <div key={i} className="text-[var(--github-text-secondary)]">{line}</div>;
              }
              return <div key={i} className="text-[#a5d6ff]">{line}</div>;
            })}
          </pre>
        </div>
      );

    case 'tip':
      return (
        <div className="tl-callout flex gap-3 rounded-lg py-3 pl-4 pr-3" style={TIP}>
          <Lightbulb size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed">{renderText(content)}</p>
        </div>
      );

    case 'warning':
      return (
        <div className="tl-callout flex gap-3 rounded-lg py-3 pl-4 pr-3" style={WARNING}>
          <AlertTriangle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed">{renderText(content)}</p>
        </div>
      );

    case 'info':
      return (
        <div className="tl-callout flex gap-3 rounded-lg py-3 pl-4 pr-3" style={INFO}>
          <Info size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed">{renderText(content)}</p>
        </div>
      );

    default:
      return null;
  }
}
