import type { FSNode, OutputLine } from './types';
import type { ArchiveDeps, ArchiveResult } from './archives';
import { entriesOf, pack, unpack, type Entry } from './archivePack';
import { notSimulated } from './textTools';
import { parsePsArgs, psList, type PsCmdlet } from './psParams';

/**
 * `Compress-Archive` and `Expand-Archive` (Microsoft.PowerShell.Archive 1.2.5,
 * PowerShell 7.7), captured on 22 December 2026. Both say nothing when all
 * goes well.
 */
const PATHS = 'System.String[]';
const COMPRESS: PsCmdlet = {
  name: 'Compress-Archive',
  own: [
    { name: 'Path', type: PATHS }, { name: 'LiteralPath', aliases: ['PSPath'], type: PATHS }, { name: 'DestinationPath', type: 'System.String' },
    { name: 'CompressionLevel', type: 'System.String' }, { name: 'Update' }, { name: 'Force' }, { name: 'PassThru' },
  ],
  shouldProcess: true,
  positions: ['Path', 'DestinationPath'],
};
const EXPAND: PsCmdlet = {
  name: 'Expand-Archive',
  own: [
    { name: 'Path', type: 'System.String' }, { name: 'LiteralPath', aliases: ['PSPath'], type: 'System.String' },
    { name: 'DestinationPath', type: 'System.String' }, { name: 'Force' }, { name: 'PassThru' },
  ],
  shouldProcess: true,
  positions: ['Path', 'DestinationPath'],
};

export interface PsArchiveDeps extends ArchiveDeps {
  /** A path with wildcards, expanded; a plain path comes back as it is. */
  expand: (typed: string) => string[];
  winPath: (typed: string) => string;
}

const err = (text: string): OutputLine => ({ text, type: 'error' });
const said = (text: string): ArchiveResult => ({ lines: [err(text)], status: 1 });
const lastPart = (typed: string, deps: PsArchiveDeps) => deps.place(typed).split('/').pop() ?? '';
const parentOf = (typed: string) => /^(.*)[\\/][^\\/]+$/.exec(typed.replace(/[\\/]+$/, ''))?.[1];

/** An archive of PowerShell names files only, except for empty folders. */
function filesOf(node: FSNode, name: string): Entry[] {
  const all = entriesOf(node, name, true, () => true);
  return all.filter((e) => e.content !== undefined || !all.some((o) => o.name.startsWith(`${e.name}/`)));
}

export function runCompressArchive(args: string[], deps: PsArchiveDeps): ArchiveResult {
  const fail = (text: string): ArchiveResult => ({ lines: [err(`Compress-Archive: ${text}`)], status: 1 });
  const parsed = parsePsArgs(COMPRESS, args);
  if ('text' in parsed) return { lines: [parsed], status: 1 };
  const { values, switches } = parsed;
  if (switches.has('WhatIf') || switches.has('PassThru')) return notSimulated('Compress-Archive', switches.has('WhatIf') ? '-WhatIf' : '-PassThru');
  const sources = psList(values.LiteralPath ?? values.Path);
  const typed = values.DestinationPath;
  // The real cmdlet asks for what is missing, one question at a time.
  if (!sources.length || !typed) return said('Compress-Archive: indiquez ce qu\'il faut archiver (-Path) et le nom de l\'archive (-DestinationPath).');
  if (/\.(?!zip$)[^.\\/]+$/i.test(typed)) return said(`Compress-Archive: dans ce terminal d'entraînement, l'archive doit finir par .zip (reçu : ${typed}).`);
  const archive = /\.zip$/i.test(typed) ? typed : `${typed}.zip`;
  const folder = parentOf(archive);
  if (folder && deps.node(folder)?.type !== 'directory') return fail(`The path '${deps.winPath(folder)}' either does not exist or is not a valid file system path.`);
  const nodes: Array<[string, FSNode]> = [];
  for (const source of sources) {
    const matches = values.LiteralPath ? [source] : deps.expand(source);
    const known = matches.flatMap((m): Array<[string, FSNode]> => { const n = deps.node(m); return n ? [[m, n]] : []; });
    if (!known.length) return fail(`The path '${source}' either does not exist or is not a valid file system path.`);
    nodes.push(...known);
  }
  const old = deps.node(archive);
  if (old && !switches.has('Force') && !switches.has('Update')) {
    return fail(`The archive file ${deps.winPath(archive)} already exists. Use the -Update parameter to update the existing archive file or use the -Force parameter to overwrite the existing archive file.`);
  }
  if (old?.type === 'directory') return fail(`The archive file ${deps.winPath(archive)} is a folder.`);
  const kept = old && switches.has('Update') ? unpack(old.content)?.entries ?? [] : [];
  const entries = new Map(kept.map((e) => [e.name, e]));
  const self = deps.place(archive);
  for (const [source, node] of nodes) {
    if (deps.place(source) === self) continue;
    for (const e of filesOf(node, lastPart(source, deps))) entries.set(e.name, e);
  }
  const content = pack('zip', [...entries.values()], false);
  return {
    lines: [], status: 0,
    writes: [{ path: archive, entry: { name: '', content, permissions: '-rw-r--r--', owner: deps.user, group: deps.user } }],
    refused: (p) => `Compress-Archive: Access to the path '${deps.winPath(p)}' is denied.`,
  };
}

export function runExpandArchive(args: string[], deps: PsArchiveDeps): ArchiveResult {
  const fail = (text: string): ArchiveResult => ({ lines: [err(`Expand-Archive: ${text}`)], status: 1 });
  const parsed = parsePsArgs(EXPAND, args);
  if ('text' in parsed) return { lines: [parsed], status: 1 };
  const { values, switches } = parsed;
  if (switches.has('WhatIf') || switches.has('PassThru')) return notSimulated('Expand-Archive', switches.has('WhatIf') ? '-WhatIf' : '-PassThru');
  const typed = values.LiteralPath ?? values.Path;
  if (!typed) return said('Expand-Archive: indiquez l\'archive à ouvrir (-Path).');
  const node = deps.node(typed);
  if (!node) return fail(`The path '${typed}' either does not exist or is not a valid file system path.`);
  const opened = node.type === 'file' ? unpack(node.content) : null;
  // PowerShell only gives a .NET message here ("End of Central Directory record could not be found.").
  if (opened?.kind !== 'zip') return said(`Expand-Archive: ${typed} n'est pas une archive zip.`);
  // Without a destination, a folder named after the archive is made where the learner is.
  const into = (values.DestinationPath ?? lastPart(typed, deps).replace(/\.zip$/i, '')).replace(/[\\/]+$/, '') || '.';
  const target = deps.node(into);
  if (target?.type === 'file') return fail(`The path '${into}' is a file, not a folder.`);
  const lines: OutputLine[] = [];
  const at = (e: Entry) => `${into}/${e.name}`;
  const writes = opened.entries.filter((e) => {
    if (e.content === undefined || switches.has('Force') || !deps.node(at(e))) return true;
    const file = deps.winPath(at(e));
    lines.push(err(`Write-Error: Failed to create file '${file}' while expanding the archive file '${deps.winPath(typed)}' contents as the file '${file}' already exists. Use the -Force parameter if you want to overwrite the existing directory '${file}' contents when expanding the archive file.`));
    return false;
  });
  const folder: Entry = { name: '', permissions: 'drwxr-xr-x', owner: deps.user, group: deps.user };
  return {
    lines, status: lines.length ? 1 : 0,
    writes: [...(target ? [] : [{ path: into, entry: folder }]), ...writes.map((e) => ({ path: at(e), entry: e }))],
    refused: (p) => `Expand-Archive: Access to the path '${deps.winPath(p)}' is denied.`,
  };
}
