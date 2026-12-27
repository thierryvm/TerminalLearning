/** The sign-ups of the last 8 weeks, for the super_admin (admin_sign_ups, migration 065). */
import { useEffect, useState } from 'react';

import { useAuth } from '@/app/context/AuthContext';
import type { Database } from '@/app/types/database';
import { supabase } from '@/lib/supabase';

export type SignUpWeek = Database['public']['Functions']['admin_sign_ups']['Returns'][number];

export function useSignUps(): { weeks: SignUpWeek[] | null; failed: boolean } {
  const userId = useAuth().user?.id;
  const [state, setState] = useState<{ weeks: SignUpWeek[] | null; failed: boolean }>({ weeks: null, failed: false });

  useEffect(() => {
    if (!userId || !supabase) return;
    let gone = false;
    const show = (weeks: SignUpWeek[] | null) => {
      if (!gone) setState({ weeks, failed: !weeks });
    };
    supabase.rpc('admin_sign_ups').then(({ data, error }) => show(error ? null : data), () => show(null));
    return () => { gone = true; };
  }, [userId]);

  return state;
}
