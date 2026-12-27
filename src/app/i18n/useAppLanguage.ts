import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Lesson, Module } from '../data/curriculum';
import { useLocale, type Locale } from './locale';
import { localizePath } from './paths';

type EnglishPack = typeof import('./englishPack');

/** Kept once loaded: going from one lesson to the next does not load it again. */
let english: EnglishPack | null = null;

/** Loads the English texts ahead of the first render, and says whether they arrived. Never rejects. */
export const preloadEnglish = (): Promise<boolean> => import('./englishPack').then((loaded) => { english = loaded; return true; }, () => false);

export interface AppLanguage {
  locale: Locale;
  /** False while the English texts are on their way: render a loader, never the French text. */
  ready: boolean;
  /** The lesson in the reader's language (same validators, steps and setup). */
  lesson: (moduleId: string, lesson: Lesson) => Lesson;
  /** The description of a module in the reader's language. */
  describe: (mod: Pick<Module, 'id' | 'description'>) => string;
  /** A message of the terminal (exercise feedback, notes), in the reader's language. */
  line: (text: string) => string;
  /** A line printed in answer to the command `typed`: what the learner wrote is never translated. */
  output: (text: string, typed: string) => string;
}

const FRENCH: AppLanguage = {
  locale: 'fr',
  ready: true,
  lesson: (_moduleId, lesson) => lesson,
  describe: (mod) => mod.description,
  line: (text) => text,
  output: (text) => text,
};

/**
 * The lessons and the terminal in the language of the page. French is what
 * the data holds, so it is ready at once; English is loaded the first time
 * an English page of the app is opened.
 */
export function useAppLanguage(): AppLanguage {
  const locale = useLocale();
  const [pack, setPack] = useState(english);
  useEffect(() => {
    if (locale !== 'en' || pack) return;
    let active = true;
    void import('./englishPack').then((loaded) => {
      english = loaded;
      if (active) setPack(loaded);
    });
    return () => {
      active = false;
    };
  }, [locale, pack]);

  // One object per language and pack: safe to list in the dependencies of a hook.
  return useMemo<AppLanguage>(() => {
    if (locale !== 'en') return FRENCH;
    if (!pack) return { ...FRENCH, locale, ready: false };
    return {
      locale,
      ready: true,
      lesson: (moduleId, lesson) => pack.localizeLesson(moduleId, lesson, locale),
      describe: (mod) => pack.moduleDescription(mod, locale),
      line: pack.localizeTerminalLine,
      output: pack.localizeTerminalOutput,
    };
  }, [locale, pack]);
}

/** Turns a French path into the reader's one: `to('/app')` is '/en/app' on an English page. */
export function useLocalizePath(): (frPath: string) => string {
  const locale = useLocale();
  return useCallback((frPath: string) => localizePath(frPath, locale), [locale]);
}
