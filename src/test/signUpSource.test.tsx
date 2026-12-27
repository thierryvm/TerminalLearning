/** The sign-ups that follow the page of the Instagram tips: who is counted, and what leaves. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import type { User } from '@supabase/supabase-js';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase', () => ({ supabase: { rpc } }));
vi.mock('@/app/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'boss' } }) }));
const sent = vi.fn();
const live = vi.hoisted(() => ({ site: true }));
vi.mock('@/lib/failures/report', () => ({ isLiveSite: () => live.site }));

const ID = { id: 'i', user_id: 'u', identity_id: 'i', provider: 'email' };
const newcomer = {
  id: 'u', email: 'ada@example.com', identities: [ID],
  created_at: '2026-12-28T10:00:00Z', confirmation_sent_at: '2026-12-28T10:00:01Z',
} as unknown as User;
const fromGoogle = (createdAt: string) => ({
  id: 'u',
  app_metadata: { provider: 'google' },
  created_at: createdAt,
  last_sign_in_at: '2026-12-28T10:00:01Z',
}) as unknown as User;

let source: typeof import('@/lib/signUpSource');
const settled = () => new Promise((resolve) => setTimeout(resolve, 20));

beforeEach(async () => {
  localStorage.clear();
  sent.mockReset().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', sent);
  vi.stubEnv('VITE_SUPABASE_URL', 'https://db.test');
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'publishable');
  live.site = true;
  vi.resetModules();
  source = await import('@/lib/signUpSource');
});

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('sign-up by e-mail', () => {
  it('counts one, with the word « reels », no session and nothing about the person', async () => {
    source.rememberReels();
    source.countEmailSignUp(newcomer);
    source.countEmailSignUp(newcomer);
    await waitFor(() => expect(sent).toHaveBeenCalled());
    await settled();
    expect(sent.mock.calls).toEqual([['https://db.test/rest/v1/rpc/count_sign_up', {
      method: 'POST',
      headers: { apikey: 'publishable', Authorization: 'Bearer publishable', 'Content-Type': 'application/json' },
      body: '{"p_source":"reels"}',
      credentials: 'omit',
      keepalive: true,
    }]]);
  });

  it('counts once an address that asks again before it is confirmed', async () => {
    source.rememberReels();
    source.countEmailSignUp({ ...newcomer, confirmation_sent_at: '2026-12-28T10:05:00Z' });
    await settled();
    expect(sent).not.toHaveBeenCalled();
  });

  it('counts an account confirmed at once, for which no e-mail leaves', async () => {
    source.rememberReels();
    source.countEmailSignUp({ ...newcomer, confirmation_sent_at: undefined });
    await waitFor(() => expect(sent).toHaveBeenCalledOnce());
  });

  it('breaks nothing when the count does not go through', async () => {
    sent.mockRejectedValue(new Error('offline'));
    source.rememberReels();
    expect(() => source.countEmailSignUp(newcomer)).not.toThrow();
    await settled();
    expect(sent).toHaveBeenCalledOnce();
  });

  it('leaves out who did not come from the tips, and an address that already has an account', async () => {
    source.countEmailSignUp(newcomer);
    source.rememberReels();
    source.countEmailSignUp({ ...newcomer, identities: [] });
    source.countEmailSignUp(null);
    await settled();
    expect(sent).not.toHaveBeenCalled();
  });

  it('sends nothing from a preview, nor when the measurement is refused', async () => {
    live.site = false;
    source.rememberReels();
    source.countEmailSignUp(newcomer);
    live.site = true;
    const { setAnalyticsOff } = await import('@/app/lib/analyticsOptOut');
    setAnalyticsOff(true);
    source.rememberReels();
    source.countEmailSignUp(newcomer);
    source.countProviderSignUp(fromGoogle('2026-12-28T10:00:00Z'), '/app/learn/lecture/grep?from=reels');
    await settled();
    expect(sent).not.toHaveBeenCalled();
  });

  it('remembers the page of the tips once it is shown, without writing it in the browser', async () => {
    const { ReelTips } = await import('@/app/components/ReelTips');
    render(<MemoryRouter initialEntries={['/reels']}><ReelTips /></MemoryRouter>);
    expect(JSON.stringify([{ ...localStorage }, { ...sessionStorage }])).not.toContain('reels');
    source.countEmailSignUp(newcomer);
    await waitFor(() => expect(sent).toHaveBeenCalledOnce());
  });

  it('starts afresh for the next learner of the tab, once signed out', async () => {
    source.rememberReels();
    source.forgetReels();
    source.countEmailSignUp(newcomer);
    await settled();
    expect(sent).not.toHaveBeenCalled();
  });
});

describe('sign-up with Google or GitHub', () => {
  it('counts an account born with this sign-in', async () => {
    source.countProviderSignUp(fromGoogle('2026-12-28T10:00:00Z'), '/app/learn/lecture/grep?from=reels');
    await waitFor(() => expect(sent).toHaveBeenCalledOnce());
  });

  it('leaves out an older account, another page, and an account made by e-mail', async () => {
    const now = '2026-12-28T10:00:00Z';
    source.countProviderSignUp(fromGoogle('2026-11-02T08:00:00Z'), '/app?from=reels');
    source.countProviderSignUp(fromGoogle(now), '/app');
    source.countProviderSignUp(fromGoogle(now), null);
    source.countProviderSignUp({ ...fromGoogle(now), app_metadata: { provider: 'email' } }, '/app?from=reels');
    await settled();
    expect(sent).not.toHaveBeenCalled();
  });
});

describe('the section of the admin panel', () => {
  const show = async () => {
    const { SignUpsSection } = await import('@/app/components/admin/SignUpsSection');
    return render(<SignUpsSection />);
  };

  it('says it is loading, then shows the weeks', async () => {
    let answer = (_: unknown) => {};
    rpc.mockReset().mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    await show();
    expect(screen.getByText('Chargement…')).toBeInTheDocument();
    answer({ data: [{ week: '2026-12-28', accounts: 5, from_reels: 0 }, { week: '2026-12-21', accounts: 4, from_reels: null }], error: null });
    await screen.findByRole('table');
    expect(rpc.mock.calls).toEqual([['admin_sign_ups']]);
    expect(screen.getAllByRole('row').slice(1).map((row) => row.textContent)).toEqual([
      'Du 28 décembre (en cours)50', 'Du 21 décembre4non compté',
    ]);
  });

  it.each([
    ['refused', () => Promise.resolve({ data: null, error: { message: 'PERMISSION_DENIED' } })],
    ['offline', () => Promise.reject(new Error('offline'))],
  ])('says so when the count cannot be read: %s', async (_, reply) => {
    rpc.mockReset().mockImplementation(reply);
    await show();
    expect(await screen.findByRole('alert')).toHaveTextContent('n\'ont pas pu être lues');
    expect(screen.queryByRole('table')).toBeNull();
  });
});
