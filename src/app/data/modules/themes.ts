/**
 * Lesson « themes » (module « Personnaliser son terminal »): Starship, Oh My Zsh and Oh
 * My Posh, the Git branch in the prompt, and a help command of one's own.
 * English in i18n/lessons/personnaliser-themes.ts (same blocks, same order).
 * Checked against the real tools on 22 December 2026 (commands/promptThemes.ts).
 */
import type { EnvId, ExerciseCheckContext, Lesson } from '../curriculum';
import { OMZ_PROMPTS } from '../commands/omzPrompts';
import { omzAliases, omzTheme, poshTheme, starshipPreset, starshipRuns } from '../commands/promptTools';
import type { DirectoryNode, FSNode } from '../commands/types';
import { withNode } from '../commands/gitTree';
import { homeFileContent, inHomeDir, printedError } from '../exerciseSteps';
import { file, withGit, withOwnFiles, type LessonSetup } from '../lessonSetup';
import { after, promptIn } from '../shellProbe';
import { config, kept, openTerminal, RELOAD, without } from './personnaliser';

type Ctx = ExerciseCheckContext;
type State = Ctx['state'];

const MEMO: Record<EnvId, string> = {
  linux: 'Mon menu\n- cd ~/projets : mes projets\n- ll : tous les fichiers, en détail\n- git status : ce qui a changé',
  macos: 'Mon menu\n- cd ~/projets : mes projets\n- ll : tous les fichiers, en détail\n- gst : ce qui a changé (git status)',
  windows: 'Mon menu\n- cd ~\\projets : mes projets\n- ll : les fichiers du dossier\n- gs : ce qui a changé (git status)',
};
const MEMO_FILE = 'memo.txt';

/** What the installer of Oh My Zsh writes, followed by the lines the learner had. */
const ZSHRC = 'export ZSH="$HOME/.oh-my-zsh"\nZSH_THEME="robbyrussell"\nplugins=(git)\nsource $ZSH/oh-my-zsh.sh\n\n# Mes lignes\nsetopt hist_ignore_space\nsetopt hist_ignore_dups\nalias ll="ls -la"\nalias la="ls -a"\nexport PATH=$PATH:/usr/local/bin';

/** The example Oh My Zsh leaves in the learner's folder of themes. */
const EXAMPLE_THEME = '# Put your custom themes in this folder.\n# See: https://github.com/ohmyzsh/ohmyzsh/wiki/Customization#overriding-and-adding-themes\n#\n# Example:\n\nPROMPT="%{$fg[red]%}%n%{$reset_color%}@%{$fg[blue]%}%m %{$fg[yellow]%}%~ %{$reset_color%}%% "';

const folder = (children: Record<string, FSNode>, owner = 'user'): DirectoryNode => ({ type: 'directory', permissions: 'drwxr-xr-x', owner, group: owner, children });

/** The tool is installed, ~/projets is a repository, and the memo waits in the home folder. */
export const readyForThemes: LessonSetup = {
  apply: (s, env = 'linux'): State => {
    const base = withOwnFiles(withGit(openTerminal.apply(s, env), env, {}, true), env, { [MEMO_FILE]: MEMO[env] });
    const home = { ...base, cwd: ['home', 'user'] };
    if (env === 'windows') return { ...home, envVars: { ...home.envVars, POSH_INSTALLER: 'winget' } };
    if (env === 'linux') {
      const program: FSNode = { ...file('', '-rwxr-xr-x'), owner: 'root', group: 'root' };
      const usr = folder({ local: folder({ bin: folder({ starship: program }, 'root') }, 'root') }, 'root');
      return { ...home, root: withNode(withNode(home.root, ['usr'], usr), ['home', 'user', '.config'], folder({})) };
    }
    const root = withNode(withNode(home.root, ['home', 'user', '.zshrc'], file(ZSHRC, '-rw-r--r--')), ['home', 'user', '.oh-my-zsh'],
      folder({ 'oh-my-zsh.sh': file('# Oh My Zsh', '-rw-r--r--'), custom: folder({ themes: folder({ 'example.zsh-theme': file(EXAMPLE_THEME, '-rw-r--r--') }) }), plugins: folder({}), themes: folder({}) }));
    return {
      ...home, root,
      envVars: { ...home.envVars, ZSH: '/Users/user/.oh-my-zsh' },
      shellVars: { ...home.shellVars, ZSH_THEME: 'robbyrussell', plugins: 'git', ZSH_CUSTOM: '/Users/user/.oh-my-zsh/custom', PROMPT: OMZ_PROMPTS.robbyrussell },
      // The learner's own `ll` and `la` come after those of Oh My Zsh, as in the file.
      aliases: { ...omzAliases(['git']), ...home.aliases },
    };
  },
  note: 'Starship est installé. Votre aide-mémoire est dans ~/memo.txt.',
  noteByEnv: {
    macos: 'Oh My Zsh est installé. Votre aide-mémoire est dans ~/memo.txt.',
    windows: 'Oh My Posh est installé. Votre profil ($PROFILE) existe déjà, votre aide-mémoire est dans ~\\memo.txt.',
  },
};

const PROJECT = ['home', 'user', 'projets'];
const drawing = (state: State, env: EnvId): string => (promptIn(state, PROJECT, env) ?? []).map((p) => p.text).join('');
/** The tool of the system draws the prompt: one made by hand is not a theme. */
const themed = (state: State, env: EnvId): boolean =>
  env === 'linux' ? starshipRuns(state) : env === 'windows' ? poshTheme(state.psFunctions?.prompt) !== undefined : omzTheme(state.shellVars?.PROMPT) !== undefined;
const branchShown = (state: State, env: EnvId): boolean => themed(state, env) && drawing(state, env).includes(state.git?.branch ?? 'main');

/** The session a new window would open: only what the configuration file says. */
const reopened = ({ env, state }: Ctx): State => after({
  ...state,
  aliases: env === 'macos' ? {} : without(state.aliases, 'menu'),
  psFunctions: without(state.psFunctions, 'menu', 'prompt'),
  shellVars: without(state.shellVars, 'PS1', 'PROMPT', 'PROMPT_COMMAND', 'ZSH_THEME', 'plugins'),
  envVars: without(state.envVars, 'PS1', 'PROMPT'),
}, RELOAD[env], env);
const keptTheme = (ctx: Ctx): boolean => kept(config(ctx)) && themed(reopened(ctx), ctx.env);
/** The lines this command brought into the file. */
const added = (ctx: Ctx): string => {
  const before = new Set(config(ctx, ctx.prevState).split('\n'));
  return config(ctx).split('\n').filter((l) => !before.has(l)).join('\n');
};
/** On a Mac, a setting written after the line that starts Oh My Zsh changes nothing. */
const tooLate = (ctx: Ctx, name: string): boolean =>
  (config(ctx).split('oh-my-zsh.sh')[1] ?? '').split('\n').some((l) => l.trimStart().startsWith(`${name}=`));

const GRUVBOX = 'gruvbox-rainbow';
const gruvboxSaved = (state: State): boolean => starshipPreset(homeFileContent(state, '.config', 'starship.toml')) === GRUVBOX;
const AGNOSTER = OMZ_PROMPTS.agnoster;
const historyOn = (state: State): boolean => state.aliases?.hs === 'history | grep';
const gitOn = (state: State): boolean => state.aliases?.gst !== undefined;

const LOST = 'Vos anciennes lignes ont disparu : le fichier a été remplacé au lieu d\'être complété. Cliquez sur « Réinitialiser » pour les retrouver.';
const EXPANDED = 'La ligne est arrivée abîmée dans le fichier. Entourez-la de guillemets simples, puis ajoutez-la de nouveau.';
const EXPANDED_WINDOWS = 'La ligne n\'est pas arrivée entière dans le profil. Entourez-la de guillemets doubles, puis ajoutez-la de nouveau.';
const UNSUPPORTED = 'Cette ligne marcherait sur un vrai système, mais ce terminal-ci ne connaît que celle de la théorie, avec `eval`.';
const NOT_READ = 'La ligne est bien dans le fichier. Il reste à le faire relire par le terminal.';
const SESSION_ONLY = 'Le thème est là, mais seulement jusqu\'à la fermeture du terminal. Écrivez la ligne dans votre fichier de configuration.';
const WRONG_PRESET = 'C\'est bien un préréglage, mais pas celui demandé : cherchez `gruvbox-rainbow`.';
const STARSHIP_OFF = 'Le préréglage est en place, mais Starship est éteint. Faites relire votre `~/.bashrc`, qui l\'allume.';
const NOT_WRITTEN = 'C\'est le bon préréglage, mais Starship ne le lit pas encore. Écrivez-le dans `~/.config/starship.toml`, avec l\'option `-o`.';
const WRONG_THEME = 'Le thème a changé, mais ce n\'est pas `agnoster`.';
const THEME_NOT_KEPT = 'Le thème est là, mais seulement pour cette session. Oh My Zsh a une autre commande, qui l\'écrit dans votre `~/.zshrc`.';
const TOO_LATE = 'Cette ligne arrive trop tard : dans `~/.zshrc`, le thème et les plugins se choisissent avant la ligne qui met Oh My Zsh en marche. Cliquez sur « Réinitialiser », puis laissez Oh My Zsh modifier le fichier lui-même.';
const GIT_LOST = 'Le plugin `git` a disparu de la liste. Remettez-le : les deux doivent être allumés.';
const NO_THEME_YET = 'Vous êtes dans `projets`, mais l\'invite n\'a plus de thème. Faites relire votre fichier de configuration.';
const MENU_NOT_KEPT = '`menu` marche, mais seulement jusqu\'à la fermeture du terminal. Écrivez-le dans votre fichier de configuration.';
const MENU_FROM_HERE = 'Dans le fichier, le chemin de l\'aide-mémoire doit commencer par `~`. Sinon `menu` ne marche que depuis un seul dossier.';
const MENU_READ_FIRST = '`menu` est bien écrit dans le fichier. Il reste à le faire relire par le terminal.';
const MEMO_LOST = 'Votre aide-mémoire est vide ou a disparu. Écrivez au moins une ligne dans `~/memo.txt`, ou cliquez sur « Réinitialiser » pour retrouver l\'ancien.';
const MENU_WRONG = 'La ligne de `menu` n\'est pas encore juste dans le fichier. Relisez-la : le mot du début, les guillemets, le chemin de l\'aide-mémoire.';
const MENU_FUNCTION = 'Une fonction marcherait sur un vrai système, mais ce terminal-ci ne la lit pas. Faites `menu` avec un alias, comme `notes` dans la théorie.';

/** What `menu` prints from a folder, read in a file nobody sees. */
const memo = (state: State): string => (homeFileContent(state, MEMO_FILE) ?? '').trim();
const printsFrom = (state: State, env: EnvId, cwd: string[]): boolean =>
  memo(state) !== '' && (homeFileContent(after({ ...state, cwd }, 'menu > ~/.menu-essai', env), '.menu-essai') ?? '').includes(memo(state));
/** From the root of the disk: the only proof that it works everywhere. */
const prints = (state: State, env: EnvId): boolean => printsFrom(state, env, []);

function turnOnAdvice(ctx: Ctx): string | undefined {
  if (!kept(config(ctx))) return LOST;
  if (keptTheme(ctx)) return themed(ctx.state, ctx.env) ? undefined : NOT_READ;
  if (/`\s*starship init|<\(\s*starship init/.test(added(ctx))) return UNSUPPORTED;
  if (added(ctx).includes('starship')) return EXPANDED;
  return themed(ctx.state, ctx.env) && !themed(ctx.prevState, ctx.env) ? SESSION_ONLY : undefined;
}

export const themes: Lesson = {
  id: 'themes',
  title: 'Thèmes et plugins — Un terminal prêt à l\'emploi',
  description: 'Habillez votre terminal avec un thème, et voyez votre branche Git à chaque commande',
  blocks: [
    {
      type: 'text',
      content:
        'Vous savez écrire votre invite à la main. D\'autres l\'ont fait avant vous, en mieux : Starship est un programme gratuit qui la dessine à votre place, avec des couleurs, des icônes et la branche Git. Il marche dans tous les shells. Ses deux cousins célèbres : Oh My Zsh, pour zsh, et Oh My Posh, né pour PowerShell.',
      contentByEnv: {
        macos:
          'Vous savez écrire votre invite à la main. D\'autres l\'ont fait avant vous, en mieux : Oh My Zsh est un projet gratuit qui apporte à zsh plus de 140 thèmes et plus de 300 plugins. Un thème dessine l\'invite, un plugin ajoute des raccourcis. Ses deux cousins célèbres : Starship, pour tous les shells, et Oh My Posh, né pour PowerShell.',
        windows:
          'Vous savez écrire votre invite à la main. D\'autres l\'ont fait avant vous, en mieux : Oh My Posh est un programme gratuit qui la dessine à votre place, avec des segments de couleur, des icônes et la branche Git. Il propose plus de 100 thèmes. Ses deux cousins célèbres : Starship, pour tous les shells, et Oh My Zsh, pour zsh.',
      },
    },
    {
      type: 'info',
      content:
        'Sur votre ordinateur, il faut d\'abord deux choses :\n• Starship : `sudo apt install starship` à partir d\'Ubuntu 25.04, ou le script du site officiel\n• une police « Nerd Font », choisie dans les réglages du terminal : elle contient les icônes. Sans elle, vous verrez des carrés vides.\nIci, Starship est déjà installé et les icônes sont prêtes.',
      contentByEnv: {
        macos:
          'Sur votre ordinateur, il faut d\'abord deux choses :\n• Oh My Zsh : une ligne à copier depuis le site officiel. Elle crée un nouveau `~/.zshrc` et range l\'ancien dans `~/.zshrc.pre-oh-my-zsh`\n• une police « Nerd Font », choisie dans les réglages du Terminal : elle contient les icônes. Sans elle, vous verrez des carrés vides.\nIci, Oh My Zsh est déjà installé et les icônes sont prêtes.',
        windows:
          'Sur votre ordinateur, il faut d\'abord deux choses :\n• Oh My Posh : `winget install JanDeDobbeleer.OhMyPosh --source winget`\n• une police « Nerd Font » : `oh-my-posh font install meslo`, puis choisissez-la dans les paramètres du Terminal. Elle contient les icônes : sans elle, vous verrez des carrés vides.\nIci, Oh My Posh est déjà installé et les icônes sont prêtes.',
      },
    },
    {
      type: 'code',
      content: '# Allumer Starship, pour cette session seulement\n$ eval "$(starship init bash)"',
      contentByEnv: {
        macos: '# Les thèmes, puis en choisir un : omz l\'écrit dans ~/.zshrc et relance zsh\n$ omz theme list\n$ omz theme set bira',
        windows: '# Essayer un thème, pour cette session seulement\nPS> oh-my-posh init pwsh --config \'robbyrussell\' | Invoke-Expression',
      },
      label: 'Voir le résultat tout de suite',
    },
    {
      type: 'info',
      content:
        '`starship init bash` écrit quelques lignes de bash, et `eval` les exécute. Pour garder Starship, cette même ligne va à la fin de `~/.bashrc`. Elle contient déjà des guillemets doubles et un `$` : pour l\'ajouter avec `echo`, entourez-la de guillemets simples, qui laissent tout intact.',
      contentByEnv: {
        macos:
          'Dans votre `~/.zshrc`, quatre lignes font tout : `ZSH` dit où est rangé Oh My Zsh, `ZSH_THEME` le nom du thème, `plugins=(git)` la liste des plugins, et `source $ZSH/oh-my-zsh.sh` met tout en marche. `omz theme use bira` essaie un thème sans rien écrire ; `omz theme set bira` le garde.',
        windows:
          '`oh-my-posh init pwsh` écrit un petit programme, et `Invoke-Expression` l\'exécute. Pour garder un thème, cette même ligne va à la fin de votre `$PROFILE`. Elle contient déjà des guillemets simples : pour l\'ajouter avec `Add-Content`, entourez toute la ligne de guillemets doubles.',
      },
    },
    {
      type: 'code',
      content: '# Les préréglages, puis en garder un\n$ starship preset -l\n$ starship preset pastel-powerline -o ~/.config/starship.toml',
      contentByEnv: {
        macos: '# Les raccourcis du plugin npm : npmst lance « npm start »\n$ omz plugin enable npm\n$ alias npmst\nnpmst=\'npm start\'',
        windows: 'PS> Add-Content $PROFILE "oh-my-posh init pwsh --config \'robbyrussell\' | Invoke-Expression"\nPS> . $PROFILE',
      },
      label: 'Aller plus loin',
    },
    {
      type: 'info',
      content:
        'Starship relit `~/.config/starship.toml` avant chaque invite : un nouveau préréglage se voit aussitôt. Ce terminal en dessine trois : `pure-preset`, sobre, `pastel-powerline` et `gruvbox-rainbow`, avec des segments de couleur.',
      contentByEnv: {
        macos:
          'Quelques plugins utiles :\n• `git`, déjà allumé : `gst` pour `git status`, `gco` pour `git checkout`\n• `history` : `h` montre l\'historique, `hs cd` y cherche `cd`\nCe terminal connaît trois thèmes : `robbyrussell`, le thème de départ, `agnoster`, avec des segments de couleur, et `bira`, sur deux lignes.',
        windows:
          'Ce terminal dessine trois thèmes : `robbyrussell`, sobre, `pure`, sur deux lignes, et `jandedobbeleer`, avec des segments arrondis. Tous les autres sont en images sur le site d\'Oh My Posh. Si le profil contient deux lignes de thème, la dernière gagne.',
      },
    },
    {
      type: 'text',
      content:
        'Le plus utile arrive dans un dépôt Git, un dossier dont Git garde l\'historique : l\'invite montre la branche, la ligne de travail où vous êtes. Starship ajoute des signes : `!` un fichier modifié, `?` un nouveau fichier, `+` un fichier prêt pour le prochain commit. Fini les versions enregistrées (les commits) sur la mauvaise branche : elle est sous vos yeux. Le module Git explique tout cela.',
      contentByEnv: {
        macos:
          'Le plus utile arrive dans un dépôt Git, un dossier dont Git garde l\'historique : l\'invite montre la branche, la ligne de travail où vous êtes. Avec `robbyrussell`, un `✗` jaune dit qu\'un fichier a changé ; avec `agnoster`, le segment passe du vert au jaune. Fini les versions enregistrées (les commits) sur la mauvaise branche : elle est sous vos yeux. Le module Git explique tout cela.',
        windows:
          'Le plus utile arrive dans un dépôt Git, un dossier dont Git garde l\'historique : l\'invite montre la branche, la ligne de travail où vous êtes. Des signes s\'y ajoutent : `~1` un fichier modifié, `?1` un nouveau fichier et, selon le thème, `≢` une branche qui n\'existe pas encore en ligne. Fini les versions enregistrées (les commits) sur la mauvaise branche : elle est sous vos yeux. Le module Git explique tout cela.',
      },
    },
    {
      type: 'text',
      content:
        'Dernière touche des habitués : un menu à soi. On écrit ses commandes préférées dans un fichier, et un alias l\'affiche. C\'est le même geste que pour vos autres raccourcis.',
      contentByEnv: {
        windows:
          'Dernière touche des habitués : un menu à soi. On écrit ses commandes préférées dans un fichier, et une fonction l\'affiche. C\'est le même geste que pour vos autres raccourcis.',
      },
    },
    {
      type: 'code',
      content: '$ echo "alias notes=\'cat ~/Documents/notes.txt\'" >> ~/.bashrc\n$ source ~/.bashrc\n$ notes',
      contentByEnv: {
        macos: '$ echo "alias notes=\'cat ~/Documents/notes.txt\'" >> ~/.zshrc\n$ source ~/.zshrc\n$ notes',
        windows: 'PS> Add-Content $PROFILE \'function notes { Get-Content ~\\Documents\\notes.txt }\'\nPS> . $PROFILE\nPS> notes',
      },
      label: 'Un mot qui affiche un fichier, depuis n\'importe où',
    },
    {
      type: 'warning',
      content:
        'Un thème ou un plugin est un programme : il s\'exécute à chaque ouverture du terminal, avec tous vos droits. Installez-les depuis le site officiel ou votre gestionnaire de paquets, jamais depuis une ligne trouvée au hasard. Et lisez un script avant de le lancer.',
    },
    {
      type: 'tip',
      content:
        'Restez léger : chaque outil ajoute un peu d\'attente à l\'ouverture du terminal. Envie de revenir en arrière ? Retirez la ligne de votre fichier de configuration et ouvrez une nouvelle fenêtre : l\'invite d\'origine est de retour.',
      contentByEnv: {
        macos:
          'Restez léger : chaque plugin ajoute un peu d\'attente à l\'ouverture du terminal. Envie de revenir en arrière ? `omz plugin disable npm` éteint un plugin, et la commande `uninstall_oh_my_zsh` retire tout, puis propose de remettre votre ancien `~/.zshrc`.',
      },
    },
  ],
  exercise: {
    instruction: 'Donnez un thème à votre terminal, regardez la branche Git apparaître, puis fabriquez votre menu secret.',
    hint: 'La théorie montre chaque geste avec un autre thème ou un autre fichier. Changez seulement ce qui doit l\'être.',
    setup: readyForThemes,
    steps: [
      {
        instruction: 'Starship est installé, mais il dort. Ajoutez la ligne qui l\'allume à la fin de votre `~/.bashrc`, puis faites relire le fichier.',
        instructionByEnv: {
          macos: 'Changez de thème et gardez-le : passez à `agnoster`, avec ses segments de couleur.',
          windows: 'Choisissez un thème d\'Oh My Posh et essayez-le, pour cette session seulement.',
        },
        hint: 'La théorie montre la ligne qui l\'allume. Des guillemets simples autour d\'elle, et ce qui ajoute sans effacer.',
        hintByEnv: {
          macos: 'La théorie le fait avec `bira`. Attention : un des deux mots essaie seulement, l\'autre garde.',
          windows: 'La théorie le fait avec `robbyrussell`. Prenez le même, ou un autre nom de la liste.',
        },
        check: (ctx) => {
          if (ctx.env === 'windows') return themed(ctx.state, 'windows');
          if (ctx.env === 'linux') return keptTheme(ctx) && themed(ctx.state, 'linux');
          return kept(config(ctx)) && reopened(ctx).shellVars?.PROMPT === AGNOSTER && ctx.state.shellVars?.PROMPT === AGNOSTER;
        },
        warn: (ctx) => {
          if (ctx.env === 'windows') return undefined;
          if (ctx.env === 'linux') return turnOnAdvice(ctx);
          if (!kept(config(ctx))) return LOST;
          if (reopened(ctx).shellVars?.PROMPT === AGNOSTER) return NOT_READ;
          if (tooLate(ctx, 'ZSH_THEME')) return TOO_LATE;
          if (ctx.state.shellVars?.PROMPT === AGNOSTER) return THEME_NOT_KEPT;
          return ctx.state.shellVars?.PROMPT !== ctx.prevState.shellVars?.PROMPT ? WRONG_THEME : undefined;
        },
      },
      {
        instruction: 'Habillez-le maintenant avec le préréglage `gruvbox-rainbow`.',
        instructionByEnv: {
          macos: 'Allumez le plugin `history`, sans éteindre `git`.',
          windows: 'Il vous plaît ? Gardez-le : ajoutez sa ligne à la fin de votre profil, sans perdre celles qui y sont déjà.',
        },
        hint: 'Le même geste que pour `pastel-powerline`, vers le fichier que Starship relit.',
        hintByEnv: {
          macos: 'Le même geste que pour le plugin `npm`. Oh My Zsh garde ceux qui sont déjà allumés.',
          windows: 'La flèche ↑ rappelle votre ligne. Entourez-la de guillemets doubles, avec la commande qui ajoute sans effacer.',
        },
        check: (ctx) => {
          if (ctx.env === 'linux') return themed(ctx.state, 'linux') && gruvboxSaved(ctx.state);
          if (ctx.env === 'windows') return keptTheme(ctx) && themed(ctx.state, 'windows');
          const later = reopened(ctx);
          return kept(config(ctx)) && historyOn(ctx.state) && historyOn(later) && gitOn(later);
        },
        warn: (ctx) => {
          if (!kept(config(ctx))) return LOST;
          if (ctx.env === 'linux') {
            if (gruvboxSaved(ctx.state)) return STARSHIP_OFF;
            if (!/\bstarship\s+preset\b/.test(ctx.command) || printedError(ctx.lines) || /\s(?:-l|--list)\b/.test(ctx.command)) return undefined;
            return ctx.command.includes(GRUVBOX) ? NOT_WRITTEN : WRONG_PRESET;
          }
          if (ctx.env === 'windows') return keptTheme(ctx) || !/oh-my-posh|invoke-expression|\biex\b/i.test(added(ctx)) ? undefined : EXPANDED_WINDOWS;
          if (tooLate(ctx, 'plugins')) return TOO_LATE;
          const later = reopened(ctx);
          if (historyOn(later) && !gitOn(later)) return GIT_LOST;
          return historyOn(later) && !historyOn(ctx.state) ? NOT_READ : undefined;
        },
      },
      {
        instruction: 'Allez dans votre dossier `projets`, qui est un dépôt Git, et regardez votre invite : la branche apparaît.',
        hint: 'Un simple changement de dossier suffit. L\'invite fait le reste.',
        check: (ctx) => inHomeDir(ctx.state, 'projets') && branchShown(ctx.state, ctx.env),
        warn: (ctx) => (inHomeDir(ctx.state, 'projets') && !themed(ctx.state, ctx.env) ? NO_THEME_YET : undefined),
      },
      {
        instruction: 'Fabriquez votre menu secret : un mot, `menu`, qui affiche `~/memo.txt` où que vous soyez, aujourd\'hui et demain.',
        instructionByEnv: {
          windows: 'Fabriquez votre menu secret : un mot, `menu`, qui affiche `~\\memo.txt` où que vous soyez, aujourd\'hui et demain.',
        },
        hint: 'Deux gestes, comme pour `notes` dans la théorie : ajouter la ligne au fichier, puis le faire relire.',
        check: (ctx) => kept(config(ctx)) && prints(ctx.state, ctx.env) && prints(reopened(ctx), ctx.env),
        warn: (ctx) => {
          if (!kept(config(ctx))) return LOST;
          if (!memo(ctx.state)) return MEMO_LOST;
          const later = reopened(ctx);
          if (prints(later, ctx.env)) return MENU_READ_FIRST;
          if (printsFrom(later, ctx.env, ['home', 'user'])) return MENU_FROM_HERE;
          const written = /^[^#\n]*\bmenu\b/m.test(added(ctx));
          if (prints(ctx.state, ctx.env) && !written) return MENU_NOT_KEPT;
          if (ctx.env !== 'windows' && /^[ \t]*(?:function[ \t]+menu\b|menu[ \t]*\()/m.test(config(ctx)) && !/^[ \t]*alias[ \t]+menu=/m.test(config(ctx))) return MENU_FUNCTION;
          return written ? MENU_WRONG : undefined;
        },
      },
      {
        instruction: 'Il ne reste qu\'à ouvrir votre menu.',
        hint: 'C\'est le mot que vous venez de créer.',
        check: (ctx) => /(?:^|[;&|])\s*menu\s*(?:$|[;&|])/i.test(ctx.command) && !printedError(ctx.lines) && prints(ctx.state, ctx.env),
        warn: (ctx) => (!memo(ctx.state) ? MEMO_LOST : !prints(ctx.state, ctx.env) && prints(reopened(ctx), ctx.env) ? MENU_READ_FIRST : undefined),
      },
    ],
    successMessage: 'Un thème, votre branche sous les yeux et un menu rien qu\'à vous : ce terminal ne ressemble à aucun autre. Quand une commande vous plaît, ajoutez-la à votre aide-mémoire.',
  },
};
