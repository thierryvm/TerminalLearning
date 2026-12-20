/**
 * « Sync… » must not stay on screen for good. The 5 s abort only cuts an HTTP
 * request that was sent; a query stuck before sending it (auth session lock)
 * never settles. Seen under a learner's name on 20/12/2026.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';

const neverSettles = new Promise<never>(() => {});

vi.mock('../lib/supabase', () => {
  const builder = {
    select: () => builder,
    eq: () => builder,
    // Ignores the signal on purpose: the request was never sent.
    abortSignal: () => neverSettles,
  };
  return {
    supabase: {
      from: () => builder,
      auth: {
        onAuthStateChange: (cb: (event: string, session: { user: { id: string } }) => void) => {
          cb('INITIAL_SESSION', { user: { id: 'user-1' } });
          return { data: { subscription: { unsubscribe: () => {} } } };
        },
      },
    },
  };
});

import { ProgressProvider, useProgress } from '../app/context/ProgressContext';

function Status() {
  return <p data-testid="sync">{useProgress().syncStatus}</p>;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('progress sync watchdog', () => {
  it('turns a sync that never answers into an error instead of « Sync… » forever', async () => {
    vi.useFakeTimers();
    render(<ProgressProvider><Status /></ProgressProvider>);
    // Let the dynamic import resolve and the deferred sync start.
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(screen.getByTestId('sync').textContent).toBe('syncing');
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
    expect(screen.getByTestId('sync').textContent).toBe('error');
  });
});
