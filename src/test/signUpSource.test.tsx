/** The sign-ups that follow the page of the Instagram tips: who is counted, and what leaves. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import type { User } from '@supabase/supabase-js';

const rpc = vi.hoisted(() => vi.fn());
vi.mock('@/lib/supabase', () => ({ supabase: { rpc } }));
const live = vi.hoisted(() => ({ site: true }));
vi.mock('@/lib/failures/report', () => ({ isLiveSite: () => live.site }));

const ID = { id: 'i', user_id: 'u', identity_id: 'i', provider: 'email' };
const newcomer = { id: 'u', email: 'ada@example.com', identities: [ID] } as unknown as User;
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
  rpc.mockReset().mockResolvedValue({ error: null });
  live.site = true;
  vi.resetModules();
  source = await import('@/lib/signUpSource');
});

describe('sign-up by e-mail', () => {
  it('counts one, with the word « reels » and nothing about the person', async () => {
    source.rememberReels();
    source.countEmailSignUp(newcomer);
    source.countEmailSignUp(newcomer);
    await waitFor(() => expect(rpc).toHaveBeenCalled());
    await settled();
    expect(rpc.mock.calls).toEqual([['count_sign_up', { p_source: 'reels' }]]);
  });

  it('leaves out who did not come from the tips, and an address that already has an account', async () => {
    source.countEmailSignUp(newcomer);
    source.rememberReels();
    source.countEmailSignUp({ ...newcomer, identities: [] });
    source.countEmailSignUp(null);
    await settled();
    expect(rpc).not.toHaveBeenCalled();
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
    await settled();
    expect(rpc).not.toHaveBeenCalled();
  });

  it('remembers the page of the tips once it is shown, without writing it in the browser', async () => {
    const { ReelTips } = await import('@/app/components/ReelTips');
    render(<MemoryRouter initialEntries={['/reels']}><ReelTips /></MemoryRouter>);
    expect(JSON.stringify([{ ...localStorage }, { ...sessionStorage }])).not.toContain('reels');
    source.countEmailSignUp(newcomer);
    await waitFor(() => expect(rpc).toHaveBeenCalledOnce());
  });

  it('starts afresh for the next learner of the tab, once signed out', async () => {
    source.rememberReels();
    source.forgetReels();
    source.countEmailSignUp(newcomer);
    await settled();
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe('sign-up with Google or GitHub', () => {
  it('counts an account born with this sign-in', async () => {
    source.countProviderSignUp(fromGoogle('2026-12-28T10:00:00Z'), '/app/learn/lecture/grep?from=reels');
    await waitFor(() => expect(rpc).toHaveBeenCalledOnce());
  });

  it('leaves out an older account, another page, and an account made by e-mail', async () => {
    const now = '2026-12-28T10:00:00Z';
    source.countProviderSignUp(fromGoogle('2026-11-02T08:00:00Z'), '/app?from=reels');
    source.countProviderSignUp(fromGoogle(now), '/app');
    source.countProviderSignUp(fromGoogle(now), null);
    source.countProviderSignUp({ ...fromGoogle(now), app_metadata: { provider: 'email' } }, '/app?from=reels');
    await settled();
    expect(rpc).not.toHaveBeenCalled();
  });
});
