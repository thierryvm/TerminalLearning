/**
 * useMyLtiLinks (migration 052): asks nothing while LTI is off, deletes only
 * the caller's own row, and counts a delete that RLS filtered to 0 rows as a
 * failure.
 */
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => ({
  rpc: vi.fn(),
  eqs: [] as Array<[string, string]>,
  deleted: [] as unknown[],
}));
vi.mock('@/lib/supabase', () => {
  const chain = {
    delete: () => chain,
    eq: (col: string, val: string) => {
      db.eqs.push([col, val]);
      return chain;
    },
    select: async () => ({ data: db.deleted, error: null }),
  };
  return { supabase: { rpc: db.rpc, from: () => chain } };
});
vi.mock('@/app/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' }, initialized: true }) }));

const { useMyLtiLinks } = await import('@/lib/hooks/useMyLtiLinks');

const ROW = { platform_id: 'p1', platform_label: 'Moodle A', linked_at: '2026-12-23T10:00:00Z', last_launch_at: '2026-12-23T10:00:00Z' };

afterEach(() => {
  db.rpc.mockReset();
  db.eqs = [];
  db.deleted = [];
});

describe('useMyLtiLinks', () => {
  it('makes no call while LTI is off', async () => {
    const { result } = renderHook(() => useMyLtiLinks(false));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(db.rpc).not.toHaveBeenCalled();
    expect(result.current.links).toEqual([]);
  });

  it('lists the links, deletes the own row and reloads', async () => {
    db.rpc.mockResolvedValue({ data: [ROW], error: null });
    const { result } = renderHook(() => useMyLtiLinks(true));
    await waitFor(() => expect(result.current.links).toHaveLength(1));
    expect(result.current.links[0]).toEqual({ platformId: 'p1', platformLabel: 'Moodle A', linkedAt: ROW.linked_at });
    db.deleted = [{ platform_id: 'p1' }];
    let ok = false;
    await act(async () => {
      ok = await result.current.remove('p1');
    });
    expect(ok).toBe(true);
    expect(db.eqs).toEqual([['platform_id', 'p1'], ['user_id', 'u1']]);
    await waitFor(() => expect(db.rpc).toHaveBeenCalledTimes(2));
  });

  it('reports a delete that removed no row as a failure', async () => {
    db.rpc.mockResolvedValue({ data: [ROW], error: null });
    const { result } = renderHook(() => useMyLtiLinks(true));
    await waitFor(() => expect(result.current.links).toHaveLength(1));
    let ok = true;
    await act(async () => {
      ok = await result.current.remove('p1');
    });
    expect(ok).toBe(false);
    expect(db.rpc).toHaveBeenCalledTimes(1);
  });
});
