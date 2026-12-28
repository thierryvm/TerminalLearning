/** « Administrer un système », lessons 4 and 5: changing a file in a full-screen editor, nano (or Edit) then vim. */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { homeFileContent } from '../exerciseSteps';
import { KIOSK, KIOSK_FILE, kioskFile, NOTICE, NOTICE_FILE, noticeFile } from '../systemeSetup';
import { doubledKey, inEditor, lostSetting, settingsAre } from './systemeChecks';

const WITH_EDITOR = 'Le fichier est juste, mais cette leçon est celle de l\'éditeur. Ouvrez-le avec, regardez le résultat, puis quittez.';
const UNSAVED = 'Le fichier n\'a pas changé. Avez-vous enregistré avant de quitter ?';
const FULL_STOP = 'Il y a un point en trop au bout de votre ligne : celui de la consigne termine la phrase, il ne fait pas partie du texte. Effacez-le.';

const EARLY = { ouverture: '08:30' };
const REAL = { ...EARLY, mode: undefined };
const DONE = { ...REAL, affichage: 'grand' };
const STATES = [EARLY, { ...EARLY, affichage: 'grand' }, REAL, DONE];
const now = (ctx: ExerciseCheckContext, changes: Record<string, string | undefined>): boolean => settingsAre(ctx.state, KIOSK_FILE, KIOSK, changes);
/** The file as `changes` asks, or further on: someone who makes the three changes in one go is not sent back. */
const kiosk = (ctx: ExerciseCheckContext, changes: Record<string, string | undefined>): boolean =>
  STATES.some((s) => (changes !== REAL || s === REAL || s === DONE) && (changes !== DONE || s === DONE) && now(ctx, s));
const kioskAdvice = (ctx: ExerciseCheckContext, wanted: Record<string, string | undefined>, before: Record<string, string | undefined>): string | undefined => {
  if (homeFileContent(ctx.state, KIOSK_FILE) === undefined) return `Le fichier \`${KIOSK_FILE}\` a disparu. Cliquez sur « Réinitialiser » pour le retrouver.`;
  if (kiosk(ctx, wanted)) return WITH_EDITOR;
  const twice = doubledKey(ctx.state, KIOSK_FILE);
  if (twice) return `Le réglage \`${twice}\` est écrit deux fois dans \`${KIOSK_FILE}\` : l'ancienne ligne est toujours là. N'en gardez qu'une.`;
  if (!inEditor(ctx)) return undefined;
  if (/^affichage\s*=\s*grand\.\s*$/m.test(homeFileContent(ctx.state, KIOSK_FILE) ?? '')) return FULL_STOP;
  const lost = lostSetting(ctx.state, KIOSK_FILE, KIOSK, ['ouverture', 'mode']);
  if (lost) return `Une autre ligne a changé en route : \`${lost}\` doit être là, telle quelle.`;
  return now(ctx, before) ? UNSAVED : 'Presque : comparez ce que vous avez écrit avec la consigne, à la lettre près.';
};

export const editeurNano: Lesson = {
  id: 'editeur-nano',
  title: 'nano — Modifier un fichier sans quitter le terminal',
  description: 'Ouvrir un réglage, changer une ligne, enregistrer, sortir : l\'éditeur que tout le monde comprend du premier coup',
  blocks: [
    {
      type: 'text',
      content:
        'Un serveur n\'a ni souris ni fenêtres. Pour changer un réglage, on ouvre un **éditeur** dans le terminal lui-même. Le plus simple s\'appelle `nano` : on écrit, on enregistre, on sort. Il est fourni avec Ubuntu.',
      contentByEnv: {
        macos:
          'Un serveur n\'a ni souris ni fenêtres. Pour changer un réglage, on ouvre un **éditeur** dans le terminal lui-même. Le plus simple s\'appelle `nano` : on écrit, on enregistre, on sort. Sur un Mac récent, ce nom ouvre en fait `pico`, son grand frère : mêmes gestes, mêmes touches, à un détail près. `brew install nano` donne le vrai.',
        windows:
          'Un serveur n\'a pas toujours de fenêtres, et une connexion SSH n\'en a jamais. Pour changer un réglage, on ouvre un **éditeur** dans le terminal lui-même. Sous Windows 11, il s\'appelle `edit` : on écrit, on enregistre, on sort. Sous Linux, l\'éditeur le plus simple s\'appelle `nano` : même idée, mais d\'autres touches.',
      },
    },
    {
      type: 'text',
      content:
        '**Ouvrir.** `nano notes.txt` ouvre le fichier, ou le crée s\'il n\'existe pas.\n\n**Se déplacer.** Avec les flèches. La souris ne sert à rien ici.\n\n**Écrire.** Tapez : le texte arrive à l\'endroit du curseur, et la touche retour arrière efface le caractère d\'avant. `Ctrl+K` coupe la ligne entière, `Ctrl+U` la recolle.\n\n**Enregistrer.** `Ctrl+O`, puis `Entrée` pour garder le même nom. En bas, nano répond `Wrote 5 lines`.\n\n**Quitter.** `Ctrl+X`. S\'il reste des changements, nano demande `Save modified buffer?` : `Y` pour les garder, `N` pour les jeter.',
      contentByEnv: {
        windows:
          '**Ouvrir.** `edit notes.txt` ouvre le fichier, ou le crée s\'il n\'existe pas.\n\n**Se déplacer.** Avec les flèches.\n\n**Écrire.** Tapez : le texte arrive à l\'endroit du curseur. `Ctrl+X` coupe la ligne entière, `Ctrl+V` la recolle, `Ctrl+Z` annule.\n\n**Enregistrer.** `Ctrl+S`. L\'étoile à côté du nom disparaît : tout est écrit.\n\n**Quitter.** `Ctrl+Q`. S\'il reste des changements, `edit` demande quoi en faire : `Save` pour les garder, `Don\'t Save` pour les jeter.',
      },
    },
    {
      type: 'code',
      content: '^G Help      ^O Write Out   ^W Where Is    ^K Cut\n^X Exit      ^R Read File   ^\\ Replace     ^U Paste',
      contentByEnv: {
        macos: '^G Get Help  ^O WriteOut    ^R Read File   ^K Cut Text\n^X Exit      ^J Justify     ^W Where is    ^U UnCut Text',
        windows: 'Ctrl+S   enregistrer        Ctrl+Z   annuler\nCtrl+Q   quitter            Ctrl+F   chercher un mot\nCtrl+X   couper la ligne    Ctrl+V   coller',
      },
      label: 'La barre du bas : ^X se lit « Ctrl et X »',
      labelByEnv: { windows: 'Les touches à connaître, les mêmes que partout sous Windows' },
    },
    {
      type: 'info',
      content:
        '**Au clavier, sur ce site.** Un clic dans le terminal, et l\'éditeur reçoit vos touches. Votre navigateur garde certaines combinaisons pour lui, comme `Ctrl+W` : cliquez alors sur le nom de la touche dans la barre du bas. Sur un téléphone, ces boutons remplacent le clavier.',
    },
    {
      type: 'warning',
      content:
        'Un fichier du système s\'ouvre avec `sudo` : `sudo nano /etc/hosts`. Sans lui, nano l\'affiche quand même, vous laisse tout modifier, puis refuse d\'enregistrer. Et avant de toucher à un réglage important, faites une copie : `cp notes.txt notes.txt.bak`.',
      contentByEnv: {
        windows: 'Un fichier du système demande un PowerShell ouvert **en administrateur**. Sinon, `edit` l\'affiche, vous laisse tout modifier, puis refuse d\'enregistrer. Et avant de toucher à un réglage important, faites une copie : `Copy-Item notes.txt notes.txt.bak`.',
      },
    },
    {
      type: 'text',
      content:
        '**Tester avant de redémarrer.** Une faute dans un réglage, et le service refuse de repartir. Beaucoup de programmes savent donc relire leurs réglages sans rien toucher. Le serveur web `nginx`, par exemple : `sudo nginx -t`. Il répond `test is successful`, ou bien il donne la faute, le fichier et, après les deux-points, le numéro de la ligne : `nginx.conf:12`. Regardez aussi la ligne d\'au-dessus : dans ces fichiers, un réglage finit par un point-virgule, et un oubli ne se voit qu\'à la ligne suivante. Une fois le test bon, et seulement là : `sudo systemctl restart nginx`.',
      contentByEnv: {
        macos:
          '**Tester avant de redémarrer.** Une faute dans un réglage, et le service refuse de repartir. Beaucoup de programmes savent donc relire leurs réglages sans rien toucher. Le serveur web `nginx`, par exemple : `nginx -t`. Il répond `test is successful`, ou bien il donne la faute, le fichier et, après les deux-points, le numéro de la ligne : `nginx.conf:12`. Regardez aussi la ligne d\'au-dessus : dans ces fichiers, un réglage finit par un point-virgule, et un oubli ne se voit qu\'à la ligne suivante. Une fois le test bon, et seulement là : `brew services restart nginx`.',
        windows:
          '**Tester avant de redémarrer.** Une faute dans un réglage, et le service refuse de repartir. Beaucoup de programmes savent donc relire leurs réglages sans rien toucher, et donnent le fichier et la ligne de la faute. Cherchez cette option dans leur aide avant de redémarrer un service : c\'est l\'habitude qui évite le plus de pannes.',
      },
    },
    {
      type: 'tip',
      content:
        'Un message d\'erreur parle de la ligne 47 ? `nano +47 fichier` ouvre directement à la bonne ligne. Et `Ctrl+W` cherche un mot : plus rapide que quarante-sept coups de flèche.',
      contentByEnv: {
        macos: 'Un long fichier ? `Ctrl+W` cherche un mot, et vous y emmène : plus rapide que quarante-sept coups de flèche.',
        windows: 'Un message d\'erreur parle de la ligne 47 ? `Ctrl+G` vous y emmène. Et `Ctrl+F` cherche un mot : plus rapide que quarante-sept coups de flèche.',
      },
    },
  ],
  exercise: {
    instruction: `La borne d'accueil de la mairie lit ses réglages dans \`${KIOSK_FILE}\`. Trois choses à y changer, dans l'éditeur.`,
    hint: 'Ouvrez, déplacez-vous avec les flèches, modifiez, enregistrez, quittez. L\'exercice se corrige quand vous sortez de l\'éditeur.',
    steps: [
      {
        instruction: 'La mairie ouvre plus tôt : mettez `ouverture` à `08:30`. Enregistrez, puis quittez.',
        hint: 'Descendez jusqu\'à la ligne, allez à son bout, effacez l\'ancienne heure, tapez la nouvelle.',
        check: (ctx) => kiosk(ctx, EARLY) && inEditor(ctx),
        warn: (ctx) => kioskAdvice(ctx, EARLY, {}),
      },
      {
        instruction: 'La borne n\'est plus à l\'essai : retirez toute la ligne `mode = essai`.',
        hint: 'Une touche coupe la ligne entière, où que soit le curseur.',
        check: (ctx) => kiosk(ctx, REAL) && inEditor(ctx),
        warn: (ctx) => kioskAdvice(ctx, REAL, EARLY),
      },
      {
        instruction: 'Ajoutez une ligne à la fin : `affichage = grand`.',
        hint: 'Allez tout en bas. Si la dernière ligne n\'est pas vide, `Entrée` à son bout en ouvre une nouvelle.',
        check: (ctx) => kiosk(ctx, DONE) && inEditor(ctx),
        warn: (ctx) => kioskAdvice(ctx, DONE, REAL),
      },
    ],
    setup: kioskFile,
    successMessage: 'La borne ouvre à 08:30, en grand, et pour de vrai. Vous savez modifier un fichier sur n\'importe quel serveur : le reste n\'est qu\'une question de quel fichier.',
  },
};

const lines = (ctx: ExerciseCheckContext): string[] => (homeFileContent(ctx.state, NOTICE_FILE) ?? '').split('\n').map((l) => l.trimEnd()).filter(Boolean);
const START = NOTICE.split('\n');
const CLEAN = START.slice(1);
const RIGHT_YEAR = CLEAN.map((l) => l.replace('2025', '2026'));
const COFFEE = [...RIGHT_YEAR, 'Café offert'];
const same = (ctx: ExerciseCheckContext, wanted: string[]): boolean => lines(ctx).join('\n') === wanted.join('\n');
/** As asked, or further on. */
const is = (ctx: ExerciseCheckContext, wanted: string[]): boolean =>
  same(ctx, wanted) || same(ctx, COFFEE) || (wanted === CLEAN && (same(ctx, RIGHT_YEAR) || same(ctx, [...CLEAN, 'Café offert'])));
const noticeAdvice = (ctx: ExerciseCheckContext, wanted: string[], before: string[]): string | undefined => {
  if (homeFileContent(ctx.state, NOTICE_FILE) === undefined) return `Le fichier \`${NOTICE_FILE}\` a disparu. Cliquez sur « Réinitialiser » pour le retrouver.`;
  if (is(ctx, wanted)) return WITH_EDITOR;
  if (!inEditor(ctx)) return undefined;
  if (lines(ctx).includes('Café offert.')) return FULL_STOP;
  return same(ctx, before) ? UNSAVED : 'Le fichier a changé, mais pas comme demandé. Rouvrez-le : `u` annule dans la même séance ; sinon, corrigez la ligne à la main.';
};

export const editeurVim: Lesson = {
  id: 'editeur-vim',
  title: 'vim — L\'éditeur qu\'on trouve partout',
  description: 'Comprendre ses modes, modifier un fichier, et surtout savoir en sortir : la question la plus posée du métier',
  blocks: [
    {
      type: 'text',
      content:
        '« Comment quitter vim ? » : des millions de personnes ont posé la question. `vim` est installé sur presque tous les serveurs, et `git` l\'ouvre parfois sans prévenir. Vous n\'avez pas à l\'aimer. Vous devez savoir y changer une ligne, et en sortir.',
      contentByEnv: {
        windows:
          '« Comment quitter vim ? » : des millions de personnes ont posé la question. `vim` est installé sur presque tous les serveurs Linux. Et sur un poste Windows, `git` en apporte un avec lui et l\'ouvre parfois sans prévenir. Pour l\'avoir dans PowerShell : `winget install vim.vim`. Vous n\'avez pas à l\'aimer. Vous devez savoir y changer une ligne, et en sortir.',
      },
    },
    {
      type: 'text',
      content:
        '**Tout tient en une idée : vim a deux modes.**\n• Le mode **normal**, à l\'ouverture. Les lettres sont des **commandes** : elles n\'écrivent rien.\n• Le mode **insertion**, où l\'on écrit. En bas s\'affiche `-- INSERT --`.\n\n`i` passe en insertion à l\'endroit du curseur, `o` ouvre une ligne vide en dessous. **`Échap`** revient toujours au mode normal. Perdu ? Appuyez sur `Échap` : vous savez de nouveau où vous êtes. Dans les deux modes, les flèches déplacent le curseur.',
    },
    {
      type: 'text',
      content:
        '**Les commandes utiles, en mode normal.**\n• `dd` supprime la ligne, `x` un caractère.\n• `u` annule. Autant de fois qu\'il le faut.\n• `gg` va à la première ligne, `G` à la dernière.\n\n**Les commandes qui commencent par `:`** s\'écrivent en bas, puis `Entrée`.\n• `:w` enregistre, `:q` quitte, `:wq` fait les deux.\n• `:q!` quitte en **jetant** tous les changements. C\'est l\'issue de secours.\n• `:%s/chat/chien/g` remplace chaque `chat` par `chien`, dans tout le fichier.',
    },
    {
      type: 'code',
      content: 'vim notes.txt     ouvrir\n  i               écrire\n  Échap           arrêter d\'écrire\n  :wq  Entrée     enregistrer et sortir\n  :q!  Entrée     sortir sans rien garder',
      label: 'À recopier sur un papier, à côté de l\'écran',
    },
    {
      type: 'warning',
      content:
        '`E37: No write since last change` : vim refuse de sortir, parce que vos changements seraient perdus. Il attend un choix. `:wq` pour les garder, `:q!` pour les jeter. Et si vos lettres font des choses étranges, c\'est que vous êtes en mode normal : `Échap`, puis `u` jusqu\'à retrouver votre texte.',
    },
    {
      type: 'tip',
      content:
        'Vous préférez nano ? Dites-le à git, une fois pour toutes : `git config --global core.editor nano`. Mais gardez vim en tête : le jour où un serveur n\'aura que lui, vous serez la seule personne calme de la pièce.',
      contentByEnv: {
        windows: 'Vous préférez un autre éditeur ? Dites-le à git, une fois pour toutes : `git config --global core.editor notepad`. Mais gardez vim en tête : le jour où un serveur n\'aura que lui, vous serez la seule personne calme de la pièce.',
      },
    },
  ],
  exercise: {
    instruction: `L'annonce \`${NOTICE_FILE}\` part à l'impression dans dix minutes. Trois corrections, dans vim.`,
    hint: '`Échap` d\'abord, toujours. L\'exercice se corrige quand vous sortez de vim.',
    steps: [
      {
        instruction: 'Supprimez la première ligne, `BROUILLON`. Enregistrez, puis quittez.',
        hint: 'À l\'ouverture, le curseur est déjà sur la bonne ligne. Une commande de deux lettres suffit, puis il reste à quitter.',
        check: (ctx) => is(ctx, CLEAN) && inEditor(ctx),
        warn: (ctx) => noticeAdvice(ctx, CLEAN, START),
      },
      {
        instruction: 'L\'année est fausse, à deux endroits. Remplacez chaque `2025` par `2026`.',
        hint: 'Une seule commande, qui commence par `:%s`, remplace un mot dans tout le fichier.',
        check: (ctx) => is(ctx, RIGHT_YEAR) && inEditor(ctx),
        warn: (ctx) => noticeAdvice(ctx, RIGHT_YEAR, CLEAN),
      },
      {
        instruction: 'Ajoutez une dernière ligne : `Café offert`.',
        hint: 'Allez à la dernière ligne, puis ouvrez-en une vide en dessous. `Échap` avant de sortir.',
        check: (ctx) => is(ctx, COFFEE) && inEditor(ctx),
        warn: (ctx) => noticeAdvice(ctx, COFFEE, RIGHT_YEAR),
      },
    ],
    setup: noticeFile,
    successMessage: 'Trois corrections, et trois sorties de vim. Vous faites désormais partie des gens qui savent en sortir.',
  },
};
