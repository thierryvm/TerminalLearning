/**
 * The drawing of `git log --graph`, a port of what git's own graph.c does for
 * commits with one or two parents: which column each branch takes, and the
 * `|\`, `|/` and `|_|/` lines between two commits. Checked against git 2.43 on
 * random histories (28 December 2026).
 */
import type { GitCommit } from './types';

type Phase = 'padding' | 'commit' | 'skip' | 'postMerge' | 'collapsing';

/** Children before parents, one branch at a time: the order `--graph` implies (`--topo-order`). */
export function topoOrder(walked: GitCommit[]): GitCommit[] {
  const known = new Map(walked.map((c) => [c.hash, c]));
  const children = new Map<string, number>();
  for (const c of walked) for (const p of c.parents ?? []) if (known.has(p)) children.set(p, (children.get(p) ?? 0) + 1);
  const stack = walked.filter((c) => !children.get(c.hash)).reverse();
  const out: GitCommit[] = [];
  while (stack.length) {
    const c = stack.pop()!;
    out.push(c);
    for (const p of c.parents ?? []) {
      const parent = known.get(p);
      if (!parent) continue;
      const left = children.get(p)! - 1;
      children.set(p, left);
      if (left === 0) stack.push(parent);
    }
  }
  return out;
}

export class GitGraph {
  /** Whether a commit belongs to the history shown: a parent left out of it gets no line. */
  private readonly inHistory: (hash: string) => boolean;
  private commit = '';
  private parents: string[] = [];
  private columns: string[] = [];
  private next: string[] = [];
  /** For each character of a line, the column of the next commit it leads to (-1: nothing). */
  private mapping: number[] = [];
  /** The mapping behind the last `|/` line drawn, which the next commit's line reads. */
  private lastDrawn: number[] = [];
  private width = 0;
  private commitAt = 0;
  private previousAt = 0;
  /** Where the first parent of a merge goes: 0 to the left of the commit, 1 straight below. */
  private layout = -1;
  private edgesAdded = 0;
  private previousEdges = 0;
  private phase: Phase = 'padding';
  private previousPhase: Phase = 'padding';

  constructor(inHistory: (hash: string) => boolean) {
    this.inHistory = inHistory;
  }

  /** Whether the lines of the current commit are all drawn. */
  get finished(): boolean {
    return this.phase === 'padding';
  }

  /** Moves on to the next commit of the log. */
  start(c: GitCommit): void {
    this.commit = c.hash;
    this.parents = (c.parents ?? []).filter(this.inHistory);
    this.previousAt = this.commitAt;
    this.placeColumns();
    this.phase = this.phase === 'padding' ? 'commit' : 'skip';
  }

  /** The line drawn beside a blank or detail line, before the commit's own line when it is still to come. */
  padding(): string {
    if (this.phase !== 'commit') return this.line();
    this.previousPhase = 'padding';
    return this.fill('| '.repeat(this.columns.length));
  }

  /** The lines down to the commit's own, `*` included. */
  commitLines(): string[] {
    const lines: string[] = [];
    for (let shown = false; !shown && !this.finished;) {
      shown = this.phase === 'commit';
      lines.push(this.line());
    }
    return lines;
  }

  /** The next line of the drawing. */
  line(): string {
    switch (this.phase) {
      case 'padding': return this.fill('| '.repeat(this.next.length));
      case 'skip': this.enter('commit'); return this.fill('...');
      case 'commit': return this.fill(this.commitLine());
      case 'postMerge': return this.fill(this.postMergeLine());
      case 'collapsing': return this.fill(this.collapsingLine());
    }
  }

  private fill(text: string): string {
    return text.padEnd(this.width);
  }

  private enter(phase: Phase): void {
    this.previousPhase = this.phase;
    this.phase = phase;
  }

  private settled(): boolean {
    return this.mapping.every((target, i) => target < 0 || target === Math.floor(i / 2));
  }

  private placeColumns(): void {
    this.columns = this.next;
    this.next = [];
    this.width = 0;
    this.previousEdges = this.edgesAdded;
    this.edgesAdded = 0;
    const size = 2 * (this.columns.length + this.parents.length);
    this.mapping = new Array<number>(size).fill(-1);
    this.eachColumn((hash, i) => {
      if (hash !== this.commit) { this.insert(hash, -1); return; }
      this.commitAt = i;
      this.layout = -1;
      for (const p of this.parents) this.insert(p, i);
      if (!this.parents.length) this.width += 2;
    });
    while (this.mapping.length > 1 && this.mapping[this.mapping.length - 1] < 0) this.mapping.pop();
  }

  /** The columns, then the commit itself when no branch led to it. */
  private eachColumn(visit: (hash: string, i: number) => void): void {
    this.columns.forEach(visit);
    if (!this.columns.includes(this.commit)) visit(this.commit, this.columns.length);
  }

  private insert(hash: string, at: number): void {
    let i = this.next.indexOf(hash);
    if (i < 0) i = this.next.push(hash) - 1;
    let place: number;
    if (this.parents.length > 1 && at > -1 && this.layout === -1) {
      const distance = at - i;
      const shift = distance > 1 ? 2 * distance - 3 : 1;
      this.layout = distance > 0 ? 0 : 1;
      this.edgesAdded = this.parents.length + this.layout - 2;
      place = this.width + (this.layout - 1) * shift;
      this.width += 2 * this.layout;
    } else if (this.edgesAdded > 0 && i === this.mapping[this.width - 2]) {
      place = this.width - 2;
      this.edgesAdded = -1;
    } else {
      place = this.width;
      this.width += 2;
    }
    this.mapping[place] = i;
  }

  private commitLine(): string {
    let out = '';
    let seen = false;
    this.eachColumn((hash, i) => {
      if (hash === this.commit) {
        seen = true;
        out += '*';
      } else if (seen && this.edgesAdded > 1) out += '\\';
      else if (seen && this.edgesAdded === 1) out += this.previousPhase === 'postMerge' && this.previousEdges > 0 && this.previousAt < i ? '\\' : '|';
      else if (this.previousPhase === 'collapsing' && this.lastDrawn[2 * i + 1] === i && this.mapping[2 * i] < i) out += '/';
      else out += '|';
      out += ' ';
    });
    this.enter(this.parents.length > 1 ? 'postMerge' : this.settled() ? 'padding' : 'collapsing');
    return out;
  }

  private postMergeLine(): string {
    let out = '';
    let seen = false;
    let parentSeen = false;
    this.eachColumn((hash, i) => {
      if (hash === this.commit) {
        seen = true;
        let at = this.layout;
        this.parents.forEach((_, j) => {
          out += ['/', '|', '\\'][at];
          if (at < 2) at++;
          else if (this.edgesAdded > 0 || j < this.parents.length - 1) out += ' ';
        });
        if (this.edgesAdded === 0) out += ' ';
      } else if (seen) out += this.edgesAdded > 0 ? '\\ ' : '| ';
      else {
        out += '|';
        if (this.layout !== 0 || i !== this.commitAt - 1) out += parentSeen ? '_' : ' ';
      }
      if (hash === this.parents[0]) parentSeen = true;
    });
    this.enter(this.settled() ? 'padding' : 'collapsing');
    return out;
  }

  private collapsingLine(): string {
    const before = this.mapping;
    const now = new Array<number>(before.length).fill(-1);
    let edge = -1;
    let edgeTarget = -1;
    const slide = (target: number, from: number, i: number) => {
      if (edge !== -1) return;
      edge = from;
      edgeTarget = target;
      for (let j = target * 2 + 3; j < i - 2; j += 2) now[j] = target;
    };
    before.forEach((target, i) => {
      if (target < 0) return;
      if (target * 2 === i) now[i] = target;
      else if (now[i - 1] < 0) { now[i - 1] = target; slide(target, i, i); }
      else if (now[i - 1] !== target) { now[i - 2] = target; slide(target, i - 1, i); }
    });
    this.lastDrawn = [...now];
    if (now[now.length - 1] < 0) now.pop();
    let out = '';
    let flat = false;
    now.forEach((target, i) => {
      if (target < 0) out += ' ';
      else if (target * 2 === i) out += '|';
      else if (target === edgeTarget && i !== edge - 1) {
        if (i !== target * 2 + 3) now[i] = -1;
        flat = true;
        out += '_';
      } else {
        if (flat && i < edge) now[i] = -1;
        out += '/';
      }
    });
    this.mapping = now;
    this.enter(this.settled() ? 'padding' : 'collapsing');
    return out;
  }
}
