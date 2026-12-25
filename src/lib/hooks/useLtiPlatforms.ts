/**
 * useLtiPlatforms — the Moodle registry for the super admin (migration 046:
 * RLS lets only a super_admin write, an institution_admin reads its own).
 * The database decides; this hook reports, and treats "0 rows" as a refusal.
 */
import { useCallback, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';
import type { PlatformRow } from '@/lib/lti/platformForm';

export interface LtiPlatform {
  id: string;
  label: string;
  issuer: string;
  clientId: string;
  deploymentIds: string[];
  enabled: boolean;
  institutionId: string | null;
}

export type LtiPlatformError = 'duplicate' | 'refused';

export function useLtiPlatforms(enabled: boolean) {
  const [state, setState] = useState<{ loading: boolean; failed: boolean; platforms: LtiPlatform[] }>({
    loading: true,
    failed: false,
    platforms: [],
  });
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let live = true;
    const run = async () => {
      if (!enabled || !supabase) {
        if (live) setState({ loading: false, failed: false, platforms: [] });
        return;
      }
      const { data, error } = await supabase
        .from('lti_platforms')
        .select('id, label, issuer, client_id, deployment_ids, enabled, institution_id')
        .order('created_at', { ascending: true });
      if (!live) return;
      setState((prev) => ({
        loading: false,
        failed: Boolean(error),
        // A failed read keeps what was shown.
        platforms: error || !data
          ? prev.platforms
          : data.map((r) => ({
              id: r.id,
              label: r.label,
              issuer: r.issuer,
              clientId: r.client_id,
              deploymentIds: r.deployment_ids,
              enabled: r.enabled,
              institutionId: r.institution_id,
            })),
      }));
    };
    void run();
    return () => {
      live = false;
    };
  }, [enabled, version]);

  const add = useCallback(async (row: PlatformRow): Promise<LtiPlatformError | null> => {
    if (!supabase) return 'refused';
    setBusy(true);
    try {
      const { data, error } = await supabase.from('lti_platforms').insert(row).select('id');
      if (error) return error.code === '23505' ? 'duplicate' : 'refused';
      if ((data?.length ?? 0) !== 1) return 'refused';
      setVersion((v) => v + 1);
      return null;
    } catch {
      return 'refused';
    } finally {
      setBusy(false);
    }
  }, []);

  const setPlatformEnabled = useCallback(async (id: string, on: boolean): Promise<boolean> => {
    if (!supabase) return false;
    setBusy(true);
    try {
      const { data, error } = await supabase.from('lti_platforms').update({ enabled: on }).eq('id', id).select('id');
      const ok = !error && (data?.length ?? 0) === 1;
      if (ok) setVersion((v) => v + 1);
      return ok;
    } catch {
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  /**
   * Deletes a registration. The database cascades to the account links, the
   * take-over log, the course-to-class links, the record of whom a course already
   * enrolled and the grade targets (migrations 050-055). Class membership and
   * progress stay.
   * RLS lets only a super_admin delete: zero rows back means refused.
   */
  const remove = useCallback(async (id: string): Promise<boolean> => {
    if (!supabase) return false;
    setBusy(true);
    try {
      const { data, error } = await supabase.from('lti_platforms').delete().eq('id', id).select('id');
      const ok = !error && (data?.length ?? 0) === 1;
      if (ok) setVersion((v) => v + 1);
      return ok;
    } catch {
      return false;
    } finally {
      setBusy(false);
    }
  }, []);

  return { ...state, busy, add, setPlatformEnabled, remove };
}
