/**
 * Every épreuve of the registry: its list and its competencies are real, a
 * model answer passes on each system for several draws, each task is met by its
 * own lines only, and an answer drawn for somebody else fails.
 */
import { describe, expect, it } from 'vitest';
import { curriculum } from '@/app/data/curriculum';
import { REFERENTIALS } from '@/app/data/competencies';
import { EXAM_INDEX, examFor } from '@/app/data/exams/examIndex';
import { seedOf } from '@/app/data/exams/exam';
import { EXAMS, findExam } from '@/app/data/exams/registry';
import { processCommand } from '@/app/data/terminalEngine';
import { replayExam, startOf } from '@/lib/verify/replayExam';
import { REPLAY_LIMITS } from '@/lib/verify/replayExercise';
import { SOLUTIONS, look } from './examsLevel2.fixtures';

const JOB_EXAMS = EXAMS.filter((e) => e.pathSlug !== null);
const FRENCH = /\b(le|la|les|une|des|dans|avec|puis|sans)\b/i;

describe('the list of épreuves', () => {
  it('the light index and the registry say the same', () => {
    expect(EXAMS.map(({ id, pathSlug, level, competencies }) => ({ id, pathSlug, level, competencies }))).toEqual(EXAM_INDEX);
    expect(new Set(EXAMS.map((e) => e.id)).size).toBe(EXAMS.length);
    expect(examFor('data', 'fondations')?.id).toBe('fondations');
    expect(examFor('data', 'operationnel')?.id).toBe('data-n2');
    expect(examFor('data', 'autonome')?.id).toBe('data-n3');
    expect(examFor('support-informatique', 'autonome')?.id).toBe('support-informatique-n3');
    expect(examFor('admin-systeme-devops', 'autonome')?.id).toBe('admin-systeme-devops-n3');
  });

  it('ids have the shape the database accepts (migration 051)', () => {
    for (const e of EXAMS) expect(e.id).toMatch(/^(fondations|[a-z][a-z-]{1,40}-n[23])$/);
  });
});

describe.each(JOB_EXAMS.map((e) => [e.id, e] as const))('%s', (id, exam) => {
  const competencies = REFERENTIALS.find((r) => r.pathSlug === exam.pathSlug)?.competencies ?? [];

  it('checks competencies of its path and level, all of them taught', () => {
    for (const c of exam.competencies) {
      const found = competencies.find((x) => x.id === c);
      expect(found?.level, c).toBe(exam.level);
      expect(found?.availableWhen, c).toBeUndefined();
    }
    // One task may cover a competency, no taught competency is left out in silence.
    const missing = competencies.filter((c) => c.level === exam.level && !c.availableWhen && !exam.competencies.includes(c.id)).map((c) => c.id);
    expect(missing).toEqual(NOT_EXAMINED[id] ?? []);
  });

  it('gives every task a help in both languages, with lessons that exist', () => {
    expect(Object.keys(exam.help).sort()).toEqual([...exam.taskIds].sort());
    for (const [task, { review, hint }] of Object.entries(exam.help)) {
      expect(review.length, task).toBeGreaterThan(0);
      for (const ref of review) {
        const [m, l] = ref.split('/');
        expect(curriculum.find((mod) => mod.id === m)?.lessons.some((x) => x.id === l), ref).toBe(true);
      }
      expect(hint.en, task).not.toMatch(FRENCH);
    }
  });

  it('never prints a command, neither in a statement nor in a nudge', () => {
    const code = /(?:^|\s)(?:grep|awk|sed|sort|uniq|cut|tail|head|diff|unzip|find -|Get-|Import-|Copy-Item|Compress-|chmod)(?![\p{L}])/u;
    for (const env of exam.envs) {
      const run = exam.open(seedOf(id, 'u', 0), env);
      for (const { id: task, text } of run.tasks) {
        // Two tasks of the teachers' épreuve name commands on purpose: they are the question.
        if (!['equivalents', 'anatomie'].includes(task)) expect(text.fr, task).not.toMatch(code);
        expect(text.en, text.en).not.toMatch(FRENCH);
      }
    }
    for (const [task, { hint }] of Object.entries(exam.help)) for (const t of Object.values(hint)) expect(t, task).not.toMatch(code);
  });

  describe.each(exam.envs)('on %s', (env) => {
    const answer = (userId: string, attempt: number) => {
      const run = exam.open(seedOf(id, userId, attempt), env);
      return { run, tasks: SOLUTIONS[id](look(run, env), env) };
    };

    it('nothing is met at the start', () => {
      for (let a = 0; a < 10; a++) {
        const { run } = answer('start', a);
        expect(run.grade(startOf(run, env)).met).toEqual([]);
      }
    });

    it('each line of the model answer meets its own task, and all of them pass', () => {
      for (let a = 0; a < 12; a++) {
        const { run, tasks } = answer('learner', a);
        expect(Object.keys(tasks).sort()).toEqual([...exam.taskIds].sort());
        let state = processCommand(startOf(run, env), `cd ${run.site}`, env).newState;
        const met: string[] = [];
        for (const task of exam.taskIds) {
          for (const line of tasks[task]) state = processCommand(state, line, env).newState;
          met.push(task);
          expect(run.grade(state).met, `draw ${a}, ${task}: ${tasks[task].join(' ; ')}`).toEqual(met);
        }
        expect(run.grade(state).passed).toBe(true);
      }
    });

    it('the server passes the learner’s own answer, under their name, and refuses another draw', () => {
      const commands = (u: string, a: number) => {
        const { run, tasks } = answer(u, a);
        return [`cd ${run.site}`, ...Object.values(tasks).flat()];
      };
      const base = { examId: id, userId: 'alice', attempt: 3, env, commands: commands('alice', 3) };
      expect(replayExam(base).ok).toBe(true);
      expect(replayExam({ ...base, account: 'zoe' }).ok).toBe(true);
      expect(replayExam({ ...base, commands: commands('bob', 3) }).ok).toBe(false);
      expect(replayExam({ ...base, attempt: 4 }).ok).toBe(false);
      expect(base.commands.length).toBeLessThan(REPLAY_LIMITS.maxCommands / 4);
    });
  });
});

describe('an unknown épreuve', () => {
  it('is refused by the replay', () => {
    expect(findExam('data-n4')).toBeUndefined();
    expect(replayExam({ examId: 'data-n4', userId: 'alice', attempt: 0, env: 'linux', commands: ['ls'] }).ok).toBe(false);
  });
});

/** Taught competencies an épreuve cannot see in a final state, and why. */
const NOT_EXAMINED: Record<string, string[]> = {
  // Reading an option's help, and choosing NOT to be an administrator, leave no trace.
  // The other machine is not simulated: a copy sent there cannot be read back.
  'admin-systeme-devops-n2': ['administrer-a-distance'],
  'support-informatique-n2': ['se-debrouiller-sur-tout-poste', 'agir-en-administrateur'],
  // A corrected file says nothing about the program that corrected it.
  'developpeur-n3': ['corriger-un-fichier-sur-un-serveur'],
  // The case is a computer that breaks down. Preparing one is practised in the mission of its module.
  'support-informatique-n3': ['preparer-un-poste'],
};
