/**
 * useClassProgress — data for the teacher class page `/app/teacher/classes/:classId`
 * (Espace enseignement, phase 1).
 *
 * Two reads:
 *   1. the class itself (`classes` RLS: its teacher, its institution_admin,
 *      super_admin, its enrolled students) for the name and invitation code;
 *   2. the `get_class_progress` RPC (migration 036), which re-checks the same
 *      authorisation server-side and returns names + completed lessons only.
 *
 * Both failures collapse into one neutral "not found or not yours" state, so
 * the page never tells a visitor whether a class id exists.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { ClassProgressRow } from '@/lib/teacher/classProgress';

export interface ClassInfo {
  id: string;
  name: string;
  invitation_code: string;
  created_at: string;
  archived_at: string | null;
}

export type ClassProgressStatus = 'loading' | 'ready' | 'not-found' | 'error';

export interface UseClassProgressResult {
  status: ClassProgressStatus;
  classInfo: ClassInfo | null;
  rows: ClassProgressRow[];
  refresh: () => Promise<void>;
}

/** Postgres "insufficient privilege" — raised by the RPC for a class that is not yours. */
const PG_INSUFFICIENT_PRIVILEGE = '42501';

const UUID_RX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function useClassProgress(classId: string | undefined): UseClassProgressResult {
  const { user, initialized } = useAuth();
  // The user object changes identity on every token refresh; the id does not.
  const userId = user?.id ?? null;
  // Only the latest request may write state (double click on « Actualiser »,
  // class id changing while a request is in flight).
  const requestSeq = useRef(0);
  // Class id whose data is on screen. A refresh of that same class keeps the
  // page mounted (no "loading" state), so keyboard focus is not lost after an
  // action such as renaming the class or removing a student.
  const shownClassId = useRef<string | null>(null);
  const [status, setStatus] = useState<ClassProgressStatus>('loading');
  const [classInfo, setClassInfo] = useState<ClassInfo | null>(null);
  const [rows, setRows] = useState<ClassProgressRow[]>([]);

  const refresh = useCallback(async () => {
    const seq = ++requestSeq.current;
    const stale = () => seq !== requestSeq.current;
    if (!userId || !supabase || !classId || !UUID_RX.test(classId)) {
      shownClassId.current = null;
      setStatus('not-found');
      setClassInfo(null);
      setRows([]);
      return;
    }
    if (shownClassId.current !== classId) setStatus('loading');
    try {
      const [classRes, progressRes] = await Promise.all([
        supabase
          .from('classes')
          .select('id, name, invitation_code, created_at, archived_at')
          .eq('id', classId)
          .maybeSingle(),
        supabase.rpc('get_class_progress', { p_class_id: classId }),
      ]);
      if (stale()) return;

      if (progressRes.error?.code === PG_INSUFFICIENT_PRIVILEGE || (!classRes.error && !classRes.data)) {
        shownClassId.current = null;
        setStatus('not-found');
        setClassInfo(null);
        setRows([]);
        return;
      }
      if (classRes.error || progressRes.error || !classRes.data) {
        shownClassId.current = null;
        setStatus('error');
        setClassInfo(null);
        setRows([]);
        return;
      }
      setClassInfo(classRes.data);
      setRows(progressRes.data ?? []);
      setStatus('ready');
      shownClassId.current = classId;
    } catch {
      if (stale()) return;
      shownClassId.current = null;
      setStatus('error');
      setClassInfo(null);
      setRows([]);
    }
  }, [userId, classId]);

  useEffect(() => {
    if (!initialized) return;
    /* eslint-disable react-hooks/set-state-in-effect -- async fetch on mount, setState happens after await (external sync) */
    void refresh();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [initialized, refresh]);

  return { status, classInfo, rows, refresh };
}
