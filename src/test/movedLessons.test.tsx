/**
 * Lessons that changed module (movedLessons.ts): a lesson passed before the move
 * stays passed, on this device and in the account, and the old address opens it.
 */
import { readFileSync } from 'node:fs';
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const sent = vi.hoisted(() => ({ rows: [] as { lesson_id: string; completed_at?: string }[] }));

vi.mock('../lib/supabase', () => {
  const row = (lesson_id: string, archived_at: string | null = null) =>
    ({ user_id: 'user-1', lesson_id, completed: true, completed_at: '2026-12-22T10:00:00Z', score: null, archived_at });
  const selectBuilder = {
    eq: () => selectBuilder,
    abortSignal: () => Promise.resolve({ data: [row('variables/themes'), row('navigation/pwd')], error: null }),
  };
  return {
    supabase: {
      from: () => ({
        select: () => selectBuilder,
        upsert: (rows: { lesson_id: string; completed_at?: string }[]) => {
          sent.rows.push(...rows);
          return { abortSignal: () => Promise.resolve({ error: null }) };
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

import { ProgressProvider, useProgress } from '@/app/context/ProgressContext';
import { curriculum } from '@/app/data/curriculum';
import { currentLessonKey, currentRows, leftFrom, MOVED_LESSONS, oldKeysOf } from '@/app/data/movedLessons';
import { summarizeClassProgress } from '@/lib/teacher/classProgress';

const exists = (key: string): boolean => curriculum.some((m) => m.lessons.some((l) => `${m.id}/${l.id}` === key));
const row = (lesson_id: string, completed = true, archived_at: string | null = null) => ({ lesson_id, completed, archived_at });

describe('the list', () => {
  it('leads from a key that is gone to a lesson that exists', () => {
    for (const [old, now] of Object.entries(MOVED_LESSONS)) {
      expect(exists(old), old).toBe(false);
      expect(exists(now), now).toBe(true);
    }
    expect(currentLessonKey('navigation/pwd')).toBe('navigation/pwd');
    expect(currentLessonKey('constructor')).toBe('constructor');
    expect(oldKeysOf('personnaliser')).toHaveLength(3);
    expect(leftFrom('variables')).toHaveLength(3);
    expect(oldKeysOf('verifier')).toHaveLength(3);
    expect(leftFrom('ia-dev')).toEqual(oldKeysOf('verifier'));
    expect(leftFrom('navigation')).toEqual([]);
  });
  it('has its redirects on the site, in both languages', () => {
    const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8')) as { redirects: { source: string; destination: string }[] };
    for (const [old, now] of Object.entries(MOVED_LESSONS)) {
      for (const lang of ['', '/en']) {
        expect(redirects).toContainEqual({ source: `${lang}/app/learn/${old}`, destination: `${lang}/app/learn/${now}`, permanent: true });
      }
    }
  });
});

describe('the rows of an account', () => {
  it('come back under today\'s keys, and are written again only when passed', () => {
    const { rows, toMove } = currentRows([row('variables/themes'), row('variables/invite', false), row('variables/cron')]);
    expect(rows.map((r) => r.lesson_id)).toEqual(['personnaliser/themes', 'personnaliser/invite', 'variables/cron']);
    expect([...toMove.keys()]).toEqual(['personnaliser/themes']);
  });
  it('a lesson started again after the move is not brought back by its old row', () => {
    const { rows, toMove } = currentRows([row('variables/themes'), row('personnaliser/themes', true, '2026-12-23')]);
    expect(rows).toHaveLength(1);
    expect(rows[0].archived_at).toBe('2026-12-23');
    expect(toMove.size).toBe(0);
    expect(currentRows([row('variables/themes', true, '2026-12-20')]).toMove.size).toBe(0);
  });
  it('count once for the teacher', () => {
    const base = { student_id: 's', display_name: 'A', enrolled_at: '2026-12-01', completed: true, completed_at: '2026-12-22' };
    const rows = [{ ...base, lesson_id: 'variables/themes' }, { ...base, lesson_id: 'personnaliser/themes' }];
    const { students } = summarizeClassProgress(rows as unknown as Parameters<typeof summarizeClassProgress>[0], curriculum, new Date('2026-12-23'));
    expect(students[0].completedLessons).toBe(1);
  });
});

function Probe() {
  const { isLessonCompleted, syncStatus } = useProgress();
  return <p>{syncStatus}:{['raccourcis', 'invite', 'themes'].filter((id) => isLessonCompleted('personnaliser', id)).join(',')}</p>;
}

describe('a learner who passed them before the move', () => {
  beforeEach(() => { localStorage.clear(); sent.rows.length = 0; });
  it('keeps them, from this device and from the account', async () => {
    localStorage.setItem('terminal-master-progress-owner', 'user-1');
    localStorage.setItem('terminal-master-progress', JSON.stringify({ completedLessons: { 'variables/raccourcis': true } }));
    render(<ProgressProvider><Probe /></ProgressProvider>);
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(screen.getByText(/:raccourcis,themes$/)).toBeTruthy();
    expect(sent.rows.map((r) => r.lesson_id).sort()).toEqual(['personnaliser/raccourcis', 'personnaliser/themes']);
    // The day it was passed, not the day it moved.
    expect(sent.rows.find((r) => r.lesson_id === 'personnaliser/themes')?.completed_at).toBe('2026-12-22T10:00:00Z');
  });
});
