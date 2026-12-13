import { useEffect } from 'react';

const ALTERNATES = [
  { hreflang: 'fr', href: 'https://terminallearning.dev/' },
  { hreflang: 'en', href: 'https://terminallearning.dev/en' },
  { hreflang: 'x-default', href: 'https://terminallearning.dev/' },
];

/** hreflang links between the French and English landing pages, while one of them is shown. */
export function useLandingAlternates(): void {
  useEffect(() => {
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
