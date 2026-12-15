import { useEffect } from 'react';

const NOINDEX = 'noindex, nofollow';

/**
 * Tells crawlers not to index the page while it is mounted, and puts the
 * previous robots directive back when it unmounts. The SPA answers HTTP 200
 * for every path, so without this an error view (404, unknown command) can
 * be indexed as a real page (a "soft 404").
 *
 * Reuses the robots tag of index.html when there is one, so the page never
 * carries two conflicting directives.
 */
export function useNoIndex(): void {
  useEffect(() => {
    let tag = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    const created = !tag;
    const previous = tag?.getAttribute('content') ?? null;
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute('name', 'robots');
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', NOINDEX);
    return () => {
      if (created) tag?.remove();
      else if (previous !== null) tag?.setAttribute('content', previous);
      else tag?.removeAttribute('content');
    };
  }, []);
}
