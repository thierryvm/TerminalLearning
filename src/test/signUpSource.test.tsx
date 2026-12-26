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

  it('remembers the page of the tips once it is shown', async () => {
    const { ReelTips } = await import('@/app/components/ReelTips');
    render(<MemoryRouter initialEntries={['/reels']}><ReelTips /></MemoryRouter>);
    expect(source.returnSearch('')).toBe('?from=reels');
  });
});

describe('sign-up with Google or GitHub', () => {
  it('takes the origin along in the page to come back to, and keeps another query as it is', () => {
    expect(source.returnSearch('')).toBe('');
    source.rememberReels();
    expect(source.returnSearch('')).toBe('?from=reels');
    expect(source.returnSearch('?code=0a1b2c3d4e5f')).toBe('?code=0a1b2c3d4e5f');
    // Signed out: the next learner of this tab starts afresh.
    source.forgetReels();
    expect(source.returnSearch('')).toBe('');
  });

  it('leaves no mark when the measurement is refused, nor in what waits for a confirmation email', async () => {
    source.rememberReels();
    const { setAnalyticsOff } = await import('@/app/lib/analyticsOptOut');
    setAnalyticsOff(true);
    expect(source.returnSearch('')).toBe('');
    const { withoutReelMark } = await import('@/app/data/reelTips');
    expect(withoutReelMark('/app/profile?from=reels')).toBe('/app/profile');
    expect(withoutReelMark('/app/learn/navigation/orientation?from=reels')).toBe('/app/learn/navigation/orientation');
    // The lesson of a tip needs it to open its terminal.
    for (const path of ['/app/learn/lecture/grep?from=reels', '/app/join?code=0a1b2c3d4e5f', '/app']) {
      expect(withoutReelMark(path)).toBe(path);
    }
  });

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
