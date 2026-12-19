import { Outlet, ScrollRestoration } from 'react-router';

/**
 * Root of every route. ScrollRestoration opens each new page at the top (or at
 * its #anchor) and gives back the old position on Back/Forward. Without it,
 * a page kept the previous page's scroll: a career path opened from the list
 * of paths landed mid-page (report from Thierry, 19/12/2026).
 */
export function RootLayout() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  );
}
