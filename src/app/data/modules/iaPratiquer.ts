/**
 * Exercises of « L'IA comme outil dev », second half: prepare a bug report,
 * protect data, keep an agent under control, refuse a branch, ship a page.
 * English in i18n/lessons/ia-dev.ts.
 */
import type { Exercise, ExerciseCheckContext } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { branchContains, homeFileContent, printed, printedError, repoFile, stepAccepts } from '../exerciseSteps';
import {
  agentChanges, AI_BRANCH, AI_COMMIT, branchFromAi, BUG_LOG, buggyLog, HINT, isPrivate, jobPrompts, PAGE, pageFromAi, PRIVATE_LOG, privateLog, PROMPTS,
} from '../iaSetup';
import { validateAiHelpCareers } from '../validators';
import { saysWhat } from '../commitMessage';
import { lost, notWritten, NOTHING_RECORDED, prefixed, showed, written } from './iaChecks';
import { output, typedByHand } from './offensiveChecks';

const ERRORS = BUG_LOG.filter((l) => l.includes('ERROR'));
const onlyErrors = (text: string): boolean => ERRORS.every((l) => text.includes(l)) && !text.includes('INFO');
const bug = (state: TerminalState): string => written(state, 'bug.txt') ?? '';
const bugWarn = (state: TerminalState): string | undefined =>
  notWritten(state, 'bug.txt') ??
  (onlyErrors(bug(state)) ? undefined : 'Les deux lignes d\'erreur ne sont pas (ou plus) seules dans `bug.txt`. `>` remplace tout le fichier, `>>` ajoute à la fin.');

const debug: Exercise = {
  instruction: 'Une application plante. Préparez pour l\'IA un fichier court : les lignes d\'erreur et la version utilisée, rien d\'autre.',
  hint: HINT,
  steps: [
    {
      instruction: 'Affichez seulement les lignes d\'erreur de `app.log`, dans le dossier `ia`. Elles contiennent le mot ERROR.',
      hint: 'La recherche d\'un mot dans un fichier : le mot d\'abord, puis le chemin du fichier.',
      hintByEnv: { windows: 'La recherche d\'un mot dans un fichier : le chemin, puis le mot à chercher.' },
      check: ({ command, lines }) => !typedByHand(command) && onlyErrors(output(lines)),
      warn: (ctx) =>
        lost(ctx.state, 'app.log', ERRORS[0]) ??
        (showed(ctx, 'INFO') ? 'Tout le journal, c\'est trop pour une IA comme pour vous : ne gardez que les lignes qui contiennent ERROR.' : undefined),
    },
    {
      instruction: 'Enregistrez ces deux lignes dans `bug.txt`, dans `ia`.',
      hint: 'La même commande, puis le chevron et le nom du fichier à créer.',
      check: ({ state }) => onlyErrors(bug(state)),
      warn: ({ state }) => lost(state, 'app.log', ERRORS[0]) ?? bugWarn(state),
    },
    {
      instruction: 'L\'IA demandera la version de React. Elle est dans `package.json`, au même endroit : ajoutez cette ligne à la fin de `bug.txt`.',
      hint: 'Cherchez le mot react dans ce fichier, et envoyez le résultat à la fin de l\'autre, avec deux chevrons.',
      check: ({ state }) => onlyErrors(bug(state)) && /react\W+18\.3\.1/i.test(bug(state)) && !/"(vite|name)"/.test(bug(state)),
      warn: ({ state }) => lost(state, 'package.json', '"react"') ?? bugWarn(state) ??
        (/"(vite|name)"/.test(bug(state)) ? 'Tout `package.json` est entré dans `bug.txt` : refaites le fichier, avec la seule ligne de React.' : undefined) ??
        'Il manque la version de React : c\'est la ligne de `package.json` qui contient son nom.',
    },
  ],
  setup: buggyLog,
  successMessage: 'Bravo ! Trois lignes au lieu d\'un journal entier : c\'est ce qui permet à l\'IA, ou à un collègue, de trouver vite.',
};

const PRIVATE = PRIVATE_LOG.filter(isPrivate);
const PUBLIC = PRIVATE_LOG.filter((l) => !isPrivate(l));
const clean = (state: TerminalState): string => written(state, 'app-propre.log') ?? '';
const isClean = (text: string): boolean => PUBLIC.every((l) => text.includes(l)) && !PRIVATE.some((l) => text.includes(l));
const cleanWarn = (state: TerminalState): string | undefined => {
  const text = clean(state);
  return notWritten(state, 'app-propre.log') ??
    (PRIVATE.some((l) => text.includes(l))
      ? 'La copie contient encore une donnée privée : ni l\'adresse e-mail ni le mot de passe ne doivent y rester.'
      : isClean(text) ? undefined : 'La copie a perdu des lignes utiles : retirez seulement les deux lignes privées.');
};

const securite: Exercise = {
  instruction: 'Vous voulez montrer un journal à une IA. Trouvez ce qui ne doit pas partir, puis préparez une copie propre.',
  hint: HINT,
  steps: [
    {
      instruction: 'Dans `app.log`, rangé dans `ia`, deux lignes contiennent une donnée privée : une adresse e-mail et un mot de passe. Affichez ces deux lignes, et elles seules.',
      hint: 'En anglais, ces données s\'appellent email et password. Cherchez les deux mots à la fois, séparés par une barre verticale, avec l\'option qui donne ce sens à la barre.',
      hintByEnv: { windows: 'En anglais, ces données s\'appellent email et password. Cherchez les deux mots à la fois, séparés par une barre verticale.' },
      check: ({ command, lines }) => !typedByHand(command) && PRIVATE.every((l) => output(lines).includes(l)) && !PUBLIC.some((l) => output(lines).includes(l)),
      warn: (ctx) =>
        lost(ctx.state, 'app.log', PRIVATE[0]) ??
        (ctx.env !== 'windows' && /^grep\b.*\|/.test(ctx.command.trim()) && !printed(ctx.lines).trim()
          ? 'Rien trouvé : sans l\'option qui convient, `grep` cherche la barre elle-même, pas l\'un ou l\'autre mot. La théorie montre cette option.'
          : undefined) ??
        (ctx.env === 'windows' && /\b(select-string|sls)\b.*,/i.test(ctx.command) && !printed(ctx.lines).trim()
          ? 'Le simulateur ne connaît pas la liste avec une virgule : mettez les deux mots entre les mêmes guillemets, séparés par une barre verticale.'
          : undefined) ??
        (PRIVATE.every((l) => showed(ctx, l))
          ? /^(grep|egrep|findstr|select-string|sls)\b/i.test(ctx.command.trim()) && PUBLIC.some((l) => showed(ctx, l))
            ? 'Les deux bonnes lignes y sont, mais avec d\'autres. Cherchez seulement l\'e-mail et le mot de passe.'
            : undefined
          : PRIVATE.some((l) => showed(ctx, l)) && !showed(ctx, PUBLIC[0]) ? 'Une ligne sur deux. Cherchez les deux mots dans la même commande.' : undefined),
    },
    {
      instruction: 'Créez `app-propre.log`, dans `ia` : le même journal, sans ces deux lignes.',
      hint: 'La même recherche, mais avec l\'option qui garde toutes les autres lignes. Envoyez le résultat dans le nouveau fichier.',
      hintByEnv: { windows: 'Gardez les lignes qui ne contiennent aucun des deux mots, puis envoyez le résultat dans le nouveau fichier.' },
      check: ({ state }) => isClean(clean(state)),
      warn: ({ state }) => lost(state, 'app.log', PRIVATE[0]) ?? cleanWarn(state),
    },
    {
      instruction: 'Relisez la copie en entier avant de l\'envoyer.',
      hint: 'La commande qui affiche un fichier, puis le chemin de la copie.',
      check: ({ command, lines, state }) => isClean(clean(state)) && !typedByHand(command) && isClean(output(lines)),
      warn: ({ state }) => cleanWarn(state),
    },
  ],
  setup: privateLog,
  successMessage: 'Bravo ! L\'erreur est toujours lisible, l\'adresse de Nora et le mot de passe sont restés chez vous.',
};

const committed = (state: TerminalState, path: string, branch = 'main'): string | undefined => {
  const git = state.git;
  return git?.objects?.[git.refs?.[branch] ?? '']?.tree?.[path];
};
const isGit = ({ command, lines }: ExerciseCheckContext): boolean => /^git\b/.test(command.trim()) && !printedError(lines);
const keepsRequest = (state: TerminalState): boolean => repoFile(state, 'README.md')?.includes('## Installation') ?? false;
const undone = (state: TerminalState): boolean => repoFile(state, 'index.html')?.includes('<h1>Mon App</h1>') ?? false;
const requestLost = (state: TerminalState): string | undefined =>
  keepsRequest(state) ? undefined : 'La section Installation du README a disparu, alors que vous l\'aviez demandée. Cliquez sur « Réinitialiser » pour retrouver le travail de l\'agent.';

/** The work kept is in the last commit of `main`: the README section, without the agent's title. */
const workRecorded = (state: TerminalState): boolean =>
  (committed(state, 'README.md')?.includes('## Installation') ?? false) && (committed(state, 'index.html')?.includes('<h1>Mon App</h1>') ?? false);
const lastMessage = (state: TerminalState): string => state.git?.objects?.[state.git.refs?.main ?? '']?.message ?? '';

const AGENT_TITLE = 'AI App';
/** A commit made before the review: the comparison has nothing left to show. */
const recordedTooEarly = (state: TerminalState): string | undefined =>
  committed(state, 'README.md')?.includes('## Installation') || committed(state, 'index.html')?.includes(AGENT_TITLE)
    ? 'Un commit est déjà parti, avant la fin de votre contrôle. Cliquez sur « Réinitialiser » pour retrouver le travail de l\'agent.'
    : undefined;
const agentTitleKept = (state: TerminalState): string =>
  state.git?.index?.['index.html']?.includes(AGENT_TITLE)
    ? 'Le titre de l\'agent est déjà préparé pour le commit. Retirez d\'abord `index.html` de la préparation avec `git restore --staged`, puis annulez la modification.'
    : '`index.html` contient toujours le titre de l\'agent : donnez exactement ce nom de fichier.';

const claudeCli: Exercise = {
  instruction: 'Un agent IA vient de travailler dans `~/projets`. Vous lui aviez demandé une seule chose : une section Installation dans le README. Contrôlez son travail.',
  hint: HINT,
  steps: [
    {
      instruction: 'Vous êtes dans `~/projets`. Quels fichiers l\'agent a-t-il modifiés ?',
      hint: 'La commande de Git qui résume l\'état du dépôt.',
      check: (ctx) => isGit(ctx) && printed(ctx.lines).includes('README.md') && (printed(ctx.lines).includes('index.html') || undone(ctx.state)),
      warn: ({ state }) => requestLost(state) ?? recordedTooEarly(state),
    },
    {
      instruction: 'Deux fichiers, pour une seule demande. Affichez ce qui a changé, ligne par ligne.',
      hint: 'La commande de Git qui compare les fichiers à la dernière version enregistrée.',
      check: (ctx) => undone(ctx.state) || (isGit(ctx) && /^\+## Installation/m.test(printed(ctx.lines)) && /^\+.*AI App/m.test(printed(ctx.lines))),
      warn: ({ command, state }) =>
        requestLost(state) ?? recordedTooEarly(state) ??
        (/^git\s+diff\b/.test(command.trim()) && state.git?.index?.['index.html']?.includes(AGENT_TITLE)
          ? 'Les modifications sont déjà préparées pour le commit : ajoutez `--staged` à la comparaison pour les voir.'
          : undefined),
    },
    {
      instruction: 'L\'agent a aussi changé le titre de `index.html`, sans qu\'on le lui demande. Annulez cette modification, et gardez celle du README.',
      hint: 'La commande de Git dont le nom veut dire « restaurer », suivie du seul fichier à remettre comme avant.',
      check: ({ state }) => undone(state) && keepsRequest(state),
      warn: ({ command, state }) =>
        requestLost(state) ?? recordedTooEarly(state) ?? (/^git\s+(restore|checkout)\b/.test(command.trim()) ? agentTitleKept(state) : undefined),
    },
    {
      instruction: 'Le reste vous convient : enregistrez-le dans un commit, avec un message qui dit ce qui change.',
      hint: 'Git peut préparer et enregistrer en une fois les fichiers qu\'il suit déjà. Le message va entre guillemets.',
      check: ({ state }) => workRecorded(state) && saysWhat(lastMessage(state)),
      warn: ({ command, lines, state }) =>
        requestLost(state) ??
        (workRecorded(state) && !saysWhat(lastMessage(state))
          ? 'Le commit est fait, mais son message ne dit pas ce qui change. Annulez-le en gardant vos modifications avec `git reset --soft HEAD~1`, puis refaites-le.'
          : undefined) ??
        (/^git\s+commit\b/.test(command.trim()) && NOTHING_RECORDED.test(printed(lines)) ? 'Rien n\'est enregistré : préparez d\'abord le README, puis refaites le commit.' : undefined),
    },
  ],
  setup: agentChanges,
  successMessage: 'Bravo ! L\'agent a proposé, vous avez décidé. Avec un agent, le réflexe est toujours le même : regarder ce qui a changé avant d\'enregistrer.',
};

const TEMPLATES = Object.values(PROMPTS);
const mine = (state: TerminalState): string => written(state, 'ma-demande.txt') ?? '';
const fromTemplate = (state: TerminalState): boolean => TEMPLATES.some((t) => mine(state).includes(t));
/** Every template is gone, or was written over: nothing left to copy. */
const templatesLost = (state: TerminalState): string | undefined =>
  Object.entries(PROMPTS).some(([name, text]) => homeFileContent(state, 'ia', 'prompts', name)?.includes(text))
    ? undefined
    : 'Les modèles ont disparu du dossier `prompts`. Cliquez sur « Réinitialiser » pour les retrouver.';

const metiers: Exercise = {
  instruction: 'Trouvez ce que l\'IA apporte à votre métier, puis préparez votre propre modèle de demande.',
  hint: HINT,
  steps: [
    {
      instruction: 'Ouvrez le guide des métiers.',
      hint: 'La commande des guides, suivie d\'un nom : les carrières, en anglais.',
      check: (ctx) => stepAccepts(validateAiHelpCareers, ctx),
      warn: ({ command }) => (/^ai-help\b/i.test(command.trim()) ? 'Ce n\'est pas ce guide-là. Sans nom, la commande donne la liste de tous les guides.' : undefined),
    },
    {
      instruction: 'Le dossier `prompts`, dans `ia`, contient un modèle de demande par métier. Affichez celui qui vous ressemble le plus.',
      hint: 'Listez d\'abord le dossier pour voir les noms, puis affichez un des fichiers.',
      check: (ctx) => TEMPLATES.some((t) => showed(ctx, t)),
      warn: ({ state }) => templatesLost(state),
    },
    {
      instruction: 'Faites-en une copie à vous : `ma-demande.txt`, dans `ia`.',
      hint: 'La commande qui copie : le fichier de départ, un espace, puis le nouveau nom avec son dossier.',
      check: ({ state }) => fromTemplate(state),
      warn: ({ state }) => templatesLost(state) ?? (written(state, 'ma-demande.txt') === undefined ? 'Le fichier `ma-demande.txt` n\'existe pas encore dans `ia`.' : 'Ce fichier ne contient pas un des modèles : recommencez la copie à partir du dossier `prompts`.'),
    },
    {
      instruction: 'Ajoutez à la fin une ligne qui commence par le mot Vérification, puis dit comment vous contrôlerez la réponse de l\'IA.',
      hint: 'La commande qui affiche un texte, votre phrase entre guillemets, puis les deux chevrons qui ajoutent sans effacer.',
      check: ({ state }) => fromTemplate(state) && /^\W*(v[ée]rification|check)\b.*\w.{5,}/im.test(mine(state)),
      warn: ({ state }) => (fromTemplate(state) ? 'Il manque la ligne avec le mot Vérification, suivi de quelques mots.' : 'Le modèle a disparu de votre fichier : `>` remplace tout, `>>` ajoute à la fin. Refaites la copie.'),
    },
  ],
  setup: jobPrompts,
  successMessage: 'Bravo ! Votre modèle est prêt. Sa dernière ligne vaut toutes les autres : une réponse que vous ne savez pas contrôler ne vaut rien.',
};

const merged = (state: TerminalState): boolean => branchContains(state, 'main', AI_COMMIT) || committed(state, 'connexion.js') !== undefined;
const MERGED = 'Le code refusé est maintenant dans `main`, avec son mot de passe. Cliquez sur « Réinitialiser » pour repartir d\'un dépôt propre.';
const opinion = (state: TerminalState): string => repoFile(state, 'avis.txt') ?? written(state, 'avis.txt') ?? '';
const refusedWithReason = (state: TerminalState): boolean => /refus|reject/i.test(opinion(state)) && !/\bne\s+(\S+\s+)?refus|\bnot\s+(refus|reject)/i.test(opinion(state)) && opinion(state).trim().length >= 20;

const posture: Exercise = {
  instruction: 'Une IA propose une branche dans `~/projets`. Relisez-la, donnez votre avis, et décidez. `main` ne doit pas bouger.',
  hint: HINT,
  steps: [
    {
      instruction: 'Vous êtes dans `~/projets`. Affichez ce que la branche `ia/connexion` change par rapport à `main`, sans la fusionner.',
      hint: 'La commande de Git qui compare accepte deux noms de branches : celle de départ, puis celle à relire.',
      check: (ctx) => !merged(ctx.state) && isGit(ctx) && /^\+.*ADMIN_PASSWORD = /m.test(printed(ctx.lines)),
      warn: (ctx) =>
        merged(ctx.state)
          ? MERGED
          : isGit(ctx) && /^-.*ADMIN_PASSWORD = /m.test(printed(ctx.lines))
            ? 'Vous comparez dans l\'autre sens : `main` d\'abord, la branche de l\'IA ensuite.'
            : ctx.state.git?.refs && !(AI_BRANCH in ctx.state.git.refs)
              ? 'La branche a été supprimée avant d\'être relue. Cliquez sur « Réinitialiser » pour la retrouver.'
              : undefined,
    },
    {
      instruction: 'Un mot de passe écrit dans le code : c\'est non. Écrivez votre décision dans `avis.txt` : le mot Refus, puis la raison, en quelques mots.',
      hint: 'La commande qui affiche un texte, votre phrase entre guillemets, puis le chevron et le nom du fichier.',
      check: ({ state }) => !merged(state) && refusedWithReason(state),
      warn: ({ state }) => (merged(state) ? MERGED : opinion(state) ? 'Il faut le mot Refus et la raison : l\'auteur doit comprendre quoi corriger.' : undefined),
    },
    {
      instruction: 'La branche ne servira plus. Supprimez-la.',
      hint: 'Git refuse d\'effacer un travail jamais fusionné, sauf si vous insistez : la même option, en majuscule.',
      check: ({ state }) => !merged(state) && refusedWithReason(state) && state.git?.refs !== undefined && !(AI_BRANCH in state.git.refs),
      warn: ({ state }) => (merged(state) ? MERGED : refusedWithReason(state) ? undefined : 'Votre avis a disparu : réécrivez `avis.txt` avant de supprimer la branche.'),
    },
  ],
  setup: branchFromAi,
  successMessage: 'Bravo ! Le code marchait, et vous l\'avez refusé pour une bonne raison, écrite noir sur blanc. C\'est ça, la posture senior.',
};

const FEATURE = 'feature/contact';
const cleanPage = (text: string | null | undefined): boolean => {
  const lines = (text ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  return lines.includes(PAGE[0]) && lines.includes(PAGE[2]) && lines.every((l) => l.startsWith('<')) && !/api-key/i.test(text ?? '');
};
/** The key reached a commit: deleting the line later leaves it in the history. */
const keyCommitted = (state: TerminalState): string | undefined =>
  Object.values(state.git?.objects ?? {}).some((c) => /api-key/i.test(c.tree?.['contact.html'] ?? ''))
    ? 'La clé est entrée dans l\'historique de Git, et elle y reste même si vous effacez la ligne. Cliquez sur « Réinitialiser » pour recommencer proprement.'
    : undefined;
const pageWarn = (state: TerminalState): string | undefined => {
  const page = repoFile(state, 'contact.html');
  if (page === null) return 'La page `contact.html` n\'est pas encore dans `~/projets`.';
  return cleanPage(page) ? undefined : /api-key/i.test(page) ? 'La ligne avec la clé est toujours dans la page : refaites le fichier sans elle.' : prefixed(page, PAGE[0]) ?? 'Il manque une partie de la page : gardez toutes les autres lignes.';
};

const workflow: Exercise = {
  instruction: 'Mission finale : publiez une page préparée par une IA, de la branche à la fusion, en la relisant au passage.',
  hint: HINT,
  steps: [
    {
      instruction: 'Vous êtes dans `~/projets`. Créez la branche `feature/contact` et placez-vous dessus.',
      hint: 'La commande de Git qui change de branche, avec l\'option qui la crée.',
      check: ({ state }) => state.git?.branch === FEATURE,
      warn: ({ state }) => (state.git?.refs && FEATURE in state.git.refs ? 'La branche existe, mais vous n\'êtes pas dessus : changez de branche.' : undefined),
    },
    {
      instruction: 'L\'IA a préparé `contact.html`, dans `~/ia`. Relisez cette page : une ligne n\'a rien à faire sur un site public.',
      hint: 'La commande qui affiche un fichier. Depuis le projet, le dossier `ia` est à côté : remontez d\'un cran avec deux points.',
      check: (ctx) => showed(ctx, PAGE[1]) || cleanPage(repoFile(ctx.state, 'contact.html')),
      warn: ({ state }) => lost(state, 'contact.html', PAGE[1]),
    },
    {
      instruction: 'Une clé d\'accès, dans un commentaire que tout visiteur peut lire. Créez `contact.html` dans le projet, sans cette ligne.',
      hint: 'La recherche qui garde toutes les lignes sauf celles qui contiennent un mot, puis le chevron et le nom du fichier.',
      hintByEnv: { windows: 'Affichez le fichier, gardez les lignes qui ne contiennent pas un mot, puis envoyez le résultat dans le nouveau fichier.' },
      check: ({ state }) => cleanPage(repoFile(state, 'contact.html')),
      warn: ({ state }) => keyCommitted(state) ?? pageWarn(state),
    },
    {
      instruction: 'Git ne connaît pas encore ce nouveau fichier. Préparez-le pour le prochain commit.',
      hint: 'La commande de Git qui ajoute, puis le nom du fichier.',
      check: ({ state }) => cleanPage(state.git?.index?.['contact.html']) && !keyCommitted(state),
      warn: ({ command, lines, state }) =>
        keyCommitted(state) ?? pageWarn(state) ??
        (/^git\s+commit\b/.test(command.trim()) && NOTHING_RECORDED.test(printed(lines)) ? 'Rien n\'est enregistré : préparez d\'abord la page, puis refaites le commit.' : undefined) ??
        (/api-key/i.test(state.git?.index?.['contact.html'] ?? '') ? 'Git a gardé l\'ancienne version de la page, avec la clé : préparez-la de nouveau.' : undefined),
    },
    {
      instruction: 'Enregistrez la page dans un commit, sur votre branche.',
      hint: 'La commande de Git qui enregistre, avec un message entre guillemets qui dit ce qui change.',
      check: ({ state }) => cleanPage(committed(state, 'contact.html', FEATURE)) && !keyCommitted(state),
      warn: ({ command, lines, state }) =>
        keyCommitted(state) ?? pageWarn(state) ??
        (cleanPage(committed(state, 'contact.html'))
          ? 'Le commit est parti sur `main`, pas sur votre branche. Cliquez sur « Réinitialiser » pour recommencer.'
          : /^git\s+commit\b/.test(command.trim()) && NOTHING_RECORDED.test(printed(lines)) ? 'Rien n\'est enregistré : préparez d\'abord la page, puis refaites le commit.' : undefined),
    },
    {
      instruction: 'La page est prête. Pour la publier, revenez d\'abord sur `main` : c\'est elle qui va la recevoir.',
      hint: 'La commande de l\'étape 1, sans l\'option qui crée une branche.',
      check: ({ state }) => state.git?.branch === 'main',
    },
    {
      instruction: 'La page a disparu du dossier ? C\'est normal, `main` ne l\'a pas encore. Fusionnez votre branche.',
      hint: 'La commande de Git qui fusionne, suivie du nom de la branche à recevoir.',
      check: ({ state }) => cleanPage(committed(state, 'contact.html')) && branchContains(state, 'main', state.git?.refs?.[FEATURE] ?? state.git?.refs?.main) && !keyCommitted(state),
      warn: ({ command, state }) =>
        keyCommitted(state) ??
        (/^git\s+merge\b/.test(command.trim()) && state.git?.branch !== 'main' ? 'Vous êtes encore sur votre branche : la fusion se fait depuis `main`.' : undefined) ??
        (state.git?.refs && !(FEATURE in state.git.refs) ? 'La branche a été supprimée avant la fusion, et la page avec elle. Cliquez sur « Réinitialiser » pour recommencer.' : undefined),
    },
  ],
  setup: pageFromAi,
  successMessage: 'Félicitations ! Brancher, relire, corriger, enregistrer, fusionner : vous avez mené un travail avec une IA sans jamais lui laisser les clés. Les modules du développeur sont terminés.',
};

export const iaPratiquer = { debug, securite, claudeCli, metiers, posture, workflow };
