import { Suspense, type ComponentProps } from 'react';
import { lazyWithRetry } from '../lib/lazyWithRetry';

const Panel = lazyWithRetry(() =>
  import('./ai/AiTutorPanel').then(({ AiTutorPanel }) => ({ default: AiTutorPanel }))
);

/** Same build flag as the panel's own (ai/AiTutorPanel.tsx), read without loading the panel. */
export const aiTutorEnabled = (): boolean => import.meta.env.VITE_AI_TUTOR_ENABLED === 'true';

/**
 * The AI tutor, loaded once the page is on screen: its Markdown reader, its
 * prompts and its providers weigh more than the page that holds its button.
 */
export function AiTutor(props: ComponentProps<typeof Panel>) {
  if (!aiTutorEnabled()) return null;
  return (
    <Suspense fallback={null}>
      <Panel {...props} />
    </Suspense>
  );
}
