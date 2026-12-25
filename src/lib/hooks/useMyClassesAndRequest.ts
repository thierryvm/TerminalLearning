/**
 * useMyClassesAndRequest — the signed-in person's side of the teaching space
 * (profile page, Espace enseignement phase 1b, migration 038):
 *
 *   • the classes they joined, with a way to leave one
 *     (DELETE own class_enrollments row, allowed since 008);
 *   • their teacher request: send one with a short note, see it pending,
 *     withdraw it (RPCs request_teacher_role / cancel_teacher_request);
 *   • their school: join it with its staff code (join_institution_as_staff,
 *     migration 060). The code never gives a role.
 *
 * Every rule is enforced by the server; this hook reads and reports.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import type { UserRole } from '@/app/types/database';
import { accountName, chosenName } from '@/lib/accountName';
import { clearUserRoleCache } from '@/lib/hooks/useUserRole';
import { schoolError, type SchoolError } from '@/lib/institution/errors';
import { supabase } from '@/lib/supabase';

export const TEACHER_NOTE_MIN = 10;
export const TEACHER_NOTE_MAX = 300;
export const NAME_MAX = 50;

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
  /** The school of a teacher or of a waiting request, once joined with its code. */
  school: string | null;
}

export interface UseMyClassesAndRequestResult {
  loading: boolean;
  /** The first read failed: nothing reliable to show. */
  loadFailed: boolean;
  classes: MyClass[];
  request: TeacherRequestState;
  busy: boolean;
  error: string | null;
  /** The name of the account, empty when none was ever chosen. */
  accountName: string;
  /** With a staff code, the request goes to the admin of that school. */
  requestTeacher: (name: string, note: string, schoolCode?: string) => Promise<boolean>;
  /** For a teacher or a waiting request without a school. */
  joinSchool: (name: string, schoolCode: string) => Promise<boolean>;
  cancelRequest: () => Promise<boolean>;
  leaveClass: (classId: string) => Promise<boolean>;
}

const GENERIC_ERROR = 'L’action n’a pas abouti. Vérifie ta connexion, puis réessaie.';
const LOAD_ERROR = 'Impossible de charger tes classes et ta demande. Recharge la page pour réessayer.';

const SCHOOL_CODE_ERROR = 'Ce code d’école n’existe pas, ou a été remplacé. Demande le code actuel à ton école.';
const OTHER_SCHOOL_ERROR = 'Ton compte est déjà relié à une autre école. Demande-lui de te retirer, puis réessaie.';
const NAME_ERROR = 'Écris ton nom, en 50 caractères au plus.';
const JOIN_ERRORS: Partial<Record<SchoolError, string>> = {
  INVALID_CODE: SCHOOL_CODE_ERROR,
  OTHER_INSTITUTION: OTHER_SCHOOL_ERROR,
};
const NO_REQUEST: TeacherRequestState = { role: null, note: null, requestedAt: null, school: null };

function joinError(error: unknown): string {
  return JOIN_ERRORS[schoolError(error as { message?: string })] ?? GENERIC_ERROR;
}

export function useMyClassesAndRequest(): UseMyClassesAndRequestResult {
  const { user, initialized } = useAuth();
  const userId = user?.id ?? null;
  const name = accountName(user);
  const seq = useRef(0);
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<MyClass[]>([]);
  const [request, setRequest] = useState<TeacherRequestState>(NO_REQUEST);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    if (!userId || !supabase) {
      setClasses([]);
      setRequest(NO_REQUEST);
      setLoading(false);
      return;
    }
    setError(null);
    setLoadFailed(false);
    try {
      const [profileRes, classesRes] = await Promise.all([
        supabase.from('profiles').select('role, teacher_request_note, role_requested_at, institution_id').eq('id', userId).maybeSingle(),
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
      const schoolId = profileRes.data?.institution_id;
      const school = schoolId
        ? (await supabase.from('institutions').select('name').eq('id', schoolId).maybeSingle()).data?.name ?? null
        : null;
      if (mine !== seq.current) return;
      if (profileRes.data) {
        // Approved, named or removed since this tab opened: the guarded pages read the role again.
        clearUserRoleCache();
        setRequest({
          school,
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
    async (
      op: () => PromiseLike<{ error: unknown; data?: unknown }>,
      roleChanges: boolean,
      explain: (error: unknown) => string = () => GENERIC_ERROR,
    ) => {
      if (!supabase || !userId) return false;
      setBusy(true);
      setError(null);
      try {
        const { error: opError, data } = await op();
        if (opError || (Array.isArray(data) && data.length === 0)) {
          setError(explain(opError));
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

  /**
   * Whoever reviews the request reads this name (migration 062 copies it to the
   * profile): the request must not leave without it.
   */
  const withName = useCallback(
    async (wanted: string, op: () => PromiseLike<{ error: unknown; data?: unknown }>) => {
      // Written even when unchanged: a name that came from Google or GitHub is
      // now the one the person confirmed.
      const { error: nameError } = await supabase!.auth.updateUser(chosenName(wanted));
      return nameError ? { error: nameError } : op();
    },
    [],
  );
  const nameIsValid = useCallback((name: string) => {
    const valid = name.length > 0 && name.length <= NAME_MAX;
    if (!valid) setError(NAME_ERROR);
    return valid;
  }, []);

  const requestTeacher = useCallback(
    async (rawName: string, note: string, schoolCode = '') => {
      const name = rawName.trim();
      if (!nameIsValid(name)) return false;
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
      const code = schoolCode.trim();
      return code
        ? act(() => withName(name, () => supabase!.rpc('join_institution_as_staff', { p_code: code, p_note: clean })), true, joinError)
        : act(() => withName(name, () => supabase!.rpc('request_teacher_role', { p_note: clean })), true);
    },
    [act, nameIsValid, withName],
  );

  const joinSchool = useCallback(
    async (rawName: string, schoolCode: string) => {
      const name = rawName.trim();
      if (!nameIsValid(name)) return false;
      return act(
        () => withName(name, () => supabase!.rpc('join_institution_as_staff', { p_code: schoolCode.trim() })),
        true,
        joinError,
      );
    },
    [act, nameIsValid, withName],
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

  return { loading, loadFailed, classes, request, busy, error, accountName: name, requestTeacher, joinSchool, cancelRequest, leaveClass };
}
