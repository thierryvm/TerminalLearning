/**
 * What the menu has to announce. Read once, in the layout, for the menu itself
 * and for the button that opens it on a phone (a closed menu hides its badges).
 */
import { useMemo } from 'react';

import { useOpenTickets } from '@/lib/hooks/useOpenTickets';
import { useTicketUpdates } from '@/lib/hooks/useTicketUpdates';
import { useUserRole } from '@/lib/hooks/useUserRole';

export interface MenuNews {
  /** The person's own reports with a reply or a status change. */
  ticketUpdates: number;
  /** Super_admin only: reports nobody has picked up yet. */
  openTickets: number;
}

export const NO_NEWS: MenuNews = { ticketUpdates: 0, openTickets: 0 };

export function useMenuNews(): MenuNews {
  const { role } = useUserRole();
  const ticketUpdates = useTicketUpdates();
  const openTickets = useOpenTickets(role === 'super_admin') ?? 0;
  return useMemo(() => ({ ticketUpdates, openTickets }), [ticketUpdates, openTickets]);
}
