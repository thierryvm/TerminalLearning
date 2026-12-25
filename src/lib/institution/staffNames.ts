/** What two names have in common for a reader: visible letters only, no case, no accent. */
const skeleton = (name: string) =>
  name
    .replace(/\p{Default_Ignorable_Code_Point}/gu, '')
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]/gu, '')
    .toLowerCase();

/** Latin letters mixed with the look-alikes of another alphabet, as in « Nоa » with a Cyrillic о. */
const mixesAlphabets = (name: string) => /\p{Script=Latin}/u.test(name) && /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(name);

/**
 * The name to show for each teacher of a school. A person chooses their own
 * name: when it is missing, or reads like another one, a short mark taken from
 * the account id tells them apart.
 */
export function staffNames(teachers: Array<{ id: string; name: string | null }>, unnamed: string): Record<string, string> {
  const seen = new Map<string, number>();
  for (const { name } of teachers) seen.set(skeleton(name ?? ''), (seen.get(skeleton(name ?? '')) ?? 0) + 1);
  return Object.fromEntries(
    teachers.map(({ id, name }) => {
      const clear = name && seen.get(skeleton(name)) === 1 && !mixesAlphabets(name);
      return [id, clear ? name : `${name ?? unnamed} (${id.slice(-4)})`];
    }),
  );
}
