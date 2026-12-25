import { describe, it, expect } from 'vitest';
// @ts-expect-error — plain ESM build script, no type declarations
import { missingPublicDocs } from '../../scripts/check-public-docs.mjs';

const ALL = ['CHANGELOG.md', 'CHANGELOG.en.md', 'STORY.md', 'STORY.en.md', 'README.md'];

describe('check-public-docs — a feature updates the public texts', () => {
  it('leaves other kinds of PR alone', () => {
    for (const title of ['fix(app): a bug', 'docs: a page', 'featuring something', 'chore: feat: x']) {
      expect(missingPublicDocs({ title, files: [], messages: '' })).toEqual([]);
    }
  });

  it('asks for the changelog, the story and a status text', () => {
    expect(missingPublicDocs({ title: 'feat(lessons): new', files: ['src/a.ts'], messages: '' })).toHaveLength(3);
    expect(missingPublicDocs({ title: 'feat!: new', files: ALL, messages: '' })).toEqual([]);
  });

  it('asks for both languages', () => {
    const files = ALL.filter((f) => f !== 'STORY.en.md');
    const missing = missingPublicDocs({ title: 'feat: new', files, messages: '' });
    expect(missing).toHaveLength(1);
    expect(missing[0]).toContain('STORY.en.md');
  });

  it('accepts a skip only with a reason', () => {
    const files = ALL.filter((f) => !f.startsWith('STORY'));
    const check = (messages: string) => missingPublicDocs({ title: 'feat: new', files, messages });
    expect(check('feat: new\n\nStory: none (switched off until the go-live)')).toEqual([]);
    expect(check('Story: none')).toHaveLength(1);
    expect(check('Story: none ()')).toHaveLength(1);
    expect(check('Changelog: none (nothing visible)')).toHaveLength(1);
  });
});
