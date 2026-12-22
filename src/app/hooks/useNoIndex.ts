import { useEffect } from 'react';

const NOINDEX = 'noindex, nofollow';

// Several mounted components can ask for noindex at once (a private page and
// the signed-out view inside it): the directive is restored only when the
// last of them unmounts.
let holders = 0;
let restore: (() => void) | null = null;

/**
 * Tells crawlers not to index the page while it is mounted, and puts the
 * previous robots directive back when it unmounts. The SPA answers HTTP 200
 * for every path, so without this an error view (404, unknown command) or a
 * private page seen signed out can be indexed as a real page.
 *
 * Reuses the robots tag of index.html when there is one, so the page never
 * carries two conflicting directives (a `<Helmet><meta name="robots">` adds a
 * second tag next to index.html's `index, follow`).
 */
export function useNoIndex(): void {
  useEffect(() => {
    if (holders === 0) {
      let tag = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
      const created = !tag;
      // A page served noindex (certificate, invitation, exam) hands over to an indexable one.
      const served = tag?.getAttribute('content') ?? null;
      const previous = served?.startsWith('noindex') ? 'index, follow' : served;
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute('name', 'robots');
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', NOINDEX);
      const own = tag;
      restore = () => {
        if (created) own.remove();
        else if (previous !== null) own.setAttribute('content', previous);
        else own.removeAttribute('content');
      };
    }
    holders += 1;
    return () => {
      holders -= 1;
      if (holders === 0) {
        restore?.();
        restore = null;
      }
    };
  }, []);
}
