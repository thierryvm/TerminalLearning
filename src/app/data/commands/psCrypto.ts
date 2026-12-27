import type { OutputLine } from './types';
import { decodeBase64, encodeBase64, sha256Hex, storedBytes } from './encoding';

/**
 * What PowerShell offers instead of `base64` and `sha256sum`: `Get-FileHash`
 * and the .NET `[Convert]` methods. Outputs captured in PowerShell 7.6 on
 * 21 December 2026. Only SHA256 is computed: the other algorithms PowerShell
 * accepts print a note rather than a made-up fingerprint.
 */

/** How the files named on the command line are found and read. */
export interface HashFiles {
  read: (path: string) => { content: string } | { error: 'missing' | 'directory' | 'denied' };
  winPath: (path: string) => string;
  /** A path with wildcards, expanded; a plain path comes back as it is. */
  expand: (path: string) => string[];
}

const err = (text: string): OutputLine => ({ text, type: 'error' });
const out = (text: string): OutputLine => ({ text, type: 'output' });

const ALGORITHMS = ['SHA1', 'SHA256', 'SHA384', 'SHA512', 'MD5'];

interface HashRequest {
  paths: string[];
  algorithm: string;
}

function parseHashArgs(args: string[]): HashRequest {
  const request: HashRequest = { paths: [], algorithm: 'SHA256' };
  for (let i = 0; i < args.length; i++) {
    const lower = args[i].toLowerCase();
    if (lower === '-algorithm' || lower === '-a') request.algorithm = args[++i] ?? '';
    // `-Path` only names the parameter: its value is the next word.
    else if (!args[i].startsWith('-')) request.paths.push(...args[i].split(',').filter(Boolean));
  }
  return request;
}

/** One entry per file: its fingerprint, or the line PowerShell prints instead (an error, or a note). */
function fileHashes(args: string[], files: HashFiles): ({ hash: string; path: string } | OutputLine)[] {
  const { paths, algorithm } = parseHashArgs(args);
  const known = ALGORITHMS.find((a) => a === algorithm.toUpperCase());
  if (!known) {
    return [err(`Get-FileHash: Cannot validate argument on parameter 'Algorithm'. The argument "${algorithm}" does not belong to the set "${ALGORITHMS.join(',')}" specified by the ValidateSet attribute. Supply an argument that is in the set and then try the command again.`)];
  }
  if (!paths.length) return [err('Get-FileHash: indiquez un fichier, par exemple Get-FileHash rapport.txt')];
  if (known !== 'SHA256') return [{ text: `Get-FileHash -Algorithm ${known} n'est pas simulé ici : seul SHA256 l'est.`, type: 'info' }];
  return paths.flatMap(files.expand).map((path) => {
    const file = files.read(path);
    if ('error' in file) {
      return err(file.error === 'missing'
        ? `Get-FileHash: Cannot find path '${files.winPath(path)}' because it does not exist.`
        : `Get-FileHash: Access to the path '${files.winPath(path)}' is denied.`);
    }
    return { hash: sha256Hex(storedBytes(file.content)).toUpperCase(), path: files.winPath(path) };
  });
}

/** `Get-FileHash file`: a table with the algorithm, the fingerprint in capitals and the full path. */
export function runGetFileHash(args: string[], files: HashFiles): OutputLine[] {
  const row = (a: string, h: string, p: string) => out(`${a.padEnd(16)}${h.padEnd(71)}${p}`);
  const results = fileHashes(args, files);
  const messages = results.filter((r) => 'text' in r);
  const rows = results.filter((r) => 'hash' in r).map((r) => row('SHA256', r.hash, r.path));
  if (!rows.length) return messages;
  return [out(''), row('Algorithm', 'Hash', 'Path'), row('---------', '----', '----'), ...rows, out(''), out(''), ...messages];
}

const HASH_VALUE = /^\(\s*get-filehash\s+([^()]+)\)\.hash(\.tolower\(\))?(?:\s+-eq\s+(?:"([^"]*)"|'([^']*)'))?$/i;

/**
 * `(Get-FileHash file).Hash`, `.Hash.ToLower()` and `.Hash -eq "…"` (which
 * ignores capitals and answers True or False). Undefined for any other line.
 */
export function runGetFileHashValue(line: string, splitArgs: (text: string) => string[], files: HashFiles): OutputLine[] | undefined {
  const m = line.match(HASH_VALUE);
  if (!m) return undefined;
  const expected = m[3] ?? m[4];
  return fileHashes(splitArgs(m[1].trim()), files).map((r) => {
    if ('text' in r) return r;
    if (expected !== undefined) return out(r.hash === expected.toUpperCase() ? 'True' : 'False');
    return out(m[2] ? r.hash.toLowerCase() : r.hash);
  });
}

const BAD_BASE64 =
  'MethodInvocationException: Exception calling "FromBase64String" with "1" argument(s): "The input is not a valid Base-64 string as it contains a non-base 64 character, more than two padding characters, or an illegal character among the padding characters."';

const ENCODING = String.raw`\[(?:System\.)?Text\.Encoding\]::UTF8`;
const CONVERT = String.raw`\[(?:System\.)?Convert\]::`;
const STRING = String.raw`\(\s*(["'])(.*?)\1\s*\)`;
const DECODE = new RegExp(String.raw`^${ENCODING}\.GetString\(\s*${CONVERT}FromBase64String${STRING}\s*\)$`, 'i');
const ENCODE = new RegExp(String.raw`^${CONVERT}ToBase64String\(\s*${ENCODING}\.GetBytes${STRING}\s*\)$`, 'i');
const BYTES = new RegExp(String.raw`^${CONVERT}FromBase64String${STRING}$`, 'i');

/** `"$x"` holds a variable, which this terminal does not know: no answer rather than a wrong one. */
const hasVariable = (m: RegExpMatchArray): boolean => m[1] === '"' && m[2].includes('$');

/**
 * The .NET base64 one-liners a PowerShell user types, or undefined when the
 * line is not one of them. Unlike `base64`, a string has no final newline:
 * `Soleil2026` encodes to `U29sZWlsMjAyNg==`.
 */
export function runPsBase64(line: string): OutputLine[] | undefined {
  let m: RegExpMatchArray | null;
  if ((m = line.match(ENCODE))) return hasVariable(m) ? undefined : [out(encodeBase64(new TextEncoder().encode(m[2])))];
  const decode = line.match(DECODE);
  const bytes = decode ?? line.match(BYTES);
  if (!bytes || hasVariable(bytes)) return undefined;
  // .NET refuses the whole string at the first bad character, where GNU base64 prints what came before.
  // It also refuses padding anywhere but at the end (`QQ==QQ==`).
  const typed = bytes[2].replace(/\s/g, '');
  const { bytes: data, valid } = decodeBase64(typed);
  if (!valid || /=[^=]/.test(typed)) return [err(BAD_BASE64)];
  if (!decode) return [...data].map((b) => out(String(b)));
  return new TextDecoder().decode(data).split(/\r?\n/).map(out);
}
