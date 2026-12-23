/**
 * useLtiCourse — after a Moodle launch is linked (/app/lti), what the launch
 * says about its course (migration 053): a learner sees the class they were
 * enrolled in, a teacher links the course to one of their open classes.
 * The database decides everything from the verified launch; this hook reports.
 */
import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export type LtiCourseState = 'linked' | 'unlinked' | 'not_a_teacher' | 'elsewhere' | 'not_linked_yet' | 'not_member';

export interface LtiCourse {
  role: 'instructor' | 'learner';
  state: LtiCourseState;
  className: string | null;
  classId: string | null;
}

/** Why linking the course failed, from the database's fixed codes. */
export type LinkCourseError = 'no_course_launch' | 'not_a_teacher' | 'not_your_class' | 'course_linked_elsewhere' | 'other';

export function linkCourseErrorOf(message: string): LinkCourseError {
  const m = /lti: ([a-z_]+)/.exec(message);
  const code = m?.[1];
  return code === 'no_course_launch' || code === 'not_a_teacher' || code === 'not_your_class' || code === 'course_linked_elsewhere'
    ? code
    : 'other';
}

export function useLtiCourse() {
  const [course, setCourse] = useState<LtiCourse | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let live = true;
    void supabase.rpc('get_my_lti_course').then(({ data, error }) => {
      // A failed read keeps what is shown; the page stays usable without it.
      if (!live || error || !data) return;
      const row = data[0];
      setCourse(row ? { role: row.course_role, state: row.state, className: row.class_name, classId: row.class_id } : null);
    });
    return () => {
      live = false;
    };
  }, []);

  const linkCourse = useCallback(async (classId: string): Promise<LinkCourseError | null> => {
    if (!supabase) return 'other';
    setBusy(true);
    const { data, error } = await supabase.rpc('link_lti_course', { p_class_id: classId });
    setBusy(false);
    if (error) return linkCourseErrorOf(error.message);
    const row = data?.[0];
    if (!row) return 'other';
    setCourse({ role: 'instructor', state: 'linked', className: row.class_name, classId: row.class_id });
    return null;
  }, []);

  return { course, busy, linkCourse };
}
