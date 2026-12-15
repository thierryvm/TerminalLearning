/**
 * Assignments — pure helpers for a career path given as homework to a class
 * (Espace enseignement, phase 2, migration 040).
 *
 * What counts for an assignment is the path's key lessons (the lessons each
 * step of /parcours/<slug> links to), not every lesson of its modules. The
 * teacher's view reuses the rows of get_class_progress (migration 036); the
 * student's view reads their own progress. No Supabase, no React, no clock:
 * the caller passes `today`, so every rule is covered by assignments.test.ts.
 */
import type { CareerPath } from '@/app/data/careerPaths';
import type { ClassProgressRow } from './classProgress';

export const ASSIGNMENT_NOTE_MAX = 280;
export const MAX_OPEN_ASSIGNMENTS = 10;
export const MAX_TOTAL_ASSIGNMENTS = 200;
/** Latest due date, in days from today (same bound as migration 040). */
export const MAX_DUE_DAYS = 365;

export interface AssignmentLesson {
  moduleId: string;
  lessonId: string;
  /** `<moduleId>/<lessonId>`, the shape of progress.lesson_id. */
  key: string;
}

/** The key lessons of a path, in path order, without duplicates. */
export function assignmentLessons(path: CareerPath): AssignmentLesson[] {
  const seen = new Set<string>();
  const out: AssignmentLesson[] = [];
  for (const step of path.steps) {
    for (const lessonId of step.lessons) {
      const key = `${step.moduleId}/${lessonId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ moduleId: step.moduleId, lessonId, key });
    }
  }
  return out;
}

export interface StudentAssignmentProgress {
  studentId: string;
  displayName: string;
  done: number;
  total: number;
  /** First key lesson not done yet, in path order; null when all are done. */
  next: AssignmentLesson | null;
}

/** One line per enrolled student, in enrolment order (the RPC's order). */
export function classAssignmentProgress(rows: readonly ClassProgressRow[], path: CareerPath): StudentAssignmentProgress[] {
  const lessons = assignmentLessons(path);
  const byStudent = new Map<string, { displayName: string; done: Set<string> }>();
  for (const r of rows) {
    let s = byStudent.get(r.student_id);
    if (!s) {
      s = { displayName: r.display_name, done: new Set() };
      byStudent.set(r.student_id, s);
    }
    if (r.lesson_id) s.done.add(r.lesson_id);
  }
  return [...byStudent.entries()].map(([studentId, s]) => {
    const done = lessons.filter((l) => s.done.has(l.key)).length;
    return {
      studentId,
      displayName: s.displayName,
      done,
      total: lessons.length,
      next: lessons.find((l) => !s.done.has(l.key)) ?? null,
    };
  });
}

/** The student's own progress on a path, from their progress map. */
export function myAssignmentProgress(
  path: CareerPath,
  isDone: (moduleId: string, lessonId: string) => boolean,
): { done: number; total: number; next: AssignmentLesson | null } {
  const lessons = assignmentLessons(path);
  const left = lessons.filter((l) => !isDone(l.moduleId, l.lessonId));
  return { done: lessons.length - left.length, total: lessons.length, next: left[0] ?? null };
}

/** Whole days from `today` to a `YYYY-MM-DD` due date (negative once past). Both read as local dates. */
export function daysUntil(dueOn: string, today: Date): number {
  const [y, m, d] = dueOn.split('-').map(Number);
  const due = Date.UTC(y, m - 1, d);
  const now = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((due - now) / 86_400_000);
}

export function dueLabel(dueOn: string | null, today: Date): string {
  if (!dueOn) return 'Sans échéance';
  const days = daysUntil(dueOn, today);
  if (days < 0) return `Échéance dépassée de ${-days} jour${days < -1 ? 's' : ''}`;
  if (days === 0) return "À rendre aujourd'hui";
  if (days === 1) return 'À rendre demain';
  return `À rendre dans ${days} jours`;
}

/** `YYYY-MM-DD` of a local date, the value of an `<input type="date">`. */
export function isoDay(date: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

/** Long French date of a `YYYY-MM-DD` value, without time-zone drift. */
export function formatDueDay(dueOn: string): string {
  const [y, m, d] = dueOn.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}
