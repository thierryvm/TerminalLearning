/** French puts a space before « : ; ? ! »: keep it unbreakable, so that no line starts with the sign. */
export const keepPunctuation = (text: string): string => text.replace(/ (?=[:;?!»])/g, '\u00a0');
