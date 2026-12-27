/**
 * PR #420 (Sourcery) — a SIGNED_OUT event that does not come from this tab's
 * `signOut` (logout in another tab, revoked or expired session) must run the
 * same client teardown, so the next learner on a shared computer does not
 * inherit the previous learner's AI data (model choice included).
 */
import { render, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { clearAi, clearRole, listeners } = vi.hoisted(() => ({
  clearAi: vi.fn(() => Promise.resolve()),
  clearRole: vi.fn(),
  listeners: [] as Array<(event: string, session: unknown) => void>,
}));
vi.mock('../lib/ai/keyManager', () => ({ clearAiSessionData: clearAi }));
const forgetReels = vi.hoisted(() => vi.fn());
vi.mock('../lib/signUpSource', () => ({ forgetReels }));
vi.mock('../lib/hooks/useUserRole', () => ({ clearUserRoleCache: clearRole }));
vi.mock('../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(() => Promise.resolve({ data: { session: null } })),
      onAuthStateChange: vi.fn((cb: (event: string, session: unknown) => void) => {
        listeners.push(cb);
        return { data: { subscription: { unsubscribe: vi.fn() } } };
      }),
      signOut: vi.fn(() => Promise.resolve({ error: null })),
    },
  },
}));

import { AuthProvider } from '../app/context/AuthContext';
import { CAREER_PATH_KEY } from '../app/lib/careerPathChoice';
import { LOOK_KEY, keepLook } from '../app/lib/terminalLook';

beforeEach(() => {
  clearAi.mockClear();
  clearRole.mockClear();
  listeners.length = 0;
});

async function mountAndGetListener() {
  render(
    <AuthProvider>
      <span />
    </AuthProvider>,
  );
  await waitFor(() => expect(listeners).toHaveLength(1));
  return listeners[0];
}

describe('AuthContext — SIGNED_OUT from the auth listener', () => {
  it('runs the client teardown (AI data + role cache)', async () => {
    const listener = await mountAndGetListener();
    listener('SIGNED_OUT', null);
    await waitFor(() => expect(clearAi).toHaveBeenCalledOnce());
    expect(clearRole).toHaveBeenCalledOnce();
  });

  it('clears the followed career path from the device (the account keeps it)', async () => {
    localStorage.setItem(CAREER_PATH_KEY, 'data');
    const listener = await mountAndGetListener();
    listener('SIGNED_OUT', null);
    await waitFor(() => expect(localStorage.getItem(CAREER_PATH_KEY)).toBeNull());
  });

  it('forgets the terminal look the previous learner kept', async () => {
    const listener = await mountAndGetListener();
    keepLook('linux', { vars: { PS1: 'moi > ' } });
    listener('SIGNED_OUT', null);
    await waitFor(() => expect(localStorage.getItem(LOOK_KEY)).toBeNull());
  });

  it('forgets that the previous learner came from the Instagram tips', async () => {
    const listener = await mountAndGetListener();
    listener('SIGNED_OUT', null);
    await waitFor(() => expect(forgetReels).toHaveBeenCalled());
  });

  it('leaves the AI data alone on other events', async () => {
    const listener = await mountAndGetListener();
    listener('TOKEN_REFRESHED', { user: { id: 'u1' } });
    listener('SIGNED_IN', { user: { id: 'u1' } });
    await Promise.resolve();
    expect(clearAi).not.toHaveBeenCalled();
    expect(clearRole).not.toHaveBeenCalled();
  });
});
