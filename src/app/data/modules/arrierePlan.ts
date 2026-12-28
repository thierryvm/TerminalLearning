/**
 * Processus, « Processus en arrière-plan »: the learner first lives the problem
 * (a command that holds the terminal), then the answer. Every step is checked on
 * the tasks of the terminal, so Ctrl+Z then `bg`, or `kill` with the PID, count too.
 * English in i18n/lessons/processus.ts. Study: docs/strategy/2026-12-28-taches-arriere-plan.md.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import type { TerminalEnv, TerminalState } from '../commands/types';
import { foregroundOf, isOver, isRunning, jobsOf } from '../commands/jobs';
import { printedError } from '../exerciseSteps';

/** The tasks of the terminal that still exist: a suspended one is not over. */
const alive = (state: TerminalState, env: TerminalEnv): number =>
  env === 'windows' ? jobsOf(state).ps?.filter((j) => j.state === 'Running').length ?? 0 : jobsOf(state).list.filter((j) => !isOver(j)).length;
const running = (state: TerminalState, env: TerminalEnv): boolean =>
  env === 'windows' ? alive(state, env) > 0 : jobsOf(state).list.some((j) => isRunning(state, j));
const held = (state: TerminalState): boolean => foregroundOf(state) !== undefined;
/** Long enough to be found and stopped by hand: a pause of one second would end the exercise by itself. */
const LONG_ENOUGH = 300;
const longPause = (state: TerminalState, env: TerminalEnv): boolean => {
  const { clock, foreground, ps, list } = jobsOf(state);
  const tasks = foreground ? [foreground] : env === 'windows' ? ps?.filter((j) => j.state === 'Running') ?? [] : list.filter((j) => isRunning(state, j));
  return tasks.some((j) => j.ends - clock >= LONG_ENOUGH);
};
/** The last task went away before its time: `wait`, or Enter until the end, stops nothing. */
const stoppedByHand = ({ prevState, state, env }: ExerciseCheckContext): boolean => {
  if (held(state) || alive(state, env) > 0) return false;
  const { foreground, ps, list } = jobsOf(prevState);
  const before = env === 'windows' ? ps?.filter((j) => j.state === 'Running') ?? [] : list.filter((j) => !isOver(j));
  // `fg` then Ctrl+C stops a task; a pause that was never in the background has no number.
  const tasks = foreground?.id ? [...before, foreground] : before;
  return tasks.some((j) => j.ends > jobsOf(state).clock);
};
const TOO_SHORT = 'Cette pause est trop courte pour l\'exercice : demandez bien 600 secondes.';
/** The list itself: one row per task, whatever the options. */
const listed = ({ command, lines, state, env }: ExerciseCheckContext): boolean =>
  /^\s*(?:jobs|get-job|gjb)\b/i.test(command) && !printedError(lines) && alive(state, env) > 0 && lines.length > 0;

const noTask = ({ state, env }: ExerciseCheckContext): string | undefined => {
  if (held(state)) return 'Cette fois, la commande garde le terminal : rendez-vous la main, puis relancez-la en arrière-plan.';
  return alive(state, env) ? undefined : 'Aucune tâche ne tourne plus en arrière-plan : relancez une pause de 600 secondes, sans perdre la main.';
};

export const lessonBackground: Lesson = {
  id: 'background',
  title: 'Processus en arrière-plan',
  description: 'Lancez une commande longue sans perdre la main, retrouvez-la, arrêtez-la',
  blocks: [
    {
      type: 'text',
      content:
        'Une commande longue garde le terminal : tant qu\'elle n\'a pas fini, l\'invite ne revient pas et ce que vous tapez reste sans réponse. C\'est le cas d\'un gros téléchargement, d\'une copie ou d\'un serveur de développement. `Ctrl+C` arrête la commande et vous rend la main. Ici, `sleep` sert d\'exemple : elle attend le nombre de secondes donné, puis s\'arrête.',
      contentByEnv: {
        windows:
          'Une commande longue garde le terminal : tant qu\'elle n\'a pas fini, l\'invite ne revient pas et ce que vous tapez reste sans réponse. C\'est le cas d\'un gros téléchargement, d\'une copie ou d\'un serveur de développement. `Ctrl+C` arrête la commande et vous rend la main. Ici, `Start-Sleep` sert d\'exemple : elle attend le nombre de secondes donné, puis s\'arrête.',
      },
    },
    {
      type: 'code',
      content: '$ sleep 300\n^C\n# Ctrl+C s\'écrit ^C à l\'écran : la pause est arrêtée, l\'invite revient',
      label: 'Reprendre la main',
      contentByEnv: {
        windows: 'PS> Start-Sleep 300\n^C\n# Ctrl+C s\'écrit ^C à l\'écran : la pause est arrêtée, l\'invite revient',
      },
    },
    {
      type: 'text',
      content:
        'Pour garder la main dès le départ, lancez la commande **en arrière-plan** : une espace, puis `&` à la fin de la ligne. Le terminal répond deux nombres : le numéro de la **tâche** entre crochets, puis celui du processus (PID), le même que dans `ps`. `jobs` liste les tâches de ce terminal. Pour en arrêter une, donnez à `kill` le signe `%` collé au numéro de la tâche.',
      contentByEnv: {
        windows:
          'Pour garder la main dès le départ, confiez la commande à un **job**, une tâche en arrière-plan : `Start-Job`, puis la commande entre accolades. `Get-Job` liste ces tâches et leur état : Running (en cours), Completed (finie) ou Stopped (arrêtée). `Stop-Job` en arrête une, par son numéro (Id). Les numéros avancent de deux en deux : chaque job en crée un second, caché, qui fait le travail.',
      },
    },
    {
      type: 'code',
      content: '$ sleep 300 &\n[1] 4101\n$ sleep 400 &\n[2] 4108\n\n$ jobs\n[1]-  Running                 sleep 300 &\n[2]+  Running                 sleep 400 &\n\n$ kill %2\n$ jobs\n[1]-  Running                 sleep 300 &\n[2]+  Terminated              sleep 400\n\n# + : la tâche que prennent fg et bg quand on ne donne pas de numéro',
      label: 'Lancer, retrouver, arrêter',
      contentByEnv: {
        macos: '$ sleep 300 &\n[1] 4101\n$ sleep 400 &\n[2] 4108\n\n$ jobs\n[1]  - running    sleep 300\n[2]  + running    sleep 400\n\n$ kill %2\n[2]  + terminated  sleep 400\n\n# + : la tâche que prennent fg et bg quand on ne donne pas de numéro',
        windows: 'PS> Start-Job { Start-Sleep 300 }\n\nId     Name            PSJobTypeName   State         HasMoreData     Location             Command\n--     ----            -------------   -----         -----------     --------             -------\n1      Job1            BackgroundJob   Running       True            localhost             Start-Sleep 300\n\nPS> Start-Job { "ok" }\n\nId     Name            PSJobTypeName   State         HasMoreData     Location             Command\n--     ----            -------------   -----         -----------     --------             -------\n3      Job3            BackgroundJob   Running       True            localhost             "ok"\n\nPS> Get-Job\n\nId     Name            PSJobTypeName   State         HasMoreData     Location             Command\n--     ----            -------------   -----         -----------     --------             -------\n1      Job1            BackgroundJob   Running       True            localhost             Start-Sleep 300\n3      Job3            BackgroundJob   Completed     True            localhost             "ok"\n\nPS> Receive-Job -Id 3    # lire ce que la tâche a écrit\nok\nPS> Stop-Job -Id 3       # arrêter une tâche (sans effet : elle a fini)\nPS> Remove-Job -Id 3     # la retirer de la liste',
      },
    },
    {
      type: 'code',
      content: '$ sleep 200\n^Z\n[1]+  Stopped                 sleep 200\n$ bg %1\n[1]+ sleep 200 &\n$ fg %1\nsleep 200\n^C\n\n# Ctrl+Z (^Z) : suspendre, sans arrêter\n# bg : la tâche repart en arrière-plan (background)\n# fg : la tâche revient au premier plan (foreground)',
      label: 'Oublié le & ? Suspendre, puis relancer',
      labelByEnv: { windows: 'Attendre la fin d\'une tâche' },
      contentByEnv: {
        macos: '$ sleep 200\n^Z\nzsh: suspended  sleep 200\n$ bg %1\n[1]  + continued  sleep 200\n$ fg %1\n[1]  + running    sleep 200\n^C\n\n# Ctrl+Z (^Z) : suspendre, sans arrêter\n# bg : la tâche repart en arrière-plan (background)\n# fg : la tâche revient au premier plan (foreground)',
        windows: '# -Wait garde le terminal jusqu\'à la fin de la tâche,\n# puis affiche ce qu\'elle a écrit\nPS> $j = Start-Job { Start-Sleep 5; "ok" }\nPS> Receive-Job $j -Wait\nok\n\n# Pas de Start-Job au départ ? PowerShell ne sait pas suspendre une commande\n# pour la relancer en arrière-plan : Ctrl+C, puis recommencez.',
      },
    },
    {
      type: 'warning',
      content:
        'Une tâche suspendue n\'avance plus, mais elle existe encore et garde sa mémoire : relancez-la avec `bg`, ou arrêtez-la. `Ctrl+C` ne touche que la commande au premier plan, jamais une tâche en arrière-plan. Et une tâche continue d\'écrire à l\'écran, même au milieu de ce que vous tapez : envoyez ce qu\'elle écrit dans un fichier avec `>`, que le module suivant explique.',
      contentByEnv: {
        windows:
          '`Ctrl+C` ne touche que la commande au premier plan, jamais un job. Un job n\'écrit rien à l\'écran : ce qu\'il produit attend que vous le demandiez avec `Receive-Job`, qui ne le donne qu\'une fois. Et un job vit avec son terminal : fermez la fenêtre, il s\'arrête.',
      },
    },
    {
      type: 'info',
      content:
        'Dans ce terminal d\'entraînement, chaque ligne envoyée fait passer 5 secondes, et la touche Entrée seule aussi tant qu\'une tâche existe. Quand une tâche se termine, le terminal le dit juste après la ligne suivante, comme sur une vraie machine.',
      contentByEnv: {
        windows:
          'Dans ce terminal d\'entraînement, chaque ligne envoyée fait passer 5 secondes, et la touche Entrée seule aussi tant qu\'une tâche existe. PowerShell n\'annonce pas la fin d\'un job : c\'est `Get-Job` qui la montre.',
        macos:
          'Dans ce terminal d\'entraînement, chaque ligne envoyée fait passer 5 secondes, et la touche Entrée seule aussi tant qu\'une tâche existe. Quand une tâche se termine, le terminal l\'annonce de lui-même, comme sur un vrai Mac.',
      },
    },
    {
      type: 'tip',
      content:
        'Pour un serveur de développement, un second onglet de terminal est souvent plus clair : vous y lisez ses messages, et vous n\'oubliez pas qu\'il tourne. Fermer le terminal arrête en général ses tâches. Sur un serveur, deux outils les gardent en vie : `nohup` et `tmux`.',
      contentByEnv: {
        windows:
          'Pour un serveur de développement, un second onglet de Windows Terminal est souvent plus clair : vous y lisez ses messages, et vous n\'oubliez pas qu\'il tourne.',
      },
    },
  ],
  exercise: {
    instruction: 'Une commande longue bloque votre terminal. Reprenez la main, puis relancez-la sans vous bloquer, retrouvez-la et arrêtez-la.',
    hint: 'Chaque étape dit le résultat à obtenir. La théorie montre le geste avec une autre durée.',
    steps: [
      {
        instruction: 'Demandez au terminal d\'attendre 600 secondes, et regardez ce que devient l\'invite.',
        hint: 'La théorie attend 300 secondes : changez le nombre, sans rien ajouter à la fin.',
        hintByEnv: { windows: 'La théorie attend 300 secondes : changez le nombre, sans accolades ni job.' },
        check: ({ state, env }) => held(state) && longPause(state, env),
        warn: ({ state, env }) => (held(state) ? 'Cette pause est trop courte pour l\'exercice : reprenez la main, puis demandez bien 600 secondes.' : alive(state, env) ? 'Vous avez gardé la main : c\'est le but des étapes suivantes. Ici, lancez la pause seule, pour voir le terminal se bloquer.' : undefined),
      },
      {
        instruction: 'Le terminal est bloqué pour dix minutes. Reprenez la main.',
        hint: 'Deux touches à la fois : Ctrl et une lettre. Sur téléphone, elles sont au début de la barre de touches.',
        check: ({ state }) => !held(state),
      },
      {
        instruction: 'Relancez la même pause de 600 secondes, mais en gardant la main cette fois.',
        hint: 'La même ligne, avec un signe de plus à la fin. La théorie le montre juste après « Pour garder la main ».',
        hintByEnv: { windows: 'La même commande, entre accolades, confiée à celle qui démarre un job.' },
        check: ({ state, env }) => !held(state) && running(state, env) && longPause(state, env),
        warn: ({ state, env }) => (held(state) ? 'Le terminal est de nouveau bloqué : reprenez la main, puis demandez l\'arrière-plan dès le départ.'
          : running(state, env) ? TOO_SHORT : alive(state, env) ? 'La tâche est suspendue : elle n\'avance plus. Faites-la repartir en arrière-plan.' : undefined),
      },
      {
        instruction: 'Affichez la liste des tâches de ce terminal, et repérez le numéro de la vôtre.',
        hint: 'Le mot anglais pour « tâches », en quatre lettres.',
        hintByEnv: { windows: 'Le verbe Get, un tiret, et le nom des tâches de PowerShell, au singulier.' },
        // Also done when the learner already knows the number and stops the task.
        check: (ctx) => listed(ctx) || stoppedByHand(ctx),
        warn: noTask,
      },
      {
        instruction: 'Arrêtez cette tâche avant la fin de ses dix minutes.',
        hint: 'La commande qui arrête un processus accepte aussi un numéro de tâche, précédé du signe pour cent.',
        hintByEnv: { windows: 'Le verbe Stop et le nom des tâches de PowerShell, puis le numéro lu dans la colonne Id.' },
        check: stoppedByHand,
        warn: ({ command, state, prevState, env }) => (/^\s*kill\s+\d{1,2}\s*$/.test(command) && env !== 'windows' ? 'Sans le signe `%`, ce nombre désigne un processus, pas une tâche.' : !held(state) && alive(state, env) < alive(prevState, env) ? 'Une tâche est arrêtée, mais il en reste : affichez la liste.' : !held(state) && alive(state, env) === 0 ? 'La tâche s\'est terminée toute seule. Relancez-en une de 600 secondes en arrière-plan, puis arrêtez-la.' : undefined),
      },
    ],
    successMessage: 'Bien joué ! Vous savez reprendre la main, lancer une commande longue en arrière-plan, la retrouver et l\'arrêter.',
  },
};
