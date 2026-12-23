/**
 * useMyLtiLinks — the signed-in user's Moodle links (migrations 050/052):
 * list (RPC get_my_lti_links, with the school's name) and remove (RLS:
 * delete own). The database decides; this hook reports.
 */
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/lib/supabase';

export interface MyLtiLink {
  platformId: string;
  platformLabel: string;
  linkedAt: string;
}

export function useMyLtiLinks(enabled: boolean) {
  const { user, initialized } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<{ loading: boolean; links: MyLtiLink[] }>({ loading: true, links: [] });
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!initialized) return;
    let live = true;
    const run = async () => {
      if (!enabled || !userId || !supabase) {
        if (live) setState({ loading: false, links: [] });
        return;
      }
      const { data, error } = await supabase.rpc('get_my_lti_links');
      if (!live) return;
      setState({
        loading: false,
        links:
          error || !data
            ? []
            : data.map((r) => ({ platformId: r.platform_id, platformLabel: r.platform_label, linkedAt: r.linked_at })),
      });
    };
    void run();
    return () => {
      live = false;
    };
  }, [enabled, initialized, userId, version]);

  const remove = useCallback(
    async (platformId: string): Promise<boolean> => {
      if (!supabase || !userId) return false;
      setBusy(true);
      const { data, error } = await supabase
        .from('lti_account_links')
        .delete()
        .eq('platform_id', platformId)
        .eq('user_id', userId)
        .select('platform_id');
      setBusy(false);
      // RLS turns a refused delete into "0 rows": only a deleted row is a success.
      const ok = !error && (data?.length ?? 0) === 1;
      if (ok) setVersion((v) => v + 1);
      return ok;
    },
    [userId],
  );

  return { ...state, busy, remove };
}
