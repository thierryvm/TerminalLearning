/**
 * useInstitutions — the schools, for the super admin (migration 060). Every
 * write goes through an audited function that checks the role again.
 */
import { useCallback, useEffect, useState } from 'react';

import type { Database } from '@/app/types/database';
import { schoolError, type SchoolError } from '@/lib/institution/errors';
import { supabase } from '@/lib/supabase';

type Functions = Database['public']['Functions'];
export type Institution = Functions['list_institutions']['Returns'][number];
export type AdminPreview = Functions['preview_institution_admin']['Returns'];

export function useInstitutions() {
  const [state, setState] = useState<{ loading: boolean; failed: boolean; schools: Institution[] }>({
    loading: true,
    failed: false,
    schools: [],
  });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data, error } = supabase ? await supabase.rpc('list_institutions') : { data: null, error: true };
      // A failed read keeps what was shown.
      setState((prev) => ({ loading: false, failed: Boolean(error), schools: error || !data ? prev.schools : data }));
    } catch {
      setState((prev) => ({ ...prev, loading: false, failed: true }));
    }
  }, []);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- async fetch on mount, setState after await */
    void load();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [load]);

  const act = useCallback(
    async (op: () => PromiseLike<{ error: { message?: string } | null }>): Promise<SchoolError | null> => {
      setBusy(true);
      try {
        const { error } = await op();
        if (error) return schoolError(error);
        await load();
        return null;
      } catch {
        return 'REFUSED';
      } finally {
        setBusy(false);
      }
    },
    [load],
  );

  const create = useCallback((name: string) => act(() => supabase!.rpc('create_institution', { p_name: name })), [act]);
  const nameAdmin = useCallback(
    (schoolId: string, account: Pick<AdminPreview, 'id' | 'email'>) =>
      act(() =>
        supabase!.rpc('name_institution_admin', {
          p_institution_id: schoolId,
          p_email: account.email,
          p_account_id: account.id,
        }),
      ),
    [act],
  );
  const revokeAdmin = useCallback(
    (userId: string) => act(() => supabase!.rpc('revoke_institution_admin', { p_user_id: userId })),
    [act],
  );
  const remove = useCallback(
    (schoolId: string) => act(() => supabase!.rpc('delete_institution', { p_institution_id: schoolId })),
    [act],
  );

  /** Who an address belongs to, to look at before naming them. */
  const previewAdmin = useCallback(
    async (schoolId: string, email: string): Promise<{ account: AdminPreview } | { error: SchoolError }> => {
      setBusy(true);
      try {
        const { data, error } = await supabase!.rpc('preview_institution_admin', {
          p_institution_id: schoolId,
          p_email: email,
        });
        return error || !data ? { error: schoolError(error) } : { account: data };
      } catch {
        return { error: 'REFUSED' };
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  return { ...state, busy, create, previewAdmin, nameAdmin, revokeAdmin, remove };
}

export type UseInstitutionsResult = ReturnType<typeof useInstitutions>;
