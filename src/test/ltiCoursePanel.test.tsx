/**
 * LtiCoursePanel (phase 4, lot 2b, migration 053): what /app/lti says about
 * the Moodle course once the account is linked, in both languages. The rules
 * (who links, who is enrolled) are tested against Postgres (053).
 */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { LTI_COURSE_COPY } from '@/app/i18n/lti';
import { LocaleProvider, type Locale } from '@/app/i18n/locale';
import { linkCourseErrorOf, type LinkCourseError } from '@/lib/hooks/useLtiCourse';

const course = vi.hoisted(() => ({ state: null as unknown }));
const teacher = vi.hoisted(() => ({ classes: [] as unknown[], error: null as Error | null }));
vi.mock('@/lib/hooks/useLtiCourse', async (orig) => ({
  ...(await orig<typeof import('@/lib/hooks/useLtiCourse')>()),
  useLtiCourse: () => course.state,
}));
vi.mock('@/lib/hooks/useTeacherClasses', () => ({ useTeacherClasses: () => ({ classes: teacher.classes, loading: false, error: teacher.error }) }));

const { LtiCoursePanel } = await import('../app/components/lti/LtiCoursePanel');

const CLASS = (id: string, name: string, archived = false) => ({ id, name, archived_at: archived ? '2026-12-01' : null });

function renderPanel(locale: Locale, c: unknown, linkCourse = vi.fn(async (): Promise<LinkCourseError | null> => null)) {
  course.state = { course: c, busy: false, linkCourse };
  render(
    <MemoryRouter>
      <LocaleProvider locale={locale}>
        <LtiCoursePanel />
      </LocaleProvider>
    </MemoryRouter>,
  );
  return linkCourse;
}

afterEach(() => {
  cleanup();
  teacher.error = null;
});

describe('LtiCoursePanel', () => {
  it('says nothing for a launch without a course', () => {
    renderPanel('fr', null);
    expect(screen.queryByText(LTI_COURSE_COPY.fr.heading)).toBeNull();
  });

  it.each(['fr', 'en'] as const)('tells a learner which class the course put them in (%s)', (locale) => {
    renderPanel(locale, { role: 'learner', state: 'linked', className: 'Bash 101', classId: 'c1' });
    expect(screen.getByText(LTI_COURSE_COPY[locale].learnerLinked.replace('{class}', 'Bash 101'))).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('tells a learner when the course is not linked yet, with no button', () => {
    renderPanel('fr', { role: 'learner', state: 'not_linked_yet', className: null, classId: null });
    expect(screen.getByText(LTI_COURSE_COPY.fr.learnerNotYet)).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it.each(['fr', 'en'] as const)('lets a teacher link the course to one of their open classes (%s)', async (locale) => {
    const t = LTI_COURSE_COPY[locale];
    teacher.classes = [CLASS('c1', 'Bash 101'), CLASS('c2', 'Vieille', true)];
    const link = renderPanel(locale, { role: 'instructor', state: 'unlinked', className: null, classId: null });
    expect(screen.getByText(t.teacherUnlinked)).toBeTruthy();
    expect(screen.queryByRole('button', { name: t.linkTo.replace('{class}', 'Vieille') })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: t.linkTo.replace('{class}', 'Bash 101') }));
    await waitFor(() => expect(link).toHaveBeenCalledWith('c1'));
  });

  it('offers only the other classes once linked, and words a refusal', async () => {
    teacher.classes = [CLASS('c1', 'Bash 101'), CLASS('c3', 'Réseau')];
    renderPanel('fr', { role: 'instructor', state: 'linked', className: 'Bash 101', classId: 'c1' }, vi.fn(async (): Promise<LinkCourseError | null> => 'course_linked_elsewhere'));
    expect(screen.queryByRole('button', { name: /Bash 101/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: LTI_COURSE_COPY.fr.linkTo.replace('{class}', 'Réseau') }));
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe(LTI_COURSE_COPY.fr.errors.course_linked_elsewhere));
  });

  it('never names another teacher\'s class and offers no choice', () => {
    teacher.classes = [CLASS('c1', 'Bash 101')];
    renderPanel('fr', { role: 'instructor', state: 'elsewhere', className: null, classId: null });
    expect(screen.getByText(LTI_COURSE_COPY.fr.teacherElsewhere)).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('points a teacher without an open class to the class page', () => {
    teacher.classes = [];
    renderPanel('fr', { role: 'instructor', state: 'unlinked', className: null, classId: null });
    expect(screen.getByRole('link', { name: LTI_COURSE_COPY.fr.createClass }).getAttribute('href')).toBe('/app/teacher');
  });

  it('tells a learner removed from the class how to rejoin, without naming it', () => {
    renderPanel('fr', { role: 'learner', state: 'not_member', className: null, classId: null });
    expect(screen.getByText(LTI_COURSE_COPY.fr.learnerNotMember)).toBeTruthy();
  });

  it('tells a Moodle instructor without a teacher account why there is no choice', () => {
    teacher.classes = [CLASS('c1', 'Bash 101')];
    renderPanel('en', { role: 'instructor', state: 'not_a_teacher', className: null, classId: null });
    expect(screen.getByText(LTI_COURSE_COPY.en.notATeacher)).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('does not claim there is no class when the classes failed to load', () => {
    teacher.classes = [];
    teacher.error = new Error('network');
    renderPanel('fr', { role: 'instructor', state: 'unlinked', className: null, classId: null });
    expect(screen.getByText(LTI_COURSE_COPY.fr.classesFailed)).toBeTruthy();
    expect(screen.queryByText(LTI_COURSE_COPY.fr.noClass, { exact: false })).toBeNull();
  });

  it('keeps the keyboard on the panel after linking', async () => {
    teacher.classes = [CLASS('c1', 'Bash 101')];
    renderPanel('fr', { role: 'instructor', state: 'unlinked', className: null, classId: null });
    fireEvent.click(screen.getByRole('button', { name: LTI_COURSE_COPY.fr.linkTo.replace('{class}', 'Bash 101') }));
    await waitFor(() => expect(document.activeElement?.id).toBe('lti-course-heading'));
  });

  it('reads only the fixed database codes', () => {
    expect(linkCourseErrorOf('lti: not_your_class')).toBe('not_your_class');
    expect(linkCourseErrorOf('lti: course_of_another_school')).toBe('course_of_another_school');
    expect(linkCourseErrorOf('something else: <b>x</b>')).toBe('other');
  });
});
