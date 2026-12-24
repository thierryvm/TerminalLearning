/** The reply form of the admin panel, and the badges its owner sees. */
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SupportTicket } from '@/lib/hooks/useSupportTickets';

const h = vi.hoisted(() => ({
  user: { id: 'u1' } as { id: string } | null,
  count: vi.fn(),
  filters: [] as unknown[][],
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => {
      const query = {
        select: (...args: unknown[]) => { h.filters.push(args); return query; },
        eq: (...args: unknown[]) => { h.filters.push(args); return query; },
        then: (resolve: (v: unknown) => void) => resolve(h.count()),
      };
      return query;
    },
  },
}));
vi.mock('@/app/context/AuthContext', () => ({ useAuth: () => ({ user: h.user, initialized: true, signOut: vi.fn() }) }));

const { TicketReply } = await import('@/app/components/support/TicketReply');
const { TicketUpdateNotice } = await import('@/app/components/dashboard/TicketUpdateNotice');
const { UserMenu } = await import('@/app/components/auth/UserMenu');

const ticket = (over: Partial<SupportTicket> = {}): SupportTicket => ({
  id: 'abcdef12-0000-0000-0000-000000000000',
  user_id: 'u1',
  type: 'question',
  description: 'Comment lister ?',
  screenshot_url: null,
  status: 'open',
  created_at: '2026-12-23T10:00:00Z',
  resolved_at: null,
  resolved_by: null,
  admin_reply: null,
  replied_at: null,
  owner_update_at: null,
  owner_seen_at: null,
  has_owner_update: false,
  ...over,
});

beforeEach(() => {
  h.user = { id: 'u1' };
  h.filters = [];
  h.count.mockReset().mockReturnValue({ count: 0, error: null });
});

describe('TicketReply', () => {
  it('sends the reply, then closes the form', async () => {
    const onSend = vi.fn(async () => true);
    render(<TicketReply ticket={ticket()} onSend={onSend} />);
    await userEvent.click(screen.getByRole('button', { name: 'Répondre au signalement #abcdef12' }));
    const send = screen.getByRole('button', { name: 'Envoyer la réponse' });
    expect(send).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Ta réponse'), '  Avec ls.  ');
    await userEvent.click(send);
    expect(onSend).toHaveBeenCalledWith('Avec ls.');
    expect(screen.queryByLabelText('Ta réponse')).not.toBeInTheDocument();
  });

  it('keeps the text when the sending fails', async () => {
    render(<TicketReply ticket={ticket()} onSend={async () => false} />);
    await userEvent.click(screen.getByRole('button', { name: /^Répondre/ }));
    await userEvent.type(screen.getByLabelText('Ta réponse'), 'Avec ls.');
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer la réponse' }));
    expect(screen.getByRole('alert')).toHaveTextContent("La réponse n'est pas partie");
    expect(screen.getByLabelText('Ta réponse')).toHaveValue('Avec ls.');
  });

  it('says whether the reply was read, whatever happened to the status since', () => {
    const replied = { admin_reply: 'Avec ls.', replied_at: '2026-12-23T10:00:00Z', has_owner_update: true };
    const { rerender } = render(<TicketReply ticket={ticket(replied)} onSend={async () => true} />);
    expect(screen.getByText(/pas encore vue$/)).toBeInTheDocument();
    rerender(<TicketReply ticket={ticket({ ...replied, owner_seen_at: '2026-12-23T10:00:00Z' })} onSend={async () => true} />);
    expect(screen.queryByText(/pas encore vue$/)).not.toBeInTheDocument();
  });

  it('shows a reply as text, never as HTML', () => {
    const { container } = render(<TicketReply ticket={ticket({ admin_reply: '<img src=x>' })} onSend={async () => true} />);
    expect(container.querySelector('img')).toBeNull();
    expect(container).toHaveTextContent('<img src=x>');
  });
});

describe('TicketUpdateNotice', () => {
  const draw = () => render(<MemoryRouter><TicketUpdateNotice /></MemoryRouter>);

  it('draws nothing without news, on an error, or for a visitor', async () => {
    const first = draw();
    await waitFor(() => expect(h.count).toHaveBeenCalled());
    expect(first.container).toBeEmptyDOMElement();
    first.unmount();

    h.count.mockReturnValue({ count: null, error: { message: 'boom' } });
    const second = draw();
    await waitFor(() => expect(h.count).toHaveBeenCalledTimes(2));
    expect(second.container).toBeEmptyDOMElement();
    second.unmount();

    h.user = null;
    expect(draw().container).toBeEmptyDOMElement();
    expect(h.count).toHaveBeenCalledTimes(2);
  });

  it('links to the reports of the person, and goes away once they are read', async () => {
    h.count.mockReturnValue({ count: 1, error: null });
    const { container } = draw();
    const link = await screen.findByRole('link', { name: 'Du nouveau sur ton signalement.' });
    expect(link).toHaveAttribute('href', '/app/support');
    expect(h.filters).toContainEqual(['user_id', 'u1']);
    expect(h.filters).toContainEqual(['has_owner_update', true]);

    h.count.mockReturnValue({ count: 0, error: null });
    act(() => { window.dispatchEvent(new Event('tl:tickets-seen')); });
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});

describe('UserMenu badge', () => {
  it('is announced on the closed menu and on its item', async () => {
    h.user = { id: 'u1', user_metadata: { full_name: 'Camille' } } as { id: string };
    render(
      <MemoryRouter>
        <UserMenu
          syncStatus="synced"
          secondaryItems={[{ label: 'Mes signalements', icon: null, to: '/app/support', badge: { count: 2, label: '2 nouveautés' } }]}
        />
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('button', { name: /^Compte de Camille.*, 2 nouveautés$/ }));
    expect(screen.getByRole('menuitem', { name: /Mes signalements.*2 nouveautés/ })).toHaveAttribute('href', '/app/support');
  });
});
