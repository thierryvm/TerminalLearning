/**
 * The class page must receive every row, whatever the row cap of PostgREST
 * (audit of 21 December 2026: past 1,000 rows, the last enrolled students
 * disappeared from the page and the CSV without any error).
 */
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const CLASS_ID = 'cccccccc-0000-4000-8000-000000000001';
const server = vi.hoisted(() => ({ total: 0, cap: 1000, error: null as { code: string } | null, calls: 0 }));

vi.mock('@/app/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'teacher' }, initialized: true }) }));
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({
            data: { id: 'c', name: 'Classe', invitation_code: 'X', created_at: '', archived_at: null },
            error: null,
          }),
        }),
      }),
    }),
    rpc: () => ({
      range: async (from: number, to: number) => {
        server.calls++;
        if (server.error) return { data: null, error: server.error, count: null };
        const size = Math.max(0, Math.min(to - from + 1, server.cap, server.total - from));
        const data = Array.from({ length: size }, (_, i) => ({ student_id: `s${from + i}`, lesson_id: null }));
        return { data, error: null, count: server.total };
      },
    }),
  },
}));

import { useClassProgress } from '@/lib/hooks/useClassProgress';

describe('useClassProgress', () => {
  beforeEach(() => Object.assign(server, { total: 0, cap: 1000, error: null, calls: 0 }));

  it.each([
    { total: 0, cap: 1000, calls: 1 },
    { total: 1000, cap: 1000, calls: 1 },
    { total: 2310, cap: 1000, calls: 3 },
    { total: 1200, cap: 500, calls: 3 },
  ])('reads all $total rows with a cap of $cap', async ({ total, cap, calls }) => {
    Object.assign(server, { total, cap });
    const { result } = renderHook(() => useClassProgress(CLASS_ID));
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(new Set(result.current.rows.map((r) => r.student_id)).size).toBe(total);
    expect(server.calls).toBe(calls);
  });

  it('says « error » rather than show a truncated class', async () => {
    server.total = 1_000_000;
    const { result } = renderHook(() => useClassProgress(CLASS_ID));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current.rows).toEqual([]);
  });

  it('keeps the neutral « not found » for a class that is not yours', async () => {
    server.error = { code: '42501' };
    const { result } = renderHook(() => useClassProgress(CLASS_ID));
    await waitFor(() => expect(result.current.status).toBe('not-found'));
  });
});
