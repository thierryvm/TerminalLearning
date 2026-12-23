/**
 * LtiCoursePanel — on /app/lti once the account is linked (phase 4, lot 2b,
 * migration 053). A learner sees the class the Moodle course put them in; a
 * teacher links the course to one of their open classes. Everything comes
 * from the verified launch, never from the page.
 */
import { useRef, useState } from 'react';
import { Link } from 'react-router';

import { LTI_COURSE_COPY } from '@/app/i18n/lti';
import { useLocale } from '@/app/i18n/locale';
import { localizePath } from '@/app/i18n/paths';
import { useLtiCourse, type LinkCourseError } from '@/lib/hooks/useLtiCourse';
import { useTeacherClasses } from '@/lib/hooks/useTeacherClasses';
import { Button } from '../ui/button';

function TeacherChoice({
  currentId,
  busy,
  onPick,
}: {
  currentId: string | null;
  busy: boolean;
  onPick: (id: string) => void;
}) {
  const locale = useLocale();
  const t = LTI_COURSE_COPY[locale];
  const { classes, loading, error } = useTeacherClasses();
  if (loading) return null;
  if (error) return <p className="text-sm text-[var(--github-red)]">{t.classesFailed}</p>;
  const open = classes.filter((c) => !c.archived_at && c.id !== currentId);
  if (open.length === 0) {
    return currentId ? null : (
      <p className="text-sm text-[var(--github-text-secondary)]">
        {t.noClass}{' '}
        <Link className="underline text-[var(--github-text-primary)]" to={localizePath('/app/teacher', locale)}>
          {t.createClass}
        </Link>
      </p>
    );
  }
  return (
    <>
      {currentId && <p className="text-sm text-[var(--github-text-secondary)]">{t.teacherChange}</p>}
      <ul className="flex flex-wrap gap-2">
        {open.map((c) => (
          <li key={c.id}>
            <Button
              type="button"
              variant={currentId ? 'ghost-gh' : 'emerald-soft'}
              className="min-h-11 h-auto whitespace-normal text-left"
              disabled={busy}
              onClick={() => onPick(c.id)}
            >
              {t.linkTo.replace('{class}', () => c.name)}
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function LtiCoursePanel() {
  const locale = useLocale();
  const t = LTI_COURSE_COPY[locale];
  const { course, busy, linkCourse } = useLtiCourse();
  const [error, setError] = useState<LinkCourseError | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  if (!course) return null;
  const withClass = (s: string) => s.replace('{class}', () => course.className ?? '');

  let text: string;
  if (course.role === 'learner') {
    text =
      course.state === 'linked' ? withClass(t.learnerLinked) : course.state === 'not_member' ? t.learnerNotMember : t.learnerNotYet;
  } else if (course.state === 'not_a_teacher') text = t.notATeacher;
  else if (course.state === 'linked') text = withClass(t.teacherLinked);
  else if (course.state === 'elsewhere') text = t.teacherElsewhere;
  else text = t.teacherUnlinked;

  const canChoose = course.role === 'instructor' && (course.state === 'linked' || course.state === 'unlinked');

  return (
    <section aria-labelledby="lti-course-heading" className="flex flex-col gap-3 border-t border-[var(--github-border-primary)] pt-4">
      <h3
        id="lti-course-heading"
        ref={heading}
        tabIndex={-1}
        className="text-sm font-medium text-[var(--github-text-primary)] focus:outline-none"
      >
        {t.heading}
      </h3>
      <p className="text-sm text-[var(--github-text-secondary)] break-words" aria-live="polite">
        {text}
      </p>
      {canChoose && (
        <TeacherChoice
          currentId={course.state === 'linked' ? course.classId : null}
          busy={busy}
          onPick={async (id) => {
            const failed = await linkCourse(id);
            setError(failed);
            // The clicked button leaves the list: keep the keyboard on the panel.
            if (!failed) heading.current?.focus();
          }}
        />
      )}
      {error && (
        <p role="alert" className="text-sm text-[var(--github-red)]">
          {t.errors[error]}
        </p>
      )}
    </section>
  );
}
