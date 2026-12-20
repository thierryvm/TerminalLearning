/**
 * Audit 20/12/2026 (QR-01, QR-03).
 * - A lesson completed while the sync's upsert is in flight must survive the
 *   end of that sync (it used to be overwritten by the pre-request snapshot).
 * - A stored value of the wrong shape must not crash the provider.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';

let releaseSyncUpsert: () => void = () => {};

vi.mock('../lib/supabase', () => {
  const selectBuilder = {
    eq: () => selectBuilder,
    abortSignal: () => Promise.resolve({ data: [], error: null }),
  };
  return {
    supabase: {
      from: () => ({
        select: () => selectBuilder,
        upsert: () => {
          const done = Promise.resolve({ error: null });
          return {
            // The sync's batch upsert: held until the test releases it.
            abortSignal: () =>
              new Promise<{ error: null }>((resolve) => {
                releaseSyncUpsert = () => resolve({ error: null });
              }),
            // completeLesson's own fire-and-forget upsert.
            then: done.then.bind(done),
          };
        },
      }),
      auth: {
        getSession: () => Promise.resolve({ data: { session: { user: { id: 'user-1' } } } }),
        onAuthStateChange: (cb: (event: string, session: { user: { id: string } }) => void) => {
          cb('INITIAL_SESSION', { user: { id: 'user-1' } });
          return { data: { subscription: { unsubscribe: () => {} } } };
        },
      },
    },
  };
});

import { ProgressProvider, toProgressState, useProgress } from '../app/context/ProgressContext';

const STORAGE_KEY = 'terminal-master-progress';
const OWNER_KEY = 'terminal-master-progress-owner';

function Probe() {
  const { syncStatus, isLessonCompleted, completeLesson } = useProgress();
  return (
    <div>
      <p data-testid="sync">{syncStatus}</p>
      <p data-testid="cd">{String(isLessonCompleted('navigation', 'cd'))}</p>
      <button type="button" onClick={() => completeLesson('navigation', 'cd')}>done</button>
    </div>
  );
}

beforeEach(() => {
  localStorage.clear();
});

describe('progress sync: lesson completed during the upsert', () => {
  it('keeps the lesson completed while the batch upsert was in flight', async () => {
    // One local lesson the server lacks, so the sync has a delta to upsert.
    localStorage.setItem(OWNER_KEY, 'user-1');
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ completedLessons: { 'navigation/pwd': true } }),
    );

    render(<ProgressProvider><Probe /></ProgressProvider>);
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(screen.getByTestId('sync').textContent).toBe('syncing');

    // Learner finishes a lesson while the sync waits on its upsert.
    act(() => { screen.getByRole('button', { name: 'done' }).click(); });
    expect(screen.getByTestId('cd').textContent).toBe('true');

    await act(async () => {
      releaseSyncUpsert();
      await new Promise((r) => setTimeout(r, 20));
    });

    expect(screen.getByTestId('cd').textContent).toBe('true');
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(stored.completedLessons).toMatchObject({
      'navigation/pwd': true,
      'navigation/cd': true,
    });
  });
});

describe('toProgressState: stored value of the wrong shape', () => {
  it.each([
    ['null', null],
    ['an array', []],
    ['a string', 'x'],
    ['completedLessons as a string', { completedLessons: 'x' }],
    ['completedLessons as an array', { completedLessons: ['a/b'] }],
  ])('turns %s into an empty progress', (_label, value) => {
    expect(toProgressState(value)).toEqual({ completedLessons: {} });
  });

  it('keeps only the lessons marked true', () => {
    expect(
      toProgressState({ completedLessons: { 'a/b': true, 'a/c': 'yes', 'a/d': 1, 'a/e': false } }),
    ).toEqual({ completedLessons: { 'a/b': true } });
  });

  it('a provider mounted on `null` in storage renders instead of crashing', () => {
    localStorage.setItem(OWNER_KEY, '__guest__');
    localStorage.setItem(STORAGE_KEY, 'null');
    render(<ProgressProvider><Probe /></ProgressProvider>);
    expect(screen.getByTestId('cd').textContent).toBe('false');
  });
});
