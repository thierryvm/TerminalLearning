import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { PHONE_PREVIEW_ITEMS, RoadmapBoard } from '../app/components/landing/RoadmapBoard';
import { LANDING_COPY } from '../app/i18n/landing';
import type { RoadmapGroup } from '../app/data/landingContent';

const group = (name: string, size: number): RoadmapGroup => ({
  group: name,
  items: Array.from({ length: size }, (_, i) => `${name} ${i + 1}`),
});

function renderBoard(available: RoadmapGroup[], locale: 'fr' | 'en' = 'fr') {
  return render(
    <RoadmapBoard locale={locale} available={available} inProgress={[group('Doing', 6)]} planned={[group('Next', 6)]} />,
  );
}

const hiddenOnPhone = (text: string) => screen.getByText(text).className.includes('max-sm:hidden');

describe('RoadmapBoard', () => {
  // jsdom has no layout, so it has no scrollIntoView either.
  const scrollIntoView = vi.fn();
  const original = Element.prototype.scrollIntoView;
  beforeEach(() => {
    scrollIntoView.mockClear();
    Element.prototype.scrollIntoView = scrollIntoView;
  });
  afterEach(() => {
    Element.prototype.scrollIntoView = original;
  });

  it('keeps every item in the page, even the ones a phone folds away', () => {
    renderBoard([group('Done', 40)]);
    expect(screen.getAllByText(/^Done \d+$/)).toHaveLength(40);
  });

  it.each(['fr', 'en'] as const)('says how many items the phone folds away, then shows them (%s)', (locale) => {
    const extra = 2;
    renderBoard([group('Done', PHONE_PREVIEW_ITEMS + extra), group('Short', 1)], locale);
    const t = LANDING_COPY[locale].roadmap;
    const last = `Done ${PHONE_PREVIEW_ITEMS + extra}`;
    expect(hiddenOnPhone(`Done ${PHONE_PREVIEW_ITEMS}`)).toBe(false);
    expect(hiddenOnPhone(last)).toBe(true);

    const more = screen.getByRole('button', { name: t.showMore(extra), expanded: false });
    fireEvent.click(more);
    expect(hiddenOnPhone(last)).toBe(false);
    expect(scrollIntoView).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: t.showLess, expanded: true }));
    expect(hiddenOnPhone(last)).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('never folds "In progress" or "Later", and shows no button when nothing is folded', () => {
    renderBoard([group('Done', PHONE_PREVIEW_ITEMS)]);
    expect(hiddenOnPhone('Doing 6')).toBe(false);
    expect(hiddenOnPhone('Next 6')).toBe(false);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
