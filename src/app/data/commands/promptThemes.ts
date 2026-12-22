/**
 * What the prompt tools draw: Starship 1.28.1 (Linux), Oh My Zsh (macOS) and
 * Oh My Posh 33.4.4 (Windows). Every drawing was captured from the real tool on
 * 22 December 2026, in a clean, changed, staged and pushed repository
 * (src/test/promptThemes.test.ts holds the captures). The text only holds
 * colour codes, read by `ansiPieces`.
 */
export interface ThemeRepo {
  branch: string;
  /** Files changed, deleted or new since the last `git add`. */
  modified: number;
  deleted: number;
  untracked: number;
  /** The same for what the next commit will hold. */
  stagedNew: number;
  stagedModified: number;
  stagedDeleted: number;
  /** Commits not pushed / not pulled; null when the branch follows no remote one. */
  remote: { ahead: number; behind: number } | null;
}

export interface ThemeContext {
  user: string;
  hostname: string;
  /** The current folder, `~` for home. */
  dir: string;
  /** The folder of the repository, written like `dir`. */
  repoDir?: string;
  repo?: ThemeRepo;
  ok: boolean;
  /** `22:09`. */
  time: string;
}

type Theme = (c: ThemeContext) => string;

/** An own key: `constructor` is not a theme. */
const has = (of: object, key: string): boolean => Object.prototype.hasOwnProperty.call(of, key);

const ESC = '\x1b[';
const OFF = `${ESC}0m`;
const fg = (rgb: string): string => `${ESC}38;2;${rgb}m`;
const bg = (rgb: string): string => `${ESC}48;2;${rgb}m`;

/** Shapes of a Nerd Font. PromptText draws them itself: no special font to install here. */
const ARROW = '\ue0b0';
const ROUND_LEFT = '\ue0b6';
const ROUND_RIGHT = '\ue0b4';

const parts = (dir: string): string[] => dir.split(/[\\/]/).filter(Boolean);
const lastPart = (dir: string): string => parts(dir).pop() ?? '/';

// ── Starship ────────────────────────────────────────────────────────────────

/** The path from the repository's folder, or the last three folders; `cut` marks what is left out. */
function starshipPath({ dir, repoDir }: ThemeContext, cut = ''): string {
  if (repoDir !== undefined) {
    const above = parts(repoDir).length - 1;
    const inside = parts(dir).slice(above);
    return `${above > 0 || inside.length > 3 ? cut : ''}${inside.slice(-3).join('/')}`;
  }
  return parts(dir).length > 3 ? `${cut}${parts(dir).slice(-3).join('/')}` : dir;
}

function remoteSign(r: ThemeRepo): string {
  if (!r.remote) return '';
  const { ahead, behind } = r.remote;
  return ahead && behind ? '⇕' : ahead ? '⇡' : behind ? '⇣' : '';
}
const starshipStatus = (r: ThemeRepo): string =>
  `${r.deleted || r.stagedDeleted ? '✘' : ''}${r.modified ? '!' : ''}${r.stagedNew || r.stagedModified ? '+' : ''}${r.untracked ? '?' : ''}${remoteSign(r)}`;
const changedFiles = (r: ThemeRepo): number => r.modified + r.deleted + r.untracked + r.stagedNew + r.stagedModified + r.stagedDeleted;

/** Both powerline presets show an icon instead of these folders' names. */
const FOLDER_ICONS: Record<string, string> = { Documents: '\u{f0219} ', Downloads: '\uf019 ', Music: '\uf001 ', Pictures: '\uf03e ' };
const withIcons = (path: string, icons: Record<string, string>): string =>
  path.replace(/[^/]+/g, (name) => (has(icons, name) ? icons[name] : name));

const STARSHIP: Record<string, Theme> = {
  default: (c) => {
    const status = c.repo ? starshipStatus(c.repo) : '';
    const git = c.repo ? `on ${ESC}1;35m\ue0a0 ${c.repo.branch}${OFF} ${status ? `${ESC}1;31m[${status}]${OFF} ` : ''}` : '';
    return `\n${ESC}1;36m${starshipPath(c)}${OFF} ${git}\n${ESC}1;${c.ok ? 32 : 31}m❯${OFF} `;
  },
  'pure-preset': (c) => {
    const sign = c.repo ? remoteSign(c.repo) : '';
    const git = c.repo ? `${ESC}90m${c.repo.branch}${changedFiles(c.repo) ? `${ESC}38;5;218m*` : ''}${ESC}36m ${sign}${OFF}` : '';
    return `\n${ESC}34m${starshipPath(c)}${OFF} ${git}\n${ESC}${c.ok ? 35 : 31}m❯${OFF} `;
  },
  'pastel-powerline': (c) => {
    const [purple, pink, orange, sky, teal, navy] = ['154;52;142', '218;98;125', '252;161;125', '134;187;216', '6;150;154', '51;101;138'];
    const next = (from: string, to: string) => `${bg(to)}${fg(from)}${ARROW}`;
    const git = c.repo ? `${OFF}${bg(orange)} \uf418 ${c.repo.branch} ${starshipStatus(c.repo)} ` : '';
    return `\n${fg(purple)}${ROUND_LEFT}${OFF}${bg(purple)}${c.user} ${next(purple, pink)}${OFF}${bg(pink)} ${withIcons(starshipPath(c, '…/'), FOLDER_ICONS)} `
      + `${next(pink, orange)}${git}${next(orange, sky)}${next(sky, teal)}${next(teal, navy)}${OFF}${bg(navy)} ♥ ${c.time} ${OFF}${fg(navy)}${ARROW} ${OFF}`;
  },
  'gruvbox-rainbow': (c) => {
    const [orange, yellow, aqua, blue, grey, dark, cream] = ['214;93;14', '215;153;33', '104;157;106', '69;133;136', '102;92;84', '60;56;54', '251;241;199'];
    const next = (from: string, to: string) => `${bg(to)}${fg(from)}${ARROW}`;
    const status = c.repo ? starshipStatus(c.repo) : '';
    const git = c.repo ? `${fg(cream)} \uf418 ${c.repo.branch} ${status ? `${status} ` : ''}` : '';
    return `\n${fg(orange)}${ROUND_LEFT}${bg(orange)}${fg(cream)}\u{f0548} ${c.user} ${next(orange, yellow)}${fg(cream)} ${withIcons(starshipPath(c, '…/'), { ...FOLDER_ICONS, Music: '\u{f075a} ' })} `
      + `${next(yellow, aqua)}${git}${next(aqua, blue)}${next(blue, grey)}${next(grey, dark)}${fg(cream)} \uf43a ${c.time} ${OFF}${fg(dark)}${ROUND_RIGHT} ${OFF}\n`
      + `${ESC}1m${fg(c.ok ? '152;151;26' : '204;36;29')}\uf432${OFF} `;
  },
};

// ── Oh My Zsh ───────────────────────────────────────────────────────────────

const OMZ: Record<string, Theme> = {
  robbyrussell: (c) => {
    const git = c.repo ? `${ESC}1;34mgit:(${ESC}31m${c.repo.branch}${ESC}34m)${changedFiles(c.repo) ? ` ${ESC}33m✗` : ''}${OFF} ` : '';
    return `${ESC}1;${c.ok ? 32 : 31}m➜  ${ESC}36m${lastPart(c.dir)}${OFF} ${git}`;
  },
  agnoster: (c) => {
    const segment = (from: number, to: number, text: string) => `${ESC}${40 + to}m${ESC}${30 + from}m${ARROW}${ESC}30m ${text} `;
    let end = 4;
    let git = '';
    if (c.repo) {
      end = changedFiles(c.repo) ? 3 : 2;
      const { remote } = c.repo;
      const icon = remote?.ahead && remote.behind ? '⇅' : remote?.ahead ? '↱' : remote?.behind ? '↰' : '\ue0a0';
      const marks = `${c.repo.modified + c.repo.deleted ? '±' : ''}${c.repo.stagedNew + c.repo.stagedModified + c.repo.stagedDeleted ? '✚' : ''}`;
      git = segment(4, end, `${icon} ${c.repo.branch}${marks ? ` ${marks}` : ''}`);
    }
    return `${ESC}40m${ESC}39m ${c.user}@${c.hostname} ${segment(0, 4, c.dir)}${git}${ESC}49m${ESC}${30 + end}m${ARROW}${ESC}39m `;
  },
  bira: (c) => {
    const git = c.repo ? `${ESC}33m‹${c.repo.branch}${changedFiles(c.repo) ? `${ESC}31m●${ESC}33m` : ''}› ${OFF}` : '';
    return `╭─${ESC}1;32m${c.user}@${c.hostname}${OFF} ${ESC}1;34m${c.dir} ${OFF}${git}\n╰─${ESC}1m$${ESC}22m `;
  },
};

// ── Oh My Posh ──────────────────────────────────────────────────────────────

const counts = (list: [string, number][]): string => list.filter(([, n]) => n > 0).map(([sign, n]) => `${sign}${n}`).join(' ');
const working = (r: ThemeRepo): string => counts([['?', r.untracked], ['-', r.deleted], ['~', r.modified]]);
const staging = (r: ThemeRepo): string => counts([['+', r.stagedNew], ['-', r.stagedDeleted], ['~', r.stagedModified]]);
const poshRemote = (r: ThemeRepo): string =>
  !r.remote ? '≢' : counts([['↑', r.remote.ahead], ['↓', r.remote.behind]]) || '≡';
const poshChanges = (r: ThemeRepo): string =>
  `${working(r) ? ` \uf044 ${working(r)}` : ''}${working(r) && staging(r) ? ' |' : ''}${staging(r) ? ` \uf046 ${staging(r)}` : ''}`;

/** A segment of its own: a notch on the left, a point on the right. */
const notch = (color: string): string => `${ESC}38;2;${color};49m${ESC}7m${ARROW}${OFF}`;
/** The colour of the git segment says how the branch is: changed, apart, ahead, behind, or fine. */
const poshState = <T,>(r: ThemeRepo, [changed, apart, ahead, behind, fine]: [T, T, T, T, T]): T =>
  changedFiles(r) ? changed : r.remote?.ahead && r.remote.behind ? apart : r.remote?.ahead ? ahead : r.remote?.behind ? behind : fine;

const POSH: Record<string, Theme> = {
  default: (c) => {
    const [gold, orange, dark, light] = ['243;174;53', '240;118;35', '38;43;68', '224;222;244'];
    let git = '';
    let end = orange;
    if (c.repo) {
      const [back, text] = poshState(c.repo, [[gold, dark], ['216;30;91', light], ['73;65;109', light], ['122;48;108', dark], ['89;201;165', dark]]);
      git = `${bg(back)}${fg(orange)}${ARROW}${fg(text)} \ue0a0${c.repo.branch} ${poshRemote(c.repo)}${poshChanges(c.repo)} `;
      end = back;
    }
    const result = c.ok ? '75;149;233' : '216;30;91';
    return `${fg(gold)}${ROUND_LEFT}${bg(gold)}${fg(dark)} ${c.user} ${OFF}${fg(gold)}${ARROW}${notch(orange)}${bg(orange)}${fg(light)} \uea83 ${lastPart(c.dir)} `
      + `${git}${OFF}${fg(end)}${ARROW}${notch(result)}${bg(result)}${fg(light)} ${c.ok ? '\uf00c' : '\uf00d'} ${OFF}${fg(result)}${ROUND_RIGHT}${OFF} `;
  },
  pure: (c) => {
    const r = c.repo;
    const remote = r?.remote && (r.remote.ahead || r.remote.behind)
      ? ([['⇡', r.remote.ahead], ['⇣', r.remote.behind]] as const).filter(([, n]) => n).map(([sign, n]) => `${fg('136;192;208')}${sign} ${fg('108;108;108')}${n}`).join(' ')
      : r?.remote ? '≡' : '≢';
    const changes = r ? `${working(r) ? `${fg('255;175;215')}*${fg('108;108;108')}${working(r)}` : ''}${working(r) && staging(r) ? ' |' : ''}${staging(r) ? ` \uf046 ${staging(r)}` : ''}` : '';
    const git = r ? `${fg('108;108;108')}\ue5fb ${r.branch} ${remote}${changes} ${OFF}` : '';
    return `${fg('191;97;106')}${c.user} ${OFF}${fg('129;161;193')}${c.dir} ${OFF}${git}\n${fg(c.ok ? '180;142;173' : '191;97;106')}❯ ${OFF}`;
  },
  robbyrussell: (c) => {
    const [red, blue, yellow] = ['208;102;111', '95;170;232', '255;235;59'];
    const git = c.repo
      ? `${fg(blue)} git:(${fg(red)}${c.repo.branch}${working(c.repo) ? ` ${fg(yellow)}${working(c.repo)}` : ''}${fg(blue)})${changedFiles(c.repo) ? ` ${fg(yellow)}✗` : ''}${OFF}` : '';
    return `${fg(c.ok ? '152;195;121' : '224;108;117')}➜${fg('86;182;194')}  ${lastPart(c.dir)}${OFF}${git} `;
  },
  jandedobbeleer: (c) => {
    const [violet, pink, grey, white] = ['195;134;241', '255;71;156', '131;118;156', '255;255;255'];
    let git = '';
    let end = pink;
    if (c.repo) {
      end = poshState(c.repo, ['255;146;72', '255;69;0', '179;136;255', '179;136;255', '255;251;56']);
      git = `${bg(end)}${fg(pink)}${ARROW}${fg('25;53;73')} \ue5fb \ue0a0${c.repo.branch} ${poshRemote(c.repo)}${poshChanges(c.repo)} `;
    }
    const result = c.ok ? '0;137;123' : '233;30;99';
    return `${fg(violet)}${ROUND_LEFT}${bg(violet)}${fg(white)} ${c.user} ${OFF}${fg(violet)}${ARROW}${notch(pink)}${bg(pink)}${fg(white)} \uea83  ${lastPart(c.dir)} `
      + `${git}${OFF}${fg(end)}${ARROW}${notch(grey)}${bg(grey)}${fg(white)} \ueba2 0ms\u2800${bg(result)}${fg(grey)}${ARROW}${fg(white)} \ue23a ${OFF}${fg(result)}${ROUND_RIGHT}${OFF} `;
  },
};

export type PromptTool = 'starship' | 'omz' | 'posh';
export const THEMES: Record<PromptTool, Record<string, Theme>> = { starship: STARSHIP, omz: OMZ, posh: POSH };

/** Draws a theme; a name the tool does not know gives its default one. */
export const drawTheme = (tool: PromptTool, name: string, c: ThemeContext): string =>
  (has(THEMES[tool], name) ? THEMES[tool][name] : THEMES[tool].default ?? THEMES[tool].robbyrussell)(c);

/** `git status --porcelain --branch` as the themes count it; undefined outside a repository. */
export function readRepo(lines: string[]): ThemeRepo | undefined {
  const head = /^## (?:No commits yet on )?(.+)$/.exec(lines[0] ?? '');
  if (!head) return undefined;
  const [, branch, upstream, distance = ''] = /^(\S+?)(\.\.\.\S+)?(?: \[(.*)\])?$/.exec(head[1]) ?? ['', head[1].split(' ')[0]];
  const files = lines.slice(1);
  const count = (test: RegExp) => files.filter((l) => test.test(l)).length;
  return {
    branch,
    modified: count(/^.[MTU]/), deleted: count(/^.D/), untracked: count(/^\?\?/),
    stagedNew: count(/^A/), stagedModified: count(/^[MRTU]/), stagedDeleted: count(/^D/),
    remote: upstream ? { ahead: Number(/ahead (\d+)/.exec(distance)?.[1] ?? 0), behind: Number(/behind (\d+)/.exec(distance)?.[1] ?? 0) } : null,
  };
}
