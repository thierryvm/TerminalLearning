import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScrollToTop } from '@/app/components/ScrollToTop';

function scrollPageTo(y: number) {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  act(() => { window.dispatchEvent(new Event('scroll')); });
}

function preferReducedMotion(matches: boolean) {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches })));
}

afterEach(() => {
  scrollPageTo(0);
  vi.unstubAllGlobals();
});

describe('ScrollToTop', () => {
  it('shows only once the page has scrolled past the limit', () => {
    render(<ScrollToTop label="Remonter" after={400} />);
    expect(screen.queryByRole('button')).toBeNull();
    scrollPageTo(400);
    expect(screen.queryByRole('button')).toBeNull();
    scrollPageTo(401);
    expect(screen.getByRole('button', { name: 'Remonter' })).toBeInTheDocument();
    scrollPageTo(0);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each([[false, 'smooth'], [true, 'auto']])('reduced motion %s: goes up with "%s"', (reduced, behavior) => {
    preferReducedMotion(reduced);
    const scrollTo = vi.fn();
    vi.stubGlobal('scrollTo', scrollTo);
    render(<ScrollToTop label="Remonter" />);
    scrollPageTo(2000);
    fireEvent.click(screen.getByRole('button'));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior });
  });
});
