/**
 * What a lesson shows belongs to the system the learner chose (@thierry,
 * 25/12/2026: « un audit de chaque exercice dans toutes les conditions, les 3
 * environnements »). A command of another system is only named by a sentence
 * that says so: « l'équivalent sous Linux », « sur macOS »…
 */
import { describe, it, expect } from 'vitest';
import { curriculum, type EnvId, type Lesson } from '../app/data/curriculum';
import { exerciseTexts } from '../app/data/exerciseSteps';
import { createInitialState, processCommand } from '../app/data/terminalEngine';
import { localizeLesson } from '../app/i18n/lessons';

const ELSEWHERE = /n'existe que sous|commande d'Unix|commande de Windows/;
/** Words that happen to be the name of a program elsewhere: an action of dseditgroup, a word to look for. */
const NOT_A_COMMAND = new Set(['macos edit', 'windows passwd']);
const SAYS_SO: Record<EnvId, RegExp> = {
  linux: /Windows|PowerShell|macOS|\bMac\b|zsh/i,
  macos: /Windows|PowerShell|Linux|Ubuntu|Debian|bash/i,
  windows: /Linux|macOS|\bMac\b|Unix|bash|équivalent|equivalent/i,
};

const known = new Map<string, boolean>();
/** The system's terminal says this program belongs elsewhere. */
function isForeign(code: string, env: EnvId): boolean {
  const program = code.trim().replace(/^sudo\s+/, '').split(/\s+/)[0];
  // `Id`, `HEAD`, `Free (GB)` are titles of columns: a Unix program is in lower case, a cmdlet has its dash.
  if (!/^[a-z][\w.-]*$|^[A-Z][a-z]+-[A-Z]\w+$/.test(program)) return false;
  const key = `${env} ${program}`;
  if (NOT_A_COMMAND.has(key)) return false;
  const answer = known.get(key) ?? processCommand(createInitialState(env), program, env).lines.some((l) => ELSEWHERE.test(l.text));
  known.set(key, answer);
  return answer;
}

/** Command → the sentence around it. */
function shown(lesson: Lesson, env: EnvId): [code: string, sentence: string][] {
  const prose = [
    ...lesson.blocks.filter((b) => b.type !== 'code').map((b) => b.contentByEnv?.[env] ?? b.content),
    ...(lesson.exercise ? exerciseTexts(lesson.exercise, env) : []),
  ];
  const inProse = prose.flatMap((text) => text.split(/(?<=[.!?])\s|\n/).flatMap((sentence) => [...sentence.matchAll(/`([^`]+)`/g)].map((m) => [m[1], sentence] as [string, string])));
  const inCode = lesson.blocks.filter((b) => b.type === 'code').flatMap((b) => {
    const label = b.labelByEnv?.[env] ?? b.label ?? '';
    const text = b.contentByEnv?.[env] ?? b.content;
    return text.split('\n').filter((l) => /^(\$|PS>)/.test(l)).map((l) => [l.replace(/^(\$|PS>)\s*/, ''), `${label} ${l}`] as [string, string]);
  });
  return [...inProse, ...inCode];
}

describe('lesson texts, system by system', () => {
  it.each(['linux', 'macos', 'windows'] as const)('%s: no command of another system without saying so', (env) => {
    const found = curriculum.flatMap((mod) => mod.lessons.flatMap((lesson) =>
      (['fr', 'en'] as const).flatMap((locale) =>
        shown(localizeLesson(mod.id, lesson, locale), env)
          .filter(([code, sentence]) => isForeign(code, env) && !SAYS_SO[env].test(sentence))
          .map(([code, sentence]) => `${mod.id}/${lesson.id} [${locale}] ${code} ← ${sentence.slice(0, 120)}`))));
    expect(found).toEqual([]);
  });
});
