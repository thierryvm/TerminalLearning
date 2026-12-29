import type { CommandOutput, OutputLine, TerminalState } from './types';

/** `Set-Alias`, `Get-Alias` and the functions of PowerShell 7 (captured on 22 December 2026). */

const MAX_ALIASES = 100;
const MAX_BODY_LENGTH = 1024;

/** The aliases PowerShell is born with. A `!` marks those it refuses to change (ReadOnly). */
const DEFAULTS = `?!=Where-Object %!=ForEach-Object ac!=Add-Content cat=Get-Content cd=Set-Location chdir=Set-Location clc!=Clear-Content clear=Clear-Host
clhy!=Clear-History cli!=Clear-Item cls=Clear-Host compare!=Compare-Object copy=Copy-Item cp=Copy-Item cpi!=Copy-Item del=Remove-Item
diff!=Compare-Object dir=Get-ChildItem echo=Write-Output epcsv!=Export-Csv erase=Remove-Item fc!=Format-Custom fhx=Format-Hex fl!=Format-List
foreach!=ForEach-Object ft!=Format-Table fw!=Format-Wide gal!=Get-Alias gc!=Get-Content gci!=Get-ChildItem gcm!=Get-Command gdr!=Get-PSDrive
ghy!=Get-History gi!=Get-Item gjb=Get-Job gl!=Get-Location gm!=Get-Member gmo!=Get-Module gp!=Get-ItemProperty gps!=Get-Process group!=Group-Object
gsv!=Get-Service gu!=Get-Unique gv!=Get-Variable h=Get-History history=Get-History icm=Invoke-Command iex!=Invoke-Expression ihy!=Invoke-History
ii!=Invoke-Item ipcsv!=Import-Csv ipmo!=Import-Module irm!=Invoke-RestMethod iwr!=Invoke-WebRequest kill=Stop-Process ls=Get-ChildItem man=help
md=mkdir measure!=Measure-Object mi!=Move-Item mount=New-PSDrive move=Move-Item mv=Move-Item nal!=New-Alias ni!=New-Item nv!=New-Variable oh!=Out-Host
rcjb=Receive-Job rjb=Remove-Job spjb=Stop-Job wjb=Wait-Job
popd=Pop-Location ps=Get-Process pushd=Push-Location pwd=Get-Location r=Invoke-History rd=Remove-Item ren=Rename-Item ri!=Remove-Item rm=Remove-Item
rmdir=Remove-Item rni!=Rename-Item rp!=Remove-ItemProperty rv!=Remove-Variable sajb=Start-Job sasv!=Start-Service sal!=Set-Alias saps!=Start-Process select!=Select-Object
set=Set-Variable si!=Set-Item sl!=Set-Location sleep!=Start-Sleep sls=Select-String sort!=Sort-Object sp!=Set-ItemProperty spps!=Stop-Process spsv!=Stop-Service
start!=Start-Process sv!=Set-Variable tee!=Tee-Object type=Get-Content where!=Where-Object`;

const DEFAULT_ALIASES = new Map(DEFAULTS.split(/\s+/).map((entry) => {
  const [name, target] = entry.split('=');
  return [name.replace(/(?<=.)!$/, ''), { target, readOnly: name.length > 1 && name.endsWith('!') }] as const;
}));

/** PowerShell looks for an alias before a function: a function with one of these names never runs. */
export const isDefaultAlias = (name: string): boolean => DEFAULT_ALIASES.has(name.toLowerCase());

/** `gc` stands for `get-content`; any other name for itself. In lower case. */
export const psCmdlet = (name: string): string => (DEFAULT_ALIASES.get(name.toLowerCase())?.target ?? name).toLowerCase();

const error = (text: string): OutputLine => ({ text, type: 'error' });

/** `-Name x -Value y`, or the same by position. Switches and other parameters are left out. */
function named(args: string[], ...names: string[]): Record<string, string | undefined> {
  const found: Record<string, string | undefined> = {};
  const loose: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (!/^-[A-Za-z]/.test(args[i])) { loose.push(args[i]); continue; }
    const given = args[i].slice(1).toLowerCase();
    if (given === 'force' || given === 'passthru') continue;
    const name = names.find((n) => n.startsWith(given));
    if (name) found[name] = args[i + 1];
    i++;
  }
  for (const n of names) found[n] ??= n === 'definition' ? undefined : loose.shift();
  return found;
}

const row = (type: string, name: string): string => `${type.padEnd(15)} ${name.padEnd(50)} ${''.padEnd(10)} `.trimEnd();

/** `g*c*`: each piece in its turn. No regular expression here: many `*` would make it crawl. */
export function isLike(text: string, pattern: string): boolean {
  const [first, ...rest] = pattern.toLowerCase().split('*');
  const last = rest.pop();
  const value = text.toLowerCase();
  if (last === undefined) return value === first;
  if (!value.startsWith(first) || !value.endsWith(last)) return false;
  let at = first.length;
  for (const piece of rest) {
    const found = value.indexOf(piece, at);
    if (found < 0) return false;
    at = found + piece.length;
  }
  return at <= value.length - last.length;
}

function getAlias(args: string[], state: TerminalState): CommandOutput {
  const all = new Map([...DEFAULT_ALIASES].map(([k, v]) => [k, v.target] as const));
  for (const [k, v] of Object.entries(state.aliases ?? {})) all.set(k, v);
  const { name, definition } = named(args, 'name', 'definition');
  const rows = [...all]
    .filter(([k, v]) => (name === undefined || isLike(k, name)) && (definition === undefined || isLike(v, definition)))
    .sort(([a], [b]) => (a < b ? -1 : 1));
  if (!rows.length) {
    if (name?.includes('*')) return { lines: [], newState: state };
    const [what, value] = definition === undefined ? ['name', name] : ['definition', definition];
    return { lines: [error(`Get-Alias: This command cannot find a matching alias because an alias with the ${what} '${value}' does not exist.`)], newState: state, status: 1 };
  }
  const lines = ['', `${row('CommandType', 'Name').padEnd(67)}Version    Source`, `${row('-----------', '----').padEnd(67)}-------    ------`, ...rows.map(([k, v]) => row('Alias', `${k} -> ${v}`)), ''];
  return { lines: lines.map((text) => ({ text, type: 'output' })), newState: state };
}

const CMDLETS = new Map([['set-alias', 'Set-Alias'], ['sal', 'Set-Alias'], ['new-alias', 'New-Alias'], ['nal', 'New-Alias'], ['remove-alias', 'Remove-Alias']]);

/** Set-Alias, New-Alias, Get-Alias, Remove-Alias; null for any other command. */
export function runPsAlias(cmd: string, args: string[], state: TerminalState): CommandOutput | null {
  if (cmd === 'get-alias' || cmd === 'gal') return getAlias(args, state);
  const cmdlet = CMDLETS.get(cmd);
  if (!cmdlet) return null;
  const fail = (text: string): CommandOutput => ({ lines: [error(`${cmdlet}: ${text}`)], newState: state, status: 1 });
  const { name, value } = named(args, 'name', 'value');
  const missing = name === undefined ? (cmdlet === 'Remove-Alias' ? 'Name' : 'Name Value') : value === undefined && cmdlet !== 'Remove-Alias' ? 'Value' : '';
  if (missing) return fail(`Cannot process command because of one or more missing mandatory parameters: ${missing}.`);
  const key = name!.toLowerCase();
  const aliases = new Map(Object.entries(state.aliases ?? {}));
  if (cmdlet === 'Remove-Alias') {
    if (!aliases.delete(key)) return fail(`This command cannot find a matching alias because an alias with the name '${name}' does not exist.`);
  } else {
    if (cmdlet === 'New-Alias' && (aliases.has(key) || isDefaultAlias(key))) return fail(`The alias is not allowed, because an alias with the name '${name}' already exists.`);
    if (DEFAULT_ALIASES.get(key)?.readOnly) return fail(`Alias is not writeable because alias ${name} is read-only or constant and cannot be written to.`);
    if (aliases.has(key) || aliases.size < MAX_ALIASES) aliases.set(key, value!.slice(0, MAX_BODY_LENGTH));
  }
  return { lines: [], newState: { ...state, aliases: Object.fromEntries(aliases) } };
}

/** Where the `}` that closes the `{` at `open` stands, quotes skipped; -1 without one. */
function closingBrace(text: string, open: number): number {
  let depth = 0;
  let quote = '';
  for (let i = open; i < text.length; i++) {
    const c = text[i];
    if (quote) { if (c === quote) quote = ''; continue; }
    if (c === '"' || c === "'") quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return i;
  }
  return -1;
}

/** `function gs { git status }`: the state that knows it, and what follows on the line. Null for any other line. */
export function definePsFunction(line: string, state: TerminalState): { state: TerminalState; rest: string } | null {
  const head = /^function\s+([A-Za-z_][\w-]*)\s*(?:\(\s*\)\s*)?\{/i.exec(line);
  if (!head) return null;
  const end = closingBrace(line, head[0].length - 1);
  const rest = end < 0 ? '' : line.slice(end + 1).trim();
  if (end < 0 || (rest && !rest.startsWith(';'))) return null;
  const functions = new Map(Object.entries(state.psFunctions ?? {}));
  const key = head[1].toLowerCase();
  if (functions.has(key) || functions.size < MAX_ALIASES) functions.set(key, line.slice(head[0].length, end).trim().slice(0, MAX_BODY_LENGTH));
  return { state: { ...state, psFunctions: Object.fromEntries(functions) }, rest: rest.slice(1).trim() };
}

/** A script's lines, with each block written over several lines (`function x {` … `}`) put on one. */
export function joinPsBlocks(content: string): string {
  const out: string[] = [];
  let block = '';
  for (const raw of content.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    block = !block ? line : /\{$/.test(block) || line.startsWith('}') ? `${block} ${line}` : `${block}; ${line}`;
    const open = block.indexOf('{');
    if (open >= 0 && closingBrace(block, open) < 0) continue;
    out.push(block);
    block = '';
  }
  return [...out, ...(block ? [block] : [])].join('\n');
}

/** Two other ways to name the current folder inside `$(…)`, written as the one the simulator runs. */
export function psFolderCommand(command: string): string {
  return command.trim()
    .replace(/^\(\s*(?:get-item|gi)\s+(?:\.|\$pwd)\s*\)\.(?:base)?name$/i, 'Split-Path -Leaf $PWD')
    .replace(/^(?:\$pwd(?:\.path)?|get-location|gl|pwd)\s*\|\s*split-path\b/i, 'Split-Path $PWD');
}

/**
 * PowerShell ends an argument at its closing quote: in `'a 'b' c'`, what follows
 * `'a '` is one argument more, `b c`. Undefined when every quote closes a word.
 */
export function wordAfterQuote(line: string): string | undefined {
  if (line.includes('$(')) return undefined;
  const word = /(?:^|\s)(?:'(?:[^']|'')*'|"(?:[^"`]|`.|"")*")([^\s'";,|)](?:[^\s'";,|)]|'[^']*'|"[^"]*")*)|'(?:[^']|'')*'|"(?:[^"`]|`.|"")*"/g;
  for (const found of line.matchAll(word)) if (found[1]) return found[1].replace(/['"]/g, '');
  return undefined;
}
