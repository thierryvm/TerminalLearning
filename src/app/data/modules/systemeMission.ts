/**
 * Last lesson of « Administrer un système »: one morning at the town hall, no
 * command given. English in i18n/lessons/systeme-2.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { homeFileContent } from '../exerciseSteps';
import { GROUP, LEFT, NEW, newcomer, SHARE, SHARE_FILE, STAYS, TOOL } from '../systemeSetup';
import { doubledKey, hasAccount, hasSoftware, isAdmin, isMember, lostSetting, settingsAre } from './systemeChecks';

const tool = (ctx: ExerciseCheckContext): boolean => hasSoftware(ctx, TOOL[ctx.env]);
const team = (ctx: ExerciseCheckContext): boolean => isMember(ctx, GROUP, NEW) && isMember(ctx, GROUP, STAYS) && !isAdmin(ctx, NEW);
const moved = (ctx: ExerciseCheckContext): boolean => hasAccount(ctx, LEFT) && !isMember(ctx, GROUP, LEFT);
const share = (ctx: ExerciseCheckContext): boolean => settingsAre(ctx.state, SHARE_FILE, SHARE, { responsable: NEW });

/** The learner went too far: say so at every step. */
const damage = (ctx: ExerciseCheckContext): string | undefined => {
  if (!hasAccount(ctx, LEFT)) return 'Marc n\'est pas parti, il change de service : son compte doit rester. Cliquez sur « Réinitialiser » pour le retrouver.';
  if (!isMember(ctx, GROUP, STAYS)) return `Claire (\`${STAYS}\`) n'est plus dans le groupe \`${GROUP}\`, et elle y travaille toujours. Remettez-la dedans.`;
  if (hasAccount(ctx, NEW) && isAdmin(ctx, NEW)) return 'Inès est administratrice du poste : ce n\'est pas demandé, et c\'est un risque. Retirez-lui ce groupe.';
  if (homeFileContent(ctx.state, SHARE_FILE) === undefined) return `Le fichier \`${SHARE_FILE}\` a disparu. Cliquez sur « Réinitialiser » pour le retrouver.`;
  const twice = doubledKey(ctx.state, SHARE_FILE);
  if (twice) return `Le réglage \`${twice}\` est écrit deux fois dans \`${SHARE_FILE}\` : l'ancienne ligne est toujours là. N'en gardez qu'une.`;
  const lost = lostSetting(ctx.state, SHARE_FILE, SHARE, ['responsable']);
  return lost ? `Il manque quelque chose dans \`${SHARE_FILE}\` : ${lost}. Remettez-le, ou cliquez sur « Réinitialiser ».` : undefined;
};

export const missionSysteme: Lesson = {
  id: 'mission-systeme',
  title: 'Mission — Une matinée à la comptabilité',
  description: 'Sans commande donnée : une arrivée, un changement de service, un outil à installer et un réglage à corriger',
  blocks: [
    {
      type: 'text',
      content:
        'Neuf heures. Un message du chef de la comptabilité : « Inès Bernard commence aujourd\'hui, elle remplace Marc Dupont, qui passe à l\'urbanisme. Il lui faut l\'accès au dossier de l\'équipe, et l\'outil habituel. Merci ! » Quatre lignes, cinq choses à faire. Cette fois, personne ne vous dit quoi taper : tout est dans les leçons de ce module.',
    },
    {
      type: 'text',
      content:
        '**La méthode, dans l\'ordre.**\n• **Le logiciel** : la liste d\'abord, l\'installation ensuite.\n• **La personne qui arrive** : un compte à son nom, dans le bon groupe, et rien de plus.\n• **La personne qui part** : que doit-elle perdre, et que doit-elle garder ?\n• **Les réglages** : son nom traîne-t-il encore quelque part ?',
    },
    {
      type: 'warning',
      content:
        '**Changer de service n\'est pas partir.** Marc travaille toujours à la mairie : il garde son compte, son dossier et ses fichiers. Il perd seulement l\'accès à la comptabilité. Un compte supprimé trop vite, c\'est une matinée de travail pour le récupérer.',
    },
    {
      type: 'info',
      content:
        '**Le moindre privilège.** Chacun reçoit ce qu\'il lui faut pour travailler, et rien d\'autre. Ce n\'est pas de la méfiance : le jour où quelqu\'un clique sur un mauvais lien, l\'attaquant n\'aura que ces droits-là.',
    },
    {
      type: 'tip',
      content:
        'Après chaque geste, une commande qui **lit** : le compte, le groupe, le fichier. Dix secondes de vérification valent mieux qu\'un appel à midi.',
    },
  ],
  exercise: {
    mission: true,
    instruction: 'Préparez le poste pour l\'arrivée d\'Inès, sans rien casser pour Marc ni pour Claire.',
    hint: 'Une chose à la fois : lisez, agissez, vérifiez.',
    steps: [
      {
        instruction: 'L\'outil habituel s\'appelle `tree`. Installez-le.',
        instructionByEnv: { windows: 'L\'outil habituel s\'appelle 7-Zip. Installez-le.' },
        hint: 'Le gestionnaire de paquets de votre système s\'en charge.',
        check: tool,
        warn: damage,
      },
      {
        instruction: 'Inès Bernard arrive : créez son compte, avec un nom bâti comme ceux de ses collègues.',
        hint: `Marc Dupont s'appelle \`${LEFT}\`, Claire Lefebvre \`${STAYS}\`. À vous de deviner la suite.`,
        check: (ctx) => hasAccount(ctx, NEW) && !isAdmin(ctx, NEW),
        warn: damage,
      },
      {
        instruction: `Donnez-lui accès au dossier de l'équipe : tout le groupe \`${GROUP}\` y a droit.`,
        hint: 'Le dossier est déjà réglé. Il ne manque qu\'une personne dans le groupe.',
        check: team,
        warn: damage,
      },
      {
        instruction: 'Marc passe à l\'urbanisme. Retirez-lui l\'accès à la comptabilité, mais gardez son compte.',
        hint: 'L\'inverse de l\'étape précédente, pour une autre personne.',
        check: (ctx) => team(ctx) && moved(ctx),
        warn: damage,
      },
      {
        instruction: `Le fichier \`${SHARE_FILE}\` nomme encore Marc comme responsable. Mettez-y le nom du compte d'Inès, sans toucher au reste.`,
        hint: 'Un éditeur, une ligne à changer, et on n\'oublie pas d\'enregistrer.',
        check: (ctx) => share(ctx) && team(ctx) && moved(ctx) && tool(ctx),
        warn: (ctx) => damage(ctx) ?? (team(ctx) ? undefined : `Inès n'est plus dans le groupe \`${GROUP}\` : remettez-la dedans avant de finir.`),
      },
    ],
    setup: newcomer,
    successMessage: 'Dix heures moins le quart. Inès travaille, Marc a gardé ses fichiers, Claire n\'a rien remarqué. C\'est le plus beau compliment qu\'on puisse faire à un administrateur : personne ne remarque rien.',
  },
};
