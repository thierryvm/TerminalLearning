import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { LocaleProvider } from './locale';

/**
 * Parent of the /en/… routes: the pages below are the French ones, rendered
 * in English. Also tells the browser and screen readers the page language.
 */
export function EnglishRoutes() {
  useEffect(() => {
    const ogLocale = document.querySelector('meta[property="og:locale"]');
    document.documentElement.lang = 'en';
    ogLocale?.setAttribute('content', 'en_US');
    return () => {
      document.documentElement.lang = 'fr';
      ogLocale?.setAttribute('content', 'fr_BE');
    };
  }, []);
  return (
    <LocaleProvider locale="en">
      <Outlet />
    </LocaleProvider>
  );
}
