/**
 * A number read for the signed-in person: on arrival, when the tab comes back to
 * the front and when `event` is sent on `window`. No polling, no open connection.
 *
 * `null` until the first answer, and when `read` could not get one.
 *
 * `read` must be a stable function (module level), or it is read again at each render.
 */
import { useEffect, useState } from 'react';

import { useAuth } from '@/app/context/AuthContext';

export function useSignedInCount(
  read: (userId: string) => Promise<number | null>,
  event: string,
  enabled = true,
): number | null {
  const { user } = useAuth();
  const userId = enabled ? (user?.id ?? null) : null;
  const [state, setState] = useState<{ userId: string | null; count: number | null }>({ userId: null, count: null });

  useEffect(() => {
    if (!userId) return;
    let latest = 0;
    let active = true;
    const refresh = async () => {
      const call = ++latest;
      const count = await read(userId);
      if (active && call === latest) setState({ userId, count });
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    void refresh();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener(event, refresh);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener(event, refresh);
    };
  }, [userId, read, event]);

  // A count read for another account is never shown (shared computer).
  return userId !== null && state.userId === userId ? state.count : null;
}
