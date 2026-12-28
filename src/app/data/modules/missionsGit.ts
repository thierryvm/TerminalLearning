/**
 * Final missions of Git and Git avancé: the result is asked, never the command.
 * English in i18n/lessons/missions-3.ts, places in missionsSetup.ts.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { ignoredBy, nodeAt, parseIgnore } from '../commands/gitTree';
import { branchContains, hasConflictMarkers, onServer, printed, pushed, repoFile } from '../exerciseSteps';
import { bothChanged, messyRepo, THEIR_TITLE, THEIRS, YOURS } from '../missionsSetup';
import { output, typedByHand } from './offensiveChecks';

const TEAM = 'feature/equipe';
/** The files recorded by the last commit of a branch. */
const recorded = (state: TerminalState, branch: string): Record<string, string> => {
  const git = state.git;
  return git?.objects?.[git.refs?.[branch] ?? '']?.tree ?? {};
};
/** The README.md of the very first commit: a later one may have recorded the typing mistake. */
const original = (state: TerminalState): string | undefined => Object.values(state.git?.objects ?? {}).find((c) => !c.parents?.length)?.tree?.['README.md'];
const repaired = (state: TerminalState): boolean => repoFile(state, 'README.md') === original(state);
const mistakeRecorded = (state: TerminalState): string | undefined => (recorded(state, 'main')['README.md'] !== original(state)
  ? 'La faute de frappe est maintenant dans un commit : revenir au dernier commit ne la retire plus. Cliquez sur « Réinitialiser » et réparez avant d\'enregistrer.' : undefined);
const noRepository = ({ state }: ExerciseCheckContext): string | undefined => (!state.git?.initialized || !nodeAt(state.root, ['home', 'user', 'projets', '.git']) ? 'Le dépôt Git a disparu. Cliquez sur « Réinitialiser » pour le retrouver.' : undefined);
/** Nobody can bring these back: the page was never recorded, or the repository is gone. */
const workLost = (ctx: ExerciseCheckContext): string | undefined => noRepository(ctx) ?? (repoFile(ctx.state, 'equipe.html') === null && !Object.values(ctx.state.git?.objects ?? {}).some((c) => c.tree?.['equipe.html']) ? '`equipe.html` a disparu, et Git ne l\'avait jamais enregistré. Cliquez sur « Réinitialiser » pour le retrouver.' : undefined);
const logRecorded = (state: TerminalState): boolean => Object.values(state.git?.objects ?? {}).some((c) => c.tree?.['essai.log'] !== undefined);
const LOG_RECORDED = '`essai.log` est entré dans un commit : l\'ignorer maintenant ne l\'en sort pas. Cliquez sur « Réinitialiser » et ignorez-le avant d\'enregistrer.';
const hides = (rules: string, path: string): boolean => ignoredBy(parseIgnore(rules), path, false) !== null;
/** `git status` no longer mentions the log, and the rule that was there still protects `.env`. */
const logIgnored = (state: TerminalState): boolean => {
  const rules = repoFile(state, '.gitignore') ?? '';
  return hides(rules, '.env') && hides(rules, 'essai.log') && !hides(rules, 'equipe.html') && state.git?.index?.['essai.log'] === undefined;
};
const teamPage = (state: TerminalState, branch: string): boolean => {
  const tree = recorded(state, branch);
  return tree['equipe.html'] !== undefined && hides(tree['.gitignore'] ?? '', 'essai.log') && tree['essai.log'] === undefined;
};

const ON_MAIN = 'Le commit est parti sur `main`, pas sur la branche. Cliquez sur « Réinitialiser » pour repartir du dépôt de départ.';

export const missionGit: Lesson = {
  id: 'mission-git',
  title: 'Mission — Remettre un dépôt au propre',
  description: 'Sans commande donnée : réparez, ignorez, enregistrez sur une branche, fusionnez',
  blocks: [
    {
      type: 'text',
      content:
        'Dernière leçon du module, sans commande donnée. Quelqu\'un a travaillé trop vite dans ce dépôt : le `README.md` est abîmé, un journal traîne, et une nouvelle page attend d\'être enregistrée. Vous allez tout remettre au propre, sans rien perdre d\'utile.',
    },
    {
      type: 'info',
      content:
        'Le réflexe qui sauve : demander l\'état du dépôt avant et après chaque geste. Git dit ce qui a changé, ce qui est prêt à être enregistré, et propose souvent lui-même la commande suivante.',
    },
    {
      type: 'warning',
      content: 'Revenir à la version enregistrée efface pour de bon ce qui ne l\'était pas. On regarde donc toujours la différence avant.',
    },
  ],
  exercise: {
    instruction: 'Remettez le dépôt `projets` au propre et ajoutez-y la page de l\'équipe. Aucune commande n\'est donnée.',
    hint: 'Chaque étape donne une piste, pas la commande.',
    mission: true,
    setup: messyRepo,
    steps: [
      {
        instruction: '`README.md` a changé depuis le dernier commit. Affichez ce qui a changé, ligne par ligne.',
        hint: 'Git a une commande qui montre la différence, et son nom est l\'abréviation de ce mot en anglais.',
        check: (ctx) => /^\+azerty/m.test(printed(ctx.lines)) || (!typedByHand(ctx.command) && repaired(ctx.state)),
        warn: (ctx) => workLost(ctx) ?? mistakeRecorded(ctx.state),
      },
      {
        instruction: 'Tout le texte a été remplacé par une faute de frappe. Remettez `README.md` comme au dernier commit.',
        hint: '« Restaurer », en anglais, puis le nom du fichier.',
        check: ({ state }) => repaired(state) && !mistakeRecorded(state),
        warn: (ctx) => workLost(ctx) ?? mistakeRecorded(ctx.state),
      },
      {
        instruction: '`essai.log` n\'a rien à faire dans Git. Faites que Git ne le propose plus, sans le supprimer et sans perdre les règles existantes.',
        hint: 'La liste des fichiers à ignorer est un fichier du dépôt. Lisez-le, puis ajoutez une ligne à la suite.',
        check: ({ state }) => logIgnored(state) && repoFile(state, 'essai.log') !== null,
        warn: (ctx) => workLost(ctx) ?? (logRecorded(ctx.state) ? LOG_RECORDED
          : !hides(repoFile(ctx.state, '.gitignore') ?? '', '.env') ? 'La règle qui protégeait `.env` a disparu : ce fichier garde des secrets. Remettez-la, sur sa propre ligne.'
            : repoFile(ctx.state, 'essai.log') === null ? 'Le journal est supprimé, alors qu\'on voulait seulement que Git l\'ignore. Cliquez sur « Réinitialiser » pour le retrouver.'
              : ctx.state.git?.index?.['essai.log'] !== undefined ? '`essai.log` est déjà dans la zone de préparation : Git le suit. Retirez-l\'en d\'abord.'
                : hides(repoFile(ctx.state, '.gitignore') ?? '', 'equipe.html') ? 'Cette règle cache aussi `equipe.html`, que l\'on veut enregistrer. Visez seulement le journal.' : undefined),
      },
      {
        instruction: 'On ne travaille pas directement sur `main`. Créez la branche `feature/equipe` et passez dessus.',
        hint: 'Une seule commande crée la branche et y bascule, avec une option.',
        check: ({ state }) => state.git?.branch === TEAM && recorded(state, 'main')['equipe.html'] === undefined,
        warn: (ctx) => workLost(ctx) ?? (recorded(ctx.state, 'main')['equipe.html'] !== undefined ? ON_MAIN
          : ctx.state.git?.branches.includes(TEAM) ? 'La branche existe, mais vous êtes encore sur `main`. Basculez dessus.' : undefined),
      },
      {
        instruction: 'Enregistrez `equipe.html` et `.gitignore` dans un commit de cette branche.',
        hint: 'Deux temps : préparer les fichiers, puis enregistrer avec un message court.',
        check: ({ state, command }) => teamPage(state, TEAM) && (recorded(state, 'main')['equipe.html'] === undefined || /\bmerge\b/.test(command)),
        warn: (ctx) => workLost(ctx) ?? (logRecorded(ctx.state) ? LOG_RECORDED
          : teamPage(ctx.state, 'main') ? ON_MAIN
            : recorded(ctx.state, TEAM)['equipe.html'] !== undefined ? 'La page est enregistrée, mais pas la nouvelle règle de `.gitignore`. Ajoutez-la dans un commit.'
              : recorded(ctx.state, TEAM)['.gitignore'] !== recorded(ctx.state, 'main')['.gitignore'] ? '`.gitignore` est enregistré, mais pas la page. Ajoutez-la dans un commit.' : undefined),
      },
      {
        instruction: 'La page est relue et acceptée. Amenez-la dans `main`, puis supprimez la branche devenue inutile.',
        hint: 'On fusionne depuis la branche qui reçoit : placez-vous d\'abord dessus. Une branche se supprime avec une option d\'une lettre.',
        check: ({ state }) => state.git?.branch === 'main' && teamPage(state, 'main') && !state.git.branches.includes(TEAM),
        warn: (ctx) => workLost(ctx) ?? (!ctx.state.git?.branches.includes(TEAM) && !teamPage(ctx.state, 'main') ? 'La branche est supprimée, mais son travail n\'était pas dans `main`. Cliquez sur « Réinitialiser » pour repartir du dépôt de départ.'
          : !teamPage(ctx.state, 'main') ? undefined
            : ctx.state.git?.branch === 'main' ? 'La page est dans `main`. Il reste à supprimer la branche devenue inutile.' : 'La page est dans `main`. Il reste à vous placer sur `main` et à supprimer la branche.'),
      },
    ],
    successMessage: 'Mission accomplie : le texte est réparé, le journal reste chez vous, et la page de l\'équipe est dans `main` avec une histoire propre. Vous savez reprendre un dépôt que quelqu\'un d\'autre a laissé en désordre.',
  },
};

const TITLE_KEPT = (state: TerminalState): boolean => {
  const page = recorded(state, 'main')['index.html'] ?? '';
  return page.includes(THEIR_TITLE) && !hasConflictMarkers(page) && (page.match(/<title>/g) ?? []).length === 1;
};
/** Alice's commit is no longer on the server: a forced push wiped it. */
const overwritten = (ctx: ExerciseCheckContext): string | undefined => noRepository(ctx) ?? forced(ctx);
const forced = ({ state }: ExerciseCheckContext): string | undefined => (onServer(state, 'origin/main') !== THEIRS && !branchContains(state, 'main', THEIRS)
  ? 'Votre envoi forcé a effacé le commit d\'Alice sur GitHub. C\'est exactement ce qu\'il ne faut jamais faire sur une branche partagée. Cliquez sur « Réinitialiser » pour lui rendre son travail.' : undefined);
const yoursLost = ({ state }: ExerciseCheckContext): string | undefined => (state.git?.refs?.main && !branchContains(state, 'main', YOURS)
  ? 'Votre commit n\'est plus dans `main`. Cliquez sur « Réinitialiser » pour repartir du dépôt de départ.' : undefined);

export const missionGithub: Lesson = {
  id: 'mission-github',
  title: 'Mission — Deux personnes, un même titre',
  description: 'Sans commande donnée : récupérez, comparez, réglez le conflit, publiez',
  blocks: [
    {
      type: 'text',
      content:
        'Dernière leçon du module, sans commande donnée. Alice et vous avez changé le titre de la même page, chacun de votre côté. Elle a publié la première. Votre envoi sera refusé tant que vous n\'aurez pas intégré son travail.',
    },
    {
      type: 'info',
      content:
        'Récupérer n\'est pas fusionner. On peut d\'abord **recevoir** les commits des autres sans rien changer chez soi, les lire tranquillement, et décider ensuite de les intégrer.',
    },
    {
      type: 'warning',
      content: 'Quand GitHub refuse un envoi, la tentation est de forcer. Sur une branche partagée, forcer efface le travail des autres. La bonne réponse est toujours de récupérer, fusionner, puis renvoyer.',
    },
  ],
  exercise: {
    instruction: 'Intégrez le travail d\'Alice, gardez son titre, et publiez le tout. Aucune commande n\'est donnée.',
    hint: 'Chaque étape donne une piste, pas la commande.',
    mission: true,
    setup: bothChanged,
    steps: [
      {
        instruction: 'Récupérez ce qui a été publié sur GitHub, sans rien changer à vos fichiers.',
        hint: 'Il existe deux commandes pour recevoir : l\'une fusionne aussitôt, l\'autre non. Prenez la seconde.',
        check: ({ state }) => state.git?.remoteRefs?.['origin/main'] === THEIRS,
        warn: (ctx) => overwritten(ctx) ?? yoursLost(ctx) ?? (/\[rejected\]/.test(printed(ctx.lines)) ? 'GitHub refuse : il a un commit que vous n\'avez pas. Commencez par le recevoir.' : undefined),
      },
      {
        instruction: 'Avant d\'intégrer quoi que ce soit, lisez : affichez le message du commit d\'Alice.',
        hint: 'L\'historique peut s\'afficher pour une autre branche que la vôtre : celle du serveur s\'appelle `origin/main`.',
        check: (ctx) => (!typedByHand(ctx.command) && !yoursLost(ctx) && output(ctx.lines).includes('ajoute la ville au titre')) || Boolean(ctx.state.git?.merge) || (branchContains(ctx.state, 'main', THEIRS) && branchContains(ctx.state, 'main', YOURS)),
        warn: (ctx) => overwritten(ctx) ?? yoursLost(ctx),
      },
      {
        instruction: 'Intégrez le travail d\'Alice dans votre branche `main`. Git va s\'arrêter sur un conflit : c\'est prévu.',
        hint: 'Le verbe est « fusionner », suivi du nom de la branche du serveur.',
        check: ({ state }) => Boolean(state.git?.merge) || (branchContains(state, 'main', THEIRS) && branchContains(state, 'main', YOURS)),
        warn: (ctx) => overwritten(ctx) ?? yoursLost(ctx),
      },
      {
        instruction: 'Affichez `index.html` : les deux titres sont là. Gardez celui d\'Alice (le travail qui arrive), sans les marques de Git, et terminez la fusion.',
        hint: 'Trois temps : corriger le fichier (à la main dans un éditeur, ou en demandant sa version entière), dire à Git que c\'est réglé, puis enregistrer.',
        check: ({ state }) => !state.git?.merge && branchContains(state, 'main', THEIRS) && branchContains(state, 'main', YOURS) && TITLE_KEPT(state),
        warn: (ctx) => {
          const { state } = ctx;
          const lost = overwritten(ctx) ?? yoursLost(ctx);
          if (lost) return lost;
          if (state.git?.merge) {
            const ready = state.git.index?.['index.html'] ?? '';
            return !state.git.merge.conflicts['index.html'] && !ready.includes(THEIR_TITLE) ? 'Ce n\'est pas le titre d\'Alice qui est prêt à être enregistré. Corrigez `index.html` et préparez-le de nouveau.'
              : !state.git.merge.conflicts['index.html'] && hasConflictMarkers(ready) ? 'Le fichier contient encore les marques de Git (`<<<<<<<`, `=======`, `>>>>>>>`). Retirez-les, puis préparez-le de nouveau.' : undefined;
          }
          if (!branchContains(state, 'main', THEIRS)) return 'La fusion est annulée : le travail d\'Alice n\'est plus en cours d\'intégration. Relancez-la.';
          if (!branchContains(state, 'main', YOURS)) return 'Le titre est bon, mais votre propre commit n\'est plus dans l\'historique. Cliquez sur « Réinitialiser » pour repartir du dépôt de départ.';
          return TITLE_KEPT(state) ? undefined : 'La fusion est enregistrée, mais `index.html` n\'a pas le bon titre, ou garde des marques de Git. Corrigez le fichier et faites un nouveau commit.';
        },
      },
      {
        instruction: 'Publiez le résultat sur GitHub.',
        hint: 'La même commande qu\'au départ aurait été refusée. Cette fois, vous avez tout ce que le serveur a.',
        check: ({ state }) => pushed(state, 'main') && branchContains(state, 'main', THEIRS) && TITLE_KEPT(state),
        warn: (ctx) => overwritten(ctx),
      },
    ],
    successMessage: 'Mission accomplie : les deux commits sont dans l\'historique, le bon titre est en ligne, et personne n\'a perdu son travail. C\'est le quotidien d\'une équipe, et vous venez de le régler sans forcer.',
  },
};
