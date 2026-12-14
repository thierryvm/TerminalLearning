/**
 * useClassManagement — the teacher's actions on one class (Espace enseignement,
 * phase 1b, migration 038).
 *
 *   rename(name)        UPDATE classes.name (1–80 chars, CHECK of migration 020)
 *   setArchived(bool)   UPDATE classes.archived_at: an archived class can no
 *                       longer be joined, its data stays readable
 *   regenerateCode()    RPC regenerate_invitation_code: the old code stops
 *                       working at once, enrolled students stay
 *   removeStudent(id)   DELETE class_enrollments row (008: the class teacher
 *                       may delete; the student keeps their own progress)
 *
 * The server is the gate for every action (RLS + pin_class_ownership trigger);
 * this hook only reports success or a French message. Each action resolves to
 * `true` on success so the page can refresh its data.
 */
import { useCallback, useState } from 'react';
import { supabase } from '@/lib/supabase';

export const CLASS_NAME_MAX = 80;

export type ClassAction = 'rename' | 'archive' | 'code' | `remove:${string}`;

export interface UseClassManagementResult {
  busy: ClassAction | null;
  error: string | null;
  clearError: () => void;
  rename: (name: string) => Promise<boolean>;
  setArchived: (archived: boolean) => Promise<boolean>;
  regenerateCode: () => Promise<boolean>;
  removeStudent: (studentId: string) => Promise<boolean>;
}

const GENERIC_ERROR = 'L’action n’a pas abouti. Vérifie ta connexion, puis réessaie.';

export function useClassManagement(classId: string | undefined): UseClassManagementResult {
  const [busy, setBusy] = useState<ClassAction | null>(null);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(
    async (action: ClassAction, op: () => PromiseLike<{ error: unknown; data?: unknown }>): Promise<boolean> => {
      if (!supabase || !classId) return false;
      setBusy(action);
      setError(null);
      try {
        const { error: opError, data } = await op();
        // An UPDATE/DELETE that RLS filters out touches 0 rows without an error.
        if (opError || (Array.isArray(data) && data.length === 0)) {
          setError(GENERIC_ERROR);
          return false;
        }
        return true;
      } catch {
        setError(GENERIC_ERROR);
        return false;
      } finally {
        setBusy(null);
      }
    },
    [classId],
  );

  const rename = useCallback(
    async (name: string) => {
      const clean = name.trim();
      if (clean.length === 0 || clean.length > CLASS_NAME_MAX) {
        setError(`Le nom doit faire entre 1 et ${CLASS_NAME_MAX} caractères.`);
        return false;
      }
      return run('rename', () => supabase!.from('classes').update({ name: clean }).eq('id', classId!).select('id'));
    },
    [run, classId],
  );

  const setArchived = useCallback(
    (archived: boolean) =>
      run('archive', () =>
        supabase!
          .from('classes')
          .update({ archived_at: archived ? new Date().toISOString() : null })
          .eq('id', classId!)
          .select('id'),
      ),
    [run, classId],
  );

  const regenerateCode = useCallback(
    () => run('code', () => supabase!.rpc('regenerate_invitation_code', { p_class_id: classId! })),
    [run, classId],
  );

  const removeStudent = useCallback(
    (studentId: string) =>
      run(`remove:${studentId}`, () =>
        supabase!.from('class_enrollments').delete().eq('class_id', classId!).eq('student_id', studentId).select('class_id'),
      ),
    [run, classId],
  );

  return { busy, error, clearError: () => setError(null), rename, setArchived, regenerateCode, removeStudent };
}
