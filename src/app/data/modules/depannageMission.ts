/**
 * Last lesson of « Dépanner un poste »: a slow computer, no command given.
 * Three causes to repair, then a note the user can read.
 * English in i18n/lessons/depannage-2.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { treeBytes } from '../commands/diskUsage';
import type { TerminalState } from '../commands/types';
import { CASE, slowAccounts, TO_KEEP } from '../depannageSetup';
import { homeFileContent } from '../exerciseSteps';
import { printsAgain, printService, startTrouble, stateShown } from './depannageChecks';
import { misplaced, noteOf } from './reseauChecks';

const FILE = 'compte-rendu.txt';
const running = (state: TerminalState, name: string): boolean => Boolean(state.processes?.some((p) => p.name === name));
const othersRun = (state: TerminalState): boolean => running(state, 'tableur') && running(state, 'navigateur');
const calm = (state: TerminalState): boolean => !running(state, CASE.program) && othersRun(state);
const safe = (state: TerminalState): boolean => TO_KEEP.every(({ path, content }) => (homeFileContent(state, ...path) ?? '').startsWith(content));
/** The big file is gone for good, not moved or packed elsewhere on the same disk. */
const room = ({ state, env }: ExerciseCheckContext): boolean => treeBytes(state.root, env) < 1024 ** 3 && safe(state);
const STILL_FULL = 'Le fichier a changé de place, mais il pèse toujours autant : le disque est encore plein.';
const lasting = ({ state, env }: ExerciseCheckContext): boolean => printsAgain(state, env) && printService(state, env)?.startType === 'Automatic';

const DUMP = /load average|^USER +PID|^Filesystem|NPM\(K\) +PM\(M\)|^PID\tStatus|^ +(?:Loaded|Active):|^\S+ +\d+ +\d+\.\d +\d+\.\d |^Name +Used/m;
const note = (ctx: ExerciseCheckContext): string => noteOf(ctx.state, FILE);
const FACTS: Array<[RegExp, string]> = [
  [/\bsynchro/i, 'Il manque le programme qui occupait le processeur : donnez son nom.'],
  [/sauvegarde|archive|dis[qk]|\bbackup|stockage|storage|espace|\bspace|\bdrive/i, 'Il manque ce qui remplissait le disque.'],
  [/imprim|impression|print|spooler|\bcups/i, 'Il manque ce que vous avez fait pour l\'impression.'],
];

/** The learner went too far: say so at every step. */
const damage = ({ state }: ExerciseCheckContext): string | undefined => {
  if (!safe(state)) return 'Un fichier à garder a disparu : le travail de la comptabilité est dans `budget`, et `archives` contient un mot d\'explication. Cliquez sur « Réinitialiser » pour retrouver le poste.';
  return othersRun(state) ? undefined : 'Vous avez aussi arrêté le tableur ou le navigateur : la personne y travaillait. Cliquez sur « Réinitialiser » pour retrouver le poste.';
};

export const missionPoste: Lesson = {
  id: 'mission-poste',
  title: 'Mission — Le PC de la compta rame',
  description: 'Sans commande donnée : trois causes à trouver et à réparer, puis un compte rendu que l\'utilisatrice comprend',
  blocks: [
    {
      type: 'text',
      content:
        'Nadia, à la comptabilité, vous appelle : « Tout est lent, je ne peux plus enregistrer mon budget, et l\'imprimante ne fait rien. » Trois plaintes, peut-être trois causes. Le poste est à vous. Cette fois, personne ne vous dit quoi taper : tout est dans les leçons de ce module et dans celles sur les processus et le disque.',
    },
    {
      type: 'text',
      content:
        '**La méthode, dans l\'ordre.**\n• **Le processeur** : un programme prend-il presque tout ? On arrête celui-là, et pas les autres.\n• **Le disque** : est-il plein ? Quel fichier pèse le plus ? Peut-on s\'en passer ?\n• **Le service** : tourne-t-il, et reviendra-t-il au prochain démarrage ?\n• **Le compte rendu** : ce que vous avez trouvé, ce que vous avez fait.',
      contentByEnv: {
        macos:
          '**La méthode, dans l\'ordre.**\n• **Le processeur** : un programme prend-il presque tout ? On arrête celui-là, et pas les autres.\n• **Le disque** : est-il plein ? Quel fichier pèse le plus ? Peut-on s\'en passer ?\n• **Le service** : tourne-t-il ? Sinon, relancez-le.\n• **Le compte rendu** : ce que vous avez trouvé, ce que vous avez fait.',
      },
    },
    {
      type: 'warning',
      content:
        '**Avant de supprimer, on lit.** Un gros fichier n\'est pas un fichier inutile. Cherchez à côté un mot d\'explication, demandez à la personne, et vérifiez qu\'une copie existe ailleurs. Supprimer le seul exemplaire d\'une sauvegarde est la faute dont on ne se remet pas.',
    },
    {
      type: 'info',
      content:
        '**Un bon compte rendu se lit sans vous.** Une ligne par problème : la cause, puis ce que vous avez fait. « Les photos remplissaient le disque. Déplacées sur le serveur. » Pas de reproche, pas de jargon : la personne doit pouvoir le raconter à son chef.',
    },
    {
      type: 'tip',
      content:
        'Avant de raccrocher, demandez à la personne d\'essayer devant vous : enregistrer, imprimer. Un dépannage est fini quand elle le dit, pas quand vous le pensez.',
    },
  ],
  exercise: {
    mission: true,
    instruction: 'Rendez à Nadia un poste qui marche, sans toucher à son travail, puis écrivez-lui ce qui s\'est passé.',
    hint: 'Une plainte à la fois : regardez, réparez, vérifiez.',
    steps: [
      {
        instruction: 'Tout est lent : un programme occupe presque tout le processeur. Trouvez-le et arrêtez-le, lui seul.',
        hint: 'Listez les programmes, du plus gourmand au plus léger. Notez son nom ou son numéro, puis arrêtez-le.',
        check: ({ state }) => calm(state) && safe(state),
        warn: damage,
      },
      {
        instruction: 'Impossible d\'enregistrer : le disque est plein. Trouvez le fichier qui le remplit, vérifiez qu\'on peut s\'en passer, puis supprimez-le, lui seul.',
        hint: 'Mesurez les dossiers, puis regardez dans le plus lourd. Un petit fichier texte y explique tout.',
        check: (ctx) => room(ctx) && othersRun(ctx.state),
        warn: (ctx) => damage(ctx) ?? (homeFileContent(ctx.state, CASE.folder, CASE.file) === undefined ? STILL_FULL : undefined),
      },
      {
        instruction: 'L\'imprimante ne fait rien. Remettez son service en marche, et faites en sorte qu\'il démarre tout seul demain matin.',
        instructionByEnv: { macos: 'L\'imprimante ne fait rien. Remettez son service en marche.' },
        hint: 'Deux questions : tourne-t-il ? Est-il activé au démarrage ? Une option règle les deux d\'un coup.',
        hintByEnv: { macos: 'Le nom complet du service est dans la liste, avec son état.', windows: 'Regardez son type de démarrage. Un service désactivé refuse de démarrer : dans quel ordre agir ?' },
        check: lasting,
        warn: (ctx) => {
          if (damage(ctx)) return damage(ctx);
          if (printsAgain(ctx.state, ctx.env)) return 'Il tourne, mais il ne reviendra pas au prochain démarrage : Nadia vous rappellera demain matin.';
          if (printService(ctx.state, ctx.env)?.startType === 'Automatic' && ctx.env !== 'macos' && stateShown(ctx) !== 'off') return 'Il démarrera tout seul demain, mais il est encore arrêté maintenant.';
          return startTrouble(ctx);
        },
      },
      {
        instruction: 'Écrivez à Nadia, dans `compte-rendu.txt`, dans votre dossier personnel : les trois causes, et ce que vous avez fait. Nommez le programme arrêté.',
        hint: 'Le programme, le disque, l\'imprimante : une phrase courte pour chacun. `>` crée le fichier, `>>` ajoute une ligne.',
        check: (ctx) => calm(ctx.state) && room(ctx) && lasting(ctx) && FACTS.every(([fact]) => fact.test(note(ctx))) && !DUMP.test(note(ctx)),
        warn: (ctx) => {
          if (damage(ctx)) return damage(ctx);
          if (!lasting(ctx)) return 'L\'imprimante s\'est de nouveau arrêtée : relancez son service avant d\'écrire que tout marche.';
          if (!room(ctx)) return STILL_FULL;
          if (!note(ctx)) return misplaced(ctx, FILE);
          if (DUMP.test(note(ctx))) return 'Nadia ne lira pas le résultat d\'une commande. Recommencez le fichier avec vos propres phrases.';
          return FACTS.find(([fact]) => !fact.test(note(ctx)))?.[1];
        },
      },
    ],
    setup: slowAccounts,
    successMessage: 'Dépannage terminé ! Le programme emballé est arrêté, le disque respire, l\'imprimante repart, et Nadia sait pourquoi. Un poste, trois causes, aucune donnée perdue : c\'est exactement ce qu\'on attend d\'un technicien de support.',
  },
};
