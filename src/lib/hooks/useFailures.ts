/** The failures of the last 30 days, for the super_admin (admin_failures, migration 063). */
import { useCallback, useEffect, useState } from 'react';

import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { FailureRow } from '@/lib/failures/journal';

export function useFailures() {
  const { user } = useAuth();
  const userId = user?.id;
  const [state, setState] = useState<{ rows: FailureRow[]; loading: boolean; failed: boolean }>({ rows: [], loading: true, failed: false });

  const load = useCallback(async () => {
    if (!userId || !supabase) return { rows: [], loading: false, failed: false };
    try {
      const { data, error } = await supabase.rpc('admin_failures');
      return { rows: data ?? [], loading: false, failed: !!error };
    } catch {
      return { rows: [], loading: false, failed: true };
    }
  }, [userId]);

  useEffect(() => {
    let gone = false;
    void load().then((next) => { if (!gone) setState(next); });
    return () => { gone = true; };
  }, [load]);

  return state;
}
