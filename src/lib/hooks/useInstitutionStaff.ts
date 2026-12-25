/**
 * useInstitutionStaff — a school admin's own school (migration 060): the staff
 * code, the teachers, the addresses of waiting people and the classes left
 * without a teacher. The functions read the school from the caller's profile.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { Database } from '@/app/types/database';
import { schoolError, type SchoolError } from '@/lib/institution/errors';
import { clearUserRoleCache } from '@/lib/hooks/useUserRole';
import { supabase } from '@/lib/supabase';

export type InstitutionStaff = Database['public']['Functions']['get_my_institution_staff']['Returns'];

export function useInstitutionStaff(enabled: boolean) {
  const [state, setState] = useState<{ loading: boolean; failed: boolean; school: InstitutionStaff | null }>({
    loading: true,
    failed: false,
    school: null,
  });
  const [busy, setBusy] = useState(false);
  /** Only the latest read may be shown: an older one would bring back an old code. */
  const seq = useRef(0);

  const refresh = useCallback(async (afterWrite = false) => {
    if (!enabled) return;
    const mine = ++seq.current;
    // After an action, a code that could not be read again may be the old, dead one.
    const kept = (school: InstitutionStaff | null) => (afterWrite && school ? { ...school, code: null } : school);
    try {
      const { data, error } = supabase
        ? await supabase.rpc('get_my_institution_staff')
        : { data: null, error: null };
      if (mine !== seq.current) return;
      const revoked = error ? schoolError(error) === 'PERMISSION_DENIED' : false;
      if (revoked) clearUserRoleCache();
      // A failed read keeps what was shown, unless this person no longer runs the school.
      setState((prev) => ({
        loading: false,
        failed: Boolean(error) || !data,
        school: revoked ? null : (data ?? kept(prev.school)),
      }));
    } catch {
      if (mine !== seq.current) return;
      setState((prev) => ({ loading: false, failed: true, school: kept(prev.school) }));
    }
  }, [enabled]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- async fetch on mount, setState after await */
    void refresh();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [refresh]);

  const act = useCallback(
    async (op: () => PromiseLike<{ error: { message?: string } | null }>): Promise<SchoolError | null> => {
      setBusy(true);
      try {
        const { error } = await op();
        // Refused too: what is on screen may be out of date.
        await refresh(true);
        return error ? schoolError(error) : null;
      } catch {
        return 'REFUSED';
      } finally {
        setBusy(false);
      }
    },
    [refresh],
  );

  const renewCode = useCallback(() => act(() => supabase!.rpc('renew_staff_code')), [act]);
  const removeTeacher = useCallback(
    (userId: string) => act(() => supabase!.rpc('remove_institution_teacher', { p_user_id: userId })),
    [act],
  );
  const assignClass = useCallback(
    (classId: string, teacherId: string) =>
      act(() => supabase!.rpc('assign_institution_class', { p_class_id: classId, p_teacher_id: teacherId })),
    [act],
  );

  return { ...state, busy, refresh, renewCode, removeTeacher, assignClass };
}

export type UseInstitutionStaffResult = ReturnType<typeof useInstitutionStaff>;
