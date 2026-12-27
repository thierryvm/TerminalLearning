import { render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { preloadCurriculumBundle, ProgressProvider, useProgress } from '../app/context/ProgressContext';
import { curriculumOutline } from '../app/data/curriculumOutline';

/** What each render reads: the last one is what stays on the screen. */
function Counter({ seen }: { seen: number[] }) {
  seen.push(useProgress().getModuleProgress('navigation').total);
  return null;
}

// « 0 leçons, 0/0 » stayed on the dashboard when nothing drew it a second time (27/12/2026).
it('counts the lessons of a module from the first render once the outline is there', async () => {
  await preloadCurriculumBundle();
  const seen: number[] = [];
  render(<ProgressProvider><Counter seen={seen} /></ProgressProvider>);
  expect(seen[0]).toBe(curriculumOutline.find((m) => m.id === 'navigation')!.lessons.length);
});
