/**
 * MessageList — renders the tutor transcript via react-markdown.
 *
 * Defense-in-depth note: react-markdown is invoked WITHOUT `rehype-raw`, so
 * raw HTML embedded in the model output is rendered as text rather than
 * executed. Combined with `sanitizeModelChunk` upstream (script/iframe/
 * handlers stripped), this is the second line of defence on the assembled
 * DOM.
 *
 * The component scrolls to the bottom whenever a streaming message grows so
 * the user always sees the latest token without having to chase it.
 */
import { useEffect, useRef } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import type { ChatMessage } from '@/lib/ai/providers/types';
import { AI_TUTOR_COPY } from '@/app/i18n/aiTutor';
import { useLocale } from '@/app/i18n/locale';

interface Props {
  messages: readonly ChatMessage[];
  isStreaming: boolean;
}

const mdComponents: Components = {
  // Strip-down: no images, no raw HTML, no anchors with target=_blank.
  // sanitizeModelChunk removes [text](url), not a bare address nor a link by
  // reference: this line is what keeps every one of them from being clickable.
  a: ({ children }) => <span className="underline">{children}</span>,
  // No image is ever rendered: an `![](https://…)` typed or pasted in a
  // message would make the browser call a third-party server (tracking pixel,
  // data exfiltration through the URL).
  img: () => null,
  pre: ({ children }) => (
    <pre className="my-2 overflow-x-auto rounded-md border border-[var(--github-border-primary)] bg-[var(--github-bg-primary)] p-2 text-xs [&>code]:bg-transparent [&>code]:p-0">
      {children}
    </pre>
  ),
  // The CSS reset removes list markers and paragraph gaps: an answer in steps
  // came out as one block of text.
  p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children, start }) => (
    <ol start={start} className="my-2 list-decimal space-y-1 pl-5">
      {children}
    </ol>
  ),
  code: ({ children, className }) => {
    const isBlock = typeof className === 'string' && className.startsWith('language-');
    if (isBlock) return <code className={className}>{children}</code>;
    return (
      <code className="rounded bg-[var(--github-bg-tertiary)] px-1 py-0.5 text-xs">
        {children}
      </code>
    );
  },
};

function userBubbleText(content: string): string {
  // The hook wraps user input in <lesson_context> + <user_question> tags so
  // the LLM sees a structured prompt. The UI shows only the question portion
  // so the bubble looks like "the thing the learner typed".
  // If the regex fails (unexpected format), we return an empty string rather
  // than the raw content — otherwise the user would see XML scaffolding
  // leak into their own bubble. (security-auditor L2, 2026-05-04.)
  const m = content.match(/<user_question>\s*([\s\S]*?)\s*<\/user_question>/);
  return m ? (m[1] ?? '') : '';
}

export function MessageList({ messages, isStreaming }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const t = AI_TUTOR_COPY[useLocale()].list;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Honour prefers-reduced-motion (vestibular accessibility). Also fall
    // back to direct prop assignment in jsdom, which does not implement
    // scrollTo on HTMLElement.
    const reduce =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof el.scrollTo === 'function') {
      el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isStreaming]);

  return (
    <div
      ref={ref}
      className="flex-1 overflow-y-auto p-3"
      role="log"
      aria-label={t.logAria}
      aria-live="polite"
    >
      {messages.map((m, i) => {
        const isUser = m.role === 'user';
        const text = isUser ? userBubbleText(m.content) : m.content;
        return (
          <div
            key={`${m.role}-${i}`}
            className={`mb-4 flex ${isUser ? 'justify-end' : 'justify-start'}`}
          >
            <div
              // THI-152 brick 6/9: `break-words` (overflow-wrap: anywhere)
              // forces long URLs / no-space strings to wrap inside the
              // bubble instead of widening the drawer past viewport
              // width — root cause of the empirical horizontal overflow
              // when the AI tutor drawer was open on Safari iPhone 14.
              className={`min-w-0 break-words text-sm leading-relaxed text-[var(--github-text-primary)] ${
                isUser
                  ? 'max-w-[85%] rounded-2xl rounded-br-md border border-emerald-500/25 bg-emerald-500/15 px-3 py-2'
                  : 'tl-tutor-answer w-full'
              }`}
              data-testid={isUser ? 'msg-user' : 'msg-assistant'}
            >
              {text.length === 0 && isStreaming ? (
                <span className="inline-flex items-center gap-1 text-[var(--github-text-secondary)]">
                  <span className="sr-only">{t.thinking}</span>
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
                </span>
              ) : (
                <ReactMarkdown remarkPlugins={[remarkGfm]} components={mdComponents}>
                  {text}
                </ReactMarkdown>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
