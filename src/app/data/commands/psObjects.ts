import type { PsRecord, PsValue } from './psValue';

/**
 * The objects some cmdlets send out, read back from what they show: `(Get-Process node).Id`,
 * `Select-String x f | ForEach-Object { $_.Line }`, `(Compare-Object $a $b).InputObject`.
 * Each keeps its own look, so that showing it again gives the cmdlet's display.
 */

const PROCESS_HEAD = 2;

function processes(shown: string[]): PsRecord[] | null {
  const at = shown.findIndex((l) => /^Handles\s/.test(l));
  if (at < 0) return shown.length ? null : [];
  const head = shown.slice(at, at + PROCESS_HEAD);
  return shown.slice(at + PROCESS_HEAD).filter(Boolean).map((line): PsRecord => {
    const [handles, npm, pm, ws, vm, cpu, id] = line.trim().split(/\s+/).map(Number);
    const name = line.trim().split(/\s+/).slice(7).join(' ');
    const row: [string, PsValue][] = [
      ['Name', name], ['Id', id], ['CPU', cpu], ['WorkingSet', ws * 1024], ['ProcessName', name], ['Handles', handles],
      ['WS', ws * 1024], ['WorkingSet64', ws * 1024], ['PM', pm * 1024], ['NPM', npm * 1024], ['VM', vm * 1024 * 1024],
    ];
    return { row, look: { head, line, text: `System.Diagnostics.Process (${name})` } };
  });
}

/** `notes.txt:3:the line`; text that came through a pipe has neither file nor number. */
function matches(shown: string[]): PsRecord[] {
  return shown.map((line): PsRecord => {
    const m = /^((?:[A-Za-z]:)?[^:]+):(\d+):([\s\S]*)$/.exec(line);
    const text = m ? m[3] : line;
    const row: [string, PsValue][] = [
      ['Line', text], ['LineNumber', m ? Number(m[2]) : null], ['Filename', m ? m[1].replace(/^.*[\\/]/, '') : 'InputStream'], ['Path', m ? m[1] : 'InputStream'],
    ];
    return { row, look: { head: [], line, text: line } };
  });
}

/** The two columns of Compare-Object, from the table it shows. */
export function comparedRows(shown: string[]): PsRecord[] {
  return shown.flatMap((line): PsRecord[] => {
    const m = /^(.*?)\s+(=>|<=|==)\s*$/.exec(line);
    return m ? [{ row: [['InputObject', m[1]], ['SideIndicator', m[2]]] }] : [];
  });
}

/** What the cmdlet sent out, as objects; null when it is not one of these, or shows something else (`Select-String -Quiet`). */
export function psObjectsOf(cmdlet: string, shown: string[], words: string[]): PsRecord[] | null {
  switch (cmdlet) {
    case 'get-process': return processes(shown);
    case 'select-string': return words.some((w) => /^-(?:q|r|co)/i.test(w)) ? null : matches(shown);
    case 'compare-object': return comparedRows(shown);
    case 'get-location': return shown.length === 1 ? [{ row: [['Path', shown[0]], ['ProviderPath', shown[0]]], look: { head: [], line: shown[0], text: shown[0] } }] : null;
    default: return null;
  }
}

/** What Select-String keeps of the text a pipe gives it. */
export const matchesOf = (lines: string[]): PsRecord[] => lines.map((line) => ({ row: [['Line', line], ['LineNumber', null], ['Filename', 'InputStream'], ['Path', 'InputStream']], look: { head: [], line, text: line } }));

/** Commands whose output this file knows. */
const PROCESSES = /^(?:get-process|gps|ps)(?=\s|$)/i;
const MATCHES = /^(?:select-string|sls)(?=\s)/i;
const SERVICES = /^(?:get-service|gsv)(?=\s|$)/i;
const ACCOUNTS = /^(?:get-local(?:user|group|groupmember)|gl(?:u|g|gm))(?=\s|$)/i;
/** A stage that acts on the accounts it receives. */
export const ACCOUNT_STAGE = /^(?:(?:enable|disable|remove|set)-localuser|remove-localgroup|[der]lu|rlg)(?=\s|$)/i;
const MACHINE = /^(?:get-computerinfo|get-uptime)(?=\s|$)/i;
/** A stage that acts on the services it receives. */
export const SERVICE_STAGE = /^(?:(?:start|stop|restart|set)-service|sasv|spsv)(?=\s|$)/i;
const COMPARES = /^(?:compare-object|compare|diff)(?=\s|$)/i;
const STAGE = /^(?:where-object|where|\?|foreach-object|foreach|%|select-object|select|select-string|sls|sort-object|sort|group-object|group|format-table|ft|format-list|fl|stop-process|spps|kill)(?=[\s{]|$)/i;
/** A stage that reads a property: `Select-Object Name, Id`, `? CPU -gt 100`, `% Line`, `{ $_.Id }`. */
const READS_PROPERTY = /^(?:where-object|where|\?)\s+[a-z]\w*(?:\s|$)|^(?:foreach-object|foreach|%)\s+(?:-membername\s+)?[a-z]\w*$|^(?:select-object|select|format-table|ft|format-list|fl)\s+(?:-(?:first|last|skip)\s+\d+\s+)?(?:-(?:prop\w*|exp\w*)\s+)?(?:[a-z*]\w*)|\$_\.\w+/i;

/** `Measure-Object CPU -Sum`, `Group-Object -NoElement`: the processes themselves, not the lines of their table. */
const COUNTS = /^(?:measure-object|measure|group-object|group)\s+(?:-\w+\s+)*[a-z]\w*|^(?:group-object|group)(?=\s|$)/i;

/** Whether a pipeline reads the properties of such objects, which a text cannot carry. */
export function readsObjects(first: string, rest: string[]): boolean {
  if (MACHINE.test(first)) return rest.some((s) => STAGE.test(s));
  if (SERVICES.test(first)) return rest.some((s) => STAGE.test(s) || SERVICE_STAGE.test(s));
  if (ACCOUNTS.test(first)) return rest.some((s) => STAGE.test(s) || ACCOUNT_STAGE.test(s));
  if (COMPARES.test(first)) return rest.some((s) => STAGE.test(s));
  if (PROCESSES.test(first) && rest.some((s) => /^(?:stop-process|spps|kill)\s[\s\S]*-w/i.test(s))) return true;
  if (PROCESSES.test(first)) return rest.some((s) => (STAGE.test(s) && READS_PROPERTY.test(s)) || COUNTS.test(s));
  const at = MATCHES.test(first) ? 0 : rest.findIndex((s) => MATCHES.test(s)) + 1;
  if (!at && !MATCHES.test(first)) return false;
  return rest.slice(at).some((s) => STAGE.test(s) && READS_PROPERTY.test(s) && /\b(?:line|linenumber|filename|path)\b/i.test(s));
}
