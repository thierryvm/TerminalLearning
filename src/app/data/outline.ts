import type { Lesson, Module } from './curriculum';

export type LessonOutline = Pick<Lesson, 'id' | 'title' | 'description' | 'addedLater'>;
export type ModuleOutline = Omit<Module, 'lessons'> & { lessons: LessonOutline[] };

/** Plain data only: the result is written as JSON in the production build. */
export function outlineOf(modules: readonly Module[]): ModuleOutline[] {
  return modules.map(({ lessons, ...mod }) => ({
    ...mod,
    lessons: lessons.map(({ id, title, description, addedLater }) => ({ id, title, description, ...(addedLater && { addedLater }) })),
  }));
}
