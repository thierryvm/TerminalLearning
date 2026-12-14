import { useEffect } from 'react';

const ALTERNATES = [
  { hreflang: 'fr', href: 'https://terminallearning.dev/' },
  { hreflang: 'en', href: 'https://terminallearning.dev/en' },
  { hreflang: 'x-default', href: 'https://terminallearning.dev/' },
];

/** hreflang links between the French and English landing pages, while one of them is shown. */
export function useLandingAlternates(): void {
  useEffect(() => {
    // The prerendered /en page already carries these links: drop them so
    // they are neither doubled nor left behind after leaving the page.
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((l) => l.remove());
    const links = ALTERNATES.map(({ hreflang, href }) => {
      const link = document.createElement('link');
      link.rel = 'alternate';
      link.hreflang = hreflang;
      link.href = href;
      document.head.appendChild(link);
      return link;
    });
    return () => links.forEach((l) => l.remove());
  }, []);
}
