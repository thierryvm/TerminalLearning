import { useEffect } from 'react';
import { Outlet } from 'react-router';
import { LocaleProvider } from './locale';

/**
 * Parent of the /en/… routes: the pages below are the French ones, rendered
 * in English. Also tells the browser and screen readers the page language.
 */
export function EnglishRoutes() {
  useEffect(() => {
    document.documentElement.lang = 'en';
    return () => {
      document.documentElement.lang = 'fr';
    };
  }, []);
  return (
    <LocaleProvider locale="en">
      <Outlet />
    </LocaleProvider>
  );
}
