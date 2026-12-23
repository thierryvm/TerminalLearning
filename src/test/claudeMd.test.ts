/// <reference types="node" />
/**
 * Guard: the instructions Claude Code loads stay short and point to real files.
 *
 * CLAUDE.md is sent with every session: past 200 lines it costs more and is
 * followed less (https://code.claude.com/docs/en/memory). A rule in
 * .claude/rules/ loads only when one of its `paths` matches a file, so a path
 * that no longer exists switches the rule off without any error.
 *
 * When the size check fails, move details to .claude/rules/ or docs/processes/.
 */
import { existsSync, globSync, readFileSync, readdirSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const RULES_DIR = '.claude/rules';
const rules = readdirSync(RULES_DIR).map((name) => `${RULES_DIR}/${name}`);
const read = (file: string) => readFileSync(file, 'utf-8').replace(/\r\n/g, '\n');

describe('Claude Code instructions', () => {
  it('CLAUDE.md stays under 200 lines and 12,000 characters', () => {
    const text = read('CLAUDE.md');
    expect(text.split('\n').length).toBeLessThan(200);
    expect(text.length).toBeLessThan(12_000);
  });

  it.each(rules)('%s: every path matches a file of the repository', (rule) => {
    const frontmatter = /^---\npaths:\n((?: {2}- ".+"\n)+)---\n/.exec(read(rule));
    expect(frontmatter, `${rule}: no readable "paths" list`).not.toBeNull();
    const paths = [...frontmatter![1].matchAll(/"(.+)"/g)].map((m) => m[1]);
    expect(paths.filter((path) => globSync(path).length === 0)).toEqual([]);
  });

  it.each(['CLAUDE.md', ...rules])('%s: every document it names exists', (file) => {
    const named = [...read(file).matchAll(/`((?:docs|\.claude|src|scripts|public)\/[\w./-]+\.\w+)`/g)].map((m) => m[1]);
    expect(named.filter((path) => !existsSync(path))).toEqual([]);
  });

  it('CLAUDE.md only sends to agents that exist', () => {
    const section = read('CLAUDE.md').split('## Agents')[1].split('\n## ')[0];
    const agents = [...section.matchAll(/`([a-z-]+-(?:auditor|validator|runner))`/g)].map((m) => m[1]);
    expect(agents.length).toBeGreaterThan(0);
    expect(agents.filter((name) => !existsSync(`.claude/agents/${name}.md`))).toEqual([]);
  });
});
