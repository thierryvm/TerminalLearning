/**
 * ~/.config/starship.toml: what `starship config` writes in it, and the prompt
 * it gives. Checked against Starship 1.28.1 on 22 December 2026
 * (src/test/fixtures/ownThemes.json). Drawn here: the directory, the Git branch
 * and status, the user, the time, the line break and the symbol. The other
 * modules (nodejs, battery…) are kept in the file and show nothing.
 */
import { strftime } from './dateFormat';
import type { ThemeContext, ThemeRepo } from './promptThemes';

export type TomlValue = string | number | boolean;
/** `directory.style` → its value. */
export type Toml = Map<string, TomlValue>;

const ESC = '\x1b[';
const OFF = `${ESC}0m`;

// ── The file ────────────────────────────────────────────────────────────────

const KEY = String.raw`(?:"[^"]*"|[\w-]+)`;
const SECTION = new RegExp(String.raw`^\s*\[\s*(${KEY}(?:\s*\.\s*${KEY})*)\s*\]\s*(?:#.*)?$`);
const ENTRY = new RegExp(String.raw`^\s*(${KEY}(?:\s*\.\s*${KEY})*)\s*=\s*(.*)$`);
const VALUE = /^(?:"((?:[^"\\]|\\.)*)"|'''(.*?)'''|'([^']*)'|(true|false)|([+-]?\d+(?:\.\d+)?))\s*(?:#.*)?$/;
const keyName = (raw: string): string => raw.replace(/\s*\.\s*/g, '.').replace(/"/g, '');
const ESCAPES: Record<string, string> = { n: '\n', t: '\t', '"': '"', '\\': '\\' };

function tomlValue(raw: string): TomlValue | undefined {
  const [, double, triple, single, flag, number] = VALUE.exec(raw.trim()) ?? [];
  if (double !== undefined) return double.replace(/\\(.)/g, (whole, c: string) => ESCAPES[c] ?? whole);
  if (triple !== undefined) return triple;
  if (single !== undefined) return single;
  if (flag !== undefined) return flag === 'true';
  return number === undefined ? undefined : Number(number);
}

/** One `key = value` per line, under `[sections]`. The number of the first line that is not TOML otherwise. */
export function readToml(text: string): { ok: true; values: Toml } | { ok: false; line: number } {
  const values: Toml = new Map();
  let section = '';
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (/^\s*(?:#.*)?$/.test(lines[i])) continue;
    const opened = SECTION.exec(lines[i]);
    if (opened) { section = `${keyName(opened[1])}.`; continue; }
    const entry = ENTRY.exec(lines[i]);
    const value = entry && tomlValue(entry[2]);
    if (!entry || value === null || value === undefined) return { ok: false, line: i + 1 };
    values.set(section + keyName(entry[1]), value);
  }
  return { ok: true, values };
}

/** A value as Starship writes it: `true` and `12` bare, the rest between quotes. */
function printed(typed: string): string {
  if (/^(?:true|false|[+-]?\d+(?:\.\d+)?|"(?:[^"\\]|\\.)*")$/.test(typed)) return typed;
  if (/["\\]/.test(typed) && !/\n|'''|'$/.test(typed)) return typed.includes("'") ? `'''${typed}'''` : `'${typed}'`;
  return `"${typed.replace(/[\\"]/g, '\\$&').replace(/\n/g, '\\n')}"`;
}

/** The file with `name` set to `typed`; its other lines stay as they are. Null when `name` goes through a value. */
export function setToml(text: string, name: string, typed: string): string | null {
  const read = readToml(text);
  const names = name.split('.');
  if (!read.ok || names.some((_, i) => i > 0 && read.values.has(names.slice(0, i).join('.')))) return null;
  const line = (key: string) => `${key} = ${printed(typed)}`;
  const lines = text.split('\n');
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  const wanted = names.slice(0, -1).join('.');
  const key = names[names.length - 1];
  let section = '';
  let end = wanted ? -1 : 0;
  for (let i = 0; i < lines.length; i++) {
    const opened = SECTION.exec(lines[i]);
    if (opened) section = keyName(opened[1]);
    const entry = opened ? null : ENTRY.exec(lines[i]);
    if (entry && [section, keyName(entry[1])].filter(Boolean).join('.') === name) {
      lines[i] = line(entry[1]);
      return `${lines.join('\n')}\n`;
    }
    if (section === wanted && (opened || entry)) end = i + 1;
  }
  if (end >= 0) {
    lines.splice(end, 0, line(key));
    return `${lines.join('\n')}\n`;
  }
  const parents = names.slice(0, -1).map((_, i) => names.slice(0, i + 1).join('.'))
    .filter((s) => !lines.some((l) => { const m = SECTION.exec(l); return m && keyName(m[1]) === s; }));
  return `${[...lines, ...parents.flatMap((s) => ['', `[${s}]`]), line(key)].join('\n').replace(/^\n/, '')}\n`;
}

// ── What each option may be called ──────────────────────────────────────────

const GIT_SIGNS = { conflicted: '=', stashed: '\\$', deleted: '✘', renamed: '»', modified: '!', typechanged: '', staged: '+', untracked: '?', ahead: '⇡', behind: '⇣', diverged: '⇕', up_to_date: '' };
type Options = Record<string, TomlValue>;
/** The modules drawn here, with Starship's own settings. */
const MODULES: Record<string, Options> = {
  username: { format: '[$user]($style) in ', style_user: 'yellow bold', style_root: 'red bold', show_always: false, disabled: false },
  directory: { format: '[$path]($style)[$read_only]($read_only_style) ', style: 'cyan bold', truncation_length: 3, truncate_to_repo: true, truncation_symbol: '', home_symbol: '~', read_only: '🔒', read_only_style: 'red', disabled: false },
  git_branch: { format: 'on [$symbol$branch(:$remote_branch)]($style) ', symbol: '\ue0a0 ', style: 'bold purple', truncation_length: 0, truncation_symbol: '…', only_attached: false, always_show_remote: false, disabled: false },
  git_status: { format: '([\\[$all_status$ahead_behind\\]]($style) )', style: 'red bold', ...GIT_SIGNS, ignore_submodules: false, disabled: false },
  time: { format: 'at [$time]($style) ', style: 'bold yellow', time_format: '%T', use_12hr: false, disabled: true },
  line_break: { disabled: false },
  character: { format: '$symbol ', success_symbol: '[❯](bold green)', error_symbol: '[❯](bold red)', vimcmd_symbol: '[❮](bold green)', disabled: false },
};
const ROOT = ['$schema', 'format', 'right_format', 'continuation_prompt', 'scan_timeout', 'command_timeout', 'add_newline', 'follow_symlinks', 'palette', 'palettes', 'profiles'];
/** Modules Starship has and this terminal does not draw. */
const OTHER_MODULES = 'aws azure battery buf bun c cmake cmd_duration cobol cpp conda container crystal custom daml dart deno direnv docker_context dotnet elixir elm env_var erlang fennel fill fortran fossil_branch fossil_metrics gcloud git_commit git_metrics git_state gleam golang gradle guix_shell haskell haxe helm hg_branch hg_state hostname java jobs julia kotlin kubernetes localip lua memory_usage meson mise mojo nats netns nim nix_shell nodejs ocaml odin opa openstack os package perl php pijul_channel pixi pulumi purescript python quarto raku red rlang ruby rust scala shell shlvl singularity solidity spack status sudo swift terraform typst vagrant vcsh vlang xmake zig'.split(' ');

const own = <T,>(of: Record<string, T>, key: string): T | undefined => (Object.prototype.hasOwnProperty.call(of, key) ? of[key] : undefined);

/** What Starship says at the next prompt about a name it does not know, or a value of the wrong kind. */
export function starshipWarning(name: string, values: Toml): string | undefined {
  const [module, option, ...more] = name.split('.');
  const warn = (text: string) => `[WARN] - (starship::config): ${text}`;
  if (module === 'palettes' || more.length) return undefined;
  const options = own(MODULES, module);
  if (option === undefined) {
    if (module === 'palette' && ![...values.keys()].some((k) => k.startsWith(`palettes.${String(values.get('palette'))}.`))) return warn(`Could not find color palette: ${String(values.get('palette'))}`);
    return ROOT.includes(module) || options || OTHER_MODULES.includes(module) ? undefined : warn(`Error in 'StarshipRoot' at '${module}': Unknown key`);
  }
  if (!options) return undefined;
  const title = module.split('_').map((w) => w[0].toUpperCase() + w.slice(1)).join('');
  const usual = own(options, option);
  if (usual === undefined) return warn(`Error in '${title}' at '${option}': Unknown key`);
  const value = values.get(name);
  if (typeof usual === typeof value || value === undefined) return undefined;
  const shown = typeof value === 'string' ? `string "${value}"` : `${typeof value === 'number' ? 'integer' : 'boolean'} \`${value}\``;
  const expected = { string: 'a borrowed string', number: 'i64', boolean: 'a boolean' }[typeof usual as 'string' | 'number' | 'boolean'];
  return warn(`Failed to load config value: Error in '${title}' at '${option}': invalid type: ${shown}, expected ${expected}`);
}

/** Known to Starship, invisible here. */
export const starshipNotDrawn = (name: string): boolean => {
  const [module] = name.split('.');
  return OTHER_MODULES.includes(module) || module === 'right_format';
};

// ── Styles: `bold bg:#334155 fg:#e2e8f0` ────────────────────────────────────

const COLORS = ['black', 'red', 'green', 'yellow', 'blue', 'purple', 'cyan', 'white'];
const ATTRIBUTES: Record<string, number> = { bold: 1, dimmed: 2, italic: 3, underline: 4, blink: 5, inverted: 7, hidden: 8, strikethrough: 9 };

function colorCodes(name: string, behind: boolean, palette: ReadonlyMap<string, string>): string | undefined {
  const color = palette.get(name) ?? name;
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
  if (hex) return `${behind ? 48 : 38};2;${hex.slice(1).map((h) => parseInt(h, 16)).join(';')}`;
  if (/^\d{1,3}$/.test(color) && Number(color) < 256) return `${behind ? 48 : 38};5;${color}`;
  const n = COLORS.indexOf(color.replace(/^bright-/, ''));
  return n < 0 ? undefined : String(n + (color.startsWith('bright-') ? 90 : 30) + (behind ? 10 : 0));
}

/** The codes of a style; empty when a word of it is unknown, as in Starship: the text then has no style at all. */
export function styleCodes(style: string, palette: ReadonlyMap<string, string> = new Map()): string {
  const attributes: number[] = [];
  let front: string | undefined;
  let back: string | undefined;
  for (const word of style.toLowerCase().split(/\s+/).filter(Boolean)) {
    const attribute = own(ATTRIBUTES, word);
    if (attribute !== undefined) { attributes.push(attribute); continue; }
    if (word === 'none') return '';
    const behind = word.startsWith('bg:');
    const code = colorCodes(word.replace(/^[fb]g:/, ''), behind, palette);
    if (!code) return '';
    if (behind) back = code; else front = code;
  }
  const codes = [...attributes, back, front].filter((c) => c !== undefined);
  return codes.length ? `${ESC}${codes.join(';')}m` : '';
}

// ── Formats: `[$path]($style) ( $x)` ────────────────────────────────────────

type Node = { text: string } | { name: string } | { inside: Node[]; style: string } | { onlyIf: Node[] };

/** Null for a format Starship refuses: an unclosed `[`, a lone `)`… */
function parseFormat(format: string): Node[] | null {
  let i = 0;
  const until = (end: string, depth = 0): Node[] | null => {
    if (depth > 50) return null;
    const nodes: Node[] = [];
    let text = '';
    const flush = () => { if (text) nodes.push({ text }); text = ''; };
    while (i < format.length && format[i] !== end) {
      const c = format[i];
      if (c === '\\' && i + 1 < format.length) { text += format[i + 1]; i += 2; continue; }
      if (c === '$') {
        const name = /^\$(?:\{([^}]+)\}|(\w+))/.exec(format.slice(i));
        if (!name) return null;
        flush();
        nodes.push({ name: name[1] ?? name[2] });
        i += name[0].length;
        continue;
      }
      if (c === '[' || c === '(') {
        flush();
        i++;
        const inside = until(c === '[' ? ']' : ')', depth + 1);
        if (!inside) return null;
        if (c === '(') { nodes.push({ onlyIf: inside }); continue; }
        const style = /^\(([^)]*)\)/.exec(format.slice(i));
        if (!style) return null;
        i += style[0].length;
        nodes.push({ inside, style: style[1] });
        continue;
      }
      if (c === ']' || c === ')') return null;
      text += c;
      i++;
    }
    if (end) { if (format[i] !== end) return null; i++; }
    flush();
    return nodes;
  };
  return until('');
}

interface Drawing {
  /** A variable's text; undefined when the module has no such variable. */
  value: (name: string) => string | undefined;
  /** `$style` in a style. */
  style: (name: string) => string | undefined;
  palette: ReadonlyMap<string, string>;
}

const filled = (nodes: Node[], d: Drawing): boolean =>
  nodes.some((n) => ('name' in n ? Boolean(d.value(n.name)) : 'inside' in n ? filled(n.inside, d) : 'onlyIf' in n && filled(n.onlyIf, d)));

/** The parts of a text that already have a style. */
const STYLED = /(\x1b\[[\d;]+m[^\x1b]*\x1b\[0m)/;

function draw(nodes: Node[], d: Drawing, codes = ''): string {
  const styled = (text: string) => (text && codes ? `${codes}${text}${OFF}` : text);
  return nodes.map((n) => {
    if ('text' in n) return styled(n.text);
    // A text that brings its own style (a symbol, a module) keeps it.
    if ('name' in n) return (d.value(n.name) ?? '').split(STYLED).map((t) => (t.startsWith(ESC) ? t : styled(t))).join('');
    if ('onlyIf' in n) return filled(n.onlyIf, d) ? draw(n.onlyIf, d, codes) : '';
    return draw(n.inside, d, styleCodes(n.style.replace(/\$(\w+)/g, (_, name: string) => d.style(name) ?? ''), d.palette));
  }).join('');
}

// ── The modules ─────────────────────────────────────────────────────────────

const parts = (dir: string): string[] => dir.split('/').filter(Boolean);

function pathShown({ dir, repoDir }: ThemeContext, o: Options): string {
  const limit = Number(o.truncation_length);
  const symbol = String(o.truncation_symbol);
  const inRepo = repoDir !== undefined && o.truncate_to_repo === true;
  const above = inRepo ? parts(repoDir).length - 1 : 0;
  const all = parts(dir).slice(above);
  const cut = limit > 0 && all.length > limit;
  const text = cut || above > 0 ? `${symbol}${(cut ? all.slice(-limit) : all).join('/')}` : dir;
  return text.replace(/^~/, String(o.home_symbol));
}

function statusVars(r: ThemeRepo, sign: (name: string, count: number) => string): Record<string, string> {
  const { ahead = 0, behind = 0 } = r.remote ?? {};
  const one: Record<string, string> = {
    conflicted: '', stashed: '', deleted: sign('deleted', r.deleted + r.stagedDeleted), renamed: '', modified: sign('modified', r.modified), typechanged: '',
    staged: sign('staged', r.stagedNew + r.stagedModified), untracked: sign('untracked', r.untracked),
  };
  const distance = ahead && behind ? sign('diverged', 1) : ahead ? sign('ahead', ahead) : behind ? sign('behind', behind) : r.remote ? sign('up_to_date', 1) : '';
  return { ...one, all_status: Object.values(one).join(''), ahead_behind: distance };
}

/** The prompt of a starship.toml. A file that is not TOML gives Starship's own prompt, as the real one does. */
export function drawStarship(text: string, c: ThemeContext): string {
  const read = readToml(text);
  const values: Toml = read.ok ? read.values : new Map();
  const chosen = `palettes.${String(values.get('palette'))}.`;
  const palette = new Map([...values].flatMap(([k, v]): [string, string][] => (values.has('palette') && k.startsWith(chosen) ? [[k.slice(chosen.length).toLowerCase(), String(v)]] : [])));

  const module = (name: string): string | undefined => {
    const usual = own(MODULES, name);
    if (!usual) return undefined;
    // A value of the wrong kind (`334155` without its `#`): the whole module loses its settings.
    const given = Object.keys(usual).flatMap((k): [string, TomlValue][] => { const v = values.get(`${name}.${k}`); return v === undefined ? [] : [[k, v]]; });
    const o: Options = given.every(([k, v]) => typeof v === typeof usual[k]) ? { ...usual, ...Object.fromEntries(given) } : usual;
    if (o.disabled === true) return '';
    if (name === 'line_break') return '\n';
    const vars: Record<string, string> = {};
    let style = String(o.style ?? '');
    const sub = (format: string, value: Drawing['value'] = () => undefined): string =>
      draw(parseFormat(format) ?? [], { value, style: (s) => (s === 'style' ? style : undefined), palette });
    if (name === 'username') {
      if (o.show_always !== true && c.user !== 'root') return '';
      vars.user = c.user;
      style = String(c.user === 'root' ? o.style_root : o.style_user);
    } else if (name === 'directory') vars.path = pathShown(c, o);
    else if (name === 'time') vars.time = c.now ? strftime(c.now, String(o.time_format).replace(/%T/g, '%H:%M:%S').replace(/%R/g, '%H:%M')) : c.time;
    else if (name === 'character') vars.symbol = sub(String(c.ok ? o.success_symbol : o.error_symbol));
    else if (!c.repo) return '';
    else if (name === 'git_branch') { vars.symbol = String(o.symbol); vars.branch = c.repo.branch; }
    else Object.assign(vars, statusVars(c.repo, (sign, count) => (count ? sub(String(o[sign]), (v) => (v === 'count' || v === 'ahead_count' || v === 'behind_count' ? String(count) : undefined)) : '')));
    return sub(String(o.format), (v) => own(vars, v));
  };

  const format = typeof values.get('format') === 'string' ? String(values.get('format')) : '$all';
  const nodes = parseFormat(format) ?? [];
  const named = new Set(nodes.flatMap(function names(n): string[] {
    return 'name' in n ? [n.name] : 'inside' in n ? n.inside.flatMap(names) : 'onlyIf' in n ? n.onlyIf.flatMap(names) : [];
  }));
  const all = () => Object.keys(MODULES).filter((m) => !named.has(m)).map((m) => module(m) ?? '').join('');
  const prompt = draw(nodes, { value: (name) => (name === 'all' ? all() : module(name)), style: () => undefined, palette });
  return `${values.get('add_newline') === false ? '' : '\n'}${prompt}`;
}
