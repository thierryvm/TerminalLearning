/**
 * Replay of the lesson theory (THI-353), shared by lessonTheory.test.ts and
 * scripts/generate-theory-gaps.ts so the test and the generator can never drift.
 *
 * Every terminal session a lesson shows in a code block is replayed in the
 * engine, from the lesson's own starting state (Exercise.setup), in the
 * environment the learner picked, and compared with the output the lesson shows.
 */
import { curriculum, type EnvId } from '../app/data/curriculum';
import { toLines } from '../app/data/manual/layout';
import getChildItem from '../app/data/manual/pages/get-childitem';
import { keepManual } from '../app/data/manual/store';
import { foregroundOf } from '../app/data/commands/jobs';
import { createInitialState, processCommand, type TerminalState } from '../app/data/terminalEngine';

// The one manual a lesson shows: on the site it is fetched before the line runs.
keepManual('get-childitem', getChildItem);

export const ENVS: EnvId[] = ['linux', 'macos', 'windows'];
/** `user@host:~$ cmd`, `$ cmd`, `% cmd`, `PS> cmd`, `PS C:\…> cmd`. */
export const PROMPT = /^(?:[\w.-]+@[\w.-]+:[^$]*\$|\$|%|PS(?:\s[^>]*)?>)\s(\s*\S.*)$/;
/** The lesson shows an error on purpose (and so should the terminal). */
const SHOWS_ERROR = /error|erreur|introuvable|not found|No such|cannot|denied|not permitted|not empty|refus|fatal|are ignored by/i;
/** `passwd -S` prints the day of the change: a written lesson can only show one day, any day matches. */
const norm = (s: string) => s.replace(/\b\d{4}-\d{2}-\d{2}\b/g, '<day>').replace(/\s+/g, ' ').trim();

/** Lessons whose blocks are one long session: each block goes on from where the previous one stopped. */
const ONE_SESSION = new Set(['cloner-projet']);

export interface TheoryRow {
  /** `<module>/<lesson> b<block index> [<env>] <command>` */
  key: string;
  ok: boolean;
  /** A Windows learner is shown a bash block (the block has no Windows variant). */
  bashShownOnWindows: boolean;
}

export function replayTheory(): TheoryRow[] {
  const rows: TheoryRow[] = [];
  for (const m of curriculum) {
    for (const l of m.lessons) {
      const reached: Partial<Record<EnvId, TerminalState>> = {};
      l.blocks.forEach((b, bi) => {
        if (b.type !== 'code') return;
        for (const env of ENVS) {
          const text = b.contentByEnv?.[env] ?? b.content;
          const lines = text.split('\n');
          if (!lines.some((x) => PROMPT.test(x))) continue; // a file, not a terminal session
          const bashShownOnWindows = env === 'windows' && !b.contentByEnv?.windows && /^\$\s/m.test(b.content);
          let state: TerminalState = reached[env] ?? (l.exercise?.setup ? l.exercise.setup.apply(createInitialState(env), env) : createInitialState(env));
          for (let i = 0; i < lines.length; i++) {
            const match = lines[i].match(PROMPT);
            if (!match) continue;
            // One space follows the prompt; a second one is typed (bash then keeps the line out of its history).
            const cmd = match[1].replace(/\s+#.*$/, '').trimEnd();
            const expected: string[] = [];
            for (let j = i + 1; j < lines.length && !PROMPT.test(lines[j]); j++) {
              const t = lines[j].trim();
              if (t && !t.startsWith('#') && t !== '...' && t !== '…') expected.push(t);
            }
            let r = processCommand(state, cmd, env);
            state = r.newState;
            // `^C`, `^Z` under a command that holds the terminal: the keys pressed. The note that says it is held is ours.
            for (const key of expected.filter((t) => foregroundOf(state) && (t === '^C' || t === '^Z'))) {
              const pressed = processCommand(state, key, env);
              state = pressed.newState;
              r = { ...r, lines: [...r.lines.filter((x) => x.type !== 'info'), ...pressed.lines] };
            }
            const errors = r.lines.filter((x) => x.type === 'error').map((x) => x.text);
            const printed = r.lines
              .filter((x) => x.type !== 'error')
              .flatMap((x) => x.text.split('\n'))
              .concat((r.manuals ?? []).flatMap((page) => toLines(page.blocks, true)))
              .map((s) => s.trim())
              .filter(Boolean);
            let ok: boolean;
            if (errors.length && !expected.some((e) => SHOWS_ERROR.test(e))) ok = false;
            else if (!expected.length) ok = true;
            else {
              const actual = printed.concat(errors).map(norm);
              const wanted = expected.map(norm);
              ok = actual.join('\n') === wanted.join('\n')
                || wanted.every((e) => actual.some((a) => a.includes(e) || (e.includes(a) && a.length > 3)));
            }
            rows.push({ key: `${m.id}/${l.id} b${bi} [${env}] ${cmd}`, ok, bashShownOnWindows });
          }
          if (ONE_SESSION.has(l.id)) reached[env] = state;
        }
      });
    }
  }
  return rows;
}

/** Keys that fail today (bash shown on Windows is counted separately). */
export function failingKeys(rows: TheoryRow[]): Set<string> {
  return new Set(rows.filter((r) => !r.ok && !r.bashShownOnWindows).map((r) => r.key));
}

/** Lessons whose code blocks show bash to a Windows learner. */
export function bashOnWindowsLessons(rows: TheoryRow[]): Set<string> {
  return new Set(rows.filter((r) => r.bashShownOnWindows).map((r) => r.key.split(' ')[0]));
}
