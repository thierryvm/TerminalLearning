/**
 * The reminders of the lessons (data/reminders): what an exercise reuses from
 * earlier lessons is explained in the lesson, or reminded with a link.
 */
import { describe, it, expect } from 'vitest';
import { curriculum, getLessonById, type EnvId } from '../app/data/curriculum';
import { exerciseSteps } from '../app/data/exerciseSteps';
import { stepAnswer } from '../app/data/lessonSolutions';
import { currentLessonKey } from '../app/data/movedLessons';
import { ELSEWHERE } from '../app/data/elsewhere';
import { needs, REMINDER_NOTES, remindersOf, shownCommands } from '../app/data/reminders';

const SYSTEMS: readonly EnvId[] = ['linux', 'macos', 'windows'];
const exercises = SYSTEMS.flatMap((env) =>
  curriculum.flatMap((mod) => mod.lessons.filter((l) => l.exercise).map((lesson) => ({ env, mod, lesson, key: `${mod.id}/${lesson.id}` }))));
const answersOf = (key: string, env: EnvId): string[] => {
  const [moduleId, lessonId] = key.split('/');
  return exerciseSteps(getLessonById(moduleId, lessonId)!.exercise!).map((_, i) => stepAnswer(key, env, i) ?? '').filter(Boolean);
};
const codes = (text: string): string[] => [...text.matchAll(/`([^`]+)`/g)].map((m) => m[1]);

describe('reminders', () => {
  it('leaves no earlier notion of an answer without theory or reminder', () => {
    const missing = exercises.flatMap(({ env, mod, lesson, key }) => {
      const ids = new Set(remindersOf(mod.id, lesson.id, env).map((r) => r.id));
      const theory = shownCommands(lesson, env);
      return REMINDER_NOTES
        .filter((note) => note.id !== 'home' && note.lesson !== key && !ids.has(note.id) && answersOf(key, env).some((a) => needs(note, a, env)))
        .filter((note) => {
          const shown = note.shown ?? note.uses;
          const re = shown instanceof RegExp ? shown : (shown as Partial<Record<string, RegExp>>)[env] ?? (env === 'windows' ? undefined : (shown as { unix?: RegExp }).unix);
          return !re?.test(theory);
        })
        .map((note) => `${env} ${key} ${note.id}`);
    });
    expect(missing).toEqual([]);
  });

  it('never gives the answer', () => {
    const given = exercises.flatMap(({ env, mod, lesson, key }) => {
      const answers = answersOf(key, env);
      return remindersOf(mod.id, lesson.id, env).flatMap((r) =>
        [r.example, ...codes(r.text.fr), ...codes(r.text.en)]
          // A bare program name (`uptime`) is the notion itself: the exercise asks what to do with it.
          .filter((code) => /\s/.test(code) && answers.includes(code))
          .map((code) => `${env} ${key} ${code}`));
    });
    expect(given).toEqual([]);
  });

  it('sends to a lesson that exists', () => {
    for (const note of REMINDER_NOTES) {
      const [moduleId, lessonId] = note.lesson.split('/');
      expect(getLessonById(moduleId, lessonId), note.lesson).toBeDefined();
      expect(currentLessonKey(note.lesson)).toBe(note.lesson);
    }
  });

  it('shows the same codes in French and in English, and nothing of another system', () => {
    for (const { env, mod, lesson, key } of exercises) {
      for (const r of remindersOf(mod.id, lesson.id, env)) {
        const where = `${env} ${key} ${r.id}`;
        expect(codes(r.text.en), where).toEqual(codes(r.text.fr));
        for (const code of [r.example, ...codes(r.text.fr)]) {
          const home = ELSEWHERE.get(code.split(/\s/)[0].toLowerCase())?.home;
          expect(!home || home.includes({ linux: 'Linux', macos: 'macOS', windows: 'Windows' }[env]), `${where}: ${code}`).toBe(true);
        }
      }
    }
  });

  it('reminds of the home folder, `>` and nothing useless in the lesson that started it', () => {
    expect(remindersOf('depannage', 'fiche-du-poste', 'macos').map((r) => r.id)).toContain('home');
    expect(remindersOf('navigation', 'orientation', 'linux')).toEqual([]);
  });
});
