/**
 * Lesson « theme-perso » (module « Personnaliser son terminal »): a theme of
 * one's own, its colours, its segments, on the three systems. English in
 * i18n/lessons/personnaliser-theme-perso.ts (same blocks, same order).
 * Checked against Starship 1.28.1, Oh My Zsh and Oh My Posh 33.4.4 on
 * 22 December 2026 (src/test/fixtures/ownThemes.json).
 */
import type { EnvId, ExerciseCheckContext, Lesson } from '../curriculum';
import { poshColors, poshTheme, starshipRuns, startStarship } from '../commands/promptTools';
import { readPoshFile } from '../commands/poshConfig';
import type { PromptPiece } from '../commands/promptStyle';
import { homeFileContent, inHomeDir } from '../exerciseSteps';
import type { LessonSetup } from '../lessonSetup';
import { after, promptIn } from '../shellProbe';
import { config, kept, RELOAD, without } from './personnaliser';
import { readyForThemes } from './themes';

type Ctx = ExerciseCheckContext;
type State = Ctx['state'];

const STARSHIP_ON = `echo 'eval "$(starship init bash)"' >> ~/.bashrc`;
const POSH_ON = `Add-Content $PROFILE "oh-my-posh init pwsh --config 'jandedobbeleer' | Invoke-Expression"; . $PROFILE`;

/** The end of « themes »: the tool of the system is on, with a ready-made theme. */
const themeOn: LessonSetup = {
  ...readyForThemes,
  apply: (s, env = 'linux'): State => {
    const ready = readyForThemes.apply(s, env);
    if (env === 'macos') return ready;
    const on = after(ready, env === 'linux' ? STARSHIP_ON : POSH_ON, env);
    return { ...(env === 'linux' ? startStarship(on) : on), commandHistory: ready.commandHistory };
  },
  note: 'Starship est déjà allumé, avec ses couleurs d\'origine.',
  noteByEnv: {
    macos: 'Oh My Zsh est déjà installé, avec le thème robbyrussell.',
    windows: 'Oh My Posh est déjà allumé, avec le thème jandedobbeleer.',
  },
};

// ── What the learner sees in ~/projets ──────────────────────────────────────

const PROJECT = ['home', 'user', 'projets'];
const pieces = (state: State, env: EnvId): PromptPiece[] => promptIn({ ...state, lastStatus: 0 }, PROJECT, env) ?? [];
/** Told apart from the folder `projets` by its own piece: the branch is drawn after it. */
const folderPiece = (state: State, env: EnvId): PromptPiece | undefined => pieces(state, env).find((p) => p.text.includes('projets'));
const branchPiece = (state: State, env: EnvId): PromptPiece | undefined => {
  const all = pieces(state, env);
  return all.slice(all.findIndex((p) => p.text.includes('projets')) + 1).find((p) => p.text.includes(state.git?.branch ?? 'main'));
};
/** The last thing drawn, behind the branch. */
const signPiece = (state: State, env: EnvId): PromptPiece | undefined => {
  const all = pieces(state, env);
  const branch = branchPiece(state, env);
  return all.slice(branch ? all.findIndex((p) => sameLook(p, branch)) + 1 : 0).filter((p) => p.text.trim()).pop();
};
/** A branch shown outside a repository is a word, not the branch. */
const frozen = (state: State, env: EnvId): boolean =>
  (promptIn({ ...state, lastStatus: 0 }, ['home', 'user'], env) ?? []).some((p) => p.text.includes(state.git?.branch ?? 'main'));

/** The background of this terminal, behind a text that has none of its own. */
const SCREEN = [13, 17, 23];
const rgb = (color: string | undefined): number[] | undefined => {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color ?? '');
  if (hex) return hex.slice(1).map((h) => parseInt(h, 16));
  return /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color ?? '')?.slice(1).map(Number);
};
const luminance = (color: number[]): number => {
  const [r, g, b] = color.map((c) => (c / 255 <= 0.03928 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG 2.1: 3 is the least for a text one glances at. */
const readable = (piece: PromptPiece): boolean => {
  const [light, dark] = [rgb(piece.color) ?? [201, 209, 217], rgb(piece.bg) ?? SCREEN].map(luminance).sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05) >= 3;
};
const boxed = (piece: PromptPiece | undefined): boolean => piece?.bg !== undefined && readable(piece);
const coloured = (piece: PromptPiece | undefined, not?: string): boolean => piece?.color !== undefined && piece.color !== not && readable(piece);
const sameLook = (a: PromptPiece | undefined, b: PromptPiece | undefined): boolean => a?.color === b?.color && a?.bg === b?.bg && a?.text === b?.text;

/** The session a new window would open: only what the configuration file says. */
const reopened = ({ env, state }: Ctx): State => after({
  ...state,
  aliases: env === 'macos' ? {} : state.aliases,
  psFunctions: without(state.psFunctions, 'prompt'),
  shellVars: without(state.shellVars, 'PS1', 'PROMPT', 'PROMPT_COMMAND', 'ZSH_THEME', 'plugins',
    ...Object.keys(state.shellVars ?? {}).filter((name) => name.startsWith('ZSH_THEME_GIT'))),
  envVars: without(state.envVars, 'PS1', 'PROMPT'),
}, RELOAD[env], env);

const LOST = 'Vos anciennes lignes ont disparu : le fichier a été remplacé au lieu d\'être complété. Cliquez sur « Réinitialiser » pour les retrouver.';
const UNREADABLE = 'La couleur est là, mais le texte se lit mal dessus. Éloignez les deux : un fond foncé avec un texte clair, ou l\'inverse.';
const TOO_DARK = 'Le texte se lit mal sur le fond du terminal. Prenez une couleur plus claire.';
const NO_THEME = 'L\'invite n\'a plus de thème. Faites relire votre fichier de configuration.';

// ── Linux: Starship ─────────────────────────────────────────────────────────

/** The colours Starship gives by itself (magenta for the branch, green for the sign). */
const STARSHIP_BRANCH = '#bc8cff';
const STARSHIP_SIGN = '#3fb950';
const NO_BOX = 'Le dossier n\'a pas encore de fond. Un fond s\'écrit `bg:`, puis `#` et six signes ; le texte, `fg:` de la même façon.';
const NOT_A_COLOR = 'Cette couleur n\'existe pas pour Starship : il l\'a ignorée sans rien dire. Un code s\'écrit `#`, puis six signes de 0 à 9 ou de a à f.';
const PART_MISSING = 'Il manque un morceau : il faut le dossier, la branche Git et le signe, dans cet ordre.';
const TWO_LINES = 'Il reste deux lignes. Écrivez le format vous-même, avec seulement les trois morceaux.';
const SIGN_FORMAT = 'Le signe a disparu, ou n\'a pas de couleur. Il s\'écrit entre crochets, et sa couleur juste après, entre parenthèses.';

const SIGN_BY_HAND = 'Votre format écrit le signe à la main. Pour lui donner une couleur ici, remplacez-le par le module `$character`.';

const oneLine = (state: State): boolean => {
  const text = pieces(state, 'linux').map((p) => p.text).join('');
  return folderPiece(state, 'linux') !== undefined && branchPiece(state, 'linux') !== undefined && !frozen(state, 'linux') && !text.trim().includes('\n') && signPiece(state, 'linux') !== undefined;
};
const linuxOn = (ctx: Ctx): string | undefined => (!kept(config(ctx)) ? LOST : starshipRuns(ctx.state) ? undefined : NO_THEME);
const linuxChanged = (ctx: Ctx, look: (state: State, env: EnvId) => PromptPiece | undefined): boolean => !sameLook(look(ctx.state, 'linux'), look(ctx.prevState, 'linux'));

// ── macOS: a theme file for Oh My Zsh ───────────────────────────────────────

const MINE = 'moi';
const themeFile = (state: State): string | undefined =>
  homeFileContent(state, '.oh-my-zsh', 'custom', 'themes', `${MINE}.zsh-theme`) ?? homeFileContent(state, '.oh-my-zsh', 'custom', `${MINE}.zsh-theme`);
/** The session with the theme on, whatever the learner has chosen so far. */
const wearing = (state: State): State => after(state, `omz theme use ${MINE}`, 'macos');
const keptMine = (ctx: Ctx): boolean => kept(config(ctx)) && themeFile(ctx.state) !== undefined && reopened(ctx).shellVars?.ZSH_THEME === MINE;
const wornMine = (ctx: Ctx): boolean => ctx.state.shellVars?.ZSH_THEME === MINE;
/** The branch is there now, and in the next window too. */
const macShows = (ctx: Ctx, good: (piece: PromptPiece | undefined) => boolean): boolean =>
  keptMine(ctx) && boxed(folderPiece(ctx.state, 'macos')) && [ctx.state, reopened(ctx)].every((s) => good(branchPiece(s, 'macos')) && !frozen(s, 'macos'));

const WRONG_FILE = 'Le thème doit s\'appeler `moi` : un fichier `moi.zsh-theme`, dans `~/.oh-my-zsh/custom/themes`.';
const NO_FOLDER = 'Le fichier est là, mais l\'invite qu\'il dessine ne montre pas le dossier. Son code est `%1~`, et tout s\'écrit dans `PROMPT=`.';
const QUOTES_LOST = 'Les guillemets simples autour de l\'invite se sont perdus en route. Entourez toute la ligne de guillemets doubles, et le contenu de `PROMPT=` de guillemets simples, sans espace autour du `=`.';
const NO_BOX_MAC = 'L\'invite montre le dossier, mais sans fond. Le fond s\'écrit `%K{…}` et le texte `%F{…}`, avec `#` et six signes entre les accolades.';
const ONLY_TRIED = 'Votre thème est là, mais seulement pour cette session. Oh My Zsh a une autre commande, qui l\'écrit dans votre `~/.zshrc`.';
const NOT_RELOADED = 'Le fichier est juste. Il reste à le faire relire par Oh My Zsh.';
const FROZEN = 'La branche a été calculée trop tôt : le fichier ne contient plus `$(git_prompt_info)`, ou ne l\'a pas entre guillemets simples. Dans la commande, écrivez `\\$` devant la parenthèse.';
const FOLDER_GONE = 'Votre thème a perdu son dossier en couleur : le fichier a été remplacé au lieu d\'être complété. Écrivez-le de nouveau, puis ajoutez la suite.';
const NO_COLOR_MAC = 'La branche n\'a pas encore de couleur. `%F{…}` l\'ouvre dans le texte d\'avant, `%f` la ferme dans celui d\'après.';

function macAdvice(ctx: Ctx, good: (piece: PromptPiece | undefined) => boolean): string | undefined {
  if (!kept(config(ctx))) return LOST;
  if (themeFile(ctx.state) === undefined) return WRONG_FILE;
  if (!boxed(folderPiece(wearing(ctx.state), 'macos'))) return FOLDER_GONE;
  if (frozen(wearing(ctx.state), 'macos')) return FROZEN;
  if (keptMine(ctx) && good(branchPiece(reopened(ctx), 'macos'))) return NOT_RELOADED;
  return keptMine(ctx) ? undefined : ONLY_TRIED;
}

// ── Windows: a theme file for Oh My Posh ────────────────────────────────────

const MY_FILE = 'moi.omp.json';
const poshFileOf = (state: State): string[] | undefined => {
  const read = readPoshFile(homeFileContent(state, MY_FILE) ?? '');
  return read.kind === 'theme' && read.name === 'jandedobbeleer' ? read.colors : undefined;
};
/** Oh My Posh draws from a file of the learner's, not from a theme by its name. */
const wearsFile = (state: State): boolean => poshTheme(state.psFunctions?.prompt) === 'jandedobbeleer' && poshColors(state.psFunctions?.prompt) !== undefined;
const PINK = 'rgb(255, 71, 156)';
const PURPLE = 'rgb(195, 134, 241)';
const YELLOW = 'rgb(255, 251, 56)';
const namePiece = (state: State): PromptPiece | undefined => pieces(state, 'windows').find((p) => p.bg !== undefined && p.text.trim());
const repainted = (piece: PromptPiece | undefined, from: string): boolean => boxed(piece) && piece?.bg !== from;
/** Not only the colour of the moment: the branch turns orange as soon as a file changes. */
const noYellow = (state: State): boolean => poshColors(state.psFunctions?.prompt)?.[5]?.toLowerCase() !== '#fffb38';
const inBoth = (ctx: Ctx, good: (state: State) => boolean): boolean => kept(config(ctx)) && [ctx.state, reopened(ctx)].every((s) => wearsFile(s) && good(s));

const NO_FILE_NAME = 'Le thème s\'est affiché à l\'écran. Donnez-lui un fichier où s\'écrire : `~/moi.omp.json`.';
const OTHER_THEME = 'C\'est bien un thème, mais partez de `jandedobbeleer` : c\'est lui que les étapes suivantes recolorent.';
const BROKEN = 'Le fichier de votre thème est vide ou abîmé. Exportez-le de nouveau, puis reprenez vos couleurs.';
const EXPANDED_WINDOWS = 'La ligne n\'est pas arrivée entière dans le profil. Entourez-la de guillemets doubles, puis ajoutez-la de nouveau.';
const NOT_READ = 'La ligne est bien dans le profil. Il reste à le faire relire par le terminal.';
const SESSION_ONLY = 'Votre fichier est lu, mais seulement jusqu\'à la fermeture du terminal. Écrivez la ligne dans votre profil.';
const IN_MEMORY = 'Le fichier a changé, mais Oh My Posh garde l\'ancien en mémoire. Faites relire votre profil.';
const NO_SUCH_COLOR = 'Ce code n\'est pas une couleur : `#`, puis six signes de 0 à 9 ou de a à f. Exportez le thème de nouveau, puis recommencez.';
const STILL_PURPLE = 'La branche a changé. Il reste le violet de votre nom.';
const STILL_YELLOW = 'Votre nom a changé. Il reste le jaune de la branche.';

function windowsAdvice(ctx: Ctx, good: (state: State) => boolean): string | undefined {
  if (!kept(config(ctx))) return LOST;
  const colors = poshFileOf(ctx.state);
  if (!colors) return BROKEN;
  if (colors.slice(0, 10).some((c) => !/^#[0-9a-f]{6}$/i.test(c)) && ctx.state.root !== ctx.prevState.root) return NO_SUCH_COLOR;
  const later = reopened(ctx);
  if (!wearsFile(later)) return SESSION_ONLY;
  return good(later) ? IN_MEMORY : undefined;
}

export const themePerso: Lesson = {
  id: 'theme-perso',
  title: 'Votre propre thème — Vos couleurs, vos segments',
  description: 'Modifiez un thème, choisissez vos couleurs et fabriquez une invite qui n\'existe nulle part ailleurs',
  blocks: [
    {
      type: 'text',
      content:
        'Un thème tout fait plaît rarement à cent pour cent : trop voyant, trop long, trop rose. Bonne nouvelle : ce n\'est qu\'un fichier de réglages. Chez Starship, chaque morceau de l\'invite est un « module » : `directory` pour le dossier, `git_branch` pour la branche, `character` pour le signe de la fin. Vous choisissez lesquels garder, et leurs couleurs.',
      contentByEnv: {
        macos:
          'Un thème tout fait plaît rarement à cent pour cent : trop voyant, trop long, trop rose. Bonne nouvelle : ce n\'est qu\'un petit fichier de zsh. Chez Oh My Zsh, il se termine par `.zsh-theme`, et il remplit surtout une variable que vous connaissez : `PROMPT`. Vos thèmes à vous se rangent dans `~/.oh-my-zsh/custom/themes`, un dossier que les mises à jour ne touchent jamais.',
        windows:
          'Un thème tout fait plaît rarement à cent pour cent : trop voyant, trop long, trop rose. Bonne nouvelle : ce n\'est qu\'un fichier de réglages. Chez Oh My Posh, il se termine par `.omp.json`. Chaque morceau de l\'invite y est un « segment », avec son fond, sa couleur de texte et son contenu. La bonne méthode : partir d\'un thème qui existe, en faire une copie, et changer ce qui dérange.',
      },
    },
    {
      type: 'info',
      content:
        'Une couleur précise s\'écrit avec un code : `#`, puis six signes. Les deux premiers dosent le rouge, les deux suivants le vert, les deux derniers le bleu, de `00` (éteint) à `ff` (à fond). Trois doses proches donnent un gris ; un peu plus de bleu, un gris bleuté.\nQuelques duos sobres, fond puis texte :\n• ardoise : `#334155` et `#e2e8f0`\n• bleu nuit : `#1e3a5f` et `#dbeafe`\n• gris : `#3f3f46` et `#e4e4e7`\nEt pour un texte sans fond : `#7dd3fc`, bleu clair, ou `#94a3b8`, gris bleuté.',
    },
    {
      type: 'code',
      content: '# Le nom, le dossier et le signe : rien d\'autre\n$ starship config format \'$username$directory$character\'',
      contentByEnv: {
        macos:
          '# Un thème vert, nommé « foret » : votre nom sur un fond, puis >\n$ echo "PROMPT=\'%K{#14532d}%F{#dcfce7} %n %f%k > \'" > ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n$ omz theme set foret',
        windows:
          '# Copier un thème dans un fichier à soi, puis l\'essayer\nPS> oh-my-posh config export --config pure --output ~/foret.omp.json\nPS> oh-my-posh init pwsh --config ~/foret.omp.json | Invoke-Expression',
      },
      label: 'Partir de zéro',
      labelByEnv: { windows: 'Partir d\'un thème qui existe' },
    },
    {
      type: 'info',
      content:
        '`starship config` écrit un réglage dans `~/.config/starship.toml`, et l\'invite change aussitôt. Le réglage `format` dit quels modules afficher, et dans quel ordre : chacun commence par `$`. Gardez les guillemets simples : sans eux, bash remplacerait `$directory` par du vide.',
      contentByEnv: {
        macos:
          'Dans `PROMPT`, `%K{…}` ouvre un fond et `%k` le ferme ; `%F{…}` ouvre une couleur de texte et `%f` la ferme. `%n` est votre nom, `%1~` le dossier où vous êtes. Les espaces autour, à l\'intérieur du fond, donnent de l\'air. `omz theme set foret` écrit le choix dans `~/.zshrc`, comme pour un thème connu.',
        windows:
          '`--config` accepte un nom de thème ou le chemin d\'un fichier. Pour garder le vôtre, sa ligne va à la fin du profil, entourée de guillemets doubles :\n`Add-Content $PROFILE "oh-my-posh init pwsh --config ~/foret.omp.json | Invoke-Expression"`\nS\'il y a déjà une ligne de thème, la dernière gagne. Oh My Posh lit votre fichier une fois, à l\'ouverture : après une retouche, `. $PROFILE` le lui fait relire.',
      },
    },
    {
      type: 'code',
      content:
        '# Le nom : un fond vert foncé, un texte vert pâle\n$ starship config username.show_always true\n$ starship config username.style_user \'bg:#14532d fg:#dcfce7\'\n\n# Le signe après une erreur : le texte entre crochets, la couleur entre parenthèses\n$ starship config character.error_symbol \'[✗](#fca5a5)\'',
      contentByEnv: {
        macos:
          '# Ajouter la branche Git à la suite du thème\n$ echo "PROMPT+=\'\\$(git_prompt_info)> \'" >> ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n\n# Le texte avant et après la branche : des parenthèses vertes\n$ echo "ZSH_THEME_GIT_PROMPT_PREFIX=\'%F{#86efac}(\'" >> ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n$ echo "ZSH_THEME_GIT_PROMPT_SUFFIX=\')%f \'" >> ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n$ omz reload',
        windows:
          '# Dans tout le fichier, remplacer un bleu par un vert\nPS> oh-my-posh config export --config pure --output ~/foret.omp.json\nPS> (Get-Content ~/foret.omp.json) -replace \'#81A1C1\', \'#86efac\' | Set-Content ~/foret.omp.json\n\n# Deux remplacements à la suite\nPS> (Get-Content ~/foret.omp.json) -replace \'#BF616A\', \'#dcfce7\' -replace \'#6C6C6C\', \'#94a3b8\' | Set-Content ~/foret.omp.json',
      },
      label: 'Changer les couleurs',
      labelByEnv: { macos: 'Ajouter la branche Git' },
    },
    {
      type: 'info',
      content:
        'Presque tous les modules ont un réglage `style` : `git_branch.style`, `directory.style`. Dedans, `bg:` donne le fond, `fg:` le texte, et `bold` met en gras ; une couleur seule vaut pour le texte. Le signe, lui, a deux réglages : `success_symbol` quand la commande a réussi, `error_symbol` quand elle a échoué. Attention : une couleur mal écrite est ignorée sans un mot.',
      contentByEnv: {
        macos:
          '`PROMPT+=` ajoute à la suite, au lieu de remplacer. `git_prompt_info` est une fonction d\'Oh My Zsh : elle donne la branche, ou rien hors d\'un dépôt. Le `\\$` est important : sans lui, zsh calcule la branche tout de suite, et votre fichier garde le résultat au lieu de la question. `omz reload` relance zsh : à taper après chaque retouche.',
        windows:
          'Les parenthèses autour de `Get-Content` sont obligatoires : PowerShell lit d\'abord tout le fichier, puis le réécrit.\nLes codes de `jandedobbeleer` :\n• votre nom : `#c386f1`, violet\n• le dossier : `#ff479c`, rose\n• la branche : `#fffb38`, jaune, et `#FF9248`, orange, dès qu\'un fichier a changé\nDans ce thème, le nom et le dossier s\'écrivent en blanc : il leur faut un fond foncé. La branche s\'écrit en bleu nuit : il lui faut un fond clair.',
      },
    },
    {
      type: 'code',
      content:
        '# Nommer ses couleurs une fois, les réutiliser partout\n$ starship config palettes.foret.fond \'#14532d\'\n$ starship config palettes.foret.texte \'#dcfce7\'\n$ starship config palette foret\n$ starship config username.style_user \'bg:fond fg:texte\'',
      contentByEnv: {
        macos:
          '# Le signe ajouté quand un fichier a changé, puis quand tout est propre\n$ echo "ZSH_THEME_GIT_PROMPT_DIRTY=\' ✗\'" >> ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n$ echo "ZSH_THEME_GIT_PROMPT_CLEAN=\' ✓\'" >> ~/.oh-my-zsh/custom/themes/foret.zsh-theme\n\n# Relire son thème\n$ cat ~/.oh-my-zsh/custom/themes/foret.zsh-theme',
        windows:
          '# Où se cache une couleur dans le fichier ?\nPS> oh-my-posh config export --config robbyrussell --output ~/essai.omp.json\nPS> Select-String \'#56B6C2\' ~/essai.omp.json\n\n# Garder une copie avant une grosse retouche\nPS> Copy-Item ~/essai.omp.json ~/essai-copie.omp.json',
      },
      label: 'Aller plus loin',
    },
    {
      type: 'info',
      content:
        'C\'est une palette : le jour où vous changez d\'avis, vous changez deux lignes, pas vingt. Le fichier se lit aussi à l\'œil : `cat ~/.config/starship.toml`. Un nom entre crochets, `[directory]`, ouvre un module ; les lignes dessous sont ses réglages. Pour tout reprendre à zéro, effacez ce fichier : les couleurs d\'origine reviennent.',
      contentByEnv: {
        macos:
          'Sur votre Mac, vous pouvez aussi partir d\'un thème connu : ils sont tous dans `~/.oh-my-zsh/themes`. Copiez-en un dans `custom/themes` sous un autre nom, puis retouchez la copie : l\'original reste intact. Et pour revenir en arrière, choisissez simplement un autre thème.',
        windows:
          'Sur votre ordinateur, vous pouvez aussi ouvrir le fichier dans un éditeur : `code ~/moi.omp.json` avec VS Code. Pour chaque segment, `background` est le fond, `foreground` le texte, `template` le contenu. Pour retirer un segment, effacez tout son bloc, de `{` à `}`, et surveillez les virgules : une de trop, et Oh My Posh affiche « CONFIG PARSE ERROR ».',
      },
    },
    {
      type: 'warning',
      content:
        'Regardez votre invite en vrai avant de l\'adopter : un gris sur un gris est élégant et illisible. Il faut un vrai écart entre le fond et le texte. Et ne comptez pas sur la couleur seule pour prévenir d\'une erreur : tout le monde ne distingue pas le rouge du vert, un signe différent aide.',
    },
    {
      type: 'tip',
      content:
        'Votre thème est un simple fichier : copiez-le sur une autre machine, et votre terminal vous suit. Beaucoup rangent les leurs dans un dépôt Git nommé « dotfiles ». Avant de le rendre public, vérifiez qu\'il ne contient ni mot de passe ni clé.',
      contentByEnv: {
        macos:
          'Des couleurs bizarres sur votre Mac ? Le Terminal d\'Apple ne connaît les codes à six signes que depuis macOS 26. Avant, utilisez un numéro de 0 à 255, comme `%F{110}`, ou un autre terminal, comme iTerm2. Et votre thème étant un simple fichier, copiez-le sur une autre machine : il vous suit.',
      },
    },
  ],
  exercise: {
    instruction: 'Fabriquez un thème sobre, à votre goût : vos couleurs, votre branche Git, et rien de trop. Toutes les couleurs sont permises, tant que le texte se lit.',
    hint: 'La théorie fait chaque geste avec un thème vert. Reprenez-le avec vos couleurs, sur le bon morceau de l\'invite.',
    setup: themeOn,
    steps: [
      {
        instruction: 'Votre invite prend deux lignes. Ramenez-la à une seule, avec trois morceaux : le dossier, la branche Git, puis le signe de la fin.',
        instructionByEnv: {
          macos: 'Créez votre thème, nommé `moi` : le dossier où vous êtes, sur un fond de couleur, avec un texte qui se lit bien.',
          windows: 'Faites votre copie du thème `jandedobbeleer`, dans `~/moi.omp.json`.',
        },
        hint: 'Un réglage dit quels modules afficher, et dans quel ordre. Le nom de chaque module est au début de la leçon.',
        hintByEnv: {
          macos: 'Le même geste que pour `foret`, dans un fichier `moi.zsh-theme`. Remplacez le nom par le dossier, et le vert par votre duo de couleurs.',
          windows: 'La théorie le fait avec le thème `pure`. Changez le nom du thème et celui du fichier.',
        },
        check: (ctx) => {
          if (ctx.env === 'linux') return starshipRuns(ctx.state) && oneLine(ctx.state);
          if (ctx.env === 'macos') return themeFile(ctx.state) !== undefined && boxed(folderPiece(wearing(ctx.state), 'macos'));
          return poshFileOf(ctx.state) !== undefined;
        },
        warn: (ctx) => {
          if (ctx.env === 'linux') {
            const off = linuxOn(ctx);
            if (off || ctx.state.root === ctx.prevState.root) return off;
            return folderPiece(ctx.state, 'linux') && branchPiece(ctx.state, 'linux') && !frozen(ctx.state, 'linux') && signPiece(ctx.state, 'linux') ? TWO_LINES : PART_MISSING;
          }
          if (ctx.env === 'macos') {
            if (themeFile(ctx.state) === undefined) return /zsh-theme/.test(ctx.command) && ctx.state.root !== ctx.prevState.root ? WRONG_FILE : undefined;
            if (/^\s*PROMPT(?:\s+\+?=|\+?=\s*(?!['"]))/m.test(themeFile(ctx.state) ?? '')) return QUOTES_LOST;
            const piece = folderPiece(wearing(ctx.state), 'macos');
            return !piece ? NO_FOLDER : piece.bg === undefined ? NO_BOX_MAC : UNREADABLE;
          }
          if (homeFileContent(ctx.state, MY_FILE) !== undefined) return readPoshFile(homeFileContent(ctx.state, MY_FILE) ?? '').kind === 'theme' ? OTHER_THEME : BROKEN;
          return /config\s+export\b/.test(ctx.command) && !/(?:-o|--output|>)/.test(ctx.command) ? NO_FILE_NAME : undefined;
        },
      },
      {
        instruction: 'Donnez au dossier un fond sobre, gris ou bleu par exemple, et un texte qui se lit bien dessus.',
        instructionByEnv: {
          macos: 'Activez votre thème, et gardez-le pour la prochaine ouverture du terminal.',
          windows: 'Faites utiliser ce thème par votre terminal, aujourd\'hui et à la prochaine ouverture.',
        },
        hint: 'La théorie le fait avec le nom. Le dossier est un autre module, et son réglage s\'appelle simplement `style`.',
        hintByEnv: {
          macos: 'Comme pour tout autre thème : un mot essaie, l\'autre garde.',
          windows: 'La ligne qui allume `foret`, avec votre fichier : à la fin du profil, sans perdre les autres. Puis faites relire le profil.',
        },
        check: (ctx) => {
          if (ctx.env === 'linux') return starshipRuns(ctx.state) && boxed(folderPiece(ctx.state, 'linux'));
          if (ctx.env === 'macos') return keptMine(ctx) && wornMine(ctx);
          return poshFileOf(ctx.state) !== undefined && inBoth(ctx, () => true);
        },
        warn: (ctx) => {
          if (ctx.env === 'linux') {
            const off = linuxOn(ctx);
            const piece = folderPiece(ctx.state, 'linux');
            if (off || !linuxChanged(ctx, folderPiece)) return off;
            return !piece ? PART_MISSING : piece.bg ? UNREADABLE : NO_BOX;
          }
          if (ctx.env === 'macos') {
            if (!kept(config(ctx))) return LOST;
            if (themeFile(ctx.state) === undefined) return WRONG_FILE;
            return keptMine(ctx) ? NOT_RELOADED : wornMine(ctx) ? ONLY_TRIED : undefined;
          }
          if (!kept(config(ctx))) return LOST;
          if (!poshFileOf(ctx.state)) return BROKEN;
          if (wearsFile(reopened(ctx))) return NOT_READ;
          if (wearsFile(ctx.state)) return SESSION_ONLY;
          return config(ctx) !== config(ctx, ctx.prevState) ? EXPANDED_WINDOWS : undefined;
        },
      },
      {
        instruction: 'La branche est restée violette. Donnez-lui une couleur à vous, assez claire pour le fond noir.',
        instructionByEnv: {
          macos: 'Ajoutez la branche Git à la suite de votre thème. Ce qui vient après elle, un signe ou rien, est à votre goût.',
          windows: 'Remplacez le rose du dossier par un fond sobre et foncé, et regardez l\'invite changer.',
        },
        hint: 'Le même réglage que pour le dossier, sur le module de la branche. Une couleur seule suffit.',
        hintByEnv: {
          macos: 'Le même geste que pour `foret` : ajouter à la suite, avec `\\$` devant la parenthèse, puis relancer Oh My Zsh.',
          windows: 'La théorie remplace un bleu par un vert. Le code du rose y est aussi. Ensuite, faites relire votre profil.',
        },
        check: (ctx) => {
          if (ctx.env === 'linux') return starshipRuns(ctx.state) && coloured(branchPiece(ctx.state, 'linux'), STARSHIP_BRANCH);
          if (ctx.env === 'macos') return wornMine(ctx) && macShows(ctx, (p) => p !== undefined);
          return inBoth(ctx, (s) => repainted(folderPiece(s, 'windows'), PINK));
        },
        warn: (ctx) => {
          if (ctx.env === 'linux') {
            const off = linuxOn(ctx);
            const piece = branchPiece(ctx.state, 'linux');
            if (off || !linuxChanged(ctx, branchPiece)) return off;
            return !piece ? PART_MISSING : piece.color === undefined ? NOT_A_COLOR : piece.color === STARSHIP_BRANCH ? undefined : piece.bg ? UNREADABLE : TOO_DARK;
          }
          if (ctx.env === 'macos') {
            const advice = macAdvice(ctx, (p) => p !== undefined);
            if (advice) return advice;
            return themeFile(ctx.state) !== themeFile(ctx.prevState) ? FROZEN : undefined;
          }
          const advice = windowsAdvice(ctx, (s) => repainted(folderPiece(s, 'windows'), PINK));
          if (advice) return advice;
          const piece = folderPiece(reopened(ctx), 'windows');
          return piece?.bg !== undefined && piece.bg !== PINK ? UNREADABLE : undefined;
        },
      },
      {
        instruction: 'Dernière touche : quand tout va bien, le signe de la fin est vert. Choisissez votre signe et sa couleur.',
        instructionByEnv: {
          macos: 'Donnez une couleur à la branche.',
          windows: 'Restent deux couleurs vives : le violet de votre nom et le jaune de la branche. Remplacez les deux.',
        },
        hint: 'La théorie le fait pour le signe après une erreur. Il en existe un autre, pour la réussite.',
        hintByEnv: {
          macos: 'Deux textes entourent la branche, un avant, un après. La couleur s\'ouvre dans le premier et se ferme dans le second.',
          windows: 'Deux remplacements à la suite, comme dans la théorie. Un fond foncé pour le nom, un fond clair pour la branche.',
        },
        check: (ctx) => {
          if (ctx.env === 'linux') return starshipRuns(ctx.state) && coloured(signPiece(ctx.state, 'linux'), STARSHIP_SIGN);
          if (ctx.env === 'macos') return wornMine(ctx) && macShows(ctx, (p) => coloured(p));
          return inBoth(ctx, (s) => noYellow(s) && repainted(namePiece(s), PURPLE) && repainted(branchPiece(s, 'windows'), YELLOW));
        },
        warn: (ctx) => {
          if (ctx.env === 'linux') {
            const off = linuxOn(ctx);
            const piece = signPiece(ctx.state, 'linux');
            if (!off && /^\s*format\s*=(?!.*\$(?:character|all)\b)/m.test((homeFileContent(ctx.state, '.config', 'starship.toml') ?? '').split(/^\s*\[/m)[0])) return SIGN_BY_HAND;
            if (off || !linuxChanged(ctx, signPiece)) return off;
            return piece?.color === undefined ? SIGN_FORMAT : piece.color === STARSHIP_SIGN ? undefined : TOO_DARK;
          }
          if (ctx.env === 'macos') {
            const advice = macAdvice(ctx, (p) => coloured(p));
            if (advice) return advice;
            const piece = branchPiece(wearing(ctx.state), 'macos');
            return !piece ? FROZEN : themeFile(ctx.state) === themeFile(ctx.prevState) && !/\bomz\s+(?:reload|theme)\b|\bsource\b/.test(ctx.command) ? undefined : piece.color === undefined ? NO_COLOR_MAC : TOO_DARK;
          }
          const name = (s: State) => namePiece(s)?.bg !== PURPLE;
          const branch = (s: State) => noYellow(s) && branchPiece(s, 'windows')?.bg !== YELLOW;
          const advice = windowsAdvice(ctx, (s) => noYellow(s) && repainted(namePiece(s), PURPLE) && repainted(branchPiece(s, 'windows'), YELLOW));
          if (advice) return advice;
          const later = reopened(ctx);
          if (name(later) && branch(later)) return UNREADABLE;
          return name(later) ? STILL_YELLOW : branch(later) ? STILL_PURPLE : undefined;
        },
      },
      {
        instruction: 'Allez admirer le résultat dans votre dossier `projets`, qui est un dépôt Git.',
        hint: 'Un simple changement de dossier suffit. L\'invite fait le reste.',
        check: (ctx) => inHomeDir(ctx.state, 'projets') && branchPiece(ctx.state, ctx.env) !== undefined
          && (ctx.env === 'linux' ? starshipRuns(ctx.state) && boxed(folderPiece(ctx.state, 'linux')) : ctx.env === 'macos' ? wornMine(ctx) : wearsFile(ctx.state)),
        warn: (ctx) => (inHomeDir(ctx.state, 'projets') ? NO_THEME : undefined),
      },
    ],
    successMessage: 'Ce thème n\'existe nulle part ailleurs : c\'est vous qui l\'avez dessiné. Gardez une copie de son fichier, et changez une couleur le jour où elle vous lasse.',
  },
};
