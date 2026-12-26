import { Suspense, type ComponentProps } from 'react';
import type { AiTutorPanel } from './ai/AiTutorPanel';
import { lazyOptional } from '../lib/lazyWithRetry';

const Panel = lazyOptional<ComponentProps<typeof AiTutorPanel>>(() =>
  import('./ai/AiTutorPanel').then(({ AiTutorPanel }) => ({ default: AiTutorPanel }))
);

/** Same build flag as the panel's own (ai/AiTutorPanel.tsx), read without loading the panel. */
export const aiTutorEnabled = (): boolean => import.meta.env.VITE_AI_TUTOR_ENABLED === 'true';

/**
 * The AI tutor, loaded once the page is on screen: its Markdown reader, its
 * prompts and its providers weigh more than the page that holds its button. Without a network, the page
 * goes on without it.
 */
export function AiTutor(props: ComponentProps<typeof AiTutorPanel>) {
  if (!aiTutorEnabled()) return null;
  return (
    <Suspense fallback={null}>
      <Panel {...props} />
    </Suspense>
  );
}
