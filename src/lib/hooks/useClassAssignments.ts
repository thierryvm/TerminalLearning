/**
 * useClassAssignments — the career paths given as homework to one class
 * (Espace enseignement, phase 2, migration 040), for its teacher.
 *
 *   give(slug, dueOn, note)  INSERT class_assignments (RLS: the class's teacher,
 *                            open class; trigger: one open per path, 10 max)
 *   close(id)                UPDATE archived_at (the trigger stamps the time)
 *
 * The server is the gate for every rule; this hook reads, reports success or a
 * French message, and refreshes its list after each action.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '@/app/context/AuthContext';
import { supabase } from '@/lib/supabase';
import { ASSIGNMENT_NOTE_MAX, MAX_OPEN_ASSIGNMENTS } from '@/lib/teacher/assignments';

export interface ClassAssignment {
  id: string;
  pathSlug: string;
  dueOn: string | null;
  note: string | null;
  createdAt: string;
}

export interface UseClassAssignmentsResult {
  loading: boolean;
  /** Open assignments, oldest first. */
  assignments: ClassAssignment[];
  busy: string | null;
  error: string | null;
  give: (pathSlug: string, dueOn: string | null, note: string) => Promise<boolean>;
  close: (id: string) => Promise<boolean>;
}

const GENERIC_ERROR = 'L’action n’a pas abouti. Vérifie ta connexion, puis réessaie.';
const LOAD_ERROR = 'Impossible de charger les devoirs de la classe.';
/** Postgres unique_violation: this path is already given and open. */
const PG_UNIQUE = '23505';
/** Postgres check_violation: too many open, or a due date in the past. */
const PG_CHECK = '23514';

function errorCode(e: unknown): string | undefined {
  return typeof e === 'object' && e !== null && 'code' in e ? String((e as { code: unknown }).code) : undefined;
}

export function useClassAssignments(classId: string | undefined): UseClassAssignmentsResult {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const seq = useRef(0);
  const [loading, setLoading] = useState(true);
  const [assignments, setAssignments] = useState<ClassAssignment[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    if (!supabase || !classId || !userId) {
      setAssignments([]);
      setLoading(false);
      return;
    }
    try {
      const { data, error: readError } = await supabase
        .from('class_assignments')
        .select('id, path_slug, due_on, note, created_at')
        .eq('class_id', classId)
        .is('archived_at', null)
        .order('created_at', { ascending: true });
      if (mine !== seq.current) return;
      if (readError) {
        setError(LOAD_ERROR);
        return;
      }
      setAssignments(
        (data ?? []).map((r) => ({ id: r.id, pathSlug: r.path_slug, dueOn: r.due_on, note: r.note, createdAt: r.created_at })),
      );
    } catch {
      if (mine === seq.current) setError(LOAD_ERROR);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [classId, userId]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- async fetch on mount, setState happens after await (external sync) */
    void load();
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [load]);

  const give = useCallback(
    async (pathSlug: string, dueOn: string | null, note: string) => {
      if (!supabase || !classId) return false;
      // Same rule as the server (migration 040): no control or text-direction characters.
      const clean = note.replace(/[\x01-\x09\x0B-\x1F\x7F\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '').trim();
      if (clean.length > ASSIGNMENT_NOTE_MAX) {
        setError(`La consigne fait au plus ${ASSIGNMENT_NOTE_MAX} caractères.`);
        return false;
      }
      setBusy('give');
      setError(null);
      try {
        const { error: insertError } = await supabase
          .from('class_assignments')
          .insert({ class_id: classId, path_slug: pathSlug, due_on: dueOn, note: clean || null })
          .select('id');
        if (insertError) {
          const code = errorCode(insertError);
          setError(
            code === PG_UNIQUE
              ? 'Ce parcours est déjà donné à cette classe.'
              : code === PG_CHECK
                ? `Vérifie l’échéance (d’aujourd’hui à un an), et qu’il reste de la place : ${MAX_OPEN_ASSIGNMENTS} devoirs ouverts au plus par classe.`
                : GENERIC_ERROR,
          );
          return false;
        }
        await load();
        return true;
      } catch {
        setError(GENERIC_ERROR);
        return false;
      } finally {
        setBusy(null);
      }
    },
    [classId, load],
  );

  const close = useCallback(
    async (id: string) => {
      if (!supabase) return false;
      setBusy(`close:${id}`);
      setError(null);
      try {
        const { data, error: updateError } = await supabase
          .from('class_assignments')
          .update({ archived_at: new Date().toISOString() })
          .eq('id', id)
          .select('id');
        // An UPDATE that RLS filters out touches 0 rows without an error.
        if (updateError || !data || data.length === 0) {
          setError(GENERIC_ERROR);
          return false;
        }
        await load();
        return true;
      } catch {
        setError(GENERIC_ERROR);
        return false;
      } finally {
        setBusy(null);
      }
    },
    [load],
  );

  return { loading, assignments, busy, error, give, close };
}
