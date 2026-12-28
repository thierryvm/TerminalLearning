import { needsPsPipeline } from './psPipeline';
import { readPsReplace } from './psReplace';
import { psSplit } from './psSyntax';

/**
 * Which lines of PowerShell need values (psRun.ts): blocks, variables that hold
 * something else than what is typed, calculations, properties. Any other line
 * takes the engine's usual road, text by text.
 */

/** A keyword where a command starts; after a `|`, `foreach` is a cmdlet's other name. */
const KEYWORD = /(?:^|[;{}\n]\s*)(?:if|elseif|else|foreach|for|while|do|switch|function|param|try|catch|finally|trap|class|break|continue|return|throw|write-error)(?=[\s({;]|$)/i;
/** PowerShell's own variables, and those the engine answers for itself. */
const NAMED = String.raw`(?!(?:env|home|pwd|profile|host|psversiontable|psstyle|psscriptroot|error|input|matches|pid|true|false|null)\b)[A-Za-z_]\w*`;
const ASSIGNS = new RegExp(String.raw`(?:^|[;{\n]\s*)(?:\$${NAMED}\s*(?:=|[-+*/%]=|\+\+|--)|\$null\s*=|(?:\+\+|--)\$)`, 'i');
const MEMBER = new RegExp(String.raw`(?:^|[\s(,;=])\$${NAMED}(?:\.[A-Za-z]|\[)`, 'i');
const OPERATION = new RegExp(String.raw`^(?:\$${NAMED}|\$(?:true|false|null)|-?\d+(?:\.\d+)?|""|\[(?:int|string|double|bool)\]\S+|\(\s*[$\d"(][^()]*\))\s*(?:$|[-+*/%,[]|\.\.|\.\w)`, 'i');
const LISTED = /^\(\s*(?:get-childitem|gci|ls|dir|get-item|gi)(?=[\s)])[^|]*\)(?:\.(?:name|basename|extension|fullname|length)|\[)/i;
const BRACKET = /\s\(\s*(?:\$|"|\d)|^write-host\s[^(]*\(/i;

/** `(Get-Process node).Id`, `(gc f).Count - 1`: what a command gives, then read or calculated. */
const RESULT_OF = /^\((?!\s*(?:get-filehash\b|(?:get-childitem|gci|ls|dir)\s+(?:-path\s+)?env:))\s*[A-Za-z][\w-]*(?=[\s)])[\s\S]*\)\s*(?:$|\.\w|\[|[-+*/%]\s*[\d($]|-(?:join|split|[ci]?(?:not)?(?:match|like|contains|in)|eq|ne|gt|ge|lt|le|and|or)\b)/i;
/** `Set-Content f (gc g).Count`: such a result among the words of a command. */
const RESULT_WORD = /\s\(+\s*(?:[a-z]+-[a-z]+|gc|cat|type|gci|ls|dir|gi|gps|ps|sls|pwd|gl|rvpa|import-csv|ipcsv|python|py)(?=[\s)])/i;
/** Comparing files read in brackets, and the brackets of `Where-Object`, are the engine's own affair. */
const OWN_BRACKETS = /^(?:compare-object|compare|diff|get-filehash)(?=\s)|^\(\s*get-filehash\b|^(?:where|foreach)/i;
/** A text that starts with a dash is not an option: `"-Confirm" >> f`. A list written to a file: one line each. */
const DASHED = /^(?:"-|'-)|^(?:set-content|sc|add-content|ac|out-file|write-output|echo)\s[\s\S]*\s["']-/i;
const LIST_WRITTEN = /^(?:set-content|sc|add-content|ac)\s[^|]*,|^(?:new-item|ni)\s[^|]*-value\s|^(?:echo|write-output)\s[^|]*,[^|]*[>|]/i;

/** Columns of a CSV file are values. */
const CSV = /(?:^|[\s(|;{=])(?:import-csv|ipcsv|convertfrom-csv|convertto-csv|export-csv|epcsv)(?=\s|$)/i;

/** `(Get-Content f)[1]`: one line of a file. */
const LINE_OF = /(?:^|[\s;=])\(\s*(?:get-content|gc|cat|type)\s[^()|]*\)\[/i;

/** The line with its texts emptied: what they hold is not code. */
function withoutTexts(line: string): string {
  return line.replace(/'(?:[^']|'')*'|"(?:[^"`]|`[\s\S]|"")*"/g, '""');
}

/** Variables and .NET calls the engine answers for itself. */
const ENGINE_OWN = /^(?:\[(?:system\.)?(?:convert|text\.encoding)\]|\$(?:\?|\$|env:|(?:profile|pwd|home|host|pid|error|psversiontable|psscriptroot|psstyle|lastexitcode)\b))/i;

/** Whether the text starts a calculation, not a command: when psRun.ts cannot do it, nobody can. */
export const startsValue = (text: string): boolean => /^(?:[$('"\d[@!]|-[A-Za-z]|&\s*\{)/.test(text) && !ENGINE_OWN.test(text);

/** Names of the line that hold something else than a text: `$l | Sort-Object`, `echo $l`. */
export function usesPsValues(line: string, holds: (name: string) => boolean): boolean {
  return [...withoutTexts(line).matchAll(/\$([A-Za-z_]\w*)/g)].some((m) => holds(m[1].toLowerCase()));
}

export function needsPsRun(line: string): boolean {
  // `"a`nb"`: a line end, a tab or a quote inside a text.
  if (!/^\$env:/i.test(line) && /"[^"]*`[nt"`]/.test(line)) return true;
  // `"$($f.Name)"`: the engine runs what a `$(…)` holds as a line of its own.
  const code = withoutTexts(line);
  const replaced = /^\(\s*(?:get-content|gc|cat|type)\s/i.test(line) ? readPsReplace(psSplit(line, '|')[0]) : null;
  // `-replace 'port=\d+', …` or `.Replace('a', 'b')`: more than plain texts.
  if (replaced && 'refused' in replaced && replaced.refused !== 'quotes') return true;
  if (KEYWORD.test(code) || ASSIGNS.test(code)) return true;
  if (CSV.test(line.replace(/'[^']*'/g, "''")) || LINE_OF.test(code)) return true;
  // Each command of the line: `$x; 3 -gt 2`.
  const parts = psSplit(line, ';').map((p) => p.trim());
  return parts.some(needsValues);
}

function needsValues(part: string): boolean {
  const code = withoutTexts(part);
  // A text or a variable of the engine alone is its own affair.
  // `[math]::Round(3.14)`, `-join $l`, `@(1, 2)`, `& { … }`: no command starts this way.
  if (!ENGINE_OWN.test(code) && /^(?:\[[\w.]+\]|-[A-Za-z]+\s|@[({]|&\s*\{)/.test(code)) return true;
  if (DASHED.test(part) || LIST_WRITTEN.test(code) || (RESULT_WORD.test(code) && !OWN_BRACKETS.test(code))) return true;
  if (RESULT_OF.test(psSplit(code, '|')[0].trim())) return true;
  // `'a' *> f`: a text written to a file, by the longer road.
  if (/^""\s\*>/.test(code)) return true;
  // `$PWD.Path`, `$HOME -eq …`: the value is read or compared. `echo $PWD` shows the object, not a text.
  if (/^\$(?:pwd|home)(?:\.[a-z]|\s*(?:\[|-[a-z]|\+))/i.test(code) || /^(?:write-output|echo|write)\s+\$pwd(?=\s*(?:$|[|>]))/i.test(code)) return true;
  if (/^\$pwd\s*\|/i.test(code) && needsPsPipeline(psSplit(part, '|').map((s) => s.trim()))) return true;
  if (code === '""' || /^\$(?:\?|env:|(?:profile|pwd|home)\b)/i.test(code)) return false;
  if (/^\$_?\w+$/.test(code) || /^\$_(?:\.|\[)/.test(code) || OPERATION.test(code) || LISTED.test(part)) return true;
  if (needsPsPipeline(psSplit(part, '|').map((s) => s.trim()))) return true;
  const outside = code.replace(/\{[^{}]*\}/g, '{}');
  return MEMBER.test(outside) || (BRACKET.test(outside) && !/^\(/.test(outside));
}
