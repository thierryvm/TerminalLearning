import { useOutletContext } from 'react-router';

import type { MenuNews } from '@/lib/hooks/useMenuNews';

/**
 * What the app's Layout lends to a page that brings its own top bar (the lesson):
 * on a phone that page hides the Layout's bar and carries the menu button itself,
 * so the reader gets one bar instead of two stacked ones.
 */
export interface LayoutChrome {
  openMenu: () => void;
  /** For the badge of the menu button. */
  news: MenuNews;
  setOwnTopBar: (own: boolean) => void;
}

/** Undefined outside the Layout (tests, prerender): the page then keeps its bar as it is. */
export function useLayoutChrome(): LayoutChrome | undefined {
  return useOutletContext<LayoutChrome | undefined>() ?? undefined;
}
