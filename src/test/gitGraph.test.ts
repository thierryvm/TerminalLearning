/**
 * The drawing of `git log --graph`, compared with drawings made by real git
 * (2.43, 28 December 2026): each history of fixtures/gitGraphs.json was built
 * with `git fast-import` and printed by `git log --graph --all --format=%s`.
 */
import { describe, expect, it } from 'vitest';
import { GitGraph, topoOrder } from '../app/data/commands/gitGraph';
import { logOrder } from '../app/data/commands/gitHistory';
import type { GitCommit } from '../app/data/commands/types';
import drawings from './fixtures/gitGraphs.json';

interface Drawing { name: string; history: Record<string, string[]>; limit?: number; drawing: string[] }

function draw({ history, limit = Infinity }: Drawing): string[] {
  const objects: Record<string, GitCommit> = {};
  for (const [hash, parents] of Object.entries(history)) {
    objects[hash] = { hash, message: hash, author: 'a', date: '', parents, time: Number(hash.slice(1)) * 60 };
  }
  const graph = new GitGraph((hash) => hash in objects);
  const lines: string[] = [];
  for (const commit of topoOrder(logOrder(objects, Object.keys(objects))).slice(0, limit)) {
    graph.start(commit);
    const above = graph.commitLines();
    lines.push(...above.slice(0, -1), above[above.length - 1] + commit.hash);
    while (!graph.finished) lines.push(graph.line());
  }
  return lines;
}

const bare = (lines: string[]): string[] => lines.map((l) => l.trimEnd());

describe('git log --graph draws what git draws', () => {
  it.each(drawings as Drawing[])('$name', (d) => {
    expect(bare(draw(d))).toEqual(bare(d.drawing));
  });
});
