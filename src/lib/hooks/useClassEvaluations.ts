/**
 * useClassEvaluations — the teacher's evaluations for one class (migration 043).
 *
 *   evaluations        studentId → evaluation (RLS: class staff only)
 *   save(id, l, c)     upsert on (class_id, student_id); the server stamps
 *                      author and date and refuses a student not enrolled
 *   clear(id)          delete the evaluation
 *
 * Every rule lives in the database; this hook reports success or failure.
 */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  isEvaluationLevel,
  normaliseEvaluationComment,
  type ClassEvaluation,
  type EvaluationLevel,
} from '@/lib/teacher/evaluations';

export interface UseClassEvaluationsResult {
  evaluations: Record<string, ClassEvaluation>;
  /** False until the evaluations are read: editing before would overwrite one unseen. */
  loaded: boolean;
  loadFailed: boolean;
  busy: string | null;
  save: (studentId: string, level: EvaluationLevel, comment: string) => Promise<boolean>;
  clear: (studentId: string) => Promise<boolean>;
}

export function useClassEvaluations(classId: string | undefined): UseClassEvaluationsResult {
  // Tagged with the class it was read for: after a change of class, nothing
  // from the previous one is shown while the new one loads.
  const [read, setRead] = useState<{ classId: string; ok: boolean } | null>(null);
  const [evaluations, setEvaluations] = useState<Record<string, ClassEvaluation>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const current = read !== null && read.classId === classId;
  const loaded = current && read.ok;
  const loadFailed = current && !read.ok;

  useEffect(() => {
    if (!supabase || !classId) return;
    let cancelled = false;
    void supabase
      .from('class_evaluations')
      .select('student_id, level, comment, updated_at')
      .eq('class_id', classId)
      .then(({ data, error }) => {
        if (cancelled) return;
        const next: Record<string, ClassEvaluation> = {};
        for (const row of (error ? [] : (data ?? [])) as ClassEvaluation[]) {
          if (isEvaluationLevel(row.level)) next[row.student_id] = row;
        }
        setEvaluations(next);
        setRead({ classId, ok: !error && data !== null });
      });
    return () => {
      cancelled = true;
    };
  }, [classId]);

  const save = useCallback(
    async (studentId: string, level: EvaluationLevel, comment: string) => {
      if (!supabase || !classId) return false;
      setBusy(studentId);
      const { data, error } = await supabase
        .from('class_evaluations')
        .upsert(
          // teacher_id and updated_at are stamped by the server (trigger of migration 043).
          { class_id: classId, student_id: studentId, level, comment: normaliseEvaluationComment(comment) },
          { onConflict: 'class_id,student_id' },
        )
        .select('student_id, level, comment, updated_at')
        .single();
      setBusy(null);
      if (error || !data) return false;
      setEvaluations((prev) => ({ ...prev, [studentId]: data as ClassEvaluation }));
      return true;
    },
    [classId],
  );

  const clear = useCallback(
    async (studentId: string) => {
      if (!supabase || !classId) return false;
      setBusy(studentId);
      const { error } = await supabase.from('class_evaluations').delete().eq('class_id', classId).eq('student_id', studentId);
      setBusy(null);
      if (error) return false;
      setEvaluations((prev) => {
        const next = { ...prev };
        delete next[studentId];
        return next;
      });
      return true;
    },
    [classId],
  );

  return { evaluations: current ? evaluations : {}, loaded, loadFailed, busy, save, clear };
}
