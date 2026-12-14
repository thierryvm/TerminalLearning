import { useEffect } from 'react';
import { localizePath } from './paths';

const BASE = 'https://terminallearning.dev';

/** hreflang links between a page and its twin in the other language, while it is shown. */
export function useAlternates(frPath: string): void {
  useEffect(() => {
    // The prerendered page already carries these links: drop them so they
    // are neither doubled nor left behind after leaving the page.
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((l) => l.remove());
    const alternates = [
      { hreflang: 'fr', href: `${BASE}${frPath}` },
      { hreflang: 'en', href: `${BASE}${localizePath(frPath, 'en')}` },
      { hreflang: 'x-default', href: `${BASE}${frPath}` },
    ];
    const links = alternates.map(({ hreflang, href }) => {
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.hreflang = hreflang;
      link.href = href;
      document.head.appendChild(link);
      return link;
    });
    return () => links.forEach((l) => l.remove());
  }, [frPath]);
}
