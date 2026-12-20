import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

/**
 * The épreuves the signed-in learner passed, read from career_exam_results
 * (migration 045, RLS: own rows only). Guests and failed reads: none. Only
 * the server writes this table, so what it lists is what a level may show.
 */
const NONE: ReadonlySet<string> = new Set();

export function usePassedExams(): { passed: ReadonlySet<string>; loading: boolean; refresh: () => void } {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [read, setRead] = useState<{ userId: string; exams: ReadonlySet<string> } | null>(null);
  const [tick, setTick] = useState(0);
  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void (async () => {
      try {
        const { supabase } = await import('../../lib/supabase');
        if (!supabase) {
          if (!cancelled) setRead({ userId, exams: NONE });
          return;
        }
        const { data, error } = await supabase
          .from('career_exam_results')
          .select('exam_id')
          .eq('user_id', userId);
        if (cancelled) return;
        setRead({ userId, exams: error || !data ? NONE : new Set(data.map((r) => r.exam_id)) });
      } catch {
        // No table yet (migration not applied) or offline: nothing passed.
        if (!cancelled) setRead({ userId, exams: NONE });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, tick]);

  // Another account's (or no account's) results never show.
  const passed = read && read.userId === userId ? read.exams : NONE;
  // Signed in and not read yet: say so, rather than show « not passed » for a moment.
  const loading = !!userId && read?.userId !== userId;
  return { passed, loading, refresh };
}
