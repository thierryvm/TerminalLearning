/**
 * The lessons in English, module by module. Kept apart from ../curriculum.ts
 * (titles) so that only the lesson page loads the bodies.
 * Guarded by src/test/i18n/lessons.test.ts.
 */
import type { ContentBlock, Exercise, ExerciseStep, Lesson, Module } from '../../data/curriculum';
import type { Locale } from '../locale';
import { lessonTitle } from '../curriculum';
import type { BlockText, ExerciseText, ModuleBody, StepText } from './types';
import { DEPANNAGE_EN } from './depannage';
import { SYSTEME_EN } from './systeme';
import { DONNEES_EN } from './donnees';
import { FICHIERS_EN } from './fichiers';
import { GIT_EN } from './git';
import { GITHUB_COLLABORATION_EN } from './github-collaboration';
import { IA_DEV_EN } from './ia-dev';
import { JOURNAUX_EN } from './journaux';
import { SECURITE_RESEAU_EN } from './securite-reseau';
import { LECTURE_EN } from './lecture';
import { NAVIGATION_EN } from './navigation';
import { PERSONNALISER_EN } from './personnaliser';
import { PERMISSIONS_EN } from './permissions';
import { PROCESSUS_EN } from './processus';
import { REDIRECTION_EN } from './redirection';
import { RESEAU_EN } from './reseau';
import { SECURITE_OFFENSIVE_EN } from './securite-offensive';
import { SCRIPTS_EN } from './scripts';
import { VARIABLES_EN } from './variables';
import { VERIFIER_EN } from './verifier';

/** The modules whose lessons are translated in full, by module id. */
export const LESSONS_EN: Record<string, ModuleBody> = {
  navigation: NAVIGATION_EN,
  fichiers: FICHIERS_EN,
  lecture: LECTURE_EN,
  permissions: PERMISSIONS_EN,
  processus: PROCESSUS_EN,
  redirection: REDIRECTION_EN,
  verifier: VERIFIER_EN,
  variables: VARIABLES_EN,
  scripts: SCRIPTS_EN,
  donnees: DONNEES_EN,
  depannage: DEPANNAGE_EN,
  administrer: SYSTEME_EN,
  personnaliser: PERSONNALISER_EN,
  reseau: RESEAU_EN,
  git: GIT_EN,
  'github-collaboration': GITHUB_COLLABORATION_EN,
  'securite-offensive': SECURITE_OFFENSIVE_EN,
  journaux: JOURNAUX_EN,
  'securite-reseau': SECURITE_RESEAU_EN,
  'ia-dev': IA_DEV_EN,
};

export function moduleDescription(mod: Pick<Module, 'id' | 'description'>, locale: Locale): string {
  return (locale === 'en' && LESSONS_EN[mod.id]?.description) || mod.description;
}

/** English for the variants the French has, and for those only. */
function variantsOf<T extends string>(
  french: Partial<Record<T, string>> | undefined,
  english: Partial<Record<T, string>> | undefined,
): Partial<Record<T, string>> | undefined {
  if (!french) return undefined;
  const merged = { ...french };
  for (const env of Object.keys(french) as T[]) {
    const text = english?.[env];
    if (text) merged[env] = text;
  }
  return merged;
}

function localizeBlock(block: ContentBlock, text: BlockText | undefined): ContentBlock {
  if (!text) return block;
  // The French keys decide what exists: English never adds a variant of its own.
  return {
    ...block,
    content: text.content,
    ...(block.label !== undefined && text.label ? { label: text.label } : {}),
    ...(block.contentByEnv ? { contentByEnv: variantsOf(block.contentByEnv, text.contentByEnv) } : {}),
    ...(block.labelByEnv ? { labelByEnv: variantsOf(block.labelByEnv, text.labelByEnv) } : {}),
  };
}

function localizeStep(step: ExerciseStep, text: StepText | undefined): ExerciseStep {
  if (!text) return step;
  return {
    ...step,
    instruction: text.instruction,
    hint: text.hint,
    ...(step.instructionByEnv ? { instructionByEnv: variantsOf(step.instructionByEnv, text.instructionByEnv) } : {}),
    ...(step.hintByEnv ? { hintByEnv: variantsOf(step.hintByEnv, text.hintByEnv) } : {}),
  };
}

function localizeExercise(exercise: Exercise, text: ExerciseText | undefined): Exercise {
  if (!text) return exercise;
  const own = {
    instruction: text.instruction,
    hint: text.hint,
    successMessage: text.successMessage,
    ...(exercise.successMessageByEnv
      ? { successMessageByEnv: variantsOf(exercise.successMessageByEnv, text.successMessageByEnv) }
      : {}),
    ...(exercise.instructionByEnv
      ? { instructionByEnv: variantsOf(exercise.instructionByEnv, text.instructionByEnv) }
      : {}),
    ...(exercise.hintByEnv ? { hintByEnv: variantsOf(exercise.hintByEnv, text.hintByEnv) } : {}),
  };
  if (exercise.steps) {
    return { ...exercise, ...own, steps: exercise.steps.map((step, i) => localizeStep(step, text.steps?.[i])) };
  }
  return { ...exercise, ...own };
}

/**
 * The lesson in the given language. In English, a lesson whose module is not
 * translated yet keeps its French body under its English title. Validators,
 * step checks and setups are the French lesson's own, untouched.
 */
export function localizeLesson(moduleId: string, lesson: Lesson, locale: Locale): Lesson {
  if (locale !== 'en') return lesson;
  const title = lessonTitle(moduleId, lesson, locale);
  const body = LESSONS_EN[moduleId]?.lessons[lesson.id];
  if (!body) return { ...lesson, title };
  return {
    ...lesson,
    title,
    description: body.description,
    blocks: lesson.blocks.map((block, i) => localizeBlock(block, body.blocks[i])),
    ...(lesson.exercise ? { exercise: localizeExercise(lesson.exercise, body.exercise) } : {}),
  };
}
