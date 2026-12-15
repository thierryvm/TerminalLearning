/**
 * How a locked module is announced in the sidebar and on the dashboard, in
 * each language. A short count replaces the full list of prerequisites (a
 * beginner at 0 % used to see ten long "Finish A & B & C… to unlock" lines);
 * the full list stays in the tooltip and on the module's preview page.
 * Guarded by src/test/lockedModuleHint.test.tsx.
 */
import type { Locale } from './locale';

export interface LockedModuleCopy {
  /** Short line under a locked module: "2 modules avant". */
  hint: (count: number) => string;
  /** Tooltip with the full list of what is still missing. */
  tooltip: (labels: string[]) => string;
  /** Screen-reader label of a locked module row or card. */
  aria: (title: string, count: number) => string;
  /** Short level badge. */
  level: (level: number) => string;
}

const fr: LockedModuleCopy = {
  hint: (count) => (count <= 1 ? '1 module avant' : `${count} modules avant`),
  tooltip: (labels) => `À terminer avant : ${labels.join(', ')}. Clique pour un aperçu.`,
  aria: (title, count) =>
    `${title} — verrouillé, ${count <= 1 ? '1 module' : `${count} modules`} avant. Ouvrir l'aperçu`,
  level: (level) => `Niv. ${level}`,
};

const en: LockedModuleCopy = {
  hint: (count) => (count <= 1 ? '1 module first' : `${count} modules first`),
  tooltip: (labels) => `Finish first: ${labels.join(', ')}. Click for a preview.`,
  aria: (title, count) =>
    `${title} — locked, ${count <= 1 ? '1 module' : `${count} modules`} first. Open the preview`,
  level: (level) => `Lvl ${level}`,
};

export const LOCKED_MODULE_COPY: Record<Locale, LockedModuleCopy> = { fr, en };
