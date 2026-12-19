/**
 * How a locked module is announced in the sidebar and on the dashboard, in
 * each language. A short count replaces the full list of prerequisites (a
 * beginner at 0 % used to see ten long "Finish A & B & C… to unlock" lines);
 * the full list stays in the tooltip and on the module's preview page.
 * Guarded by src/test/lockedModuleHint.test.tsx.
 */
import type { Locale } from './locale';
import type { Module } from '../data/curriculum';

/**
 * Every module still to finish before `moduleId`, prerequisites of
 * prerequisites included, in course order. A module's own list only names its
 * direct prerequisites (the last module lists one), which would tell a
 * beginner at 0 % "1 module first" when nine come first.
 */
export function modulesBefore(
  moduleId: string,
  modules: readonly Pick<Module, 'id' | 'title' | 'prerequisites'>[],
  isCompleted: (id: string) => boolean,
): string[] {
  const byId = new Map(modules.map((m) => [m.id, m]));
  const seen = new Set<string>();
  const visit = (id: string) => {
    for (const pre of byId.get(id)?.prerequisites ?? []) {
      if (seen.has(pre)) continue;
      seen.add(pre);
      visit(pre);
    }
  };
  visit(moduleId);
  return modules.filter((m) => seen.has(m.id) && !isCompleted(m.id)).map((m) => m.title);
}

export interface LockedModuleCopy {
  /** Short line under a locked module: "2 modules avant". */
  hint: (count: number) => string;
  /** Tooltip with the full list of what is still missing. */
  tooltip: (labels: string[]) => string;
  /**
   * Screen-reader-only words read after the visible title and level of a
   * locked module. They are appended to the visible text instead of replacing
   * it with an aria-label, so the accessible name always contains what is
   * shown (WCAG 2.5.3 Label in Name).
   */
  detail: (count: number) => string;
  /** Short level badge. */
  level: (level: number) => string;
}

const fr: LockedModuleCopy = {
  hint: (count) => (count === 1 ? '1 module avant' : `${count} modules avant`),
  tooltip: (labels) => `À terminer avant : ${labels.join(', ')}. Clique pour un aperçu.`,
  detail: (count) =>
    `— verrouillé, ${count === 1 ? '1 module' : `${count} modules`} avant. Ouvrir l'aperçu`,
  level: (level) => `Niv. ${level}`,
};

const en: LockedModuleCopy = {
  hint: (count) => (count === 1 ? '1 module first' : `${count} modules first`),
  tooltip: (labels) => `Finish first: ${labels.join(', ')}. Click for a preview.`,
  detail: (count) =>
    `— locked, ${count === 1 ? '1 module' : `${count} modules`} first. Open the preview`,
  level: (level) => `Lvl ${level}`,
};

export const LOCKED_MODULE_COPY: Record<Locale, LockedModuleCopy> = { fr, en };
