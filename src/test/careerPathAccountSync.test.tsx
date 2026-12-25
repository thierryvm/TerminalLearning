/**
 * The followed career path follows the account across devices (report from
 * Thierry, 19 December 2026: path chosen on one browser, "Choose a path" on
 * another one while signed in).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render } from '@testing-library/react';
import { CAREER_PATH_KEY, setCareerPath } from '../app/lib/careerPathChoice';
import { forgetAccount, isAnotherAccount } from '../lib/auth/deviceAccount';
import { CareerPathAccountSync, accountCareerPath } from '../app/lib/careerPathAccountSync';

type FakeUser = { id: string; user_metadata: Record<string, unknown> };
let user: FakeUser | null = null;
const updateUser = vi.hoisted(() => vi.fn(async (_req: { data: Record<string, unknown> }) => ({ error: null })));

vi.mock('../app/context/AuthContext', () => ({ useAuth: () => ({ user }) }));
vi.mock('../lib/supabase', () => ({ supabase: { auth: { updateUser } } }));

function mount() {
  return render(<CareerPathAccountSync />);
}

beforeEach(() => {
  localStorage.removeItem(CAREER_PATH_KEY);
  act(() => setCareerPath(null));
  user = null;
  updateUser.mockClear();
});

describe('accountCareerPath', () => {
  it('reads only a known slug', () => {
    expect(accountCareerPath({ career_path: 'data' })).toBe('data');
    expect(accountCareerPath({ career_path: 'astronaute' })).toBeNull();
    expect(accountCareerPath({ career_path: 42 })).toBeNull();
    expect(accountCareerPath(undefined)).toBeNull();
  });
});

describe('syncing the followed path with the account', () => {
  it('shows the account path on a device that has none', () => {
    user = { id: 'u1', user_metadata: { career_path: 'data' } };
    mount();
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBe('data');
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('copies the device path to an account that has none', async () => {
    act(() => setCareerPath('data'));
    user = { id: 'u1', user_metadata: {} };
    mount();
    await vi.waitFor(() => expect(updateUser).toHaveBeenCalledWith({ data: { career_path: 'data' } }));
  });

  it('does not hand the path of the previous person to the account that takes their place', async () => {
    isAnotherAccount('u1');
    isAnotherAccount('u2');
    act(() => setCareerPath('data'));
    user = { id: 'u2', user_metadata: {} };
    mount();
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(updateUser).not.toHaveBeenCalled();
    forgetAccount();
  });

  it('lets the account win when both differ at sign-in', () => {
    act(() => setCareerPath('data'));
    user = { id: 'u1', user_metadata: { career_path: 'admin-systeme-devops' } };
    mount();
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBe('admin-systeme-devops');
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('saves a later change, including stop following', async () => {
    user = { id: 'u1', user_metadata: { career_path: 'data' } };
    const view = mount();
    // What Supabase does after updateUser: USER_UPDATED brings the new metadata.
    const accountNowHolds = (slug: string | null) => {
      user = { id: 'u1', user_metadata: { career_path: slug } };
      view.rerender(<CareerPathAccountSync />);
    };
    act(() => setCareerPath('admin-systeme-devops'));
    await vi.waitFor(() => expect(updateUser).toHaveBeenLastCalledWith({ data: { career_path: 'admin-systeme-devops' } }));
    accountNowHolds('admin-systeme-devops');
    act(() => setCareerPath(null));
    await vi.waitFor(() => expect(updateUser).toHaveBeenLastCalledWith({ data: { career_path: null } }));
    accountNowHolds(null);
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBeNull();
    expect(updateUser).toHaveBeenCalledTimes(2);
  });

  it('adopts a change made on another device instead of writing the old one back', () => {
    user = { id: 'u1', user_metadata: { career_path: 'data' } };
    const view = mount();
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBe('data');
    // Token refresh: the account now holds the path chosen elsewhere.
    user = { id: 'u1', user_metadata: { career_path: 'admin-systeme-devops' } };
    view.rerender(<CareerPathAccountSync />);
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBe('admin-systeme-devops');
    expect(updateUser).not.toHaveBeenCalled();
  });

  it('keeps a new choice after a failed save, and saves it again at the next change', async () => {
    user = { id: 'u1', user_metadata: { career_path: 'data' } };
    const view = mount();
    updateUser.mockResolvedValueOnce({ error: { message: 'offline' } } as never);
    act(() => setCareerPath('admin-systeme-devops'));
    await vi.waitFor(() => expect(updateUser).toHaveBeenCalledTimes(1));
    await act(async () => { await Promise.resolve(); });
    // The account still holds the old path: the next choice is not mistaken for news from another device.
    act(() => setCareerPath('cybersecurite'));
    view.rerender(<CareerPathAccountSync />);
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBe('cybersecurite');
    await vi.waitFor(() => expect(updateUser).toHaveBeenLastCalledWith({ data: { career_path: 'cybersecurite' } }));
  });

  it('ignores a tampered account value and does nothing when signed out', () => {
    user = { id: 'u1', user_metadata: { career_path: '"><script>' } };
    mount();
    expect(localStorage.getItem(CAREER_PATH_KEY)).toBeNull();
    user = null;
    mount();
    expect(updateUser).not.toHaveBeenCalled();
  });
});
