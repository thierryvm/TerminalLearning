/**
 * English text of a module's lessons, laid over data/curriculum.ts. The shape
 * follows the French lesson: one entry per block, in the same order, with the
 * same per-environment variants. Everything that is not text (block types,
 * validators, steps' checks, setups) stays in curriculum.ts, so an exercise is
 * checked by the same code in every language.
 */
import type { EnvId } from '../../data/curriculum';

type ByEnv = Partial<Record<EnvId, string>>;

export interface BlockText {
  content: string;
  contentByEnv?: ByEnv;
  label?: string;
  labelByEnv?: ByEnv;
}

export interface StepText {
  instruction: string;
  instructionByEnv?: ByEnv;
  hint: string;
  hintByEnv?: ByEnv;
}

export interface ExerciseText {
  instruction: string;
  instructionByEnv?: ByEnv;
  hint: string;
  hintByEnv?: ByEnv;
  successMessage: string;
  successMessageByEnv?: Partial<Record<EnvId, string>>;
  steps?: StepText[];
}

export interface LessonBody {
  description: string;
  blocks: BlockText[];
  exercise?: ExerciseText;
}

export interface ModuleBody {
  description: string;
  lessons: Record<string, LessonBody>;
}
