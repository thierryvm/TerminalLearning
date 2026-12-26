/** The manuals already fetched, and the language they are read in. Filled by loader.ts; empty on the server. */
import type { Manual, ManualLanguage } from './types';

const pages = new Map<string, Manual>();
let language: ManualLanguage = 'fr';

export const manualOf = (id: string): Manual | undefined => pages.get(id);
export const keepManual = (id: string, page: Manual): void => { pages.set(id, page); };
export const manualLanguage = (): ManualLanguage => language;
export const setManualLanguage = (to: ManualLanguage): void => { language = to; };
