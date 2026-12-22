/**
 * Lessons « raccourcis » and « invite » (module « Variables & Scripts »): make
 * the terminal your own. English in i18n/lessons/variables-perso.ts (same
 * blocks, same order). Behaviour checked in bash 5.2, zsh 5.9 and PowerShell 7.7.
 */
import type { EnvId, ExerciseCheckContext, Lesson } from '../curriculum';
import type { PromptPiece } from '../commands/promptStyle';
import { homeFileContent, inHomeDir, printedError } from '../exerciseSteps';
import { powershellProfile, type LessonSetup } from '../lessonSetup';
import { after, promptIn } from '../shellProbe';

type Ctx = ExerciseCheckContext;

const CONFIG: Record<EnvId, string[]> = {
  linux: ['.bashrc'],
  macos: ['.zshrc'],
  windows: ['documents', 'PowerShell', 'Microsoft.PowerShell_profile.ps1'],
};
const BACKUP: Record<EnvId, string> = { linux: '.bashrc.bak', macos: '.zshrc.bak', windows: 'profil.bak' };

const config = (ctx: Ctx, state = ctx.state): string => homeFileContent(state, ...CONFIG[ctx.env]) ?? '';
/** A line every starting configuration holds (terminalEngine, lessonSetup): gone, the file was overwritten. */
const kept = (text: string): boolean => /^(?:alias ll=|Set-Alias ll )/m.test(text);
const changed = (ctx: Ctx): boolean => ctx.state.root !== ctx.prevState.root;
const RELOAD: Record<EnvId, string> = { linux: 'source ~/.bashrc', macos: 'source ~/.zshrc', windows: '. $PROFILE' };
const without = <T,>(from: Record<string, T> | undefined, ...names: string[]): Record<string, T> =>
  Object.fromEntries(Object.entries(from ?? {}).filter(([name]) => !names.includes(name)));
/** The state a new window would start with: only what the configuration file says about `pro` and the prompt. */
const reopened = ({ env, state }: Ctx): Ctx['state'] => after({
  ...state,
  aliases: without(state.aliases, 'pro'),
  psFunctions: without(state.psFunctions, 'pro', 'prompt'),
  shellVars: without(state.shellVars, 'PS1', 'PROMPT'),
  envVars: without(state.envVars, 'PS1', 'PROMPT'),
}, RELOAD[env], env);

/** The terminal has read its configuration file: the shortcuts written in it work from the start. */
const openTerminal: LessonSetup = {
  ...powershellProfile,
  apply: (s, env): Ctx['state'] => {
    const ready = powershellProfile.apply(s, env);
    if (env === 'windows') return { ...ready, aliases: { ll: 'Get-ChildItem' }, psFunctions: { gs: 'git status' } };
    return { ...ready, aliases: { ll: 'ls -la', la: 'ls -a' } };
  },
};

const reloads = (command: string): boolean => /^(?:source|\.)\s/.test(command.trim());

// ── raccourcis ──────────────────────────────────────────────────────────────

/** Typed at the root of the disk, does `pro` lead to ~/projets? The only proof that it works from everywhere. */
const leadsHome = (state: Ctx['state'], env: EnvId): boolean => inHomeDir(after({ ...state, cwd: [] }, 'pro', env), 'projets');
const shortcutWritten = (ctx: Ctx): boolean => kept(config(ctx)) && leadsHome(reopened(ctx), ctx.env);
const shortcutKnown = ({ env, state }: Ctx): boolean => leadsHome(state, env);

const OVERWRITTEN = 'Vos anciennes lignes ont disparu : le fichier a été remplacé au lieu d\'être complété. Remettez votre copie à sa place, puis recommencez avec la commande qui ajoute à la fin.';
const NO_WAY_BACK = 'Vos anciennes lignes ont disparu, et il n\'y a pas de copie. Cliquez sur « Réinitialiser » pour les retrouver.';
const COPY_NAME = 'La copie doit s\'appeler exactement `{0}`, dans votre dossier personnel.';
const SESSION_ONLY = 'Ce raccourci marche, mais seulement jusqu\'à la fermeture du terminal. Il faut l\'écrire dans votre fichier de configuration.';
const NO_QUOTES = 'Des guillemets se sont perdus en route : il en faut autour de la commande, dans le fichier. Entourez toute la ligne de guillemets doubles, et la commande de guillemets simples.';
const NOT_FROM_EVERYWHERE = 'Ce raccourci ne marche que depuis votre dossier personnel. Pour qu\'il marche partout, le chemin doit commencer par `~/`.';
const ALIAS_TOO_SHORT = 'Un alias PowerShell remplace un seul mot. Pour garder une commande et son dossier, il faut une fonction.';
const NOT_LAST_SHORTCUT = 'La ligne `pro` n\'est pas encore juste dans le fichier : relisez-la, puis ajoutez-la de nouveau. La dernière ligne écrite gagne.';
const NO_KEYWORD = 'Il manque le début de la ligne : le mot qui dit au terminal « ceci est un raccourci ». Relisez l\'exemple avec `gs`.';
const RELOAD_FIRST = 'Le terminal ne connaît pas encore `pro` : relisez d\'abord votre fichier de configuration.';
const USE_IT = 'Vous y êtes, mais sans votre raccourci. Tapez simplement son nom.';

const lostConfig = (ctx: Ctx): string | undefined =>
  kept(config(ctx)) ? undefined : kept(homeFileContent(ctx.state, BACKUP[ctx.env]) ?? '') ? OVERWRITTEN : NO_WAY_BACK;

function shortcutAdvice(ctx: Ctx): string | undefined {
  const lost = lostConfig(ctx);
  if (lost) return lost;
  const line = config(ctx).split('\n').filter((l) => /^\s*(?:(?:alias|function)\s+|(?:set|new)-alias\s+(?:-name\s+)?)?pro\b/i.test(l)).pop();
  if (line === undefined) return shortcutKnown(ctx) ? SESSION_ONLY : config(ctx) !== config(ctx, ctx.prevState) ? NOT_LAST_SHORTCUT : undefined;
  if (!changed(ctx)) return undefined;
  if (/^\s*pro\s*[={]/i.test(line)) return NO_KEYWORD;
  if (/-alias/i.test(line)) return ALIAS_TOO_SHORT;
  if (ctx.env !== 'windows' && !/=\s*["']/.test(line)) return NO_QUOTES;
  return /\b(?:cd|sl|set-location)\s+["']?(?:\.[\\/])?projets/i.test(line) ? NOT_FROM_EVERYWHERE : NOT_LAST_SHORTCUT;
}

export const raccourcis: Lesson = {
  id: 'raccourcis',
  title: 'Alias — Vos propres raccourcis',
  description: 'Donnez un nom court à vos commandes, et gardez-le pour de bon',
  blocks: [
    {
      type: 'text',
      content:
        'Un alias est un raccourci : un nom court qui remplace une commande longue. Votre fichier `~/.bashrc` en contient déjà : `ll` y remplace `ls -la`. À vous de créer les vôtres, pour les commandes que vous tapez dix fois par jour.',
      contentByEnv: {
        macos:
          'Un alias est un raccourci : un nom court qui remplace une commande longue. Votre fichier `~/.zshrc` en contient déjà : `ll` y remplace `ls -la`. À vous de créer les vôtres, pour les commandes que vous tapez dix fois par jour.',
        windows:
          'PowerShell connaît deux sortes de raccourcis. Un alias donne un deuxième nom à une commande, rien de plus : `ls` est un alias de `Get-ChildItem`. Une fonction garde une commande entière, avec son dossier et ses options. À vous de créer les vôtres, pour ce que vous tapez dix fois par jour.',
      },
    },
    {
      type: 'code',
      content: '$ alias haut=\'cd ..\'\n$ cd projets\n$ haut\n$ pwd\n/home/user',
      contentByEnv: {
        macos: '$ alias haut=\'cd ..\'\n$ cd projets\n$ haut\n$ pwd\n/Users/user',
        windows: '# Un alias : un autre nom pour une seule commande\nPS> Set-Alias liste Get-ChildItem\n\n# Une fonction : une commande entière, entre accolades\nPS> function haut { Set-Location .. }\nPS> cd projets\nPS> haut',
      },
      label: 'Créer un raccourci pour la session en cours',
    },
    {
      type: 'info',
      content:
        'Pas d\'espace autour du signe égal, et des guillemets simples autour de la commande. `alias` seul affiche tous vos raccourcis, `alias ll` en montre un, et `unalias haut` en retire un.',
      contentByEnv: {
        windows:
          '`Get-Alias ls` montre ce que cache un alias. Certains noms sont déjà pris : `gc` (`Get-Content`) ou `gl` (`Get-Location`) ne peuvent pas être changés. Et une fonction qui porte le nom d\'un alias existant ne sera jamais lancée : choisissez un nom libre.',
      },
    },
    {
      type: 'text',
      content:
        'Tapé dans le terminal, un raccourci disparaît à la fermeture. Pour le garder, on l\'ajoute à la fin du fichier de configuration, puis on relit ce fichier. Avant de toucher à un fichier de configuration, faites-en une copie : c\'est le réflexe de tous les administrateurs.',
    },
    {
      type: 'code',
      content: '$ cp ~/.bashrc ~/copie-bashrc\n$ echo "alias gs=\'git status\'" >> ~/.bashrc\n$ tail -n 1 ~/.bashrc\nalias gs=\'git status\'\n$ source ~/.bashrc',
      contentByEnv: {
        macos: '$ cp ~/.zshrc ~/copie-zshrc\n$ echo "alias gs=\'git status\'" >> ~/.zshrc\n$ tail -n 1 ~/.zshrc\nalias gs=\'git status\'\n$ source ~/.zshrc',
        windows: 'PS> Copy-Item $PROFILE copie-profil.ps1\nPS> Add-Content $PROFILE \'function gs { git status }\'\nPS> . $PROFILE',
      },
      label: 'Copier, ajouter, relire : le raccourci est là pour de bon',
    },
    {
      type: 'warning',
      content:
        'Deux chevrons `>>` ajoutent à la fin. Un seul `>` efface tout le fichier avant d\'écrire : votre configuration entière serait perdue. Et regardez les guillemets : doubles autour de toute la ligne, simples autour de la commande. Ainsi, les guillemets simples arrivent intacts dans le fichier.',
      contentByEnv: {
        windows:
          '`Add-Content` ajoute à la fin. `Set-Content` efface tout le fichier avant d\'écrire : votre profil entier serait perdu. Si `. $PROFILE` répond « running scripts is disabled on this system », autorisez vos propres scripts avec `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.',
      },
    },
    {
      type: 'tip',
      content:
        'Un raccourci peut aussi cacher un piège : un programme malveillant qui écrit dans votre configuration peut remplacer `sudo` par un faux et voler votre mot de passe. Une commande se comporte bizarrement ? `alias` montre ce qui se cache derrière.',
      contentByEnv: {
        windows:
          'Un raccourci peut aussi cacher un piège : un programme malveillant qui écrit dans votre profil est relancé à chaque ouverture de PowerShell. Relisez-le de temps en temps avec `Get-Content $PROFILE` : vous devez reconnaître chaque ligne.',
      },
    },
  ],
  exercise: {
    instruction: 'Vous retournez sans arrêt dans votre dossier `projets`. Créez le raccourci `pro`, qui vous y emmène depuis n\'importe où, et gardez-le pour toujours.',
    hint: 'Copier, ajouter à la fin, relire : la théorie montre chaque geste avec le raccourci `gs`.',
    setup: openTerminal,
    steps: [
      {
        instruction: 'D\'abord la prudence : gardez une copie de votre `~/.bashrc`. Appelez-la `.bashrc.bak`, dans votre dossier personnel.',
        instructionByEnv: {
          macos: 'D\'abord la prudence : gardez une copie de votre `~/.zshrc`. Appelez-la `.zshrc.bak`, dans votre dossier personnel.',
          windows: 'D\'abord la prudence : gardez une copie de votre profil. Appelez-la `profil.bak`, dans votre dossier personnel.',
        },
        hint: 'La commande qui copie : l\'original d\'abord, le nom de la copie ensuite.',
        check: (ctx) => kept(homeFileContent(ctx.state, BACKUP[ctx.env]) ?? ''),
        warn: (ctx) => lostConfig(ctx) ?? (/\b(?:cp|copy|copy-item|cpi)\b/i.test(ctx.command) && changed(ctx) ? COPY_NAME.replace('{0}', BACKUP[ctx.env]) : undefined),
      },
      {
        instruction: 'Ajoutez la ligne du raccourci `pro` à la fin de votre fichier de configuration, sans perdre celles qui y sont déjà.',
        instructionByEnv: { windows: 'Ajoutez la ligne du raccourci `pro` à la fin de votre profil, sans perdre celles qui y sont déjà.' },
        hint: 'La commande cachée derrière `pro` change de dossier. Donnez-lui un chemin qui part de `~` : il sera juste où que vous soyez.',
        hintByEnv: { windows: 'Une commande et son dossier : il faut donc une fonction. Donnez-lui un chemin qui part de `~` : il sera juste où que vous soyez.' },
        check: shortcutWritten,
        warn: shortcutAdvice,
      },
      {
        instruction: 'Le terminal n\'a pas encore lu votre nouvelle ligne. Faites-lui relire le fichier, sans fermer la fenêtre.',
        hint: 'La théorie montre ce geste juste après l\'ajout du raccourci `gs`.',
        check: (ctx) => shortcutWritten(ctx) && shortcutKnown(ctx),
        warn: (ctx) => (shortcutWritten(ctx) ? undefined : shortcutAdvice(ctx) ?? NOT_LAST_SHORTCUT),
      },
      {
        instruction: 'Essayez votre raccourci.',
        hint: 'Un raccourci se lance comme n\'importe quelle commande : par son nom.',
        check: (ctx) => /^pro\s*(?:$|[;&|])/i.test(ctx.command.trim()) && !printedError(ctx.lines) && inHomeDir(ctx.state, 'projets'),
        warn: (ctx) => {
          if (!shortcutKnown(ctx)) return RELOAD_FIRST;
          return inHomeDir(ctx.state, 'projets') && ctx.state.cwd !== ctx.prevState.cwd ? USE_IT : undefined;
        },
      },
    ],
    successMessage: 'Trois lettres, et vous y êtes. Ce raccourci sera encore là demain. Observez vos commandes pendant une semaine : celles qui reviennent tout le temps méritent le leur.',
  },
};

// ── invite ──────────────────────────────────────────────────────────────────

/** Two folders: a name typed by hand (`projets > `) is right in one of them only. */
const FOLDERS = ['projets', 'documents'];

/** What the prompt of a session draws in each of these folders; empty when the learner has none. */
const drawings = (state: Ctx['state'], env: EnvId): PromptPiece[][] =>
  FOLDERS.map((folder) => promptIn(state, ['home', 'user', folder], env) ?? []);

/** The prompt of a session, as the learner wrote it. */
function source(state: Ctx['state'], env: EnvId): string | undefined {
  if (env === 'windows') return state.psFunctions?.prompt;
  const names = env === 'macos' ? ['PROMPT', 'PS1'] : ['PS1'];
  return names.map((n) => state.shellVars?.[n] ?? state.envVars[n]).find((v) => v !== undefined);
}

const WRITTEN: Record<EnvId, RegExp> = {
  linux: /^\s*(?:export\s+)?PS1=(.*)$/,
  macos: /^\s*(?:export\s+)?(?:PROMPT|PS1)=(.*)$/,
  windows: /^\s*function prompt\s*(?:\(\s*\)\s*)?\{(.*)\}\s*$/i,
};
/** The last prompt line of the configuration file, which is the one that counts. */
const writtenLine = (ctx: Ctx): string | undefined =>
  config(ctx).split('\n').flatMap((l) => WRITTEN[ctx.env].exec(l)?.[1] ?? []).pop();
const textOf = (pieces: PromptPiece[]): string => pieces.map((p) => p.text).join('');
const isShort = (state: Ctx['state'], env: EnvId): boolean => drawings(state, env).every((pieces, i) => textOf(pieces) === `${FOLDERS[i]} > `);
const folderColored = (state: Ctx['state'], env: EnvId): boolean =>
  drawings(state, env).every((pieces, i) => pieces.some((p) => p.color !== undefined && p.text.includes(FOLDERS[i])));
/** The colour stops: what the learner types next stays in the normal one. */
const colorStops = (state: Ctx['state'], env: EnvId): boolean => drawings(state, env).every((pieces) => pieces[pieces.length - 1]?.color === undefined);

const COLOR_CODE = /(?:\\e|\\033|\x1b)\[[0-9;]*m/g;
/** bash counts the characters of the prompt: colour codes must stand between `\[` and `\]`… */
const codesOutside = (raw: string, env: EnvId): boolean => env === 'linux' && raw.replace(/\\\[.*?\\\]/g, '').search(COLOR_CODE) >= 0;
/** …and nothing else there: bash would believe the folder's name takes no room. */
const textInside = (raw: string, env: EnvId): boolean =>
  env === 'linux' && [...raw.matchAll(/\\\[(.*?)\\\]/g)].some((m) => /\\[wWuhH]|\$\{?PWD/.test(m[1].replace(COLOR_CODE, '')));
const finished = (state: Ctx['state'], env: EnvId): boolean => {
  const raw = source(state, env) ?? '';
  return isShort(state, env) && folderColored(state, env) && colorStops(state, env) && !codesOutside(raw, env) && !textInside(raw, env);
};
const written = (ctx: Ctx): boolean => kept(config(ctx)) && finished(reopened(ctx), ctx.env);

const TOUCHED = /\b(?:PS1|PROMPT)\+?=|\bfunction\s+prompt\b/i;
const NOT_THE_SHAPE = 'L\'invite a changé, mais elle ne montre pas encore seulement le nom du dossier, suivi de ` > `. Comparez votre ligne avec la liste des codes.';
const WHOLE_PATH = 'L\'invite montre le chemin entier. Cherchez dans la liste celui qui ne garde que le dernier dossier.';
const NO_COLOR = 'Le nom du dossier n\'a pas encore sa couleur. Placez le code de la couleur juste avant lui.';
const LEAKS = 'La couleur déborde sur ce que vous tapez : il manque le code qui remet la couleur normale, juste après le nom du dossier.';
const NOT_HIDDEN = 'La couleur est bonne, mais bash compte ces codes comme du texte visible : une longue commande s\'afficherait mal. Entourez chaque code de couleur de `\\[` et `\\]`.';
const TEXT_HIDDEN = 'Le nom du dossier se trouve entre `\\[` et `\\]` : bash croit qu\'il ne prend pas de place. Fermez `\\]` juste après chaque code de couleur.';
const LINE_WITHOUT_QUOTES = 'La ligne est dans le fichier, mais ses guillemets se sont perdus. Entourez toute la ligne de guillemets doubles, et l\'invite de guillemets simples, puis ajoutez-la de nouveau.';
const FROZEN = 'PowerShell a calculé l\'invite avant de l\'écrire : le fichier contient un texte figé. Entourez toute la ligne de guillemets simples, puis ajoutez-la de nouveau.';
const NOT_SAME_LINE = 'L\'invite écrite dans le fichier n\'est pas celle de l\'étape précédente. Rappelez-la avec la flèche ↑, puis ajoutez-la de nouveau : la dernière ligne écrite gagne.';
const NOT_WRITTEN_YET = 'La ligne de votre invite n\'est plus dans le fichier. Ajoutez-la de nouveau, puis relisez le fichier.';
const REPLACED = 'Vos anciennes lignes ont disparu : le fichier a été remplacé au lieu d\'être complété. Cliquez sur « Réinitialiser » pour les retrouver.';

const shapeAdvice = (state: Ctx['state'], env: EnvId): string | undefined => {
  if (isShort(state, env)) return undefined;
  return /[\\/]projets\s*>/.test(textOf(drawings(state, env)[0])) ? WHOLE_PATH : NOT_THE_SHAPE;
};
const colorAdvice = (state: Ctx['state'], env: EnvId): string | undefined => {
  if (!folderColored(state, env)) return NO_COLOR;
  if (!colorStops(state, env)) return LEAKS;
  const raw = source(state, env) ?? '';
  return codesOutside(raw, env) ? NOT_HIDDEN : textInside(raw, env) ? TEXT_HIDDEN : undefined;
};

export const invite: Lesson = {
  id: 'invite',
  title: 'L\'invite — Un terminal à votre goût',
  description: 'Choisissez ce que votre terminal affiche avant chaque commande, et ses couleurs',
  blocks: [
    {
      type: 'text',
      content:
        'Le texte affiché avant chaque commande s\'appelle l\'invite (prompt). La vôtre montre votre nom, la machine et le dossier : `user@terminal-lab:~$`. Elle n\'a rien de fixe : bash la dessine à partir d\'une variable, `PS1`. Changez la variable, l\'invite change aussitôt.',
      contentByEnv: {
        macos:
          'Le texte affiché avant chaque commande s\'appelle l\'invite (prompt). La vôtre montre votre nom, la machine et le dossier : `user@terminal-lab ~ %`. Elle n\'a rien de fixe : zsh la dessine à partir d\'une variable, `PROMPT`. Changez la variable, l\'invite change aussitôt.',
        windows:
          'Le texte affiché avant chaque commande s\'appelle l\'invite (prompt). La vôtre montre le dossier : `PS C:\\Users\\user>`. Elle n\'a rien de fixe : PowerShell la dessine en lançant une fonction qui s\'appelle `prompt`. Écrivez la vôtre, l\'invite change aussitôt.',
      },
    },
    {
      type: 'code',
      content: '# Votre nom, puis l\'heure et un symbole\n$ PS1=\'\\u > \'\n$ PS1=\'\\A \\$ \'',
      contentByEnv: {
        macos: '# Votre nom, puis l\'heure et un symbole\n$ PROMPT=\'%n > \'\n$ PROMPT=\'%T %# \'',
        windows: '# Votre nom, puis l\'heure\nPS> function prompt { "$env:USERNAME > " }\nPS> function prompt { "$(Get-Date -Format HH:mm) > " }',
      },
      label: 'Essayer une invite, pour cette session seulement',
    },
    {
      type: 'info',
      content:
        'Chaque code est remplacé par sa valeur :\n• `\\u` : votre nom · `\\h` : la machine\n• `\\w` : le chemin entier · `\\W` : le dernier dossier seulement\n• `\\A` : l\'heure · `\\$` : le symbole `$`, ou `#` pour root\nTout le reste s\'affiche tel quel. Gardez une espace à la fin : elle sépare l\'invite de votre commande.',
      contentByEnv: {
        macos:
          'Chaque code est remplacé par sa valeur :\n• `%n` : votre nom · `%m` : la machine\n• `%~` : le chemin entier · `%1~` : le dernier dossier seulement\n• `%T` : l\'heure · `%#` : le symbole `%`, ou `#` pour root\nTout le reste s\'affiche tel quel. Gardez une espace à la fin : elle sépare l\'invite de votre commande.',
        windows:
          'Entre guillemets doubles, PowerShell remplace :\n• `$env:USERNAME` : votre nom\n• `$PWD` : le chemin entier du dossier\n• `$(Split-Path -Leaf $PWD)` : le dernier dossier seulement\n• `$(…)` : la réponse de n\'importe quelle commande\nTout le reste s\'affiche tel quel. Gardez une espace à la fin : elle sépare l\'invite de votre commande.',
      },
    },
    {
      type: 'code',
      content: '# \\e[36m allume le cyan, \\e[0m revient à la normale\n$ PS1=\'\\[\\e[36m\\]\\u\\[\\e[0m\\] > \'',
      contentByEnv: {
        macos: '# %F{cyan} allume le cyan, %f revient à la normale\n$ PROMPT=\'%F{cyan}%n%f > \'',
        windows: '# Allumer le cyan, puis revenir à la normale\nPS> function prompt { "$($PSStyle.Foreground.Cyan)$env:USERNAME$($PSStyle.Reset) > " }',
      },
      label: 'Mettre une partie de l\'invite en couleur',
    },
    {
      type: 'info',
      content:
        'Une couleur est un numéro : 31 rouge, 32 vert, 33 jaune, 34 bleu, 35 magenta, 36 cyan. Une couleur allumée le reste jusqu\'au code `\\e[0m`. Et `\\[` … `\\]` disent à bash que ces codes ne prennent pas de place à l\'écran : sans eux, une longue commande se réécrit par-dessus elle-même.',
      contentByEnv: {
        macos:
          'Les couleurs ont un nom anglais : `red`, `green`, `yellow`, `blue`, `magenta`, `cyan`. Une couleur allumée le reste jusqu\'au code `%f`. `%B` et `%b` font la même chose pour le gras.',
        windows:
          'Les couleurs ont un nom anglais : `Red`, `Green`, `Yellow`, `Blue`, `Magenta`, `Cyan`. Une couleur allumée le reste jusqu\'à `$($PSStyle.Reset)`. `$PSStyle` existe depuis PowerShell 7.2 : l\'ancien Windows PowerShell 5.1 ne le connaît pas.',
      },
    },
    {
      type: 'code',
      content: '$ echo "PS1=\'\\u > \'" >> ~/.bashrc\n$ source ~/.bashrc',
      contentByEnv: {
        macos: '$ echo "PROMPT=\'%n > \'" >> ~/.zshrc\n$ source ~/.zshrc',
        windows: 'PS> Add-Content $PROFILE \'function prompt { "$env:USERNAME > " }\'\nPS> . $PROFILE',
      },
      label: 'La garder : la même ligne, dans le fichier de configuration',
    },
    {
      type: 'warning',
      content:
        'Essayez toujours une invite dans le terminal avant de l\'écrire dans le fichier. Elle est ratée ? Fermez la fenêtre : la suivante repart de votre configuration, intacte.',
    },
    {
      type: 'text',
      content:
        'La police, la taille du texte et la couleur du fond ne dépendent pas de bash, mais de l\'application qui affiche le terminal. Elles se règlent à la souris, dans les préférences de cette application. Choisissez un fond et un texte bien contrastés : vos yeux vous remercieront.',
      contentByEnv: {
        macos:
          'La police, la taille du texte et la couleur du fond ne dépendent pas de zsh, mais de l\'application Terminal. Elles se règlent à la souris : menu Terminal, Réglages, puis Profils. Choisissez un fond et un texte bien contrastés : vos yeux vous remercieront.',
        windows:
          'La police, la taille du texte et la couleur du fond ne dépendent pas de PowerShell, mais de l\'application Terminal de Windows. Elles se règlent à la souris : Paramètres (Ctrl + virgule), votre profil, puis Apparence. Choisissez un fond et un texte bien contrastés : vos yeux vous remercieront.',
      },
    },
    {
      type: 'tip',
      content:
        'Envie d\'aller plus loin ? Starship est un programme gratuit qui dessine une invite toute prête, avec la branche Git et bien plus. Vous savez maintenant comment il fait : il se lance depuis une ligne de votre `~/.bashrc`. Installez ce genre d\'outil depuis son site officiel ou votre gestionnaire de paquets, et lisez un script avant de le lancer.',
      contentByEnv: {
        macos:
          'Envie d\'aller plus loin ? Starship dessine une invite toute prête, avec la branche Git et bien plus ; Oh My Zsh apporte des thèmes et des raccourcis pour zsh. Les deux sont gratuits. Vous savez maintenant comment ils font : ils se lancent depuis votre `~/.zshrc`. Installez ce genre d\'outil depuis son site officiel ou votre gestionnaire de paquets, et lisez un script avant de le lancer.',
        windows:
          'Envie d\'aller plus loin ? Starship et Oh My Posh sont deux programmes gratuits qui dessinent une invite toute prête, avec la branche Git et bien plus. Vous savez maintenant comment ils font : ils se lancent depuis une ligne de votre profil. Installez ce genre d\'outil depuis son site officiel ou avec `winget`, et lisez un script avant de le lancer.',
      },
    },
  ],
  exercise: {
    instruction: 'Fabriquez votre invite : le nom du dossier où vous êtes, en couleur, suivi de ` > `. Rien d\'autre. Puis gardez-la pour toujours.',
    hint: 'Avancez par petits pas : la forme d\'abord, la couleur ensuite, le fichier à la fin.',
    setup: openTerminal,
    steps: [
      {
        instruction: 'Changez l\'invite de cette session : seulement le nom du dernier dossier, puis une espace, le signe `>` et une espace.',
        hint: 'La liste des codes en propose deux pour le dossier : un seul oublie le reste du chemin.',
        check: (ctx) => isShort(ctx.state, ctx.env),
        warn: (ctx) => (TOUCHED.test(ctx.command) && !printedError(ctx.lines) ? shapeAdvice(ctx.state, ctx.env) : undefined),
      },
      {
        instruction: 'Mettez le nom du dossier en vert, ou dans la couleur que vous préférez. Le ` > ` et ce que vous tapez gardent la couleur normale.',
        hint: 'La flèche ↑ rappelle votre ligne. Un code allume la couleur juste avant le dossier, un autre l\'éteint juste après.',
        check: (ctx) => finished(ctx.state, ctx.env),
        warn: (ctx) => (TOUCHED.test(ctx.command) && !printedError(ctx.lines) ? shapeAdvice(ctx.state, ctx.env) ?? colorAdvice(ctx.state, ctx.env) : undefined),
      },
      {
        instruction: 'Elle vous plaît ? Ajoutez cette même ligne à la fin de votre fichier de configuration, sans perdre celles qui y sont déjà.',
        instructionByEnv: { windows: 'Elle vous plaît ? Ajoutez cette même ligne à la fin de votre profil, sans perdre celles qui y sont déjà.' },
        hint: 'Le même geste que pour un raccourci : guillemets doubles autour de toute la ligne, et ce qui ajoute sans effacer.',
        hintByEnv: { windows: 'Le même geste que pour un raccourci : guillemets simples autour de toute la ligne, et la commande qui ajoute sans effacer.' },
        check: written,
        warn: (ctx) => {
          if (!kept(config(ctx))) return REPLACED;
          const line = writtenLine(ctx);
          if (config(ctx) === config(ctx, ctx.prevState)) return undefined;
          if (line === undefined) return NOT_SAME_LINE;
          if (ctx.env === 'windows') return /split-path|get-item/i.test(line) ? NOT_SAME_LINE : FROZEN;
          return /^\s*["']/.test(line) ? NOT_SAME_LINE : LINE_WITHOUT_QUOTES;
        },
      },
      {
        instruction: 'Dernière preuve : faites relire le fichier au terminal. Votre invite doit rester la même.',
        hint: 'La théorie montre ce geste, juste après avoir écrit l\'invite dans le fichier.',
        check: (ctx) => reloads(ctx.command) && !printedError(ctx.lines) && written(ctx) && finished(ctx.state, ctx.env),
        warn: (ctx) => {
          if (!kept(config(ctx))) return REPLACED;
          return written(ctx) ? undefined : NOT_WRITTEN_YET;
        },
      },
    ],
    successMessage: 'Ce terminal vous ressemble, et vous savez exactement comment il est fait. Sur votre propre ordinateur, ce sont les mêmes lignes, dans le même fichier.',
  },
};
