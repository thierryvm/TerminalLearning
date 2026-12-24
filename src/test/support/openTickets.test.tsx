/**
 * Badge of the super_admin for reports nobody has picked up: what it counts,
 * who asks for it, when it is read again, and what the closed menu announces.
 */
import { act, cleanup, render, renderHook, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  from: vi.fn(),
  select: vi.fn(),
  eq: vi.fn(),
  user: { id: 'admin-1', email: 'a@example.com' } as { id: string; email: string } | null,
}));
vi.mock('@/lib/supabase', () => ({ supabase: { from: h.from } }));
vi.mock('@/app/context/AuthContext', () => ({
  useAuth: () => ({ user: h.user, initialized: true, signOut: vi.fn() }),
}));

import { MenuButton } from '@/app/components/Sidebar';
import { UserMenu } from '@/app/components/auth/UserMenu';
import { useOpenTickets } from '@/lib/hooks/useOpenTickets';
import { announceTriage, countOpenTickets } from '@/lib/support/openTickets';

beforeEach(() => {
  vi.clearAllMocks();
  h.user = { id: 'admin-1', email: 'a@example.com' };
  h.from.mockReturnValue({ select: h.select });
  h.select.mockReturnValue({ eq: h.eq });
  h.eq.mockResolvedValue({ count: 2, error: null });
});
afterEach(cleanup);

describe('countOpenTickets', () => {
  it('counts the reports with the status open, without loading them', async () => {
    expect(await countOpenTickets()).toBe(2);
    expect(h.from).toHaveBeenCalledWith('support_tickets');
    expect(h.select).toHaveBeenCalledWith('id', { count: 'exact', head: true });
    expect(h.eq).toHaveBeenCalledWith('status', 'open');
  });

  it('says it does not know when the database refuses or cannot be reached', async () => {
    h.eq.mockResolvedValueOnce({ count: null, error: { message: 'denied' } });
    expect(await countOpenTickets()).toBeNull();
    h.eq.mockRejectedValueOnce(new Error('offline'));
    expect(await countOpenTickets()).toBeNull();
  });
});

describe('useOpenTickets', () => {
  it('asks nothing for anyone but the super_admin', () => {
    const { result } = renderHook(() => useOpenTickets(false));
    expect(result.current).toBeNull();
    expect(h.from).not.toHaveBeenCalled();
  });

  it('is read again when the admin panel changes a report', async () => {
    const { result } = renderHook(() => useOpenTickets(true));
    await waitFor(() => expect(result.current).toBe(2));
    h.eq.mockResolvedValue({ count: 1, error: null });
    act(() => announceTriage());
    await waitFor(() => expect(result.current).toBe(1));
  });

  it('drops the number as soon as the role is lost', async () => {
    const { result, rerender } = renderHook(({ admin }) => useOpenTickets(admin), { initialProps: { admin: true } });
    await waitFor(() => expect(result.current).toBe(2));
    rerender({ admin: false });
    expect(result.current).toBeNull();
  });
});

describe('button that opens the menu on a phone', () => {
  it('shows and says what the closed menu hides', () => {
    render(<MenuButton onClick={() => {}} news={{ openTickets: 1, ticketUpdates: 1 }} />);
    const button = screen.getByRole('button', { name: /1 signalement à traiter, 1 nouveauté/ });
    expect(button.textContent).toBe('2');
  });

  it('stays bare without news', () => {
    render(<MenuButton onClick={() => {}} />);
    expect(screen.getByRole('button').textContent).toBe('');
  });
});

describe('closed account menu', () => {
  it('sums the badges of its items and says each one in words', () => {
    render(
      <MemoryRouter>
        <UserMenu
          syncStatus="synced"
          secondaryItems={[
            { label: 'Administration', icon: null, to: '/app/admin', badge: { count: 2, label: '2 signalements à traiter' } },
            { label: 'Mes signalements', icon: null, to: '/app/support', badge: { count: 1, label: '1 nouveauté' } },
          ]}
        />
      </MemoryRouter>,
    );
    const trigger = screen.getByRole('button', { name: /2 signalements à traiter, 1 nouveauté/ });
    expect(trigger.textContent).toContain('3');
  });
});
