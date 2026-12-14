/**
 * useMyClassesAndRequest — the signed-in person's side of the teaching space
 * (profile page, Espace enseignement phase 1b, migration 038):
 *
 *   • the classes they joined, with a way to leave one
 *     (DELETE own class_enrollments row, allowed since 008);
 *   • their teacher request: send one with a short note, see it pending,
 *     withdraw it (RPCs request_teacher_role / cancel_teacher_request).
 *
 * Every rule is enforced by the server; this hook reads and reports.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import type { UserRole } from '@/app/types/database';
import { clearUserRoleCache } from '@/lib/hooks/useUserRole';
import { supabase } from '@/lib/supabase';

export const TEACHER_NOTE_MIN = 10;
export const TEACHER_NOTE_MAX = 300;

export interface MyClass {
  classId: string;
  name: string;
  archived: boolean;
  enrolledAt: string;
}

export interface TeacherRequestState {
  role: UserRole | null;
  note: string | null;
  requestedAt: string | null;
}

export interface UseMyClassesAndRequestResult {
  loading: boolean;
  /** The first read failed: nothing reliable to show. */
  loadFailed: boolean;
  classes: MyClass[];
  request: TeacherRequestState;
  busy: boolean;
  error: string | null;
  requestTeacher: (note: string) => Promise<boolean>;
  cancelRequest: () => Promise<boolean>;
  leaveClass: (classId: string) => Promise<boolean>;
}

const GENERIC_ERROR = 'L’action n’a pas abouti. Vérifie ta connexion, puis réessaie.';
const LOAD_ERROR = 'Impossible de charger tes classes et ta demande. Recharge la page pour réessayer.';

export function useMyClassesAndRequest(): UseMyClassesAndRequestResult {
  const { user, initialized } = useAuth();
  const userId = user?.id ?? null;
  const seq = useRef(0);
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<MyClass[]>([]);
  const [request, setRequest] = useState<TeacherRequestState>({ role: null, note: null, requestedAt: null });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    if (!userId || !supabase) {
      setClasses([]);
      setRequest({ role: null, note: null, requestedAt: null });
      setLoading(false);
      return;
    }
    setError(null);
    setLoadFailed(false);
    try {
      const [profileRes, classesRes] = await Promise.all([
        supabase.from('profiles').select('role, teacher_request_note, role_requested_at').eq('id', userId).maybeSingle(),
        // RPC, not a SELECT on classes: an enrolled student must not read the
        // invitation code (migration 038).
        supabase.rpc('get_my_classes'),
      ]);
      if (mine !== seq.current) return;
      // supabase-js reports errors in the result, it does not throw.
      if (profileRes.error || classesRes.error) {
        setError(LOAD_ERROR);
        setLoadFailed(true);
        return;
      }
      if (profileRes.data) {
        setRequest({
          role: profileRes.data.role,
          note: profileRes.data.teacher_request_note,
          requestedAt: profileRes.data.role_requested_at,
        });
      }
      setClasses(
        (classesRes.data ?? []).map((row) => ({
          classId: row.class_id,
          name: row.class_name,
          archived: Boolean(row.archived_at),
          enrolledAt: row.enrolled_at,
        })),
      );
    } catch {
      if (mine === seq.current) {
        setError(LOAD_ERROR);
        setLoadFailed(true);
      }
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!initialized) return;
    /* eslint-disable react-hooks/set-state-in-effect -- async fetch on mount, setState happens after await (external sync) */
    void load();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [initialized, load]);

  const act = useCallback(
    async (op: () => PromiseLike<{ error: unknown; data?: unknown }>, roleChanges: boolean) => {
      if (!supabase || !userId) return false;
      setBusy(true);
      setError(null);
      try {
        const { error: opError, data } = await op();
        if (opError || (Array.isArray(data) && data.length === 0)) {
          setError(GENERIC_ERROR);
          return false;
        }
        if (roleChanges) clearUserRoleCache();
        await load();
        return true;
      } catch {
        setError(GENERIC_ERROR);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [load, userId],
  );

  const requestTeacher = useCallback(
    async (note: string) => {
      // Same cleaning as the server (migration 038): invisible/bidi characters
      // removed, whitespace runs collapsed.
      const clean = note
        .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      // Count characters like Postgres length(): code points, not UTF-16 units.
      const size = Array.from(clean).length;
      if (size < TEACHER_NOTE_MIN || size > TEACHER_NOTE_MAX) {
        setError(`Ta note doit faire entre ${TEACHER_NOTE_MIN} et ${TEACHER_NOTE_MAX} caractères.`);
        return false;
      }
      return act(() => supabase!.rpc('request_teacher_role', { p_note: clean }), true);
    },
    [act],
  );

  const cancelRequest = useCallback(() => act(() => supabase!.rpc('cancel_teacher_request'), true), [act]);

  const leaveClass = useCallback(
    (classId: string) =>
      act(
        () =>
          supabase!.from('class_enrollments').delete().eq('class_id', classId).eq('student_id', userId!).select('class_id'),
        false,
      ),
    [act, userId],
  );

  return { loading, loadFailed, classes, request, busy, error, requestTeacher, cancelRequest, leaveClass };
}
