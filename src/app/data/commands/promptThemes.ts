/**
 * What the prompt tools draw: Starship 1.28.1 (Linux), Oh My Zsh (macOS) and
 * Oh My Posh 33.4.4 (Windows). Every drawing was captured from the real tool on
 * 22 December 2026, in a clean, changed, staged and pushed repository
 * (src/test/promptThemes.test.ts holds the captures). The text only holds
 * colour codes, read by `ansiPieces`.
 */
import { poshCode } from './poshConfig';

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
  /** For a format of the learner's own (`%H:%M:%S`). */
  now?: Date;
}

type Theme = (c: ThemeContext, colors?: readonly string[]) => string;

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
/** The colours of a theme by their place in its file (poshFiles.ts), the learner's own when the file holds others. */
const painter = (colors: readonly string[] | undefined, usual: Record<number, string>) => {
  const code = (i: number, behind: boolean): string => {
    const found = poshCode(colors?.[i] ?? usual[i], behind);
    return found === null ? '' : `${ESC}${found}m`;
  };
  return {
    fg: (i: number) => code(i, false),
    bg: (i: number) => code(i, true),
    /** The point after a segment, in its colour; white after a segment whose colour does not exist. */
    edge: (i: number) => `${code(i, false) || `${ESC}37m`}${ARROW}`,
    notch: (i: number) => (code(i, false) ? `${code(i, false)}${ESC}49m${ESC}7m${ARROW}${OFF}` : ARROW),
  };
};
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
  pure: (c, colors) => {
    const { fg } = painter(colors, { 0: '#B48EAD', 1: '#BF616A', 2: '#BF616A', 3: '#81A1C1', 4: '#88C0D0', 5: '#88C0D0', 6: '#FFAFD7', 7: '#6C6C6C' });
    const r = c.repo;
    const remote = r?.remote && (r.remote.ahead || r.remote.behind)
      ? ([['⇡', r.remote.ahead, 4], ['⇣', r.remote.behind, 5]] as const).filter(([, n]) => n).map(([sign, n, color]) => `${fg(color)}${sign} ${fg(7)}${n}`).join(' ')
      : r?.remote ? '≡' : '≢';
    const changes = r ? `${working(r) ? `${fg(6)}*${fg(7)}${working(r)}` : ''}${working(r) && staging(r) ? ' |' : ''}${staging(r) ? ` \uf046 ${staging(r)}` : ''}` : '';
    const git = r ? `${fg(7)}\ue5fb ${r.branch} ${remote}${changes} ${OFF}` : '';
    return `${fg(2)}${c.user} ${OFF}${fg(3)}${c.dir} ${OFF}${git}\n${fg(c.ok ? 0 : 1)}❯ ${OFF}`;
  },
  robbyrussell: (c, colors) => {
    const { fg } = painter(colors, { 0: '#98C379', 1: '#E06C75', 2: '#56B6C2', 3: '#5FAAE8', 4: '#FFEB3B', 5: '#5FAAE8', 6: '#FFEB3B', 7: '#D0666F' });
    const git = c.repo
      ? `${fg(3)} git:(${fg(7)}${c.repo.branch}${working(c.repo) ? ` ${fg(4)}${working(c.repo)}` : ''}${fg(5)})${changedFiles(c.repo) ? ` ${fg(6)}✗` : ''}${OFF}` : '';
    return `${fg(c.ok ? 0 : 1)}➜${fg(2)}  ${lastPart(c.dir)}${OFF}${git} `;
  },
  jandedobbeleer: (c, colors) => {
    const { fg, bg, notch, edge } = painter(colors, {
      0: '#ffffff', 1: '#c386f1', 2: '#ffffff', 3: '#ff479c', 4: '#193549', 5: '#fffb38', 6: '#FF9248', 7: '#ff4500', 8: '#B388FF', 9: '#B388FF',
      27: '#ffffff', 28: '#83769c', 29: '#ffffff', 30: '#00897b', 31: '#e91e63',
    });
    let git = '';
    let end = 3;
    if (c.repo) {
      end = poshState(c.repo, [6, 7, 8, 9, 5]);
      git = `${bg(end)}${edge(3)}${fg(4)} \ue5fb \ue0a0${c.repo.branch} ${poshRemote(c.repo)}${poshChanges(c.repo)} `;
    }
    const result = c.ok ? 30 : 31;
    return `${fg(1)}${ROUND_LEFT}${bg(1)}${fg(0)} ${c.user} ${OFF}${fg(1)}${ARROW}${OFF}${notch(3)}${bg(3)}${fg(2)} \uea83  ${lastPart(c.dir)} `
      + `${git}${OFF}${edge(end)}${OFF}${notch(28)}${bg(28)}${fg(27)} \ueba2 0ms\u2800${bg(result)}${fg(28)}${ARROW}${fg(29)} \ue23a ${OFF}${fg(result)}${ROUND_RIGHT}${OFF} `;
  },
};

export type PromptTool = 'starship' | 'omz' | 'posh';
export const THEMES: Record<PromptTool, Record<string, Theme>> = { starship: STARSHIP, omz: OMZ, posh: POSH };

/** Draws a theme; a name the tool does not know gives its default one. */
export const drawTheme = (tool: PromptTool, name: string, c: ThemeContext, colors?: readonly string[]): string =>
  (has(THEMES[tool], name) ? THEMES[tool][name] : THEMES[tool].default ?? THEMES[tool].robbyrussell)(c, colors);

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
