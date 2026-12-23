/**
 * Number of reports of the signed-in person with something new (a reply or a
 * status change). Read on arrival, when the tab comes back to the front and
 * once the reports page has been read: no polling, no open connection.
 */
import { useEffect, useState } from 'react';

import { useAuth } from '@/app/context/AuthContext';
import { countTicketUpdates, TICKETS_SEEN_EVENT } from '@/lib/support/ticketUpdates';

export function useTicketUpdates(): number {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<{ userId: string | null; count: number }>({ userId: null, count: 0 });

  useEffect(() => {
    if (!userId) return;
    let latest = 0;
    let active = true;
    const read = async () => {
      const call = ++latest;
      const count = await countTicketUpdates(userId);
      if (active && call === latest) setState({ userId, count });
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void read();
    };
    void read();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(TICKETS_SEEN_EVENT, read);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(TICKETS_SEEN_EVENT, read);
    };
  }, [userId]);

  // A count read for another account is never shown (shared computer).
  return state.userId === userId ? state.count : 0;
}
