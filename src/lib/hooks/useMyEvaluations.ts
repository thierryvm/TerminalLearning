/**
 * useMyEvaluations — what the signed-in student's teachers wrote about them
 * (Espace enseignement, phase 3, brique 3 bis). Reads the get_my_evaluations
 * RPC (migration 043): the classes the caller is enrolled in, closed ones
 * included (leaving a class erases its evaluation).
 */
import { useEffect, useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { isEvaluationLevel, type EvaluationLevel } from '@/lib/teacher/evaluations';

export interface MyEvaluation {
  classId: string;
  className: string;
  level: EvaluationLevel;
  comment: string | null;
  updatedAt: string;
}

interface State {
  loading: boolean;
  failed: boolean;
  evaluations: MyEvaluation[];
}

export function useMyEvaluations(): State {
  const { user, initialized } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<State>({ loading: true, failed: false, evaluations: [] });

  useEffect(() => {
    if (!initialized) return;
    let live = true;
    const run = async () => {
      if (!userId || !supabase) {
        if (live) setState({ loading: false, failed: false, evaluations: [] });
        return;
      }
      try {
        const { data, error } = await supabase.rpc('get_my_evaluations');
        if (!live) return;
        if (error) {
          setState({ loading: false, failed: true, evaluations: [] });
          return;
        }
        setState({
          loading: false,
          failed: false,
          evaluations: (data ?? [])
            .filter((r) => isEvaluationLevel(r.level))
            .map((r) => ({ classId: r.class_id, className: r.class_name, level: r.level, comment: r.comment, updatedAt: r.updated_at })),
        });
      } catch {
        if (live) setState({ loading: false, failed: true, evaluations: [] });
      }
    };
    void run();
    return () => {
      live = false;
    };
  }, [initialized, userId]);

  return state;
}
