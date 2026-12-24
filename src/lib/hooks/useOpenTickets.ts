/**
 * Number of reports nobody has picked up yet, for the super_admin's menu. Read
 * again each time the admin panel loads or changes a report. Pass `false` for
 * any other role: nothing is asked to the database (RLS would only return the
 * person's own reports anyway). `null` while the number is not known.
 */
import { useSignedInCount } from '@/lib/hooks/useSignedInCount';
import { countOpenTickets, TICKETS_TRIAGED_EVENT } from '@/lib/support/openTickets';

export function useOpenTickets(isAdmin: boolean): number | null {
  return useSignedInCount(countOpenTickets, TICKETS_TRIAGED_EVENT, isAdmin);
}
