/**
 * English for one command page of the Reference. The French original is in
 * data/commandCatalogue.ts and data/commandExamples.ts; here, one English
 * text per French text, in the same order. The commands themselves (name,
 * variants, example command lines) are never translated.
 */
export interface CommandEn {
  /** Only when the French name has a French word in it (`> et >>`). */
  name?: string;
  /** Only when the French syntax line has French words in it (`cd chemin`). */
  syntax?: string;
  summary: string;
  /** One per entry of `commonErrors`, same order. */
  errors: string[];
  /** The explanation of each example, same order as in COMMAND_EXAMPLES. */
  examples: string[];
}

export interface CategoryEn {
  label: string;
  /** One per entry of `exerciseIdeas`, same order. */
  ideas: string[];
  commands: Record<string, CommandEn>;
}
