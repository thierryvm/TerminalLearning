/**
 * Number of reports of the signed-in person with something new (a reply or a
 * status change), read again once the reports page has been read.
 */
import { useSignedInCount } from '@/lib/hooks/useSignedInCount';
import { countTicketUpdates, TICKETS_SEEN_EVENT } from '@/lib/support/ticketUpdates';

export function useTicketUpdates(): number {
  return useSignedInCount(countTicketUpdates, TICKETS_SEEN_EVENT) ?? 0;
}
