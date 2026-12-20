import { describe, expect, it } from 'vitest';
import { curriculum } from '@/app/data/curriculum';
import { FOUNDATIONS_TASKS, drawFoundations, examSeed } from '@/app/data/exams/fondations';
import { FOUNDATIONS_HELP, helpLevel } from '@/app/data/exams/fondationsHelp';
import { foundationsSolution } from './examFoundations.fixtures';

describe('aides de l’épreuve Fondations', () => {
  it('chaque tâche a une aide, et seulement les tâches', () => {
    expect(Object.keys(FOUNDATIONS_HELP).sort()).toEqual(FOUNDATIONS_TASKS.map((t) => t.id).sort());
  });

  it('chaque leçon à revoir existe dans le curriculum', () => {
    for (const [task, help] of Object.entries(FOUNDATIONS_HELP)) {
      expect(help.review.length, task).toBeGreaterThan(0);
      for (const ref of help.review) {
        const [m, l] = ref.split('/');
        const lesson = curriculum.find((mod) => mod.id === m)?.lessons.find((x) => x.id === l);
        expect(lesson, `${task} → ${ref}`).toBeDefined();
      }
    }
  });

  it('un coup de pouce ne donne jamais la commande attendue', () => {
    const commands = new Set<string>();
    for (const env of ['linux', 'macos', 'windows'] as const) {
      for (const line of foundationsSolution(drawFoundations(examSeed('u', 0)), env)) {
        for (const word of line.split(/[\s|>()]+/)) if (/^[A-Za-z][\w-]+$/.test(word)) commands.add(word.toLowerCase());
      }
    }
    // Words of the tasks themselves (file names, ERREUR…) may appear in a nudge.
    const allowed = new Set(['livraison', 'docs', 'vieux', 'erreur', 'consignes', 'journal', 'log', 'txt', 'src']);
    for (const [task, help] of Object.entries(FOUNDATIONS_HELP)) {
      for (const text of Object.values(help.hint)) {
        const words = text.toLowerCase().split(/[^a-z0-9_-]+/);
        const leaked = words.filter((w) => commands.has(w) && !allowed.has(w));
        expect(leaked, `${task}: ${text}`).toEqual([]);
      }
    }
  });

  it('les aides se débloquent par essais ratés ou par le temps', () => {
    expect(helpLevel(0, 0)).toBe(0);
    expect(helpLevel(1, 0)).toBe(1);
    expect(helpLevel(0, 5)).toBe(1);
    expect(helpLevel(2, 0)).toBe(2);
    expect(helpLevel(0, 10)).toBe(2);
  });
});
