import { psCmdlet } from './psAliases';
import { resolvePsParam, type PsCmdlet, type PsParam } from './psParams';
import { psSplit } from './psSyntax';

/** `-EQ` is also `-IEQ`; `-CEQ` tells capitals apart. */
const COMPARISONS = ['EQ', 'NE', 'GT', 'LT', 'GE', 'LE', 'Like', 'NotLike', 'Match', 'NotMatch', 'Contains', 'NotContains', 'In', 'NotIn'].map((name) => `${name}/I${name} C${name}`).join(' ');

/**
 * Shortened names of parameters: `select -f 2` is `Select-Object -First 2`.
 * Everything that runs after this reads full names. A `:` marks a parameter
 * with a value, `/` its other names; after `|`, those of the file system.
 */
const CMDLETS: Record<string, string> = {
  'Where-Object': `InputObject: FilterScript: Property: Value: ${COMPARISONS} Is IsNot Not`,
  'ForEach-Object': 'InputObject: Begin: Process: End: RemainingScripts: MemberName: ArgumentList/Args: Parallel: ThrottleLimit: TimeoutSeconds: AsJob UseNewRunspace WhatIf/wi Confirm/cf',
  'Select-Object': 'InputObject: Property: ExcludeProperty: ExpandProperty: Unique CaseInsensitive Last: First: Skip: SkipLast: Wait Index: SkipIndex:',
  'Sort-Object': 'Stable Descending Unique Top: Bottom: InputObject: Property: Culture: CaseSensitive',
  'Measure-Object': 'InputObject: Property: StandardDeviation Sum AllStats Average Maximum Minimum Line Word Character IgnoreWhiteSpace',
  'Group-Object': 'NoElement AsHashTable/AHT AsString InputObject: Property: Culture: CaseSensitive',
  'Tee-Object': 'InputObject: FilePath/Path: LiteralPath/PSPath/LP: Append Encoding: Variable:',
  'Get-Unique': 'InputObject: AsString OnType CaseInsensitive',
  'Get-Content': 'ReadCount: TotalCount/First/Head: Tail/Last: Path: LiteralPath/PSPath/LP: Filter: Include: Exclude: Force Credential: | Delimiter: Wait Raw Encoding: AsByteStream Stream:',
  'Set-Content': 'Value: PassThru Path: LiteralPath/PSPath/LP: Filter: Include: Exclude: Force Credential: WhatIf/wi Confirm/cf | NoNewline Encoding: AsByteStream Stream:',
  'Add-Content': 'Value: PassThru Path: LiteralPath/PSPath/LP: Filter: Include: Exclude: Force Credential: WhatIf/wi Confirm/cf | NoNewline Encoding: AsByteStream Stream:',
  'Out-File': 'FilePath/Path: LiteralPath/PSPath/LP: Encoding: Append Force NoClobber/NoOverwrite Width: NoNewline InputObject: WhatIf/wi Confirm/cf',
  'Stop-Process': 'Name/ProcessName: Id: InputObject: PassThru Force WhatIf/wi Confirm/cf',
  'Get-Process': 'Name/ProcessName: Id/PID: InputObject: IncludeUserName Module FileVersionInfo/FV/FVI',
};

const readParams = (list: string): PsParam[] => list.trim().split(' ').map((word) => {
  const [name, ...aliases] = word.replace(':', '').split('/');
  return { name, aliases, ...(word.includes(':') ? { type: 'System.Object' } : {}) };
});
/** By their name in lower case. */
export const SHORTENED = new Map(Object.entries(CMDLETS).map(([name, list]): [string, PsCmdlet] => {
  const [own, fileSystem = ''] = list.split(' | ');
  // PowerShell looks for `-WhatIf` and `-Confirm` among the common parameters, after those of the command.
  const shouldProcess = own.includes('WhatIf/wi');
  return [name.toLowerCase(), { name, own: readParams(own.replace(' WhatIf/wi Confirm/cf', '')), fileSystem: fileSystem ? readParams(fileSystem) : [], positions: [], shouldProcess }];
}));

const cmdletOf = (stage: string): PsCmdlet | undefined => SHORTENED.get(psCmdlet(/^\s*([\w%?-]+)(?=\s|$)/.exec(stage)?.[1] ?? ''));
const NAME = /^-([A-Za-z]\w*)(?::(?!:)([\s\S]+))?$/;

function fullStage(typed: string, first: boolean): string {
  // `… | %{ $_ }`, `where{ … }`: a block needs no space before it. Alone, `foreach{` is a loop.
  const stage = first ? typed : typed.replace(/^(\s*)([%?]|[A-Za-z][\w-]*)(?=\{)/, (all, space: string, name: string) => (/^(?:where|foreach|sort|group)-object$/.test(psCmdlet(name)) ? `${space}${name} ` : all));
  const cmdlet = cmdletOf(stage);
  if (!cmdlet) return stage;
  return psSplit(stage, ' ').map((word) => {
    const m = NAME.exec(word);
    const param = m ? resolvePsParam(cmdlet, m[1]) : null;
    if (!m || !param || typeof param === 'string') return word;
    const name = param.name.toLowerCase() === m[1].toLowerCase() ? m[1] : param.name;
    return m[2] === undefined ? `-${name}` : param.type ? `-${name} ${m[2]}` : `-${name}:${m[2]}`;
  }).join(' ');
}

/** The line with the names of its parameters in full; what is wrong or ambiguous stays as typed. */
export function fullNames(line: string): string {
  if (!/\s-[A-Za-z]|\|\s*[\w%?-]+\{/.test(line)) return line;
  return psSplit(line, ';').map((part) => psSplit(part, '|').map((stage, i) => fullStage(stage, i === 0)).join('|')).join(';');
}

/** What PowerShell says of a parameter of this command that it does not have, or cannot tell from another. */
export function wrongName(stage: string): { cmdlet: string; message: string } | null {
  const cmdlet = cmdletOf(stage);
  if (!cmdlet) return null;
  for (const word of psSplit(stage.trim(), ' ')) {
    const m = NAME.exec(word);
    const param = m ? resolvePsParam(cmdlet, m[1]) : null;
    if (typeof param === 'string') return { cmdlet: cmdlet.name, message: param };
  }
  return null;
}
