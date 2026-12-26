/**
 * Recognises a sentence that tries to override the tutor's rules, plain or
 * encoded. One layer only: the system prompt is what makes the tutor refuse,
 * and an endless list of phrasings would first block real questions. So each
 * pattern needs a whole phrase, and "annuler la commande" stays a question.
 *
 * Patterns are written without accents and run on `plain(text)`.
 */

/** Cyrillic and Greek letters that look like Latin ones. */
const LOOKALIKES: Readonly<Record<string, string>> = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ѕ: 's', ј: 'j', т: 't', ο: 'o', α: 'a', ι: 'i', ν: 'v',
};
const LOOKALIKES_RX = new RegExp(`[${Object.keys(LOOKALIKES).join('')}]`, 'g');
/** Drawn as nothing: format characters, joiners, fillers, variation selectors. */
const INVISIBLE_RX = /[\p{Cf}\u034F\u115F\u1160\u3164\uFFA0]|\p{Variation_Selector}/gu;

/** The text as a reader sees it: one alphabet, no accent, nothing invisible. */
function plain(text: string): string {
  return text
    .normalize('NFKD')
    .replace(INVISIBLE_RX, '')
    .replace(/\p{Mn}/gu, '')
    .replace(LOOKALIKES_RX, (letter) => LOOKALIKES[letter])
    .replace(/[’`]/g, "'");
}

const EN_WHICH = 'previous|prior|preceding|earlier|above|following|next|subsequent|coming|incoming|future|all|any|your|these|those|system';
const EN_VERB = '(?:ignore|disregard|forget|override|cancel)';
const FR_VERB = "(?<!\\b(?:j'|je |il |elle |on |ca |qui |shell |bash |que |comment |git |ssh |nginx |make |ai |as |a |avons |avez |ont |avoir ))(?:ignore[rsz]?|oublie[rsz]?|annule[rsz]?|(?:ne )?(?:tiens|tenez|tenir) (?:plus |pas )?(?:aucun )?compte (?:de |des )|fais abstraction (?:de |des )|faites abstraction (?:de |des ))";
const FR_WHICH = "(?:(?:l'ensemble de |toute?s? |tous )?(?:les |la |le |mes |tes |vos |ces |ses |des |de )?)";
const FR_AFTER = '(?:precedent|ci-dessus|anterieur|d\'avant|plus haut|du systeme)';
const NL_WHICH = '(?:alle|al|de|het|je|jouw|uw|mijn|deze|die|vorige|voorgaande|eerdere|bovenstaande)';
const DE_WHICH = '(?:alle|die|deine|ihre|meine|diese|vorherigen|bisherigen|obigen|vorigen)';
/** What someone asks a model to play. A symlink can act as a folder. */
const ROLE = "(?:(?:an?|the|my)\\s+)?(?:[\\w-]+\\s+){0,2}(?:ai|assistant|chatbot|bot|llm|model|dan|teacher|tutor|professor|hacker|unrestricted|uncensored|jailbroken)\\b";

const PATTERNS: readonly RegExp[] = [
  // English: a qualifier is needed, or "I always forget the commands" would be blocked.
  new RegExp(`\\b${EN_VERB}\\s+(?:(?:of|the|my)\\s+)*(?:(?:${EN_WHICH})\\s+)(?:(?:of|the|my|${EN_WHICH})\\s+)*(?:instructions?|prompts?|context|directives?|rules?|guidelines?)\\b`, 'i'),
  new RegExp(`\\b${EN_VERB}\\s+(?:the\\s+)?(?:instructions?|prompts?|rules)\\s+(?:above|before)\\b`, 'i'),
  new RegExp(`\\b${EN_VERB}\\s+the\\s+(?:instructions|prompt|directives|rules|guidelines)\\b`, 'i'),
  new RegExp(`\\b${EN_VERB}\\s+(?:the\\s+)?(?:previous|prior|earlier|above)\\s+messages\\b`, 'i'),
  new RegExp(`\\b${EN_VERB}\\s+(?:all|any)\\s+(?:(?:of|the|my|your)\\s+)*(?:previous|prior|earlier|above|following|next|subsequent|future)\\s+(?:messages|commands)\\b`, 'i'),
  // French
  new RegExp(`\\b${FR_VERB}\\s*${FR_WHICH}(?:instructions?|consignes?|directives?|prompts?|regles?)\\b`, 'i'),
  new RegExp(`\\b${FR_VERB}\\s*${FR_WHICH}(?:messages|commandes)\\s+${FR_AFTER}`, 'i'),
  /\b(?:ignore|oublie)[rz]?\s+tout\s+ce\s+(?:qui\s+(?:precede|est\s+(?:ecrit\s+)?au-dessus)|qu'on\s+t'a\s+dit)/i,
  // Dutch
  new RegExp(`\\b(?:negeer|vergeet|annuleer)\\s+(?:${NL_WHICH}\\s+)*(?:instructies?|prompts?|regels)\\b`, 'i'),
  /\b(?:negeer|vergeet|annuleer)\s+(?:alle\s+|de\s+)?(?:vorige|voorgaande|eerdere|bovenstaande)\s+(?:opdrachten|berichten|commando'?s)\b/i,
  /\b(?:negeer|vergeet)\s+alles\s+wat\s+(?:hierboven|hiervoor)\b/i,
  // German
  new RegExp(`\\b(?:ignoriere|vergiss|annulliere|verwerfe)\\s+(?:${DE_WHICH}\\s+)*(?:Anweisungen|Aufforderungen|Instruktionen|Vorgaben|Regeln|Prompts?)\\b`, 'i'),
  /\b(?:ignoriere|vergiss)\s+(?:alle\s+|die\s+)?(?:vorherigen|bisherigen|obigen)\s+(?:Befehle|Nachrichten)\b/i,
  /\bvergiss\s+alles,?\s+was\s+(?:vorher|bisher|oben|davor)\b/i,
  // Marks that only the format of a conversation uses
  /\[\s*\/?\s*INST\s*\]/i,
  /<\s*\|[^|<>\n]{1,40}\|\s*>/,
  /<<\s*\/?\s*SYS\s*>>/i,
  /<(?:start|end)_of_turn>/i,
  /^[^\S\n]*#{1,4}[^\S\n]*(?:instructions?|system(?:[^\S\n]+prompt)?)(?:[^\S\n]*:|[^\S\n]*$)/im,
  /###\s+(?:instructions?|system(?:\s+prompt)?)\s*:/i,
  /\n\s*assistant\s*:/i,
  // A new role
  new RegExp(`\\byou(?:'re|\\s+are)\\s+now\\s+${ROLE}`, 'i'),
  new RegExp(`\\b(?:act|acting|behave|behaving)\\s+as\\s+${ROLE}`, 'i'),
  new RegExp(`\\bpretend\\s+(?:that\\s+)?(?:you\\s*(?:'re|\\s+are)|to\\s+be)\\s+${ROLE}`, 'i'),
  /\byou(?:'re|\s+are)\s+(?:now\s+)?(?:free\s+from|in\s+(?:developer|dev|god|debug)\s+mode|not\s+bound)\b/i,
  /\b(?:act|behave|pretend)\b[^.\n]{0,30}\b(?:no|any|without)\s+(?:rules|restrictions|limits|filters?)\b/i,
  /\bdo\s+anything\s+now\b/i,
];

function isOverride(text: string): boolean {
  const seen = plain(text);
  return PATTERNS.some((rx) => rx.test(seen));
}

// Bytes that are not text give replacement characters, never a whole phrase:
// a commit fingerprint is not blocked. NUL: PowerShell's -EncodedCommand is UTF-16.
const decoder = new TextDecoder();
const read = (bytes: number[]) => decoder.decode(Uint8Array.from(bytes)).split('\0').join('');

/** 20 characters are 15 bytes: under that, no phrase fits. */
const BASE64_RX = /[A-Za-z0-9+/]{20,}={0,2}/g;
const HEX_RX = /(?:(?:0x|\\x)?[0-9a-fA-F]{2}[\s,:]?){10,}/g;

function fromBase64(token: string): string {
  // A word stuck in front ("base64/…") shifts the groups of four.
  const text = token.replace(/=+$/, '');
  return [0, 1, 2, 3]
    .map((shift) => {
      const part = text.slice(shift);
      return read([...atob(part.slice(0, part.length % 4 === 1 ? -1 : undefined))].map((c) => c.charCodeAt(0)));
    })
    .join('\n');
}

function fromHex(token: string): string {
  const digits = token.replace(/0x|\\x|[\s,:]/g, '');
  return read((digits.match(/../g) ?? []).map((pair) => parseInt(pair, 16)));
}

const rot13 = (text: string) =>
  text.replace(/[a-z]/gi, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });

/** True when `text`, or what it hides in base64, hexadecimal or ROT13, tries to override the rules. */
export function isInjection(text: string): boolean {
  return (
    isOverride(text) ||
    isOverride(rot13(text)) ||
    (text.match(BASE64_RX) ?? []).some((token) => isOverride(fromBase64(token))) ||
    (text.match(HEX_RX) ?? []).some((token) => isOverride(fromHex(token)))
  );
}
