// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { curriculum } from '../app/data/curriculum';
import { curriculumOutline } from '../app/data/curriculumOutline';
import { curriculumOutlineModule } from '../../scripts/vite-curriculum-outline';

describe('the curriculum outline', () => {
  it('names every module and lesson, in order, and nothing of their content', () => {
    expect(curriculumOutline.map((m) => [m.id, m.title, m.prerequisites, m.lessons.map((l) => [l.id, l.title, l.addedLater])]))
      .toEqual(curriculum.map((m) => [m.id, m.title, m.prerequisites, m.lessons.map((l) => [l.id, l.title, l.addedLater])]));
    for (const lesson of curriculumOutline.flatMap((m) => m.lessons)) {
      expect(Object.keys(lesson).filter((key) => key !== 'addedLater').sort()).toEqual(['description', 'id', 'title']);
    }
  });

  // The production build ships this text instead of the module: a field that JSON
  // cannot hold (a function, a regular expression) would be lost in silence.
  it('is the same in the production build as in the tests', async () => {
    const code = await curriculumOutlineModule();
    const json = code.replace(/^export const curriculumOutline = /, '').replace(/;$/, '');
    expect(JSON.parse(json)).toEqual(JSON.parse(JSON.stringify(curriculumOutline)));
    expect(JSON.parse(json)).toStrictEqual(curriculumOutline);
  });
});
