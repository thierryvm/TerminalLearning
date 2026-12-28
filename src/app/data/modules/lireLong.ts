/**
 * Lesson less: a long file, one screen at a time (module « Lecture de
 * fichiers »). `more` on Windows. English in i18n/lessons/lecture-less.ts (same
 * blocks, same order). The keys were tried in less 590 on 28 December 2026.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import type { FSNode, TerminalState } from '../commands/types';
import { nodeAt } from '../commands/gitTree';
import { homeFileContent } from '../exerciseSteps';
import { BREAKDOWN, DIARY, DIARY_LINES, longTexts, OTHER_STOPS } from '../longTexts';

const lost = ({ state }: ExerciseCheckContext): string | undefined =>
  homeFileContent(state, 'Documents', DIARY)?.trimEnd() === DIARY_LINES.join('\n') ? undefined
    : 'Le carnet `Documents/carnet-velo.txt` n\'est plus celui du départ. Cliquez sur « Réinitialiser » pour le retrouver.';

/** The whole diary, whatever comes before each line (`less -N` numbers them). */
const wholeDiary = (lines: ExerciseCheckContext['lines']): boolean =>
  lines.length === DIARY_LINES.length && lines.every((l, i) => l.text.trimEnd().endsWith(DIARY_LINES[i]));
const readByPage = (ctx: ExerciseCheckContext): boolean => wholeDiary(ctx.lines.filter((l) => l.paged));

function notByPage(ctx: ExerciseCheckContext): string | undefined {
  if (lost(ctx)) return lost(ctx);
  if (wholeDiary(ctx.lines)) return 'Tout le carnet est passé d\'un coup, et le début est déjà loin. Ouvrez-le avec la commande qui s\'arrête à chaque écran.';
  return ctx.lines.some((l) => l.paged) ? 'Vous savez ouvrir un texte page par page. Il reste à le faire avec le bon fichier : le carnet, `Documents/carnet-velo.txt`.' : undefined;
}

/** Every folder under the personal folder, in lower case: the learner may be in any folder. */
function namesAtHome(state: TerminalState, kind: FSNode['type'] = 'directory'): Set<string> {
  const names = new Set<string>();
  const walk = (node: FSNode | null | undefined): void => {
    if (node?.type !== 'directory') return;
    for (const [name, child] of Object.entries(node.children)) {
      if (child.type === kind) names.add(name.toLowerCase());
      walk(child);
    }
  };
  walk(nodeAt(state.root, ['home', 'user']));
  return names;
}

export const lireLong: Lesson = {
  id: 'less',
  addedLater: true,
  title: 'less — Lire un long fichier',
  description: 'Avancez page par page, cherchez un mot, puis quittez',
  blocks: [
    {
      type: 'text',
      content:
        '`cat` affiche tout d\'un coup. Avec un fichier de cent lignes, le début est déjà parti quand le texte s\'arrête. `less` ouvre le fichier et s\'arrête à chaque écran : vous avancez à votre rythme. Il ne fait que lire, votre fichier ne peut pas changer.',
      contentByEnv: {
        windows: '`Get-Content` affiche tout d\'un coup. Avec un fichier de cent lignes, le début est déjà parti quand le texte s\'arrête. `more` montre un écran, puis attend : vous avancez à votre rythme. Il ne fait que lire, votre fichier ne peut pas changer.',
      },
    },
    {
      type: 'code',
      content: '$ less Documents/guide-gite.txt\n# Le guide remplit le terminal\n# Pour en sortir : la touche q',
      contentByEnv: { windows: 'PS> more Documents\\guide-gite.txt\n# Le guide remplit le terminal\n# Pour en sortir : la touche q' },
      label: 'Ouvrir un long fichier',
    },
    {
      type: 'info',
      content:
        'Une fois le fichier ouvert, une touche suffit, sans valider avec Entrée :\n• **Espace** : l\'écran suivant.\n• `b` : l\'écran d\'avant (back, en arrière).\n• `G` : la fin du fichier. `g` : le début.\n• `q` : quitter (quit).\nLes flèches marchent aussi. Ici, des boutons sous le texte remplacent les touches les plus utiles.',
      contentByEnv: {
        windows: 'Une fois le fichier ouvert, une touche suffit :\n• **Espace** : l\'écran suivant.\n• **Entrée** : une ligne de plus.\n• `q` : quitter (quit).\n`more` ne sait que descendre : pour relire le début, quittez et rouvrez le fichier. Après le dernier écran, il se ferme tout seul. Ici, des boutons sous le texte remplacent les touches les plus utiles.',
      },
    },
    {
      type: 'info',
      content:
        'Pour chercher un mot sans tout lire :\n• `/piscine` puis Entrée : aller au premier endroit où le mot est écrit.\n• `n` : l\'endroit suivant (next).\n• `N` : l\'endroit d\'avant.\nLes majuscules comptent : `/piscine` ne trouve pas `PISCINE`.',
      contentByEnv: {
        windows: '`more` ne sait pas chercher un mot. Pour un texte de quelques écrans, l\'œil suffit. Pour un fichier énorme, une commande trouve la ligne à votre place : vous la verrez deux leçons plus loin.',
      },
    },
    {
      type: 'tip',
      content:
        'Vous retrouverez ces touches ailleurs : `man` ouvre ses pages dans `less`, et d\'autres commandes aussi. Un écran qui semble bloqué, avec `:` ou `(END)` en bas ? Vous êtes sans doute dans `less`. Tapez `q` et vous retrouvez votre terminal.',
      contentByEnv: {
        windows: 'Vous retrouverez ces touches ailleurs : `help Get-ChildItem` s\'arrête de la même façon à chaque écran. Un terminal qui semble bloqué avec `-- More --` en bas ? Tapez `q`. Sur certains PC, `more` affiche mal les lettres accentuées : le fichier, lui, n\'est pas abîmé.',
      },
    },
  ],
  exercise: {
    instruction: 'Un carnet de voyage de presque cent lignes, et une seule information à y trouver.',
    hint: 'La théorie ouvre un autre long fichier : faites pareil avec le carnet, puis servez-vous des touches.',
    setup: longTexts,
    steps: [
      {
        instruction: 'Lisez le carnet `Documents/carnet-velo.txt` page par page. Parcourez quelques écrans, puis quittez-le.',
        hint: 'La commande de la leçon, une espace, puis le chemin du carnet. Une seule touche suffit pour en sortir.',
        check: (ctx) => !lost(ctx) && readByPage(ctx),
        warn: notByPage,
      },
      {
        instruction: 'Un seul jour, le carnet parle d\'une `panne` du vélo. Dans quelle ville ? Créez un dossier qui porte le nom de cette ville.',
        hint: 'Rouvrez le carnet et cherchez le mot `panne` avec la touche qui sert à ça : la ligne trouvée dit la ville. Créer un dossier, vous l\'avez appris dans le module précédent.',
        hintByEnv: { windows: 'Rouvrez le carnet et avancez écran par écran jusqu\'au mot `panne` : la ligne dit la ville. Créer un dossier, vous l\'avez appris dans le module précédent.' },
        check: ({ state }) => namesAtHome(state).has(BREAKDOWN.toLowerCase()),
        warn: (ctx) => {
          const [now, before] = [namesAtHome(ctx.state), namesAtHome(ctx.prevState)];
          if (namesAtHome(ctx.state, 'file').has(BREAKDOWN.toLowerCase())) return 'La ville est la bonne, mais vous avez créé un fichier. Supprimez-le, puis créez un dossier du même nom.';
          const other = OTHER_STOPS.find((town) => now.has(town.toLowerCase()) && !before.has(town.toLowerCase()));
          return other ? `À ${other}, le vélo roulait encore. Rouvrez le carnet et cherchez la ligne qui parle de la panne.` : lost(ctx);
        },
      },
    ],
    successMessage: 'C\'était à Spa, le jour 14. Une ligne trouvée parmi presque cent, sans tout relire : voilà à quoi sert `less`.',
    successMessageByEnv: { windows: 'C\'était à Spa, le jour 14. Vous savez lire un texte trop long pour l\'écran, sans en perdre le début.' },
  },
};
