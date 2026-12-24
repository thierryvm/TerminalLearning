/**
 * useMyCertificates — the signed-in learner's certificates (migration 044):
 * list (RLS: own rows), issue (RPC issue_certificate), delete.
 * The database decides everything; this hook reports the outcome.
 */
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { parseCertificateExams } from '@/lib/certificates';
import { supabase } from '@/lib/supabase';

export interface MyCertificate {
  id: string;
  issuedAt: string;
  lessonCount: number;
  levelCount: number;
}

/** Why an issue failed, from the database's message: the page words it. */
export type IssueError = 'no-verified' | 'no-name' | 'limit' | 'other';

export function issueErrorOf(message: string): IssueError {
  if (/no lesson verified/i.test(message)) return 'no-verified';
  if (/1 to 80 characters/i.test(message)) return 'no-name';
  if (/at most \d+ certificates/i.test(message)) return 'limit';
  return 'other';
}

export interface UseMyCertificatesResult {
  loading: boolean;
  failed: boolean;
  certificates: MyCertificate[];
  busy: boolean;
  issue: (name: string) => Promise<{ id: string } | { error: IssueError }>;
  remove: (id: string) => Promise<boolean>;
}

export function useMyCertificates(): UseMyCertificatesResult {
  const { user, initialized } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<{ loading: boolean; failed: boolean; certificates: MyCertificate[] }>({
    loading: true,
    failed: false,
    certificates: [],
  });
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!initialized) return;
    let live = true;
    const run = async () => {
      if (!userId || !supabase) {
        if (live) setState({ loading: false, failed: false, certificates: [] });
        return;
      }
      const { data, error } = await supabase
        .from('certificates')
        // Every column: `exams` is absent until migration 059, and naming it would fail the whole read.
        .select('*')
        .order('issued_at', { ascending: false });
      if (!live) return;
      setState(
        error || !data
          ? { loading: false, failed: true, certificates: [] }
          : {
              loading: false,
              failed: false,
              certificates: data.map((r) => ({ id: r.id, issuedAt: r.issued_at, lessonCount: r.lesson_count, levelCount: parseCertificateExams(r.exams).length })),
            },
      );
    };
    void run();
    return () => {
      live = false;
    };
  }, [initialized, userId, version]);

  const issue = useCallback(async (name: string): Promise<{ id: string } | { error: IssueError }> => {
    if (!supabase) return { error: 'other' };
    setBusy(true);
    const { data, error } = await supabase.rpc('issue_certificate', { p_name: name });
    setBusy(false);
    if (error || typeof data !== 'string') return { error: issueErrorOf(error?.message ?? '') };
    setVersion((v) => v + 1);
    return { id: data };
  }, []);

  const remove = useCallback(async (id: string) => {
    if (!supabase) return false;
    setBusy(true);
    const { data, error } = await supabase.from('certificates').delete().eq('id', id).select('id');
    setBusy(false);
    if (error || !data || data.length === 0) return false;
    setVersion((v) => v + 1);
    return true;
  }, []);

  return { ...state, busy, issue, remove };
}
