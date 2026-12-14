import { createContext, useContext, type ReactNode } from 'react';

/** Languages the public pages are written in. French is the default. */
export type Locale = 'fr' | 'en';

const LocaleContext = createContext<Locale>('fr');

/** Gives every component below it the language to render in. */
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

/** The language of the page being rendered ('fr' outside a LocaleProvider). */
export function useLocale(): Locale {
  return useContext(LocaleContext);
}
