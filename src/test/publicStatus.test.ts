/// <reference types="node" />
/**
 * Guard: the public texts agree on what is done, in progress or planned.
 *
 * On 24 December 2026 the README said in one place that Moodle was open and
 * in another that it was switched off, and the guide for schools still called
 * it closed. No counter could see that. The phases are now compared between
 * the three documents that list them, and Moodle follows the landing roadmap.
 *
 * When it fails, correct the documents, never the test.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { ROADMAP_AVAILABLE, ROADMAP_IN_PROGRESS } from '../app/data/landingContent';

const read = (relPath: string) => readFileSync(resolve(process.cwd(), relPath), 'utf-8');

/** Phase → status emoji, for every match of `pattern` (phase, then status). */
function phases(relPath: string, pattern: RegExp): Map<string, string> {
  const found = new Map([...read(relPath).matchAll(pattern)].map((m) => [m[1], m[2]]));
  expect(found.size, `${relPath}: nothing matches ${pattern}`).toBeGreaterThan(5);
  return found;
}

describe('public texts — one status per phase', () => {
  const readme = phases('README.md', /^\| \*\*Phase ([\d.]+[a-z]?)\*\* \| (✅|🔄|🔮)/gmu);
  const others: [string, Map<string, string>][] = [
    ['docs/ROADMAP.md', phases('docs/ROADMAP.md', /^## Phase ([\d.]+[a-z]?) — .*?(✅|🔄|🔮)/gmu)],
    ['docs/ARCHITECTURE.md', phases('docs/ARCHITECTURE.md', /^\| ([\d.]+[a-z]?) \| (✅|🔄|🔮)/gmu)],
  ];

  it.each(others)('README and %s agree', (_file, other) => {
    const shared = [...readme.keys()].filter((phase) => other.has(phase));
    expect(shared.length).toBeGreaterThan(5);
    const pick = (from: Map<string, string>) => Object.fromEntries(shared.map((p) => [p, from.get(p)]));
    expect(pick(readme)).toEqual(pick(other));
  });
});

describe('public texts — Moodle has one status', () => {
  const mentionsMoodle = (groups: typeof ROADMAP_AVAILABLE) => groups.flatMap((g) => g.items).some((i) => /Moodle/.test(i));

  it('the landing roadmap lists it once: in progress, or available', () => {
    expect([ROADMAP_IN_PROGRESS, ROADMAP_AVAILABLE].filter(mentionsMoodle)).toHaveLength(1);
  });

  it('the README and the guide for schools say the same', () => {
    const trial = mentionsMoodle(ROADMAP_IN_PROGRESS);
    expect(/\*\*Phase 7c\*\* \| (✅|🔄)/u.exec(read('README.md'))?.[1]).toBe(trial ? '🔄' : '✅');
    expect(/ouvert, en phase d'essai/.test(read('docs/lti-install.md'))).toBe(trial);
  });

  it.each(['README.md', 'docs/README.md', 'docs/lti-install.md', 'index.html'])('%s never calls it closed', (file) => {
    const lines = read(file).split('\n').filter((line) => /LTI|Moodle/.test(line));
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) expect(line).not.toMatch(/switched off \(|until the go-live|SPIKE|désactivée?s?\b|pas encore ouvert/);
  });
});
