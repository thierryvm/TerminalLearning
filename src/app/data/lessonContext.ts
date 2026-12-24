/**
 * The open lesson, as text for the AI tutor (<lesson_context>).
 *
 * The tutor used to receive only the lesson's title: it answered from general
 * knowledge, sometimes with commands or files the lesson does not use. It now
 * reads what the learner reads, in their environment and language.
 *
 * Built from an allow-list: theory blocks, the exercise statement and its
 * steps. Hints, success messages, setups, validators and the learner's own
 * tries never leave the app: hints lead to the solution, and the tutor must
 * not be a shortcut around them. Everything here is already public on the site.
 *
 * Delimiters are escaped by the caller (`useAiTutor`), for the whole text.
 */
import type { ContentBlock, EnvId, Lesson } from './curriculum';
import { exerciseSteps, stepInstruction } from './exerciseSteps';

/** Longest theory in December 2026: about 3 950 characters. The cap is a ceiling on the learner's bill. */
export const LESSON_THEORY_MAX_CHARS = 6000;

function blockText(block: ContentBlock, env: EnvId): string {
  const content = block.contentByEnv?.[env] ?? block.content;
  if (block.type !== 'code') return content;
  const label = block.labelByEnv?.[env] ?? block.label;
  return `${label ? `${label}:\n` : ''}\`\`\`\n${content}\n\`\`\``;
}

/** The lesson must already be in the learner's language (`localizeLesson`). */
export function buildLessonContent(lesson: Lesson, env: EnvId): string {
  const theory = lesson.blocks.map((b) => blockText(b, env)).join('\n\n');
  const parts = [
    'Theory:',
    theory.length > LESSON_THEORY_MAX_CHARS ? `${theory.slice(0, LESSON_THEORY_MAX_CHARS)}\n[…]` : theory,
  ];

  const { exercise } = lesson;
  if (exercise) {
    parts.push(
      exercise.mission
        ? 'Exercise (a mission: the learner has to find every command alone):'
        : 'Exercise (the learner has to find the command alone):',
      exercise.instructionByEnv?.[env] ?? exercise.instruction,
    );
    if (exercise.steps) {
      parts.push(...exerciseSteps(exercise).map((step, i) => `Step ${i + 1}: ${stepInstruction(step, env)}`));
    }
  }
  return parts.join('\n');
}
