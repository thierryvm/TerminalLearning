import { describe, expect, it } from 'vitest';
import { curriculum } from '@/app/data/curriculum';
import { EXAM_INDEX } from '@/app/data/exams/examIndex';
import { groupCertificateLessons, isCertificateId, parseCertificateExams, parseCertificateLessons } from '@/lib/certificates';
import { issueErrorOf } from '@/lib/hooks/useMyCertificates';

const first = curriculum[0];
const second = curriculum[1];

describe('certificates (migration 044)', () => {
  it('keeps only well-formed lessons from the database', () => {
    expect(
      parseCertificateLessons([
        { lesson: `${first.id}/${first.lessons[0].id}`, env: 'linux' },
        { lesson: 'not a lesson', env: 'linux' },
        { lesson: `${first.id}/${first.lessons[1].id}`, env: 'amiga' },
        'junk',
        null,
      ]),
    ).toEqual([
      { lesson: `${first.id}/${first.lessons[0].id}`, env: 'linux' },
      { lesson: `${first.id}/${first.lessons[1].id}`, env: null },
    ]);
    expect(parseCertificateLessons({ lesson: 'x/y' })).toEqual([]);
  });

  it('keeps the levels the site knows, in the order of the levels', () => {
    expect(parseCertificateExams([
      { exam: 'data-n2', env: 'linux', on: '2026-12-22' },
      { exam: 'fondations', env: 'amiga', on: '22/12/2026' },
      { exam: 'metier-disparu-n2', env: 'linux', on: '2026-12-22' },
      null,
    ])).toEqual([{ exam: 'fondations', env: null, on: null }, { exam: 'data-n2', env: 'linux', on: '2026-12-22' }]);
    expect(parseCertificateExams(undefined)).toEqual([]);
    const all = EXAM_INDEX.map((e) => ({ exam: e.id, env: 'linux', on: '2026-12-22' }));
    expect(parseCertificateExams(all)).toHaveLength(EXAM_INDEX.length);
  });

  it('groups by module in the order of the course and drops lessons the course no longer has', () => {
    const grouped = groupCertificateLessons(
      [
        { lesson: `${second.id}/${second.lessons[0].id}`, env: 'windows' },
        { lesson: `${first.id}/${first.lessons[0].id}`, env: 'linux' },
        { lesson: `${first.id}/lecon-disparue`, env: 'linux' },
      ],
      curriculum,
      (_mod, lessonId) => lessonId,
    );
    expect(grouped.map((m) => m.moduleId)).toEqual([first.id, second.id]);
    expect(grouped[0].lessons).toEqual([{ lessonId: first.lessons[0].id, title: first.lessons[0].id, env: 'linux' }]);
    expect(grouped[0].total).toBe(first.lessons.length);
  });

  it('accepts only an id shaped like the database issues them', () => {
    expect(isCertificateId('0f8fad5b-d9cb-469f-a165-70867728950e')).toBe(true);
    expect(isCertificateId('0F8FAD5B-D9CB-469F-A165-70867728950E')).toBe(false);
    expect(isCertificateId("1' or '1'='1")).toBe(false);
    expect(isCertificateId(undefined)).toBe(false);
  });

  it('reads the reason of a refused issue from the database message', () => {
    expect(issueErrorOf('no lesson verified by the server yet')).toBe('no-verified');
    expect(issueErrorOf('a name of 1 to 80 characters is needed')).toBe('no-name');
    expect(issueErrorOf('at most 3 certificates a day')).toBe('limit');
    expect(issueErrorOf('at most 10 certificates: delete an old one first')).toBe('limit');
    expect(issueErrorOf('JWT expired')).toBe('other');
  });
});
