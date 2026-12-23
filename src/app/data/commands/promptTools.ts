/**
 * Starship (bash), Oh My Zsh (zsh) and Oh My Posh (PowerShell): what they print
 * and what they change in the session. Checked against Starship 1.28.1, Oh My
 * Zsh (master) and Oh My Posh 33.4.4 on 22 December 2026. They only exist where
 * a lesson installed them; promptThemes.ts draws their prompts.
 */
import { OMZ_PROMPTS } from './omzPrompts';
import { poshFile, readPoshFile } from './poshConfig';
import { readToml, setToml, starshipNotDrawn, starshipWarning } from './starshipConfig';
import type { CommandOutput, OutputLine, TerminalState } from './types';

/** What these tools need from the engine. */
export interface PromptToolDeps {
  read: (path: string) => string | undefined;
  /** Null when the folder does not exist. */
  write: (state: TerminalState, path: string, content: string) => TerminalState | null;
  /** The names in a folder; none when it does not exist. */
  list: (path: string) => string[];
  /** False when a pipe or a file receives the answer: Oh My Zsh then prints names only. */
  toScreen: boolean;
  /** Runs a line in the session. */
  run: (state: TerminalState, line: string) => CommandOutput;
}

const out = (text: string): OutputLine => ({ text, type: 'output' });
const info = (text: string): OutputLine => ({ text, type: 'info' });
const error = (text: string): OutputLine => ({ text, type: 'error' });
const own = (of: Record<string, string> | undefined, key: string): string | undefined =>
  of && Object.prototype.hasOwnProperty.call(of, key) ? of[key] : undefined;
const withVars = (state: TerminalState, vars: Record<string, string>): TerminalState => ({ ...state, shellVars: { ...state.shellVars, ...vars } });

// ── Starship ────────────────────────────────────────────────────────────────

export const STARSHIP_PROGRAM = '/usr/local/bin/starship';
export const STARSHIP_CONFIG = '~/.config/starship.toml';
const STARSHIP_PRESETS = [
  'bracketed-segments', 'catppuccin-powerline', 'gruvbox-rainbow', 'jetpack', 'nerd-font-symbols', 'no-empty-icons',
  'no-nerd-font', 'no-runtime-versions', 'pastel-powerline', 'plain-text-symbols', 'pure-preset', 'tokyo-night',
];
const DRAWN_PRESETS = ['pure-preset', 'pastel-powerline', 'gruvbox-rainbow'];
const PRESET_LINE = '# preset: ';

const presetFile = (name: string): string =>
  `"$schema" = 'https://starship.rs/config-schema.json'\n${PRESET_LINE}${name}\n# (contenu abrégé par ce terminal d'entraînement)`;

/** The preset a starship.toml holds, `default` without one. */
export const starshipPreset = (config: string | undefined): string =>
  config?.split('\n').find((l) => l.startsWith(PRESET_LINE))?.slice(PRESET_LINE.length).trim() ?? 'default';

/** `eval "$(starship init bash)"`, or the line it stands for. */
const STARSHIP_INIT = /^eval\s+(?:eval\s+)?(?:--\s+)?"?\$\(\s*(?:\/usr\/local\/bin\/)?starship\s+init\s+bash(?:\s+--print-full-init)?\s*\)"?$/;
export const isStarshipInit = (line: string): boolean => STARSHIP_INIT.test(line);
/** bash calls this before each prompt; Starship then writes PS1 again. */
const STARSHIP_HOOK = 'starship_precmd';
export const startStarship = (state: TerminalState): TerminalState => withVars(state, { PROMPT_COMMAND: STARSHIP_HOOK });
export const starshipRuns = (state: TerminalState): boolean => own(state.shellVars, 'PROMPT_COMMAND')?.includes(STARSHIP_HOOK) ?? false;

export function runStarship(args: string[], state: TerminalState, deps: PromptToolDeps): CommandOutput {
  const say = (lines: OutputLine[], status = 0, newState = state): CommandOutput => ({ lines, newState, status });
  const [sub, ...rest] = args;
  const help = ['', "For more information, try '--help'.", '', 'NOTE:', `    passed arguments: ${JSON.stringify(args).replace(/","/g, '", "')}`].map(error);
  if (sub === '-V') return say([out('starship 1.28.1')]);
  if (sub === '--version') {
    return say(['starship 1.28.1', 'tag:v1.28.1', 'commit_hash:0403b33', 'build_time:2026-12-19 17:30:44 +00:00', 'build_env:rustc 1.100.1 (20ddd0171 2026-11-25),'].map(out));
  }
  if (sub === 'init') {
    if (rest[0] === 'bash') return say([out(`eval -- "$(${STARSHIP_PROGRAM} init bash --print-full-init)"`)]);
    return say([info('Ce terminal est en bash : ici, seul starship init bash est simulé.')], 1);
  }
  const usage = (missing: string[], line: string) => say([error('error: the following required arguments were not provided:'), ...missing.map((m) => error(`  ${m}`)), error(''), error(`Usage: ${line}`), ...help], 2);
  if (sub === 'config') return rest.length ? configureStarship(rest, state, deps, usage) : say([info('Sans rien après lui, starship config ouvre le fichier dans un éditeur, que ce terminal n\'a pas. Donnez-lui une option et sa valeur.')], 1);
  if (sub !== 'preset') return say([info('Ici, starship connaît init bash, preset, config et --version.')], sub === undefined ? 0 : 1);
  if (rest.includes('-l') || rest.includes('--list')) return say(STARSHIP_PRESETS.map(out));
  const at = rest.findIndex((a) => /^(?:-o|--output)(?:=|$)/.test(a));
  const inline = at >= 0 ? /=(.*)$/.exec(rest[at])?.[1] : undefined;
  const target = at < 0 ? undefined : inline ?? rest[at + 1];
  const name = rest.find((a, i) => !a.startsWith('-') && !(at >= 0 && inline === undefined && i === at + 1));
  if (at >= 0 && !target) return say([error("error: a value is required for '--output <OUTPUT>' but none was supplied"), ...help], 2);
  if (name === undefined) {
    return usage(['<NAME>'], 'starship preset <NAME>');
  }
  if (!STARSHIP_PRESETS.includes(name)) {
    return say([error(`error: invalid value '${name}' for '[NAME]'`), error(`  [possible values: ${STARSHIP_PRESETS.join(', ')}]`), ...help], 2);
  }
  if (!DRAWN_PRESETS.includes(name)) {
    return say([info(`Ce préréglage existe, mais ce terminal ne sait dessiner que : ${DRAWN_PRESETS.join(', ')}.`)], 1);
  }
  if (at < 0) return say(presetFile(name).split('\n').map(out));
  const written = deps.write(state, target ?? '', `${presetFile(name)}\n`);
  if (!written) return say([error(`Error writing preset to "${target}": No such file or directory (os error 2)`)], 1);
  return say([], 0, written);
}

/** `starship config directory.style 'bold blue'`: one setting in starship.toml, silent like the real one. */
function configureStarship(rest: string[], state: TerminalState, deps: PromptToolDeps, usage: (missing: string[], line: string) => CommandOutput): CommandOutput {
  const say = (lines: OutputLine[], status = 0, newState = state): CommandOutput => ({ lines, newState, status });
  const [name, value, ...more] = rest;
  if (value === undefined) return usage(['<VALUE>'], 'starship config <NAME> <VALUE>');
  if (more.length) {
    return say([error(`error: unexpected argument '${more[0]}' found`), error(''), error('Usage: starship config [NAME] [VALUE]'), error(''), error("For more information, try '--help'.")], 2);
  }
  if (!/^[$\w-]+(?:\.[\w-]+)*$/.test(name)) return say([info('Le nom d\'une option s\'écrit module.option, par exemple directory.style.')], 1);
  const file = deps.read(STARSHIP_CONFIG) ?? '';
  if (starshipPreset(file) !== 'default') return say([info('Ce terminal ne sait pas retoucher un préréglage. Effacez ~/.config/starship.toml pour partir de vos propres réglages.')], 1);
  const read = readToml(file);
  if (!read.ok) return say([error(`[ERROR] - (starship::config): Unable to parse the config file: TOML parse error at line ${read.line}`)], 101);
  const text = setToml(file, name, value);
  if (text === null) return say([error('This command can only index into TOML tables')], 1);
  const written = deps.write(state, STARSHIP_CONFIG, text);
  if (!written) return say([error('Unable to write configuration: Error creating temporary file: No such file or directory (os error 2)')], 1);
  const now = readToml(text);
  // The real one says it above the next prompt, and at each one after.
  const warning = now.ok ? starshipWarning(name, now.values) : undefined;
  const lines = warning ? [error(warning)] : starshipNotDrawn(name) ? [info('C\'est écrit, mais ce terminal ne dessine pas ce module.')] : [];
  return say(lines, 0, written);
}

// ── Oh My Zsh ───────────────────────────────────────────────────────────────

const ZSHRC = '~/.zshrc';
const OMZ_THEMES = Object.keys(OMZ_PROMPTS);
/** `h`, `hs cd`… and the most used of the 209 shortcuts of the git plugin, as their files write them. */
const OMZ_PLUGINS: Record<string, Record<string, string>> = {
  git: {
    g: 'git', ga: 'git add', gaa: 'git add --all', gb: 'git branch', gba: 'git branch --all', gc: 'git commit --verbose', gcam: 'git commit --all --message',
    gcb: 'git checkout -b', gcmsg: 'git commit --message', gco: 'git checkout', gcp: 'git cherry-pick', gd: 'git diff', gdca: 'git diff --cached', gf: 'git fetch',
    gl: 'git pull', glo: 'git log --oneline --decorate', glog: 'git log --oneline --decorate --graph', gloga: 'git log --oneline --decorate --graph --all',
    gm: 'git merge', gp: 'git push', gpr: 'git pull --rebase', gr: 'git remote', grb: 'git rebase', grh: 'git reset', grhh: 'git reset --hard', grs: 'git restore',
    grst: 'git restore --staged', grv: 'git remote --verbose', gsh: 'git show', gss: 'git status --short', gst: 'git status', gstl: 'git stash list',
    gstp: 'git stash pop', gsw: 'git switch', gswc: 'git switch --create',
  },
  npm: {
    npmg: 'npm i -g ', npmS: 'npm i -S ', npmD: 'npm i -D ', npmO: 'npm outdated', npmU: 'npm update', npmV: 'npm -v', npmL: 'npm list', npmst: 'npm start',
    npmt: 'npm test', npmR: 'npm run', npmI: 'npm init', npmi: 'npm info', npmrd: 'npm run dev', npmrb: 'npm run build',
  },
  history: { h: 'history', hl: 'history | less', hs: 'history | grep', hsi: 'history | grep -i' },
};
const pluginAliases = (plugin: string): Record<string, string> | undefined =>
  (Object.prototype.hasOwnProperty.call(OMZ_PLUGINS, plugin) ? OMZ_PLUGINS[plugin] : undefined);
/** Shortcuts Oh My Zsh brings without any plugin (lib/directories.zsh). */
const OMZ_ALIASES = { lsa: 'ls -lah', l: 'ls -lah', ll: 'ls -lh', la: 'ls -lAh', md: 'mkdir -p', rd: 'rmdir' };

/** What a new session holds before the learner's own lines. */
export const omzAliases = (plugins: string[]): Record<string, string> => Object.assign({}, OMZ_ALIASES, ...plugins.map(pluginAliases));

/** `plugins=(git history)`, the only list this terminal keeps. */
const PLUGIN_LIST = /^\s*plugins=\(([^)#]*)\)\s*(?:#.*)?$/;
export const pluginList = (line: string): string | undefined => PLUGIN_LIST.exec(line)?.[1].trim().replace(/\s+/g, ' ');
const pluginsOf = (state: TerminalState): string[] => (own(state.shellVars, 'plugins') ?? '').split(' ').filter(Boolean);
export const omzLoaded = (state: TerminalState): boolean => own(state.shellVars, 'ZSH_CUSTOM') !== undefined;
/** The theme whose text `PROMPT` still holds: a prompt written by hand replaces it. */
export const omzTheme = (prompt: string | undefined): string | undefined => OMZ_THEMES.find((name) => OMZ_PROMPTS[name] === prompt);

const themeNote = (name: string): OutputLine => info(`Ici, Oh My Zsh ne connaît que ${OMZ_THEMES.join(', ')} et les thèmes de ~/.oh-my-zsh/custom/themes : ${name} n'y est pas.`);
const pluginNote = (name: string): OutputLine => info(`Ici, Oh My Zsh ne connaît que les plugins ${Object.keys(OMZ_PLUGINS).join(', ')} : ${name} n'est pas simulé.`);

/** The learner's own themes, where Oh My Zsh looks first. */
const CUSTOM = '~/.oh-my-zsh/custom';
function ownTheme(name: string, deps: PromptToolDeps): string | undefined {
  if (!/^[\w][\w.-]*$/.test(name)) return undefined;
  return [`${CUSTOM}/${name}.zsh-theme`, `${CUSTOM}/themes/${name}.zsh-theme`].find((path) => deps.read(path) !== undefined);
}
/** Runs a theme file: it sets PROMPT and the variables of the Git part. */
function runTheme(state: TerminalState, path: string, deps: PromptToolDeps): CommandOutput {
  const result = deps.run(state, `source ${path}`);
  return { ...result, newState: { ...result.newState, commandHistory: state.commandHistory } };
}
/** What lib/theme-and-appearance.zsh sets before the theme. */
const GIT_PART = { ZSH_THEME_GIT_PROMPT_PREFIX: 'git:(', ZSH_THEME_GIT_PROMPT_SUFFIX: ')', ZSH_THEME_GIT_PROMPT_DIRTY: '*', ZSH_THEME_GIT_PROMPT_CLEAN: '' };

/** `$(git_prompt_info)`, as lib/git.zsh builds it; empty outside a repository. */
export function gitPromptInfo(vars: Record<string, string> | undefined, repo: { branch: string; dirty: boolean } | undefined): string {
  if (!repo) return '';
  const part = (name: keyof typeof GIT_PART) => own(vars, name) ?? GIT_PART[name];
  return `${part('ZSH_THEME_GIT_PROMPT_PREFIX')}${repo.branch.replace(/%/g, '%%')}${part(repo.dirty ? 'ZSH_THEME_GIT_PROMPT_DIRTY' : 'ZSH_THEME_GIT_PROMPT_CLEAN')}${part('ZSH_THEME_GIT_PROMPT_SUFFIX')}`;
}

/** `source $ZSH/oh-my-zsh.sh`: its shortcuts, those of the plugins, then the theme. */
export function loadOmz(state: TerminalState, folder: string, deps: PromptToolDeps): CommandOutput {
  const theme = own(state.shellVars, 'ZSH_THEME') ?? '';
  const lines: OutputLine[] = [];
  let aliases: Record<string, string> = { ...state.aliases, ...OMZ_ALIASES };
  for (const name of pluginsOf(state)) {
    const plugin = pluginAliases(name);
    if (plugin) aliases = { ...aliases, ...plugin };
    else lines.push(pluginNote(name));
  }
  const loaded = withVars({ ...state, aliases }, { ZSH_CUSTOM: `${folder}/custom`, ...GIT_PART });
  const mine = ownTheme(theme, deps);
  if (mine) {
    const themed = runTheme(loaded, mine, deps);
    return { lines: [...lines, ...themed.lines], newState: themed.newState, status: 0 };
  }
  const prompt = own(OMZ_PROMPTS, theme);
  if (theme && prompt === undefined) lines.push(themeNote(theme));
  return { lines, newState: prompt === undefined ? loaded : withVars(loaded, { PROMPT: prompt }), status: 0 };
}

/** Real names of the functions: `omz::theme::set: 'agnoster' theme set correctly.` */
const log = (name: string, text: string, type: 'output' | 'error' = 'output'): OutputLine => ({ text: `omz::${name}: ${text}`, type });

export function runOmz(args: string[], state: TerminalState, deps: PromptToolDeps): CommandOutput {
  const say = (lines: OutputLine[], status = 0, newState = state): CommandOutput => ({ lines, newState, status });
  /** `omz` changes the file, keeps the old one in ~/.zshrc.bck, then starts zsh again. */
  const save = (edit: (text: string) => string, message: OutputLine): CommandOutput => {
    const before = deps.read(ZSHRC) ?? '';
    const kept = deps.write(state, `${ZSHRC}.bck`, before);
    const written = kept && deps.write(kept, ZSHRC, edit(before));
    if (!written) return say([], 1);
    const again = restart(written, deps);
    return say([message, ...again.lines], 0, again.newState);
  };
  const [group, action, ...names] = args;
  if (group === 'reload') { const again = restart(state, deps); return say(again.lines, 0, again.newState); }
  if (group === 'theme' && action === 'list') {
    const mine = deps.list(`${CUSTOM}/themes`).filter((f) => f.endsWith('.zsh-theme')).map((f) => f.slice(0, -'.zsh-theme'.length)).sort();
    if (!deps.toScreen) return say([...mine, ...[...OMZ_THEMES].sort()].map(out));
    return say([out(`Current theme: ${own(state.shellVars, 'ZSH_THEME') ?? ''}`), out(''), ...(mine.length ? [out('Custom themes:'), out(mine.join('  ')), out('')] : []), out('Built-in themes:'), out([...OMZ_THEMES].sort().join('  ')), info('Le vrai Oh My Zsh en propose plus de 140.')]);
  }
  if (group === 'theme' && (action === 'set' || action === 'use')) {
    const name = names[0];
    if (!name) return say([error(`Usage: omz theme ${action} <theme>`)], 1);
    const mine = ownTheme(name, deps);
    if (!mine && own(OMZ_PROMPTS, name) === undefined) return say([themeNote(name)], 1);
    if (action === 'use' && mine) { const used = runTheme(withVars(state, { ZSH_THEME: name }), mine, deps); return say(used.lines, 0, used.newState); }
    if (action === 'use') return say([], 0, withVars(state, { ZSH_THEME: name, PROMPT: OMZ_PROMPTS[name] }));
    const line = `ZSH_THEME="${name}" # set by \`omz\``;
    return save((text) => (/^[ \t]*ZSH_THEME=[^#\n]+.*$/m.test(text) ? text.replace(/^[ \t]*ZSH_THEME=[^#\n]+.*$/m, () => line) : `${line}\n${text}`), log('theme::set', `'${name}' theme set correctly.`));
  }
  if (group === 'plugin' && action === 'list') {
    const shown = names.includes('--enabled') ? pluginsOf(state) : Object.keys(OMZ_PLUGINS);
    if (!deps.toScreen) return say(shown.map(out));
    return say([out('Built-in plugins:'), out(shown.join('  ')), ...(names.includes('--enabled') ? [] : [info('Le vrai Oh My Zsh en propose plus de 300.')])]);
  }
  if (group === 'plugin' && (action === 'enable' || action === 'disable')) {
    if (!names.length) return say([error(`Usage: omz plugin ${action} <plugin> [...]`)], 1);
    const enabled = pluginsOf(state);
    const lines: OutputLine[] = [];
    const wanted: string[] = [];
    for (const name of names) {
      if (enabled.includes(name) === (action === 'enable')) lines.push(log(`plugin::${action}`, `plugin '${name}' is ${action === 'enable' ? 'already' : 'not'} enabled.`, 'error'));
      else if (action === 'enable' && pluginAliases(name) === undefined) lines.push(pluginNote(name));
      else wanted.push(name);
    }
    if (!wanted.length) return say(lines, 1);
    const list = action === 'enable' ? [...enabled, ...wanted] : enabled.filter((p) => !wanted.includes(p));
    const result = save((text) => text.split('\n').map((l) => (pluginList(l) === undefined ? l : `plugins=(${list.join(' ')})`)).join('\n'), log(`plugin::${action}`, `plugins ${action}d: ${wanted.join(', ')}.`));
    return { ...result, lines: [...lines, ...result.lines] };
  }
  return say([info('Ici, omz connaît theme list, theme set, theme use, plugin list, plugin enable, plugin disable et reload.')], group === undefined ? 1 : 0);
}

/** A new zsh: only what the configuration file says. */
function restart(state: TerminalState, deps: PromptToolDeps): CommandOutput {
  const result = deps.run({ ...state, aliases: {}, shellVars: {} }, `source ${ZSHRC}`);
  return { ...result, lines: result.lines.filter((l) => l.type === 'info'), newState: { ...result.newState, commandHistory: state.commandHistory } };
}

// ── Oh My Posh ──────────────────────────────────────────────────────────────

const POSH_THEMES = ['jandedobbeleer', 'pure', 'robbyrussell'];
const POSH_COMMAND = String.raw`oh-my-posh(?:\.exe)?\s+init\s+pwsh(?:\s+(?:--config|-c)(?:\s+|=)("[^"]*"|'[^']*'|[^\s|)]+))?`;
/** `oh-my-posh init pwsh … | Invoke-Expression`, and the older `Invoke-Expression (&oh-my-posh init pwsh …)`. */
const POSH_INIT = new RegExp(String.raw`^(?:&\s*)?${POSH_COMMAND}\s*\|\s*(?:invoke-expression|iex)$|^(?:invoke-expression|iex)\s+\(\s*&?\s*${POSH_COMMAND}\s*\)$`, 'i');
/** The installer sets this variable. */
export const poshInstalled = (state: TerminalState): boolean => own(state.envVars, 'POSH_INSTALLER') !== undefined;
const POSH_PROMPT = /^<# oh-my-posh ([\w-]+)((?: #?[\w-]+)*) #>$/;
/** The theme behind the `prompt` function Oh My Posh wrote; undefined for the learner's own function. */
export const poshTheme = (body: string | undefined): string | undefined => POSH_PROMPT.exec(body ?? '')?.[1];
/** The colours of the learner's own file, read once: Oh My Posh looks at it again when the profile runs. */
export function poshColors(body: string | undefined): string[] | undefined {
  const list = POSH_PROMPT.exec(body ?? '')?.[2].trim();
  return list ? list.split(' ') : undefined;
}
const poshBody = (name: string, colors: string[] = []): string => `<# oh-my-posh ${[name, ...colors.map((c) => (/^#?[\w-]+$/.test(c) ? c : 'none'))].join(' ')} #>`;

/** Null for any other line. */
export function startPosh(line: string, state: TerminalState, deps: PromptToolDeps): CommandOutput | null {
  const found = poshInstalled(state) ? POSH_INIT.exec(line.trim()) : null;
  if (!found) return null;
  const config = (found[1] ?? found[2] ?? '').replace(/^["']|["']$/g, '');
  const name = config.replace(/^.*[\\/]/, '').replace(/\.omp\.json$/i, '').toLowerCase();
  const known = POSH_THEMES.includes(name);
  const file = /[\\/]|\.json$/i.test(config) ? deps.read(config) : undefined;
  if (file !== undefined) {
    const read = readPoshFile(file);
    const drawn = read.kind === 'theme' ? poshBody(read.name, read.colors) : poshBody('default');
    const note = read.kind === 'broken' ? [info('CONFIG PARSE ERROR : ce fichier n\'est plus un thème valide. Oh My Posh dessine son thème de base.')]
      : read.kind === 'other' ? [info('Ce terminal ne sait dessiner que les thèmes exportés par oh-my-posh config export, avec d\'autres couleurs.')] : [];
    return { lines: note, newState: { ...state, psFunctions: { ...state.psFunctions, prompt: drawn } }, status: 0 };
  }
  const lines = name && !known ? [info(`Ici, Oh My Posh ne sait dessiner que ${POSH_THEMES.join(', ')} : vous voyez son thème de base.`)] : [];
  return { lines, newState: { ...state, psFunctions: { ...state.psFunctions, prompt: poshBody(known ? name : 'default') } }, status: 0 };
}

export function runPosh(args: string[], state: TerminalState, deps: PromptToolDeps): CommandOutput {
  const say = (lines: OutputLine[], status = 0, newState = state): CommandOutput => ({ lines, newState, status });
  if (args[0] === 'version' || args[0] === '--version') return say([out('33.4.4')]);
  if (args[0] === 'init') {
    return say([info('Cette commande écrit le programme qui dessine l\'invite. Pour le lancer, ajoutez à la fin : | Invoke-Expression')]);
  }
  if (args[0] === 'font') return say([info('Ici, les icônes sont déjà dessinées : pas de police à installer.')]);
  if (args[0] === 'config' && args[1] === 'export') return exportPosh(args.slice(2), state, deps);
  return say([info('Ici, oh-my-posh connaît init pwsh, config export, font install et version.')], args.length ? 1 : 0);
}

/** `oh-my-posh config export --config pure --output ~/x.omp.json`: a theme as a file, the current one without `--config`. */
function exportPosh(args: string[], state: TerminalState, deps: PromptToolDeps): CommandOutput {
  const say = (lines: OutputLine[], status = 0, newState = state): CommandOutput => ({ lines, newState, status });
  const given: Record<string, string> = {};
  for (let i = 0; i < args.length; i++) {
    const [, flag, inline] = /^(--config|-c|--output|-o|--format|-f)(?:=(.*))?$/.exec(args[i]) ?? [];
    if (!flag) return say([error(args[i].startsWith('-') ? `Error: unknown flag: ${args[i]}` : `Error: unknown command "${args[i]}" for "oh-my-posh config export"`)], 1);
    const value = inline ?? args[++i];
    if (value === undefined) return say([error(`Error: flag needs an argument: ${flag.startsWith('--') ? flag : `'${flag.slice(1)}' in ${flag}`}`)], 1);
    given[flag.replace(/^-+/, '')[0]] = value;
  }
  if (given.f !== undefined && given.f !== 'json') return say([info('Ici, oh-my-posh n\'écrit ses thèmes qu\'en JSON.')], 1);
  const prompt = own(state.psFunctions, 'prompt');
  let text: string | undefined;
  if (given.c === undefined) text = poshFile(poshTheme(prompt) ?? '', poshColors(prompt));
  else {
    const file = /[\\/]|\.json$/i.test(given.c) ? deps.read(given.c) : undefined;
    const read = file === undefined ? undefined : readPoshFile(file);
    text = read ? (read.kind === 'theme' ? poshFile(read.name, read.colors) : undefined) : poshFile(given.c.replace(/^.*[\\/]/, '').replace(/\.omp\.json$/i, '').toLowerCase());
  }
  if (text === undefined) return say([info(`Ici, oh-my-posh ne sait exporter que ${POSH_THEMES.join(', ')}.`)], 1);
  if (given.o === undefined) return say(text.split('\n').map(out));
  const written = deps.write(state, given.o, `${text}\n`);
  return written ? say([], 0, written) : say([error(`Error: open ${given.o}: The system cannot find the path specified.`)], 1);
}
