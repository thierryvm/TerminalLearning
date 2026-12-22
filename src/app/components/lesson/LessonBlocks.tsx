import { Lightbulb, AlertTriangle, Info } from 'lucide-react';
import type { ContentBlock, EnvId } from '@/app/data/curriculum';
import { showAccount } from '@/app/data/commands/account';
import { renderInlineMarkdown } from '@/lib/renderInlineMarkdown';

/**
 * One block of a lesson's theory. Shared by the lesson page and its
 * prerendered reading view. `account`: the learner's name in the terminal, shown instead of `user`.
 */
export function BlockRenderer({ block, env = 'linux', account }: { block: ContentBlock; env?: EnvId; account?: string }) {
  // Resolve env-specific content/label, falling back to defaults
  const content = showAccount(block.contentByEnv?.[env] ?? block.content, account);
  const label = block.labelByEnv?.[env] ?? block.label;

  // Inline markdown (code + bold) shared with tests — see renderInlineMarkdown.
  const renderText = (text: string) => renderInlineMarkdown(text);

  switch (block.type) {
    case 'text':
      return (
        <p className="text-[var(--github-text-primary)] leading-7 text-[0.9375rem] whitespace-pre-line">{renderText(content)}</p>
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
        <div className="tl-callout tl-callout-tip flex gap-3 rounded-lg py-3 pl-4 pr-3">
          <Lightbulb size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed whitespace-pre-line">{renderText(content)}</p>
        </div>
      );

    case 'warning':
      return (
        <div className="tl-callout tl-callout-warning flex gap-3 rounded-lg py-3 pl-4 pr-3">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed whitespace-pre-line">{renderText(content)}</p>
        </div>
      );

    case 'info':
      return (
        <div className="tl-callout tl-callout-info flex gap-3 rounded-lg py-3 pl-4 pr-3">
          <Info size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[var(--github-text-primary)] text-sm leading-relaxed whitespace-pre-line">{renderText(content)}</p>
        </div>
      );

    default:
      return null;
  }
}
