/**
 * An épreuve: a scenario drawn from a seed, tasks without any command, and a
 * grade read on the final state of the terminal. `defineExam` hides the type
 * of the scenario, so the page and the server handle every épreuve the same way.
 */
import type { Locale } from '@/app/i18n/locale';
import type { CompetencyLevel } from '../competencies';
import { onDiskOf } from '../commands/gitTree';
import type { TerminalEnv, TerminalState } from '../commands/types';

export interface TaskHelp {
  /** Lessons to review, as `module/lesson`. */
  review: string[];
  /** Explains the idea, never gives the command. */
  hint: Record<Locale, string>;
}

export interface ExamTask<S> {
  id: string;
  competency: string;
  /** The system matters only when the statement names one of its commands. */
  text: Record<Locale, (s: S, env: TerminalEnv) => string>;
  check: (state: TerminalState, s: S, env: TerminalEnv) => boolean;
}

export interface ExamSpec<S extends { site: string }> {
  /** `fondations`, or `<parcours>-n2` / `<parcours>-n3` (migration 051 checks the shape). */
  id: string;
  /** The career path it belongs to; null for the shared Foundations. */
  pathSlug: string | null;
  level: CompetencyLevel;
  /** Systems it can be taken on. A server exam is taken on Linux. */
  envs: readonly TerminalEnv[];
  title: Record<Locale, string>;
  intro: Record<Locale, string>;
  draw: (seed: string) => S;
  start: (base: TerminalState, s: S, env: TerminalEnv) => TerminalState;
  tasks: readonly ExamTask<S>[];
  help: Record<string, TaskHelp>;
}

export interface ExamGrade {
  passed: boolean;
  /** Ids of the tasks met. */
  met: string[];
}

/** One attempt: the scenario of a seed, on one system. */
export interface ExamRun {
  site: string;
  tasks: ReadonlyArray<{ id: string; text: Record<Locale, string> }>;
  start: (base: TerminalState) => TerminalState;
  grade: (state: TerminalState) => ExamGrade;
}

export interface Exam extends Pick<ExamSpec<{ site: string }>, 'id' | 'pathSlug' | 'level' | 'envs' | 'title' | 'intro' | 'help'> {
  taskIds: readonly string[];
  /** Competencies its tasks check. */
  competencies: readonly string[];
  open: (seed: string, env: TerminalEnv) => ExamRun;
}

export function defineExam<S extends { site: string }>(spec: ExamSpec<S>): Exam {
  const { draw, start, tasks, ...rest } = spec;
  return {
    ...rest,
    taskIds: tasks.map((t) => t.id),
    competencies: [...new Set(tasks.map((t) => t.competency))],
    open: (seed, env) => {
      const s = draw(seed);
      return {
        site: s.site,
        tasks: tasks.map((t) => ({ id: t.id, text: { fr: t.text.fr(s, env), en: t.text.en(s, env) } })),
        start: (base) => start(base, s, env),
        grade: (state) => {
          const met = onDiskOf(env, () => tasks.filter((t) => t.check(state, s, env)).map((t) => t.id));
          return { passed: met.length === tasks.length, met };
        },
      };
    },
  };
}

/** The seed of one attempt, bound to the account: an answer written for one draw fails on another. A script general enough for every draw still passes. */
export const seedOf = (examId: string, userId: string, attempt: number): string => `${examId}:${userId}:${attempt}`;
