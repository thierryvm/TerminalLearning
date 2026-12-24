/// <reference types="node" />
/**
 * Guard: the README and the docs that describe the project as it is today
 * state the real numbers and the real versions.
 *
 * Until 22 December 2026 this test only looked for two old lesson counts, so
 * the README could announce React 18 and Vite 6 long after React 19 and
 * Vite 8. Everything is now read from the code: curriculum, command
 * catalogue, career paths, package.json, .nvmrc.
 *
 * When it fails, correct the document, never the test. Dated history
 * (CHANGELOG, STORY, docs/audits, docs/reports) is left out on purpose.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { curriculum, getTotalLessons } from '../app/data/curriculum';
import { commandCatalogue } from '../app/data/commandCatalogue';
import { CAREER_PATHS } from '../app/data/careerPaths';

const read = (relPath: string) => readFileSync(resolve(process.cwd(), relPath), 'utf-8');

/** Every number `pattern` captures in the file; fails when there is none, so a rewording can't switch a check off. */
function numbers(relPath: string, pattern: RegExp): number[] {
  const found = [...read(relPath).matchAll(pattern)].map((m) => Number(m[1]));
  expect(found.length, `${relPath}: nothing matches ${pattern}`).toBeGreaterThan(0);
  return found;
}

const pkg = JSON.parse(read('package.json')) as {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
};
const major = (name: string) => {
  const range = pkg.dependencies[name] ?? pkg.devDependencies[name];
  expect(range, `${name} is not in package.json`).toBeDefined();
  return Number(range.match(/\d+/)![0]);
};

describe('docs of the present state — counters', () => {
  it.each(['README.md', 'docs/ARCHITECTURE.md', 'docs/exports/README.md', 'public/manifest.webmanifest'])(
    '%s states the real number of modules and lessons',
    (file) => {
      expect(new Set(numbers(file, /(\d+) modules/g))).toEqual(new Set([curriculum.length]));
      // "12 lessons" of a single module is written "(12 lessons": not a total.
      expect(new Set(numbers(file, /(?<!\()\b(\d+) (?:lessons|leçons)/g))).toEqual(new Set([getTotalLessons()]));
    },
  );

  it('ROADMAP: the current total of Phase 5', () => {
    const file = 'docs/ROADMAP.md';
    expect(numbers(file, /^(\d+) modules, \d+ lessons \(/gm)).toEqual([curriculum.length]);
    expect(numbers(file, /^\d+ modules, (\d+) lessons \(/gm)).toEqual([getTotalLessons()]);
  });

  it('README: commands and career paths', () => {
    const commands = commandCatalogue.reduce((sum, c) => sum + c.commands.length, 0);
    expect(numbers('README.md', /(\d+)\+? documented commands/g)).toEqual([commands]);
    expect(numbers('README.md', /(\d+) job-oriented paths/g)).toEqual([CAREER_PATHS.length]);
  });
});

describe('docs of the present state — versions', () => {
  const STACK: [string, RegExp, string][] = [
    ['README.md', /Vite%20(\d+)/g, 'vite'],
    ['README.md', /badge\/React-(\d+)/g, 'react'],
    ['README.md', /badge\/Tailwind-v(\d+)/g, 'tailwindcss'],
    ['README.md', /\| Vite \| (\d+)\.x/g, 'vite'],
    ['README.md', /\| React \| (\d+)\.x/g, 'react'],
    ['README.md', /\| React Router \| (\d+)\.x/g, 'react-router'],
    ['README.md', /\| Tailwind CSS \| (\d+)\.x/g, 'tailwindcss'],
    ['README.md', /\| Supabase [^|]*\| (\d+)\.x/g, '@supabase/supabase-js'],
    ['README.md', /\| Sentry [^|]*\| (\d+)\.x/g, '@sentry/react'],
    ...['CLAUDE.md', 'docs/ARCHITECTURE.md', 'public/llms.txt', 'public/llms-full.txt'].flatMap(
      (file): [string, RegExp, string][] => [
        [file, /Vite (\d+)/g, 'vite'],
        [file, /React (\d+)/g, 'react'],
        [file, /Tailwind CSS v(\d+)/g, 'tailwindcss'],
      ],
    ),
    ...['CLAUDE.md', 'docs/ARCHITECTURE.md', 'public/llms-full.txt'].map(
      (file): [string, RegExp, string] => [file, /React Router v(\d+)/g, 'react-router'],
    ),
  ];

  it.each(STACK)('%s, %s: the version of %s in package.json', (file, pattern, name) => {
    expect(new Set(numbers(file, pattern))).toEqual(new Set([major(name)]));
  });

  it('README asks for the Node.js version of .nvmrc', () => {
    expect(numbers('README.md', /Node\.js (\d+)/g)).toEqual([Number(read('.nvmrc').trim())]);
  });
});
