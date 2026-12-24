/**
 * useCertificate — one certificate, read through verify_certificate(id)
 * (migration 044). Works without an account: the link is the proof.
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { isCertificateId, parseCertificateExams, parseCertificateLessons, type CertificateExam, type CertificateLesson } from '@/lib/certificates';

export interface Certificate {
  holderName: string;
  issuedAt: string;
  lessonCount: number;
  lessons: CertificateLesson[];
  /** Levels of the career paths (migration 059). */
  exams: CertificateExam[];
}

export type CertificateState =
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'error' }
  | { status: 'ready'; certificate: Certificate };

export function useCertificate(id: string | undefined): CertificateState {
  const [state, setState] = useState<{ id: string | undefined; value: CertificateState }>({ id: undefined, value: { status: 'loading' } });

  useEffect(() => {
    if (!isCertificateId(id)) return;
    let live = true;
    const run = async () => {
      if (!supabase) {
        if (live) setState({ id, value: { status: 'error' } });
        return;
      }
      const { data, error } = await supabase.rpc('verify_certificate', { p_id: id });
      if (!live) return;
      if (error) {
        setState({ id, value: { status: 'error' } });
        return;
      }
      const row = data?.[0];
      setState({
        id,
        value: row
          ? {
              status: 'ready',
              certificate: {
                holderName: row.holder_name,
                issuedAt: row.issued_at,
                lessonCount: row.lesson_count,
                lessons: parseCertificateLessons(row.lessons),
                exams: parseCertificateExams(row.exams),
              },
            }
          : { status: 'not-found' },
      });
    };
    void run();
    return () => {
      live = false;
    };
  }, [id]);

  // A malformed id is an unknown certificate; a new id waits for its own answer.
  if (!isCertificateId(id)) return { status: 'not-found' };
  return state.id === id ? state.value : { status: 'loading' };
}
