import { Lightbulb, AlertTriangle, Info, Code2 } from 'lucide-react';
import type { ContentBlock, EnvId } from '../../data/curriculum';
import { renderInlineMarkdown } from '../../../lib/renderInlineMarkdown';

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
        <div className="rounded-lg overflow-hidden border border-[var(--github-border-primary)]">
          {label && (
            <div className="flex items-center gap-2 px-3 py-2 bg-[var(--github-border-secondary)] border-b border-[var(--github-border-primary)]">
              <Code2 size={12} className="text-[var(--github-text-secondary)]" />
              <span className="text-[var(--github-text-secondary)] text-xs">{label}</span>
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
        <div className="flex gap-3 bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-3">
          <Lightbulb size={16} className="text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed">{renderText(content)}</p>
        </div>
      );

    case 'warning':
      return (
        <div className="flex gap-3 bg-amber-500/5 border border-amber-500/20 rounded-lg p-3">
          <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed">{renderText(content)}</p>
        </div>
      );

    case 'info':
      return (
        <div className="flex gap-3 bg-blue-500/5 border border-blue-500/20 rounded-lg p-3">
          <Info size={16} className="text-blue-400 shrink-0 mt-0.5" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed">{renderText(content)}</p>
        </div>
      );

    default:
      return null;
  }
}
