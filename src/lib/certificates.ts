/**
 * Certificates (Espace enseignement, phase 3, brique 4, migration 044): a
 * frozen copy of the lessons the server verified for a learner. Pure helpers,
 * covered by src/test/certificates.test.ts.
 */
import type { ModuleOutline } from '@/app/data/outline';
import { EXAM_INDEX } from '@/app/data/exams/examIndex';
import { currentLessonKey } from '@/app/data/movedLessons';

export type VerifiedEnv = 'linux' | 'macos' | 'windows';

export interface CertificateLesson {
  lesson: string;
  env: VerifiedEnv | null;
}

/** One level of a career path: the exam the server recorded, and the day. */
export interface CertificateExam {
  exam: string;
  env: VerifiedEnv | null;
  on: string | null;
}

export interface CertificateModule {
  moduleId: string;
  module: ModuleOutline;
  total: number;
  lessons: { lessonId: string; title: string; env: VerifiedEnv | null }[];
}

const ENVS: readonly string[] = ['linux', 'macos', 'windows'];

/** The `lessons` column as the database returns it, cleaned: never trust its shape. */
export function parseCertificateLessons(raw: unknown): CertificateLesson[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((item): CertificateLesson[] => {
    if (typeof item !== 'object' || item === null) return [];
    const { lesson, env } = item as Record<string, unknown>;
    if (typeof lesson !== 'string' || !/^[a-z0-9-]+\/[a-z0-9-]+$/.test(lesson)) return [];
    return [{
      lesson,
      env: typeof env === 'string' && ENVS.includes(env) ? (env as VerifiedEnv) : null,
    }];
  });
}

/** The `exams` column (migration 059); absent on a database without it. An exam the site no longer has is left out. */
export function parseCertificateExams(raw: unknown): CertificateExam[] {
  if (!Array.isArray(raw)) return [];
  const known = new Map(raw.flatMap((item): [string, CertificateExam][] => {
    if (typeof item !== 'object' || item === null) return [];
    const { exam, env, on } = item as Record<string, unknown>;
    if (typeof exam !== 'string') return [];
    return [[exam, {
      exam,
      env: typeof env === 'string' && ENVS.includes(env) ? (env as VerifiedEnv) : null,
      on: typeof on === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(on) && !Number.isNaN(Date.parse(on)) ? on : null,
    }]];
  }));
  return EXAM_INDEX.flatMap((e) => known.get(e.id) ?? []);
}

/**
 * The certificate's lessons, grouped by module in the order of the course.
 * A lesson the course no longer has is left out (its id stays in the database).
 */
export function groupCertificateLessons(
  lessons: readonly CertificateLesson[],
  curriculum: readonly ModuleOutline[],
  title: (mod: ModuleOutline, lessonId: string) => string,
): CertificateModule[] {
  const byId = new Map(lessons.map((l) => [currentLessonKey(l.lesson), l]));
  return curriculum.flatMap((mod) => {
    const found = mod.lessons.flatMap((lesson) => {
      const hit = byId.get(`${mod.id}/${lesson.id}`);
      return hit ? [{ lessonId: lesson.id, title: title(mod, lesson.id), env: hit.env }] : [];
    });
    return found.length > 0 ? [{ moduleId: mod.id, module: mod, total: mod.lessons.length, lessons: found }] : [];
  });
}

/** A certificate id as issued by the database (gen_random_uuid). */
/** The date of a certificate, the same for every reader whatever their time zone. */
export function certificateDate(iso: string, dateLocale: string, long = false): string {
  return new Date(iso).toLocaleDateString(dateLocale, long ? { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' } : { timeZone: 'UTC' });
}

export function isCertificateId(value: string | undefined): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(value);
}
