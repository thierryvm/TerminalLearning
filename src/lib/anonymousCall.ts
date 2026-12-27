/**
 * Adding to one of the anonymous counters of the database: the failures
 * (migration 063) and the sign-ups from Instagram (migration 065).
 *
 * Not through the Supabase client: it would send the session of whoever is
 * signed in, and these counters promise to say nothing about who.
 *
 * Nothing waits for it and nothing breaks with it.
 */
import type { Database } from '@/app/types/database';

type Counter = 'report_failure' | 'count_sign_up';

/** `keepalive`: goes through even when the page is being left. Not for a failure, which leaving a page can fake. */
export function callAnonymously<Name extends Counter>(
  name: Name,
  args: Database['public']['Functions'][Name]['Args'],
  keepalive = false,
): void {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!url || !key) return;
  void fetch(`${url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
    credentials: 'omit',
    keepalive,
  }).catch(() => {});
}
