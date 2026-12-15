/**
 * useMyAssignments — the career paths the signed-in student's teachers gave as
 * homework (Espace enseignement, phase 2). Reads the get_my_assignments RPC
 * (migration 040): only open assignments of open classes they are enrolled in.
 */
import { useEffect, useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/lib/supabase';

export interface MyAssignment {
  id: string;
  className: string;
  pathSlug: string;
  dueOn: string | null;
  note: string | null;
}

export function useMyAssignments(): { loading: boolean; failed: boolean; assignments: MyAssignment[] } {
  const { user, initialized } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<{ loading: boolean; failed: boolean; assignments: MyAssignment[] }>({
    loading: true,
    failed: false,
    assignments: [],
  });

  useEffect(() => {
    if (!initialized) return;
    let live = true;
    const run = async () => {
      if (!userId || !supabase) {
        if (live) setState({ loading: false, failed: false, assignments: [] });
        return;
      }
      try {
        const { data, error } = await supabase.rpc('get_my_assignments');
        if (!live) return;
        if (error) {
          setState({ loading: false, failed: true, assignments: [] });
          return;
        }
        setState({
          loading: false,
          failed: false,
          assignments: (data ?? []).map((r) => ({
            id: r.assignment_id,
            className: r.class_name,
            pathSlug: r.path_slug,
            dueOn: r.due_on,
            note: r.note,
          })),
        });
      } catch {
        if (live) setState({ loading: false, failed: true, assignments: [] });
      }
    };
    void run();
    return () => {
      live = false;
    };
  }, [initialized, userId]);

  return state;
}
