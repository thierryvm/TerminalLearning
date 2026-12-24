/**
 * Final missions of Redirection and Variables: the result is asked,
 * never the command. English in i18n/lessons/missions-2.ts, places in missionsSetup.ts.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { homeFileContent, printed, printedError } from '../exerciseSteps';
import { DESK, MONDAY, scriptDesk, TILL, tillLogs, TUESDAY } from '../missionsSetup';
import { output, typedByHand } from './offensiveChecks';

const rows = (text: string | undefined): string[] => (text ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
/** Every line wanted is there, whatever `grep` or `Select-String` writes in front of it (`lundi.log:`). */
const holds = (found: string[], wanted: readonly string[]): boolean => wanted.every((w) => found.some((l) => l.endsWith(w)));

const LOGS = [...MONDAY, ...TUESDAY];
const FAULTS = LOGS.filter((l) => l.includes('ERREUR'));
const READER = LOGS.filter((l) => l.includes('lecteur de carte'));
const till = (state: TerminalState, name: string): string | undefined => homeFileContent(state, TILL, name);
const logsLost = ({ state }: ExerciseCheckContext): string | undefined =>
  till(state, 'lundi.log')?.trimEnd() === MONDAY.join('\n') && till(state, 'mardi.log')?.trimEnd() === TUESDAY.join('\n')
    ? undefined : 'Un journal de la caisse n\'est plus celui du départ : une redirection a pu l\'écraser. Cliquez sur « Réinitialiser » pour le retrouver.';
const faultLines = (state: TerminalState): string[] => rows(till(state, 'erreurs.txt')).filter((l) => l.includes('ERREUR'));
const faultsKept = (state: TerminalState): boolean => faultLines(state).length === FAULTS.length && holds(faultLines(state), FAULTS);
const emptyList = ({ command, lines }: ExerciseCheckContext): string => (printedError(lines) ? 'La commande a échoué, et `>` a quand même créé un fichier vide. Lisez le message d\'erreur.'
  : /erreur\b(?!s\.txt)/.test(command) ? 'Le fichier est vide : les journaux écrivent le mot en majuscules.' : 'Le fichier est vide : rien n\'a été trouvé. Relisez le mot cherché et le nom des journaux.');
const totalAdded = (state: TerminalState): boolean => rows(till(state, 'erreurs.txt')).some((l) => !l.includes('ERREUR') && /(^|\D)4(\D|$)/.test(l));

export const missionRedirection: Lesson = {
  id: 'mission-redirection',
  title: 'Mission — Les pannes de la caisse',
  description: 'Sans commande donnée : filtrez, comptez, rassemblez et gardez une trace',
  blocks: [
    {
      type: 'text',
      content:
        'Dernière leçon du module, sans commande donnée. La caisse d\'un magasin écrit un journal par jour. Le réparateur passe demain : il lui faut la liste des pannes, leur nombre, et rien d\'autre. Dans ces journaux, une panne est une ligne qui contient le mot `ERREUR`.',
    },
    {
      type: 'info',
      content:
        'Avant chaque commande, posez-vous deux questions : qu\'est-ce qui doit rester à l\'écran, et qu\'est-ce qui doit partir dans un fichier ? Les résultats et les erreurs voyagent par deux sorties différentes : on peut les envoyer à deux endroits.',
    },
    {
      type: 'warning',
      content: 'Un seul `>` remplace tout le contenu du fichier, sans demander. Pour ajouter à la suite, il en faut deux.',
    },
  ],
  exercise: {
    instruction: 'Préparez la liste du réparateur à partir de `lundi.log` et `mardi.log`. Aucune commande n\'est donnée.',
    hint: 'Chaque étape donne une piste, pas la commande.',
    mission: true,
    setup: tillLogs,
    steps: [
      {
        instruction: 'Écrivez dans `erreurs.txt` les lignes `ERREUR` des deux journaux, et seulement celles-là.',
        hint: 'La commande qui cherche un mot accepte plusieurs fichiers. Sa sortie part ensuite dans un fichier.',
        check: ({ state }) => faultsKept(state) && rows(till(state, 'erreurs.txt')).length === FAULTS.length,
        warn: (ctx) => logsLost(ctx) ?? (till(ctx.state, 'erreurs.txt') !== undefined && !rows(till(ctx.state, 'erreurs.txt')).length ? emptyList(ctx)
          : faultLines(ctx.state).length > 0 && !faultsKept(ctx.state) ? 'Il doit y avoir quatre lignes, deux par jour. Relisez `erreurs.txt` : vérifiez que les deux journaux y sont, une seule fois chacun.' : undefined),
      },
      {
        instruction: 'Ajoutez à la fin de `erreurs.txt` le nombre de pannes, sans perdre la liste.',
        hint: 'Comptez les lignes avec une commande, et envoyez le résultat à la suite du fichier : deux chevrons, pas un.',
        check: ({ state }) => faultsKept(state) && totalAdded(state),
        warn: (ctx) => logsLost(ctx) ?? (!faultsKept(ctx.state) ? 'La liste des pannes a disparu : un seul chevron remplace tout le fichier. Refaites la liste, puis ajoutez le nombre à la suite.'
          : rows(till(ctx.state, 'erreurs.txt')).length > FAULTS.length ? 'Quelque chose s\'est ajouté, mais pas le bon nombre : il y a quatre pannes en tout.' : undefined),
      },
      {
        instruction: 'Rassemblez `lundi.log`, `mardi.log` et `mercredi.log` dans `tout.txt`. Celui de mercredi n\'existe pas encore : son message d\'erreur doit aller dans `manque.txt`, pas à l\'écran.',
        hint: 'La commande qui affiche des fichiers en accepte trois. Deux redirections dans la même ligne : une pour la sortie normale, une pour la sortie d\'erreur, qui porte le numéro 2.',
        check: ({ state, lines }) => !printedError(lines) && holds(rows(till(state, 'tout.txt')), LOGS) && !/mercredi/.test(till(state, 'tout.txt') ?? '')
          && /mercredi\.log.*(No such file|does not exist)/s.test(till(state, 'manque.txt') ?? ''),
        warn: (ctx) => logsLost(ctx) ?? (till(ctx.state, 'mercredi.log') !== undefined ? 'Vous avez créé `mercredi.log` : la caisse ne l\'a pas encore écrit. Supprimez-le.'
          : /2>+\s*(\/dev\/null|\$null)/i.test(ctx.command) ? 'Ce message-là est jeté. Le réparateur veut le lire : envoyez-le dans `manque.txt`.'
          : /mercredi\.log.*(No such file|does not exist)/s.test(till(ctx.state, 'tout.txt') ?? '') ? 'Le message d\'erreur est parti dans `tout.txt`, avec le reste. Il lui faut son propre fichier.'
          : /mercredi\.log.*(No such file|does not exist)/s.test(printed(ctx.lines)) ? 'Le message d\'erreur s\'affiche encore : `>` ne détourne que la sortie normale.' : undefined),
      },
      {
        instruction: 'Le réparateur est au téléphone : affichez les trois pannes du `lecteur de carte`, et gardez-les en même temps dans `lecteur.txt`.',
        hint: 'Cherchez le nom de l\'appareil, puis passez le résultat à la commande en forme de T.',
        check: (ctx) => !typedByHand(ctx.command) && [rows(till(ctx.state, 'lecteur.txt')), rows(output(ctx.lines))].every((l) => l.length === READER.length && holds(l, READER)),
        warn: (ctx) => logsLost(ctx) ?? (holds(rows(till(ctx.state, 'lecteur.txt')), READER) && !output(ctx.lines) ? 'Les pannes sont dans le fichier, mais rien ne s\'est affiché : une redirection vide l\'écran. Une commande sait faire les deux.' : undefined),
      },
    ],
    successMessage: 'Mission accomplie : la liste, le nombre, les journaux réunis et une trace de ce qui manque. Vous savez maintenant envoyer chaque résultat au bon endroit.',
  },
};

const SCRIPT = (env: string): string => (env === 'windows' ? 'bilan.ps1' : 'bilan.sh');
const script = ({ state, env }: ExerciseCheckContext): string => homeFileContent(state, DESK, SCRIPT(env)) ?? '';
/** The script asks for the variable: no team is written in it. */
const readsTeam = (ctx: ExerciseCheckContext): boolean => (ctx.env === 'windows' ? /\$(\{env:EQUIPE\}|env:EQUIPE\b)/i : /\$(\{EQUIPE\b|EQUIPE\b)/).test(script(ctx)) && !/compta|ventes/i.test(script(ctx));
/** Text in single quotes is printed as typed, unless double quotes surround it. */
const literal = (ctx: ExerciseCheckContext): boolean => !/\$(\{?env:|\{)?EQUIPE\b/i.test(script(ctx).replace(/"[^"]*"|'[^']*'/g, (m) => (m[0] === '"' ? m : '')));
const printsText = (ctx: ExerciseCheckContext): boolean => (ctx.env === 'windows' ? /(^|[;{])\s*(write-output|write-host|write|echo|["$])/im : /(^|[;&|])\s*(echo|printf|cat)\b/m).test(script(ctx));
const badScript = (ctx: ExerciseCheckContext): string | undefined => {
  if (homeFileContent(ctx.state, DESK, SCRIPT(ctx.env)) === undefined) return homeFileContent(ctx.state, SCRIPT(ctx.env)) !== undefined ? 'Le script est dans votre dossier personnel. Sa place est dans `~/bilan` : déplacez-le.' : undefined;
  if (!readsTeam(ctx)) return undefined;
  return !printsText(ctx) ? 'Rien, dans votre script, ne demande d\'afficher un texte : il manque la commande qui écrit à l\'écran.'
    : literal(ctx) ? 'Dans le script, la variable est entre apostrophes : elle s\'afficherait telle quelle. À cet endroit, il faut des guillemets doubles.' : undefined;
};
const hardWritten = (ctx: ExerciseCheckContext): string | undefined => (/compta|ventes/i.test(script(ctx))
  ? 'Le nom de l\'équipe est écrit en dur dans le script. Entre guillemets doubles, le terminal remplace la variable avant d\'écrire : entourez votre ligne d\'apostrophes.' : undefined);
const reports = (ctx: ExerciseCheckContext, team: string): boolean => readsTeam(ctx) && /bilan/i.test(ctx.command) && !typedByHand(ctx.command) && new RegExp(`bilan de ${team}\\b`, 'i').test(output(ctx.lines));
const blocked = (ctx: ExerciseCheckContext): string | undefined => {
  if (/running scripts is disabled/.test(printed(ctx.lines))) return 'Windows refuse les scripts sur ce poste. Autorisez les vôtres : la première leçon sur les scripts montre comment.';
  return /Permission denied/.test(printed(ctx.lines)) ? 'Le fichier existe, mais il n\'a pas encore le droit d\'être lancé. Donnez-le-lui, ou passez le fichier à `bash`.' : undefined;
};
const team = ({ state, env }: ExerciseCheckContext): string | undefined => Object.entries(state.envVars).find(([k]) => (env === 'windows' ? k.toUpperCase() : k) === 'EQUIPE')?.[1];
const keptHere = ({ state, command }: ExerciseCheckContext): boolean => state.shellVars?.EQUIPE !== undefined || /^\$EQUIPE\s*=/i.test(command.trim());
/** The files each terminal reads when it opens; the first one holds the settings of the start. */
const STARTUP: Record<string, string[]> = { linux: ['.bashrc'], macos: ['.zshrc', '.zprofile', '.zshenv'] };
const OTHER_STARTUP = ['.bashrc', '.bash_profile', '.profile', '.zshrc', '.zprofile', '.zshenv'];
const PROFILE = ['Documents', 'PowerShell', 'Microsoft.PowerShell_profile.ps1'];
const startupTexts = (state: TerminalState, env: string): string[] =>
  (env === 'windows' ? [homeFileContent(state, ...PROFILE)] : STARTUP[env].map((f) => homeFileContent(state, f))).map((t) => t ?? '');
const KEPT_LINE = /^\s*(alias ll=|Set-Alias ll )/m;
const forGood = (state: TerminalState, env: string): boolean => startupTexts(state, env).some((t) =>
  (env === 'windows' ? /^\s*\$env:EQUIPE\s*=\s*(["'])ventes\1\s*(#.*)?$/im : /^\s*(export\s+EQUIPE=(["']?)ventes\2|EQUIPE=(["']?)ventes\3\s*[;\n]\s*export\s+EQUIPE)\s*;?\s*(#.*)?$/m).test(t));
/** The settings that were there are still in their own file. */
const settingsKept = (state: TerminalState, env: string): boolean => KEPT_LINE.test(startupTexts(state, env)[0]);
const misplaced = (state: TerminalState, env: string): string | undefined => (OTHER_STARTUP.some((f) => homeFileContent(state, DESK, f) !== undefined) ? 'Le fichier que vous avez écrit est dans `bilan`. Celui que le terminal lit est dans votre dossier personnel.'
  : env !== 'windows' && OTHER_STARTUP.some((f) => !STARTUP[env].includes(f) && /EQUIPE/.test(homeFileContent(state, f) ?? '')) ? 'La ligne est dans un fichier que votre terminal ne lit pas à chaque ouverture. Regardez lequel vous avez ouvert dans la leçon sur la configuration.' : undefined);

export const missionVariables: Lesson = {
  id: 'mission-variables',
  title: 'Mission — Un script pour toutes les équipes',
  description: 'Sans commande donnée : une variable, un script qui la lit, et un réglage qui reste',
  blocks: [
    {
      type: 'text',
      content:
        'Dernière leçon du module, sans commande donnée. Chaque équipe de l\'entreprise demande son bilan. Écrire un script par équipe serait absurde : le vôtre lira le nom de l\'équipe dans une variable, et ne changera jamais.',
    },
    {
      type: 'info',
      content:
        'Un script est un autre programme. Il ne voit pas les variables ordinaires de votre terminal : seulement les variables **d\'environnement**, celles que vous transmettez.',
    },
    {
      type: 'tip',
      content:
        'Pour écrire un `$` dans un fichier sans que le terminal le remplace, entourez la ligne d\'apostrophes : `echo \'echo $HOME\' > essai.sh`. Avec des guillemets doubles, c\'est la valeur qui serait écrite.',
      contentByEnv: {
        windows: 'Pour écrire un `$` dans un fichier sans que PowerShell le remplace, entourez la ligne d\'apostrophes : `\'Write-Output $HOME\' > essai.ps1`. Avec des guillemets doubles, c\'est la valeur qui serait écrite.',
      },
    },
  ],
  exercise: {
    instruction: 'Écrivez un seul script qui sert à toutes les équipes. Aucune commande n\'est donnée.',
    hint: 'Chaque étape donne une piste, pas la commande.',
    mission: true,
    setup: scriptDesk,
    steps: [
      {
        instruction: 'Donnez la valeur `compta` à la variable `EQUIPE`, de façon que les programmes lancés ici la voient aussi.',
        hint: 'Une variable ordinaire reste dans votre terminal. Un mot placé devant la transmet aux programmes.',
        hintByEnv: { windows: 'Le nom de la variable commence par un préfixe de trois lettres et deux points, juste après le dollar. La valeur va entre guillemets.' },
        check: (ctx) => team(ctx) === 'compta',
        warn: (ctx) => (team(ctx) !== undefined ? 'La variable est transmise, mais elle ne vaut pas `compta`, en minuscules.' : keptHere(ctx) ? 'La variable existe, mais elle reste dans votre terminal : un script ne la verrait pas.' : undefined),
      },
      {
        instruction: 'Dans `~/bilan`, écrivez le script `bilan.sh`. Il affiche `Bilan de`, puis la valeur de `EQUIPE`, qu\'il va lire dans la variable.',
        instructionByEnv: { windows: 'Dans `~\\bilan`, écrivez le script `bilan.ps1`. Il affiche `Bilan de`, puis la valeur de `EQUIPE`, qu\'il va lire dans la variable d\'environnement.' },
        hint: 'Une seule ligne suffit : la commande qui affiche un texte, envoyée dans le fichier. Le conseil de la leçon explique quels guillemets choisir.',
        check: (ctx) => readsTeam(ctx) && !badScript(ctx),
        warn: (ctx) => hardWritten(ctx) ?? badScript(ctx),
      },
      {
        instruction: 'Lancez votre script : il doit répondre `Bilan de compta`.',
        hint: 'Rendez le fichier exécutable et appelez-le par son chemin, ou donnez-le à `bash`.',
        hintByEnv: { windows: 'Un script s\'appelle par son chemin, même s\'il est juste ici. Si Windows refuse, réglez la politique d\'exécution pour votre compte.' },
        check: (ctx) => reports(ctx, 'compta'),
        warn: (ctx) => hardWritten(ctx) ?? blocked(ctx) ?? (/^compta$/m.test(output(ctx.lines)) && /bilan/i.test(output(ctx.lines)) ? 'Tout est là, mais sur des lignes séparées. Mettez le texte et la variable dans une seule paire de guillemets doubles.' : /bilan de\s*$/im.test(output(ctx.lines)) ? 'Le script répond, mais sans nom : il ne reçoit pas la variable. Vérifiez comment vous l\'avez créée, et son nom exact.' : undefined),
      },
      {
        instruction: 'Au tour de l\'équipe `ventes`. Sans toucher au script, obtenez `Bilan de ventes`.',
        hint: 'Seule la variable change. Puis relancez.',
        check: (ctx) => reports(ctx, 'ventes'),
        warn: (ctx) => hardWritten(ctx) ?? blocked(ctx),
      },
      {
        instruction: 'Vous passez définitivement aux ventes. Faites que `EQUIPE` vaille `ventes` à chaque ouverture du terminal, sans perdre vos autres réglages.',
        hint: 'Le fichier lu à chaque ouverture est dans votre dossier personnel, et son nom commence par un point. Ajoutez-lui la ligne, à la suite.',
        hintByEnv: { windows: 'PowerShell garde le chemin de ce fichier dans une variable. Ajoutez-lui la ligne, à la suite, entre apostrophes.' },
        check: ({ state, env }) => forGood(state, env) && settingsKept(state, env),
        warn: ({ state, env }) => {
          const texts = startupTexts(state, env);
          if (!settingsKept(state, env)) return 'Vos autres réglages ont disparu du fichier : un seul chevron remplace tout. Cliquez sur « Réinitialiser » pour les retrouver.';
          return texts.some((t) => /EQUIPE|(compta|ventes)["']?\s*=/i.test(t)) ? 'La ligne est dans le fichier, mais elle ne fera pas ce que vous voulez. Relisez-la : elle doit être écrite comme celle que vous taperiez pour transmettre la variable.' : misplaced(state, env);
        },
      },
    ],
    successMessage: 'Mission accomplie : un script, autant d\'équipes que vous voulez, et un réglage qui survit à la fermeture du terminal. C\'est ainsi que l\'on configure un vrai logiciel : le code ne change pas, son environnement si.',
  },
};
