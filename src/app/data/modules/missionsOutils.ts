/**
 * Final missions of Redirection, Variables and Réseau: the result is asked,
 * never the command. English in i18n/lessons/missions-2.ts, places in missionsSetup.ts.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { homeDirExists, homeFileContent, inHomeDir, printed, printedError } from '../exerciseSteps';
import { clubSite, DESK, MONDAY, scriptDesk, SITE, TILL, tillLogs, TUESDAY } from '../missionsSetup';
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
        warn: (ctx) => logsLost(ctx) ?? (till(ctx.state, 'erreurs.txt') !== undefined && !rows(till(ctx.state, 'erreurs.txt')).length ? 'Le fichier est vide : les journaux écrivent le mot en majuscules.'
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
        warn: (ctx) => logsLost(ctx) ?? (/mercredi\.log.*(No such file|does not exist)/s.test(till(ctx.state, 'tout.txt') ?? '') ? 'Le message d\'erreur est parti dans `tout.txt`, avec le reste. Il lui faut son propre fichier.'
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
const hardWritten = (ctx: ExerciseCheckContext): string | undefined => (/compta|ventes/i.test(script(ctx))
  ? 'Le nom de l\'équipe est écrit en dur dans le script. Entre guillemets doubles, le terminal remplace la variable avant d\'écrire : entourez votre ligne d\'apostrophes.' : undefined);
const reports = (ctx: ExerciseCheckContext, team: string): boolean => readsTeam(ctx) && /bilan/i.test(ctx.command) && !typedByHand(ctx.command) && new RegExp(`bilan de ${team}\\b`, 'i').test(output(ctx.lines));
const blocked = (ctx: ExerciseCheckContext): string | undefined => {
  if (/running scripts is disabled/.test(printed(ctx.lines))) return 'Windows refuse les scripts sur ce poste. Autorisez les vôtres : la première leçon sur les scripts montre comment.';
  return /Permission denied/.test(printed(ctx.lines)) ? 'Le fichier existe, mais il n\'a pas encore le droit d\'être lancé. Donnez-le-lui, ou passez le fichier à `bash`.' : undefined;
};
const STARTUP = ['.bashrc', '.bash_profile', '.profile', '.zshrc', '.zprofile', '.zshenv'];
const PROFILE = ['Documents', 'PowerShell', 'Microsoft.PowerShell_profile.ps1'];
const startupTexts = (state: TerminalState, env: string): string[] =>
  (env === 'windows' ? [homeFileContent(state, ...PROFILE)] : STARTUP.map((f) => homeFileContent(state, f))).filter((t): t is string => t !== undefined);
const KEPT_LINE = /^\s*(alias ll=|Set-Alias ll )/m;
const forGood = (state: TerminalState, env: string): boolean => startupTexts(state, env).some((t) =>
  (env === 'windows' ? /^\s*\$env:EQUIPE\s*=\s*(["'])ventes\1\s*(#.*)?$/im : /^\s*export\s+EQUIPE=(["']?)ventes\1\s*(#.*)?$/m).test(t));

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
        check: ({ state }) => state.envVars.EQUIPE === 'compta',
        warn: ({ state, command }) => (state.shellVars?.EQUIPE !== undefined || /^\$EQUIPE\s*=/i.test(command.trim()) ? 'La variable existe, mais elle reste dans votre terminal : un script ne la verrait pas.' : undefined),
      },
      {
        instruction: 'Dans `~/bilan`, écrivez le script `bilan.sh`. Il affiche `Bilan de`, puis la valeur de `EQUIPE`, qu\'il va lire dans la variable.',
        instructionByEnv: { windows: 'Dans `~\\bilan`, écrivez le script `bilan.ps1`. Il affiche `Bilan de`, puis la valeur de `EQUIPE`, qu\'il va lire dans la variable d\'environnement.' },
        hint: 'Une seule ligne suffit : la commande qui affiche un texte, envoyée dans le fichier. Le conseil de la leçon explique quels guillemets choisir.',
        check: readsTeam,
        warn: hardWritten,
      },
      {
        instruction: 'Lancez votre script : il doit répondre `Bilan de compta`.',
        hint: 'Rendez le fichier exécutable et appelez-le par son chemin, ou donnez-le à `bash`.',
        hintByEnv: { windows: 'Un script s\'appelle par son chemin, même s\'il est juste ici. Si Windows refuse, réglez la politique d\'exécution pour votre compte.' },
        check: (ctx) => reports(ctx, 'compta'),
        warn: (ctx) => hardWritten(ctx) ?? blocked(ctx) ?? (/bilan de\s*$/im.test(output(ctx.lines)) ? 'Le script répond, mais sans nom : il ne reçoit pas la variable. Vérifiez comment vous l\'avez créée, et son nom exact.' : undefined),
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
        check: ({ state, env }) => forGood(state, env) && startupTexts(state, env).some((t) => KEPT_LINE.test(t)),
        warn: ({ state, env }) => {
          const texts = startupTexts(state, env);
          if (!texts.some((t) => KEPT_LINE.test(t))) return 'Vos autres réglages ont disparu du fichier : un seul chevron remplace tout. Cliquez sur « Réinitialiser » pour les retrouver.';
          return texts.some((t) => /EQUIPE|(compta|ventes)["']?\s*=/i.test(t)) ? 'La ligne est dans le fichier, mais elle ne fera pas ce que vous voulez. Relisez-la : elle doit être écrite comme celle que vous taperiez pour transmettre la variable.' : undefined;
        },
      },
    ],
    successMessage: 'Mission accomplie : un script, autant d\'équipes que vous voulez, et un réglage qui survit à la fermeture du terminal. C\'est ainsi que l\'on configure un vrai logiciel : le code ne change pas, son environnement si.',
  },
};

const HOST = 'serveur.example.com';
const ADDRESS = '93.184.216.34';
const siteLost = ({ state }: ExerciseCheckContext): string | undefined => (homeDirExists(state, SITE) && ['index.html', 'agenda.html'].every((f) => homeFileContent(state, SITE, f) !== undefined)
  ? undefined : 'Le dossier `site-club` n\'est plus complet. Cliquez sur « Réinitialiser » pour le retrouver.');
/** scp (or rsync) of the whole folder, to the right place, and it went through. */
const siteSent = ({ command, state, lines }: ExerciseCheckContext): boolean =>
  !printedError(lines) && /^\s*(scp\b.*\s-[a-zA-Z0-9]*r|rsync\b.*\s-[a-zA-Z]*[ar])/.test(command) && /\s["']?(user@)?serveur\.example\.com:\/var\/www\/?(site-club\/?)?["']?\s*$/.test(command)
  && (/site-club/.test(command.replace(/\S+$/, '')) || inHomeDir(state, SITE));

export const missionReseau: Lesson = {
  id: 'mission-mise-en-ligne',
  title: 'Mission — Mettre un site en ligne',
  description: 'Sans commande donnée : vérifiez le serveur, complétez le site, envoyez-le',
  blocks: [
    {
      type: 'text',
      content:
        'Dernière leçon du module, sans commande donnée. Le club de lecture a un site tout prêt, dans `site-club`, et un serveur qui l\'attend. Il manque le logo, et personne n\'a encore vérifié que le serveur répond.',
    },
    {
      type: 'info',
      content:
        'On avance toujours du plus simple au plus précis : la machine répond-elle ? Quelle est son adresse ? Le site web répond-il ? Si une étape échoue, inutile de tenter la suivante : la panne est là.',
    },
    {
      type: 'tip',
      content: 'Une page peut exister sans qu\'on veuille la télécharger. Demander seulement ses en-têtes suffit pour lire le code de réponse : 200 veut dire que tout va bien, 404 que la page n\'existe pas.',
    },
  ],
  exercise: {
    instruction: 'Vérifiez `serveur.example.com`, complétez `site-club`, puis envoyez-le. Aucune commande n\'est donnée.',
    hint: 'Chaque étape donne une piste, pas la commande.',
    mission: true,
    setup: clubSite,
    steps: [
      {
        instruction: 'Le serveur `serveur.example.com` répond-il ?',
        hint: 'La commande porte le nom du bruit d\'un sonar. Sous Linux et macOS, limitez le nombre d\'essais.',
        hintByEnv: { windows: 'La commande porte le nom du bruit d\'un sonar.' },
        check: ({ command, lines }) => command.includes(HOST) && !typedByHand(command) && /(^|\D)0(\.0)?% (packet )?loss|\bSuccess\b|PingSucceeded\s*:\s*True|^\s*True\s*$/m.test(printed(lines)),
      },
      {
        instruction: 'Trouvez l\'adresse IP de ce serveur, et notez-la dans un fichier `adresse.txt` de votre dossier personnel.',
        hint: 'Une commande interroge l\'annuaire des noms. Sa sortie peut partir dans un fichier, ou vous pouvez y écrire l\'adresse vous-même.',
        check: ({ state }) => (homeFileContent(state, 'adresse.txt') ?? '').includes(ADDRESS),
        warn: ({ state }) => (homeFileContent(state, SITE, 'adresse.txt') !== undefined ? 'Le fichier est dans `site-club` : il partirait avec le site. Mettez-le dans votre dossier personnel.'
          : homeFileContent(state, 'adresse.txt') !== undefined ? 'Le fichier existe, mais l\'adresse du serveur n\'y est pas.' : undefined),
      },
      {
        instruction: 'La page `https://example.com` répond-elle bien ? Affichez son code de réponse, sans télécharger la page.',
        hint: 'Demandez seulement les en-têtes : une option d\'une lettre, en majuscule.',
        hintByEnv: { windows: 'Demandez seulement les en-têtes : la méthode s\'appelle Head. `curl.exe` a aussi une option pour cela.' },
        check: ({ command, lines }) => /example\.com/.test(command) && !typedByHand(command) && !printedError(lines) && /^HTTP\/[\d.]+ 200|StatusCode\s*:\s*200|^\s*200\s*$/m.test(printed(lines)),
      },
      {
        instruction: 'Il manque le logo. Téléchargez `https://example.com/logo.png` dans le dossier `site-club`, sous le nom `logo.png`.',
        hint: 'Entrez d\'abord dans le dossier, ou donnez le chemin complet du fichier à écrire. Il y a une option pour garder le nom d\'origine, et une autre pour le choisir.',
        hintByEnv: { windows: 'Le paramètre OutFile reçoit le chemin du fichier à écrire.' },
        check: ({ state }) => Boolean(homeFileContent(state, SITE, 'logo.png')),
        warn: (ctx) => siteLost(ctx) ?? (homeFileContent(ctx.state, 'logo.png') ? 'Le logo est téléchargé, mais dans votre dossier personnel. Déplacez-le dans `site-club`.' : undefined),
      },
      {
        instruction: 'Tout est prêt. Envoyez le dossier `site-club` entier sur le serveur, dans `/var/www`. Votre compte là-bas s\'appelle `user`.',
        hint: 'La copie passe par SSH : la source, puis le compte, l\'arobase, le serveur, deux points et le dossier d\'arrivée. Pour un dossier entier, il faut une option.',
        check: siteSent,
        warn: (ctx) => siteLost(ctx) ?? (/is not a regular file/.test(printed(ctx.lines)) ? 'Un dossier ne part pas comme un fichier : demandez une copie de tout ce qu\'il contient.'
          : /^\s*(scp|rsync)\b/.test(ctx.command) && !printedError(ctx.lines) ? 'Quelque chose est parti, mais pas ce qui était demandé. Relisez la source (`site-club`, en entier) et la destination (`/var/www` sur `serveur.example.com`).' : undefined),
      },
    ],
    successMessage: 'Mission accomplie : le serveur répond, le site est complet et il est en ligne. C\'est le trajet que suit chaque mise en ligne faite à la main.',
  },
};
