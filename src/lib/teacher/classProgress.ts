/**
 * Class progress — pure helpers for the teacher class page (Espace enseignement,
 * phase 1). Turns the rows of the `get_class_progress` RPC (migration 036)
 * into one summary per student, and into a CSV export.
 *
 * Pure on purpose: no Supabase, no React, no clock (the caller passes `now`),
 * so every rule here is covered by `src/test/classProgress.test.ts`.
 *
 * Lesson ids in `progress.lesson_id` are `<moduleId>/<lessonId>` (see
 * ProgressContext.completeLesson). Ids that no longer exist in the curriculum
 * (a renamed lesson) are ignored rather than counted.
 */

import { currentLessonKey } from '@/app/data/movedLessons';

export interface ClassProgressRow {
  student_id: string;
  display_name: string;
  enrolled_at: string;
  lesson_id: string | null;
  completed_at: string | null;
  /** Set when the server replayed the learner's commands and certified the pass (migration 041/042). */
  verified_at?: string | null;
  verified_env?: string | null;
}

/** The slice of the curriculum this module needs (keeps tests independent of curriculum.ts). */
export interface CurriculumModuleShape {
  id: string;
  title: string;
  lessons: ReadonlyArray<{ id: string; title: string }>;
}

export interface NextLesson {
  moduleId: string;
  moduleTitle: string;
  lessonId: string;
  lessonTitle: string;
}

export interface StudentProgress {
  studentId: string;
  displayName: string;
  enrolledAt: string;
  completedLessons: number;
  /** Completed lessons the server also certified (replayed transcript). Always ≤ completedLessons. */
  verifiedLessons: number;
  totalLessons: number;
  completedModules: number;
  /** moduleId → number of completed lessons in that module. */
  perModule: Record<string, number>;
  /** ISO date of the most recent completion, or null if none. */
  lastActivity: string | null;
  /** Whole days since `lastActivity` (null when nothing completed yet). */
  daysSinceActivity: number | null;
  /** Whole days since the last completion, or since enrolment when nothing is completed yet. */
  daysIdle: number;
  /** First uncompleted lesson in curriculum order, null when everything is done. */
  nextLesson: NextLesson | null;
}

export interface ModuleClassSummary {
  moduleId: string;
  moduleTitle: string;
  lessonCount: number;
  /** Students who completed every lesson of the module. */
  studentsCompleted: number;
  /** Students with at least one lesson completed in the module, but not all. */
  studentsInProgress: number;
}

export interface ClassProgressSummary {
  students: StudentProgress[];
  modules: ModuleClassSummary[];
  totalLessons: number;
}

/** A student is flagged inactive after this many days without a completed lesson. */
export const INACTIVITY_DAYS = 7;

const DAY_MS = 86_400_000;

export function summarizeClassProgress(
  rows: ReadonlyArray<ClassProgressRow>,
  modules: ReadonlyArray<CurriculumModuleShape>,
  now: Date,
): ClassProgressSummary {
  const known = new Set<string>();
  for (const mod of modules) {
    for (const lesson of mod.lessons) known.add(`${mod.id}/${lesson.id}`);
  }
  const totalLessons = known.size;

  interface Acc {
    displayName: string;
    enrolledAt: string;
    done: Set<string>;
    verified: Set<string>;
    last: number | null;
  }
  const byStudent = new Map<string, Acc>();

  for (const row of rows) {
    let acc = byStudent.get(row.student_id);
    if (!acc) {
      acc = { displayName: row.display_name, enrolledAt: row.enrolled_at, done: new Set(), verified: new Set(), last: null };
      byStudent.set(row.student_id, acc);
    }
    const lessonKey = row.lesson_id && currentLessonKey(row.lesson_id);
    if (lessonKey && known.has(lessonKey)) {
      acc.done.add(lessonKey);
      if (row.verified_at) acc.verified.add(lessonKey);
      const t = row.completed_at ? Date.parse(row.completed_at) : NaN;
      if (!Number.isNaN(t) && (acc.last === null || t > acc.last)) acc.last = t;
    }
  }

  const students: StudentProgress[] = [];
  for (const [studentId, acc] of byStudent) {
    const perModule: Record<string, number> = {};
    let completedModules = 0;
    let nextLesson: NextLesson | null = null;
    for (const mod of modules) {
      let count = 0;
      for (const lesson of mod.lessons) {
        if (acc.done.has(`${mod.id}/${lesson.id}`)) {
          count += 1;
        } else if (!nextLesson) {
          nextLesson = { moduleId: mod.id, moduleTitle: mod.title, lessonId: lesson.id, lessonTitle: lesson.title };
        }
      }
      perModule[mod.id] = count;
      if (mod.lessons.length > 0 && count === mod.lessons.length) completedModules += 1;
    }
    const lastActivity = acc.last === null ? null : new Date(acc.last).toISOString();
    const daysSinceActivity =
      acc.last === null ? null : Math.max(0, Math.floor((now.getTime() - acc.last) / DAY_MS));
    const enrolled = Date.parse(acc.enrolledAt);
    const idleSince = acc.last ?? (Number.isNaN(enrolled) ? now.getTime() : enrolled);
    const daysIdle = Math.max(0, Math.floor((now.getTime() - idleSince) / DAY_MS));
    students.push({
      studentId,
      displayName: acc.displayName,
      enrolledAt: acc.enrolledAt,
      completedLessons: acc.done.size,
      verifiedLessons: acc.verified.size,
      totalLessons,
      completedModules,
      perModule,
      lastActivity,
      daysSinceActivity,
      daysIdle,
      nextLesson,
    });
  }

  students.sort(
    (a, b) => a.displayName.localeCompare(b.displayName, 'fr', { sensitivity: 'base' }) || a.studentId.localeCompare(b.studentId),
  );

  const moduleSummaries: ModuleClassSummary[] = modules.map((mod) => {
    let studentsCompleted = 0;
    let studentsInProgress = 0;
    for (const s of students) {
      const n = s.perModule[mod.id] ?? 0;
      if (mod.lessons.length > 0 && n === mod.lessons.length) studentsCompleted += 1;
      else if (n > 0) studentsInProgress += 1;
    }
    return { moduleId: mod.id, moduleTitle: mod.title, lessonCount: mod.lessons.length, studentsCompleted, studentsInProgress };
  });

  return { students, modules: moduleSummaries, totalLessons };
}

/**
 * True after INACTIVITY_DAYS days without a completed lesson, counted from the
 * last completion or, for a student who has done nothing yet, from enrolment
 * (a student who joined five minutes ago is not "to follow up").
 */
export function isInactive(student: StudentProgress): boolean {
  return student.daysIdle >= INACTIVITY_DAYS;
}

// ─── CSV export ──────────────────────────────────────────────────────────────

/**
 * One CSV cell. Every cell is quoted. A cell starting with a character a
 * spreadsheet would read as a formula (= + - @, tab, carriage return) is
 * prefixed with an apostrophe (OWASP "CSV injection"): display names come
 * from OAuth providers and are not trusted. Full-width look-alikes (＝ ＋ －
 * ＠) count too, and line breaks are flattened to a space so one student
 * stays on one line.
 */
export function csvCell(value: string | number): string {
  let text = String(value).replace(/[\r\n]+/g, ' ');
  if (/^[=+\-@\t\uFF1D\uFF0B\uFF0D\uFF20]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

/** YYYY-MM-DD in the teacher's own time zone (a 00:30 completion in Brussels stays on its day), empty when null. */
function isoDay(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The words of the export: column titles, and the name of the file. French unless the page says otherwise. */
export interface CsvLabels {
  student: string;
  enrolledOn: string;
  lessons: string;
  verified: string;
  totalLessons: string;
  modules: string;
  lastActivity: string;
  nextLesson: string;
  /** Between the title of a module and the title of a lesson. */
  titleSeparator: string;
  allDone: string;
  filePrefix: string;
  /** Used in the file name when the class name has no usable character. */
  fileFallback: string;
}

export const FRENCH_CSV_LABELS: CsvLabels = {
  student: 'Élève',
  enrolledOn: 'Inscrit le',
  lessons: 'Leçons réussies',
  verified: 'Dont vérifiées par le serveur',
  totalLessons: 'Leçons au total',
  modules: 'Modules terminés',
  lastActivity: 'Dernière activité',
  nextLesson: 'Prochaine leçon',
  titleSeparator: ' : ',
  allDone: 'Tout est terminé',
  filePrefix: 'progression',
  fileFallback: 'classe',
};

/**
 * CSV for spreadsheets set to French (Belgium, France): `;` separator, CRLF
 * line ends, UTF-8 with BOM so Excel opens the accents correctly.
 */
export function classProgressToCsv(summary: ClassProgressSummary, labels: CsvLabels = FRENCH_CSV_LABELS): string {
  const header = [
    labels.student,
    labels.enrolledOn,
    labels.lessons,
    labels.verified,
    labels.totalLessons,
    labels.modules,
    labels.lastActivity,
    labels.nextLesson,
    ...summary.modules.map((m) => `${m.moduleTitle} (/${m.lessonCount})`),
  ];
  const lines = [header.map(csvCell).join(';')];
  for (const s of summary.students) {
    lines.push(
      [
        s.displayName,
        isoDay(s.enrolledAt),
        s.completedLessons,
        s.verifiedLessons,
        s.totalLessons,
        s.completedModules,
        isoDay(s.lastActivity),
        s.nextLesson ? `${s.nextLesson.moduleTitle}${labels.titleSeparator}${s.nextLesson.lessonTitle}` : labels.allDone,
        ...summary.modules.map((m) => s.perModule[m.moduleId] ?? 0),
      ]
        .map(csvCell)
        .join(';'),
    );
  }
  return `\uFEFF${lines.join('\r\n')}\r\n`;
}

/** File name safe on every OS: letters, digits and dashes only. */
export function csvFileName(
  className: string,
  now: Date,
  labels: Pick<CsvLabels, 'filePrefix' | 'fileFallback'> = FRENCH_CSV_LABELS,
): string {
  const slug = className
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return `${labels.filePrefix}-${slug || labels.fileFallback}-${now.toISOString().slice(0, 10)}.csv`;
}
