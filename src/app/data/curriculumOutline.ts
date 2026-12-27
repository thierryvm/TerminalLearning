/**
 * The curriculum without its lessons' content: ids, titles, order and
 * prerequisites. Every page that lists or counts lessons imports this file; only
 * the pages that show or check a lesson import ./curriculum (300 kB compressed).
 *
 * In a production build, scripts/vite-curriculum-outline.ts replaces this module
 * by its value, so the full curriculum stays out of these pages. Everywhere else
 * (tests, dev server, scripts), the code below runs as it is.
 */
import { curriculum } from './curriculum';
import { outlineOf, type ModuleOutline } from './outline';

export const curriculumOutline: ModuleOutline[] = outlineOf(curriculum);
