#!/usr/bin/env node
/**
 * CI check: a pull request that ships a feature updates the public texts.
 *
 * A `feat` PR must change the changelog and the story (French and English),
 * and one of the texts that carry the status of the project. When one of them
 * has nothing to say, a commit message states it, with the reason:
 *
 *   Changelog: none (reason)
 *   Story: none (reason)
 *   Roadmap: none (reason)
 *
 * Rule: .claude/rules/public-content.md. Tests: src/test/checkPublicDocs.test.ts.
 */
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const RULES = [
  { trailer: 'Changelog', files: ['CHANGELOG.md', 'CHANGELOG.en.md'], needs: 'all' },
  { trailer: 'Story', files: ['STORY.md', 'STORY.en.md'], needs: 'all' },
  { trailer: 'Roadmap', files: ['README.md', 'docs/ROADMAP.md', 'src/app/data/landingContent.ts'], needs: 'one' },
];

/**
 * @param {{ title: string, files: readonly string[], messages: string }} pr
 * @returns {string[]} what is missing, empty when the PR is complete
 */
export function missingPublicDocs({ title, files, messages }) {
  if (!/^feat(\([^)]*\))?!?:/.test(title)) return [];
  const changed = new Set(files);
  return RULES.filter(({ trailer, files: wanted, needs }) => {
    const done = needs === 'all' ? wanted.every((f) => changed.has(f)) : wanted.some((f) => changed.has(f));
    // The reason is mandatory: an empty one does not count.
    return !done && !new RegExp(`^${trailer}: none \\([^)\\s][^)]*\\)`, 'm').test(messages);
  }).map(({ trailer, files: wanted, needs }) =>
    `${wanted.join(needs === 'all' ? ' + ' : ' or ')} (or a commit message with "${trailer}: none (reason)")`);
}

function main() {
  const base = process.env.BASE_REF ?? 'origin/main';
  const git = (...args) => execFileSync('git', args, { encoding: 'utf-8' });
  const missing = missingPublicDocs({
    title: process.env.PR_TITLE ?? '',
    files: git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(Boolean),
    messages: git('log', '--format=%B', `${base}..HEAD`),
  });
  if (missing.length === 0) {
    console.log('Public docs: nothing missing.');
    return;
  }
  console.error('This feature does not update:');
  for (const item of missing) console.error(`  - ${item}`);
  process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
