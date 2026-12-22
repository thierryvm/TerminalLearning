/**
 * Does a commit message say what changed? « maj », « wip » or « mise à jour des
 * fichiers » do not. Both word lists are input the learner types, never text shown.
 */
const VAGUE_WORDS = new Set((
  'a add ajout au aux chore code commit changement changements change changes de des du divers doc docs encore en et feat ' +
  'fichier fichiers file files final fix jour la le les maj mes mise modif modifs modification modifications modifie ok projet ' +
  'quelques save stuff test the tout truc un une update updated updates wip'
).split(' '));

/** At least one word of three letters or more that names something. */
export const saysWhat = (message: string): boolean =>
  message
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/[^a-z0-9]+/)
    .some((word) => word.length >= 3 && !VAGUE_WORDS.has(word));
