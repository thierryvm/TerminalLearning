import { useLayoutEffect } from 'react';
import { Outlet, ScrollRestoration, useLocation, useNavigationType, type Location } from 'react-router';
import { recordVisit } from '../lib/visitTrail';

/**
 * The first page a tab loads always has the key « default »: two pages opened one
 * after the other by address would share one saved position, and the second would
 * open where the first was left, ignoring its #anchor.
 */
function positionKey(location: Location): string {
  return location.key === 'default' ? location.pathname + location.hash : location.key;
}

/**
 * Root of every route. ScrollRestoration opens each new page at the top (or at
 * its #anchor) and gives back the old position on Back/Forward. Without it,
 * a page kept the previous page's scroll: a career path opened from the list
 * of paths landed mid-page (report from Thierry, 19/12/2026).
 */
export function RootLayout() {
  const location = useLocation();
  const navigationType = useNavigationType();
  // Every page of the site passes here: « Retour » (BackLink) reads this trail.
  useLayoutEffect(() => recordVisit(location.pathname, navigationType === 'REPLACE'), [location, navigationType]);
  return (
    <>
      <Outlet />
      <ScrollRestoration getKey={positionKey} />
    </>
  );
}
