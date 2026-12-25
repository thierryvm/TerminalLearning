import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { Button } from './ui/button';

/** Round button that brings a long page back to its top, shown once the page has scrolled past `after` pixels. */
export function ScrollToTop({ label, after = 600 }: { label: string; after?: number }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > after);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [after]);

  if (!shown) return null;
  return (
    <Button
      type="button"
      variant="floating"
      size="icon-round"
      onClick={() => {
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }}
      aria-label={label}
      className="fixed right-6 bottom-[max(1.5rem,env(safe-area-inset-bottom))] z-50 size-11 p-0 focus-visible:ring-2 focus-visible:ring-emerald-500/60"
    >
      <ArrowUp size={20} strokeWidth={2.5} className="size-5" aria-hidden="true" />
    </Button>
  );
}
