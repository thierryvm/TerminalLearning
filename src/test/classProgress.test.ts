import { describe, expect, it } from 'vitest';
import {
  classProgressToCsv,
  csvCell,
  csvFileName,
  isInactive,
  summarizeClassProgress,
  type ClassProgressRow,
  type CurriculumModuleShape,
} from '@/lib/teacher/classProgress';
import { curriculum } from '@/app/data/curriculum';

const MODULES: CurriculumModuleShape[] = [
  { id: 'nav', title: 'Navigation', lessons: [{ id: 'pwd', title: 'pwd' }, { id: 'ls', title: 'ls' }] },
  { id: 'files', title: 'Fichiers', lessons: [{ id: 'touch', title: 'touch' }] },
];

const NOW = new Date('2026-12-14T12:00:00Z');

function row(student: string, name: string, lesson: string | null, at: string | null): ClassProgressRow {
  return { student_id: student, display_name: name, enrolled_at: '2026-12-01T08:00:00Z', lesson_id: lesson, completed_at: at };
}

describe('summarizeClassProgress', () => {
  it('counts the lessons the server verified, never more than the completed ones (brique 3)', () => {
    const summary = summarizeClassProgress(
      [
        { ...row('s1', 'Alice', 'nav/pwd', '2026-12-10T10:00:00Z'), verified_at: '2026-12-10T10:00:01Z', verified_env: 'linux' },
        { ...row('s1', 'Alice', 'nav/ls', '2026-12-12T10:00:00Z'), verified_at: null },
        { ...row('s1', 'Alice', 'old/gone', '2026-12-12T10:00:00Z'), verified_at: '2026-12-12T10:00:01Z' },
        row('s2', 'Bob', 'nav/pwd', '2026-12-11T10:00:00Z'),
      ],
      MODULES,
      NOW,
    );
    const [alice, bob] = summary.students;
    expect(alice.completedLessons).toBe(2);
    expect(alice.verifiedLessons).toBe(1);
    expect(bob.verifiedLessons).toBe(0);
    const csv = classProgressToCsv(summary).split('\r\n');
    expect(csv[0]).toContain('"Dont vérifiées par le serveur"');
    expect(csv[1]).toMatch(/^"Alice";"[^"]*";"2";"1";"3";/);
  });

  it('counts lessons and modules per student and finds the next lesson', () => {
    const summary = summarizeClassProgress(
      [
        row('s1', 'Alice', 'nav/pwd', '2026-12-10T10:00:00Z'),
        row('s1', 'Alice', 'nav/ls', '2026-12-12T10:00:00Z'),
        row('s2', 'Bob', null, null),
      ],
      MODULES,
      NOW,
    );
    expect(summary.totalLessons).toBe(3);
    const [alice, bob] = summary.students;
    expect(alice.displayName).toBe('Alice');
    expect(alice.completedLessons).toBe(2);
    expect(alice.completedModules).toBe(1);
    expect(alice.perModule).toEqual({ nav: 2, files: 0 });
    expect(alice.lastActivity).toBe('2026-12-12T10:00:00.000Z');
    expect(alice.daysSinceActivity).toBe(2);
    expect(alice.nextLesson).toEqual({ moduleId: 'files', moduleTitle: 'Fichiers', lessonId: 'touch', lessonTitle: 'touch' });
    expect(bob.completedLessons).toBe(0);
    expect(bob.lastActivity).toBeNull();
    expect(bob.nextLesson?.lessonId).toBe('pwd');
  });

  it('ignores lesson ids that are not in the curriculum', () => {
    const summary = summarizeClassProgress([row('s1', 'Alice', 'old-module/gone', '2026-12-13T10:00:00Z')], MODULES, NOW);
    expect(summary.students[0].completedLessons).toBe(0);
    expect(summary.students[0].lastActivity).toBeNull();
  });

  it('reports a finished student with no next lesson', () => {
    const summary = summarizeClassProgress(
      ['nav/pwd', 'nav/ls', 'files/touch'].map((l) => row('s1', 'Alice', l, '2026-12-13T10:00:00Z')),
      MODULES,
      NOW,
    );
    expect(summary.students[0].completedModules).toBe(2);
    expect(summary.students[0].nextLesson).toBeNull();
  });

  it('summarises each module for the whole class', () => {
    const summary = summarizeClassProgress(
      [
        row('s1', 'Alice', 'nav/pwd', '2026-12-13T10:00:00Z'),
        row('s1', 'Alice', 'nav/ls', '2026-12-13T10:00:00Z'),
        row('s2', 'Bob', 'nav/pwd', '2026-12-13T10:00:00Z'),
      ],
      MODULES,
      NOW,
    );
    expect(summary.modules[0]).toMatchObject({ moduleId: 'nav', studentsCompleted: 1, studentsInProgress: 1 });
    expect(summary.modules[1]).toMatchObject({ moduleId: 'files', studentsCompleted: 0, studentsInProgress: 0 });
  });

  it('sorts students by name, French collation', () => {
    const summary = summarizeClassProgress(
      [row('s1', 'Zoé', null, null), row('s2', 'émile', null, null), row('s3', 'Adam', null, null)],
      MODULES,
      NOW,
    );
    expect(summary.students.map((s) => s.displayName)).toEqual(['Adam', 'émile', 'Zoé']);
  });

  it('works with the real curriculum ids', () => {
    const first = curriculum[0];
    const lessonKey = `${first.id}/${first.lessons[0].id}`;
    const summary = summarizeClassProgress([row('s1', 'Alice', lessonKey, '2026-12-13T10:00:00Z')], curriculum, NOW);
    expect(summary.students[0].completedLessons).toBe(1);
    expect(summary.totalLessons).toBe(curriculum.reduce((n, m) => n + m.lessons.length, 0));
  });
});

describe('isInactive', () => {
  it('counts idle days from the last completion, or from enrolment when nothing is done', () => {
    const students = summarizeClassProgress(
      [
        row('s1', 'A', 'nav/pwd', '2026-12-07T12:00:00Z'),
        row('s2', 'B', 'nav/pwd', '2026-12-08T12:00:01Z'),
        row('s3', 'C', null, null),
        { student_id: 's4', display_name: 'D', enrolled_at: '2026-12-14T11:55:00Z', lesson_id: null, completed_at: null },
      ],
      MODULES,
      NOW,
    ).students;
    // s3 enrolled 2026-12-01 (13 days, nothing done); s4 enrolled 5 minutes ago.
    expect(students.map(isInactive)).toEqual([true, false, true, false]);
  });
});

describe('CSV export', () => {
  it('neutralises spreadsheet formulas and escapes quotes', () => {
    expect(csvCell('=HYPERLINK("http://evil")')).toBe('"\'=HYPERLINK(""http://evil"")"');
    expect(csvCell('+1')).toBe('"\'+1"');
    expect(csvCell('-2')).toBe('"\'-2"');
    expect(csvCell('@cmd')).toBe('"\'@cmd"');
    expect(csvCell('Alice')).toBe('"Alice"');
    expect(csvCell(3)).toBe('"3"');
    expect(csvCell('＝1+1')).toBe('"\'＝1+1"');
    expect(csvCell('Al\nice')).toBe('"Al ice"');
  });

  it('writes a BOM, a header and one line per student', () => {
    const summary = summarizeClassProgress([row('s1', 'Alice', 'nav/pwd', '2026-12-13T10:00:00Z')], MODULES, NOW);
    const csv = classProgressToCsv(summary);
    expect(csv.startsWith('﻿')).toBe(true);
    const lines = csv.slice(1).trimEnd().split('\r\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain('"Navigation (/2)"');
    expect(lines[1]).toBe('"Alice";"2026-12-01";"1";"0";"3";"0";"2026-12-13";"Navigation : ls";"1";"0"');
  });

  it('builds a safe file name', () => {
    expect(csvFileName('Rhéto B — Info / 2026', NOW)).toBe('progression-rheto-b-info-2026-2026-12-14.csv');
    expect(csvFileName('***', NOW)).toBe('progression-classe-2026-12-14.csv');
  });
});
