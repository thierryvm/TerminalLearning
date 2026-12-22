/** Module « Personnaliser son terminal » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';
import { PERSONNALISER_INVITE_EN } from './personnaliser-invite';
import { PERSONNALISER_THEMES_EN } from './personnaliser-themes';
import { THEME_PERSO_EN } from './personnaliser-theme-perso';

export const PERSONNALISER_EN: ModuleBody = {
  description: 'Shortcuts, prompt, themes, colours: a terminal you like, on Linux, macOS and Windows',
  lessons: {
    ...PERSONNALISER_INVITE_EN,
    ...PERSONNALISER_THEMES_EN,
    ...THEME_PERSO_EN,
  },
};
