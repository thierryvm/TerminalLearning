/**
 * Tests for useSupportTickets + screenshot re-mint helpers (THI-320, Étape 4).
 *
 * RLS does the authorization server-side; here we verify the client contract:
 *   - fetch on mount (super_admin select-all is auto-scoped by RLS)
 *   - updateStatus sets/clears resolved_at + resolved_by per target status
 *   - the status-change audit trigger is server-side → the client never writes it
 *   - parseScreenshotPath / getFreshScreenshotUrl re-mint logic + malformed-URL guard
 */
import { renderHook, act, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  fromMock: vi.fn(),
  selectMock: vi.fn(),
  orderMock: vi.fn(),
  updateMock: vi.fn(),
  eqMock: vi.fn(),
  deleteMock: vi.fn(),
  deleteEqMock: vi.fn(),
  createSignedUrlMock: vi.fn(),
  auth: { user: { id: 'admin-1' } as { id: string } | null, initialized: true },
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: h.fromMock,
    storage: { from: () => ({ createSignedUrl: h.createSignedUrlMock }) },
  },
}));

vi.mock('@/app/context/AuthContext', () => ({
  useAuth: () => ({ user: h.auth.user, initialized: h.auth.initialized }),
}));

const {
  useSupportTickets,
  parseScreenshotPath,
  getFreshScreenshotUrl,
} = await import('@/lib/hooks/useSupportTickets');

const SIGN_BASE =
  'https://jdnukbpkjyyyjpuwgxhv.supabase.co/storage/v1/object/sign/support_screenshots';

function ticket(overrides: Record<string, unknown> = {}) {
  return {
    id: 't1',
    user_id: 'u1',
    type: 'bug',
    description: 'It broke',
    screenshot_url: null,
    status: 'open',
    created_at: '2026-06-01T10:00:00Z',
    resolved_at: null,
    resolved_by: null,
    admin_reply: null,
    replied_at: null,
    owner_update_at: null,
    owner_seen_at: null,
    has_owner_update: false,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  h.auth.user = { id: 'admin-1' };
  h.auth.initialized = true;
  h.fromMock.mockReturnValue({ select: h.selectMock, update: h.updateMock, delete: h.deleteMock });
  h.selectMock.mockReturnValue({ order: h.orderMock });
  h.updateMock.mockReturnValue({ eq: h.eqMock });
  h.deleteMock.mockReturnValue({ eq: h.deleteEqMock });
  h.orderMock.mockResolvedValue({ data: [], error: null });
  h.eqMock.mockResolvedValue({ error: null });
  h.deleteEqMock.mockResolvedValue({ error: null });
  h.createSignedUrlMock.mockResolvedValue({ data: { signedUrl: `${SIGN_BASE}/u1/new.png?token=fresh` }, error: null });
});

describe('parseScreenshotPath', () => {
  it('extracts the object path from a stored signed URL', () => {
    expect(parseScreenshotPath(`${SIGN_BASE}/u1/abc.png?token=expired`)).toBe('u1/abc.png');
  });

  it('decodes percent-encoded path segments', () => {
    expect(parseScreenshotPath(`${SIGN_BASE}/u1/a%20b.png?token=x`)).toBe('u1/a b.png');
  });

  it('returns null for a URL without the sign marker (malformed/tampered)', () => {
    expect(parseScreenshotPath('https://evil.example.com/u1/abc.png')).toBeNull();
    expect(parseScreenshotPath('not a url')).toBeNull();
  });

  it('rejects path traversal even with the marker present (raw and encoded ..)', () => {
    expect(parseScreenshotPath(`${SIGN_BASE}/../private/secret.png?token=x`)).toBeNull();
    expect(parseScreenshotPath(`${SIGN_BASE}/u1/%2e%2e/secret.png?token=x`)).toBeNull();
  });
});

describe('getFreshScreenshotUrl', () => {
  it('re-mints a fresh signed URL from a stored (expired) one', async () => {
    const fresh = await getFreshScreenshotUrl(`${SIGN_BASE}/u1/abc.png?token=expired`);
    expect(fresh).toBe(`${SIGN_BASE}/u1/new.png?token=fresh`);
    expect(h.createSignedUrlMock).toHaveBeenCalledWith('u1/abc.png', 3600);
  });

  it('returns null without calling storage when the URL is unparseable', async () => {
    const fresh = await getFreshScreenshotUrl('https://evil.example.com/x.png');
    expect(fresh).toBeNull();
    expect(h.createSignedUrlMock).not.toHaveBeenCalled();
  });

  it('returns null when the sign call errors', async () => {
    h.createSignedUrlMock.mockResolvedValue({ data: null, error: { message: 'denied' } });
    expect(await getFreshScreenshotUrl(`${SIGN_BASE}/u1/abc.png?token=x`)).toBeNull();
  });
});

describe('useSupportTickets — fetch', () => {
  it('loads tickets on mount (RLS-scoped, newest first by query order)', async () => {
    h.orderMock.mockResolvedValue({ data: [ticket({ id: 't2' }), ticket({ id: 't1' })], error: null });
    const { result } = renderHook(() => useSupportTickets());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.tickets).toHaveLength(2);
    expect(h.fromMock).toHaveBeenCalledWith('support_tickets');
    expect(h.orderMock).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  it('stays empty (no fetch) when there is no authenticated user', async () => {
    h.auth.user = null;
    const { result } = renderHook(() => useSupportTickets());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.tickets).toEqual([]);
    expect(h.fromMock).not.toHaveBeenCalled();
  });

  it('surfaces a fetch error', async () => {
    h.orderMock.mockResolvedValue({ data: null, error: { message: 'boom' } });
    const { result } = renderHook(() => useSupportTickets());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeInstanceOf(Error);
    expect(result.current.tickets).toEqual([]);
  });
});

describe('useSupportTickets — updateStatus', () => {
  it('sets resolved_at + resolved_by when moving to resolved, optimistically', async () => {
    h.orderMock.mockResolvedValue({ data: [ticket()], error: null });
    const { result } = renderHook(() => useSupportTickets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.updateStatus('t1', 'resolved');
    });

    expect(h.updateMock).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'resolved', resolved_by: 'admin-1' }),
    );
    const patch = h.updateMock.mock.calls[0][0] as { resolved_at: string | null };
    expect(typeof patch.resolved_at).toBe('string');
    expect(h.eqMock).toHaveBeenCalledWith('id', 't1');
    expect(result.current.tickets[0].status).toBe('resolved');
    expect(result.current.tickets[0].resolved_by).toBe('admin-1');
  });

  it('clears resolved_at + resolved_by when moving to a non-resolved status', async () => {
    h.orderMock.mockResolvedValue({
      data: [ticket({ status: 'resolved', resolved_at: '2026-06-01T11:00:00Z', resolved_by: 'admin-1' })],
      error: null,
    });
    const { result } = renderHook(() => useSupportTickets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.updateStatus('t1', 'in_progress');
    });

    expect(h.updateMock).toHaveBeenCalledWith({
      status: 'in_progress',
      resolved_at: null,
      resolved_by: null,
    });
    expect(result.current.tickets[0].resolved_at).toBeNull();
  });

  it('keeps the original resolved_at + resolved_by when CLOSING an already-resolved ticket', async () => {
    // Regression: 'closed' is a terminal state too. The DB constraint
    // support_tickets_resolved_consistency requires resolved_at/by non-null for
    // 'closed' — clearing them (old isResolved-only logic) violated it and broke
    // closing any ticket. We must preserve the existing resolution stamp.
    h.orderMock.mockResolvedValue({
      data: [ticket({ status: 'resolved', resolved_at: '2026-06-05T04:27:00Z', resolved_by: 'admin-9' })],
      error: null,
    });
    const { result } = renderHook(() => useSupportTickets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.updateStatus('t1', 'closed');
    });

    expect(h.updateMock).toHaveBeenCalledWith({
      status: 'closed',
      resolved_at: '2026-06-05T04:27:00Z',
      resolved_by: 'admin-9',
    });
    expect(result.current.tickets[0].status).toBe('closed');
    expect(result.current.tickets[0].resolved_at).toBe('2026-06-05T04:27:00Z');
  });

  it('stamps resolved_at + resolved_by when closing directly from a non-terminal state', async () => {
    h.orderMock.mockResolvedValue({ data: [ticket({ status: 'open' })], error: null });
    const { result } = renderHook(() => useSupportTickets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.updateStatus('t1', 'closed');
    });

    const patch = h.updateMock.mock.calls[0][0] as { status: string; resolved_at: string | null; resolved_by: string | null };
    expect(patch.status).toBe('closed');
    expect(typeof patch.resolved_at).toBe('string');
    expect(patch.resolved_by).toBe('admin-1');
  });

  it('maps an RLS denial (42501) to a friendly FR error', async () => {
    h.orderMock.mockResolvedValue({ data: [ticket()], error: null });
    h.eqMock.mockResolvedValue({ error: { code: '42501', message: 'permission denied' } });
    const { result } = renderHook(() => useSupportTickets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.updateStatus('t1', 'resolved');
    });

    expect(ok).toBe(false);
    expect(result.current.error?.message).toContain('autorisée');
    // Optimistic patch must NOT have applied on failure.
    expect(result.current.tickets[0].status).toBe('open');
  });
});

describe('useSupportTickets — deleteTicket', () => {
  it('removes the ticket from the list optimistically on success', async () => {
    h.orderMock.mockResolvedValue({ data: [ticket({ id: 't1' }), ticket({ id: 't2' })], error: null });
    const { result } = renderHook(() => useSupportTickets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    let ok = false;
    await act(async () => {
      ok = await result.current.deleteTicket('t1');
    });

    expect(ok).toBe(true);
    expect(h.deleteMock).toHaveBeenCalled();
    expect(h.deleteEqMock).toHaveBeenCalledWith('id', 't1');
    expect(result.current.tickets.map((t) => t.id)).toEqual(['t2']);
  });

  it('maps an RLS denial (42501) to a friendly error and keeps the ticket', async () => {
    h.orderMock.mockResolvedValue({ data: [ticket({ id: 't1' })], error: null });
    h.deleteEqMock.mockResolvedValue({ error: { code: '42501', message: 'denied' } });
    const { result } = renderHook(() => useSupportTickets());
    await waitFor(() => expect(result.current.loading).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.deleteTicket('t1');
    });

    expect(ok).toBe(false);
    expect(result.current.error?.message).toContain('autorisée');
    expect(result.current.tickets).toHaveLength(1);
  });
});

describe('useSupportTickets — sendReply', () => {
  const single = vi.fn();
  const maybeSingle = vi.fn();
  const statusGuard = vi.fn(() => ({ select: () => ({ maybeSingle }) }));
  async function mount(rows: unknown[]) {
    h.orderMock.mockResolvedValue({ data: rows, error: null });
    h.eqMock.mockReturnValue({ select: () => ({ single }), eq: statusGuard });
    const view = renderHook(() => useSupportTickets());
    await waitFor(() => expect(view.result.current.loading).toBe(false));
    return view.result;
  }

  it('sends the trimmed reply and takes on a report still waiting', async () => {
    const result = await mount([ticket()]);
    const replied = ticket({ admin_reply: 'Corrigé.', replied_at: '2026-12-23T10:00:00Z' });
    const saved = { ...replied, status: 'in_progress' };
    single.mockResolvedValue({ data: replied, error: null });
    maybeSingle.mockResolvedValue({ data: saved, error: null });
    await act(async () => expect(await result.current.sendReply('t1', '  Corrigé.\n')).toBe(true));
    expect(h.updateMock.mock.calls).toEqual([[{ admin_reply: 'Corrigé.' }], [{ status: 'in_progress' }]]);
    expect(statusGuard).toHaveBeenCalledWith('status', 'open');
    expect(result.current.tickets[0]).toEqual(saved);
  });

  it('sends the reply even when the report was resolved in another tab', async () => {
    const result = await mount([ticket()]);
    const saved = ticket({ status: 'resolved', admin_reply: 'Corrigé.', resolved_at: '2026-12-23T10:00:00Z', resolved_by: 'admin-9' });
    single.mockResolvedValue({ data: saved, error: null });
    await act(async () => expect(await result.current.sendReply('t1', 'Corrigé.')).toBe(true));
    expect(h.updateMock.mock.calls).toEqual([[{ admin_reply: 'Corrigé.' }]]);
    expect(result.current.tickets[0]).toEqual(saved);
  });

  it('does not reload, and so keeps an open form, when the tab comes back to the front', async () => {
    h.orderMock.mockResolvedValue({ data: [ticket()], error: null });
    const view = renderHook(() => useSupportTickets());
    await waitFor(() => expect(view.result.current.loading).toBe(false));
    h.auth.user = { id: 'admin-1' };
    view.rerender();
    expect(view.result.current.loading).toBe(false);
    expect(h.orderMock).toHaveBeenCalledTimes(1);
  });

  it('leaves the status alone otherwise, and an empty text removes the reply', async () => {
    const result = await mount([ticket({ status: 'closed', admin_reply: 'x' })]);
    single.mockResolvedValue({ data: ticket({ status: 'closed' }), error: null });
    await act(async () => { await result.current.sendReply('t1', 'y'); });
    expect(h.updateMock).toHaveBeenLastCalledWith({ admin_reply: 'y' });
    await act(async () => { await result.current.sendReply('t1', '  '); });
    expect(h.updateMock).toHaveBeenLastCalledWith({ admin_reply: null });
  });

  it('answers false on a refusal, and never sends a reply over the limit', async () => {
    const result = await mount([ticket()]);
    single.mockResolvedValue({ data: null, error: { code: '42501', message: 'denied' } });
    await act(async () => expect(await result.current.sendReply('t1', 'x')).toBe(false));
    expect(result.current.tickets[0].admin_reply).toBeNull();
    h.updateMock.mockClear();
    await act(async () => expect(await result.current.sendReply('t1', 'a'.repeat(4001))).toBe(false));
    expect(h.updateMock).not.toHaveBeenCalled();
  });
});

describe('useSupportTickets — badge of the admin menu', () => {
  it('announces a loaded list, a status change and a deletion, but not a refused change', async () => {
    const heard = vi.fn();
    window.addEventListener('tl:tickets-triaged', heard);
    try {
      h.orderMock.mockResolvedValue({ data: [ticket()], error: null });
      const { result } = renderHook(() => useSupportTickets());
      await waitFor(() => expect(result.current.tickets).toHaveLength(1));
      expect(heard).toHaveBeenCalledTimes(1);
      h.eqMock.mockResolvedValueOnce({ error: { code: '42501', message: 'denied' } });
      await act(async () => { await result.current.updateStatus('t1', 'in_progress'); });
      expect(heard).toHaveBeenCalledTimes(1);
      await act(async () => { await result.current.updateStatus('t1', 'in_progress'); });
      expect(heard).toHaveBeenCalledTimes(2);
      await act(async () => { await result.current.deleteTicket('t1'); });
      expect(heard).toHaveBeenCalledTimes(3);
    } finally {
      window.removeEventListener('tl:tickets-triaged', heard);
    }
  });
});

describe('useSupportTickets — back on the tab', () => {
  const comeBack = () => act(async () => { document.dispatchEvent(new Event('visibilitychange')); });

  it('shows a report that arrived meanwhile, without going through the loading state', async () => {
    h.orderMock.mockResolvedValue({ data: [ticket()], error: null });
    const seen: boolean[] = [];
    const { result } = renderHook(() => { const r = useSupportTickets(); seen.push(r.loading); return r; });
    await waitFor(() => expect(result.current.tickets).toHaveLength(1));
    seen.length = 0;
    h.orderMock.mockResolvedValue({ data: [ticket({ id: 't2' }), ticket()], error: null });
    await comeBack();
    await waitFor(() => expect(result.current.tickets).toHaveLength(2));
    expect(seen).not.toContain(true);
  });

  it('keeps the list when the reading fails, and drops a list read before a change', async () => {
    h.orderMock.mockResolvedValue({ data: [ticket()], error: null });
    const { result } = renderHook(() => useSupportTickets());
    await waitFor(() => expect(result.current.tickets).toHaveLength(1));
    h.orderMock.mockResolvedValueOnce({ data: null, error: { message: 'offline' } });
    await comeBack();
    expect(result.current.tickets).toHaveLength(1);
    expect(result.current.error).toBeNull();

    let answer: (v: unknown) => void = () => {};
    h.orderMock.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
    await comeBack();
    await act(async () => { await result.current.updateStatus('t1', 'in_progress'); });
    await act(async () => { answer({ data: [ticket()], error: null }); });
    expect(result.current.tickets[0].status).toBe('in_progress');
  });
});
