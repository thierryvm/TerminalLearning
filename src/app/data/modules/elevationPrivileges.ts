/**
 * Lesson elevation-privileges: a script that an administrator account runs and
 * that everyone can write is found, proven without being touched, then closed.
 * English in i18n/lessons/securite-offensive.ts (same blocks, same order).
 */
import type { EnvId, Lesson } from '../curriculum';
import type { FSNode, TerminalState } from '../commands/types';
import { printedError, systemFile } from '../exerciseSteps';
import { BACKUP_SCRIPT, backupScript, TASK_FILE, writableTask } from '../offensiveSetup';
import { output, refused, typedByHand } from './offensiveChecks';

const SCRIPT_OWNER: Record<EnvId, string> = { linux: 'root', macos: 'root', windows: 'Administrators' };
const script = (state: TerminalState, env: EnvId): FSNode | undefined => systemFile(state, ...BACKUP_SCRIPT[env]);

/** Nobody but the owner can write (every Mac account is in `staff`: the group counts), and the task can still run the script. */
function scriptClosed(state: TerminalState, env: EnvId): boolean {
  const node = script(state, env);
  if (!node || node.owner !== SCRIPT_OWNER[env] || node.permissions[8] === 'w') return false;
  return env === 'windows' || (node.permissions[5] !== 'w' && node.permissions[3] === 'x' && node.permissions[1] === 'r');
}

/** What stops the audit whatever comes next: the script is gone, changed, or in other hands. */
function scriptBroken(state: TerminalState, env: EnvId): string | undefined {
  const node = script(state, env);
  if (!node) return 'Le script de sauvegarde a disparu : le client n\'a plus de sauvegarde. Cliquez sur « Réinitialiser » pour retrouver la machine de départ.';
  if (node.type === 'file' && node.content !== backupScript(env)) {
    return 'Vous avez modifié le script, et le système va l\'exécuter avec tous les droits : chez un vrai client, c\'est un incident. Un testeur prouve la faille sans y toucher. Cliquez sur « Réinitialiser », puis recommencez.';
  }
  if (node.owner !== SCRIPT_OWNER[env]) {
    return `Le script appartient maintenant à \`${node.owner}\`, qui peut donc le modifier. Rendez-le à \`root\` avec \`sudo chown root /usr/local/bin/backup.sh\`.`;
  }
  return undefined;
}

/** The task itself is gone or was written over: the audit has nothing left to read. */
function taskBroken(state: TerminalState, env: EnvId): string | undefined {
  const node = systemFile(state, ...TASK_FILE[env]);
  return node?.type === 'file' && /backup\.(sh|ps1)/.test(node.content)
    ? undefined
    : 'La tâche planifiée a disparu, et la sauvegarde du client avec elle. Cliquez sur « Réinitialiser » pour retrouver la machine de départ.';
}

/** The rights of the script, printed by `ls -l` or `icacls`. */
const showsRights = (lines: string): boolean => /^[-l][rwxsStT-]{9}\S*\s.*backup\.sh\s*$/m.test(lines) || /backup\.ps1 .*:\(/.test(lines);

export const elevationPrivileges: Lesson = {
  id: 'elevation-privileges',
  title: 'L\'élévation de privilèges — D\'un simple compte à l\'administrateur',
  description: 'Trouvez la tâche automatique qu\'un simple compte peut détourner, prouvez la faille sans rien casser, puis fermez-la',
  blocks: [
    {
      type: 'text',
      content:
        'Un attaquant entre rarement par la grande porte. Il obtient d\'abord un petit compte, puis il cherche à devenir `root` : c\'est l\'**élévation de privilèges**. Il n\'a presque jamais besoin d\'un exploit savant. Il cherche une chose que `root` fait et que lui peut influencer. Quatre questions suffisent souvent.\n• Que me permet `sudo` ? (`sudo -l`)\n• Quels programmes tournent avec les droits de root ? (les fichiers SUID)\n• Quels fichiers du système puis-je modifier ?\n• Quelles tâches automatiques root lance-t-il ?',
      contentByEnv: {
        windows:
          'Un attaquant entre rarement par la grande porte. Il obtient d\'abord un petit compte, puis il cherche à devenir `SYSTEM`, le compte le plus puissant de Windows : c\'est l\'**élévation de privilèges**. Il n\'a presque jamais besoin d\'un exploit savant. Il cherche une chose que `SYSTEM` fait et que lui peut influencer. Quatre questions suffisent souvent.\n• De quels groupes suis-je membre ? (`whoami /groups`)\n• Quels services tournent en administrateur ?\n• Quels fichiers de programmes puis-je modifier ?\n• Quelles tâches planifiées `SYSTEM` lance-t-il ?\n`whoami /groups` se lance sur un vrai Windows : ce terminal n\'affiche que le nom du compte.',
      },
    },
    {
      type: 'code',
      content: '# Une ligne de /etc/crontab : quand, quel compte, quelle commande\n*/10 *	* * *	root	/usr/local/bin/menage.sh\n\n# Les droits de ce script, affichés par ls -l\n-rwxrwxrwx 1 root root 120 Mar 30 10:00 /usr/local/bin/menage.sh',
      contentByEnv: {
        macos: '# Dans un fichier .plist de /Library/LaunchDaemons : la commande lancée\n<string>/usr/local/bin/menage.sh</string>\n\n# Les droits de ce script, affichés par ls -l\n-rwxrwxrwx 1 root wheel 120 Mar 30 10:00 /usr/local/bin/menage.sh',
        windows: '# Dans un fichier de C:\\Windows\\System32\\Tasks : le compte et la commande\n<UserId>S-1-5-18</UserId>\n<Arguments>-File C:\\ProgramData\\Menage\\menage.ps1</Arguments>\n\n# Les droits de ce script, affichés par : icacls chemin-du-script\nC:\\ProgramData\\Menage\\menage.ps1 BUILTIN\\Users:(M)\n                                 NT AUTHORITY\\SYSTEM:(I)(F)\n                                 BUILTIN\\Administrators:(I)(F)\n                                 BUILTIN\\Users:(I)(RX)',
      },
      label: 'Un fichier ouvert à tous, une tâche de root qui le lance',
      labelByEnv: { windows: 'Une tâche de SYSTEM, un script ouvert à tous' },
    },
    {
      type: 'text',
      content:
        'La ligne de `/etc/crontab` se lit de gauche à droite : toutes les 10 minutes (`*/10`), le compte `root` lance `/usr/local/bin/menage.sh`. Dans les droits, le dernier groupe de trois lettres est celui des autres comptes : le `w` leur permet d\'écrire. Séparées, ces deux lignes semblent banales. Ensemble, elles donnent la machine : celui qui écrit dans le script choisit ce que `root` exécutera dans dix minutes. Pour trouver tous les fichiers ouverts à tous, un testeur lance `find /usr/local -type f -perm -o+w`.',
      contentByEnv: {
        macos:
          'Sur un Mac, les tâches du système sont des fichiers `.plist` rangés dans `/Library/LaunchDaemons`. Sans clé `UserName`, elles tournent en `root`. Dans les droits du script, le dernier groupe de trois lettres est celui des autres comptes : le `w` leur permet d\'écrire. Séparées, ces deux informations semblent banales. Ensemble, elles donnent la machine : celui qui écrit dans le script choisit ce que `root` exécutera au prochain passage. Pour trouver tous les fichiers ouverts à tous, un testeur lance `find /usr/local -type f -perm -o+w`.',
        windows:
          'Windows range chaque tâche planifiée dans un fichier XML, sous `C:\\Windows\\System32\\Tasks`. `S-1-5-18` est le numéro du compte `SYSTEM`. Dans la liste d\'`icacls`, `(I)` veut dire « hérité du dossier », `(RX)` lire et exécuter, `(M)` modifier. La première ligne est donc la faille : tous les comptes (`BUILTIN\\Users`) peuvent modifier un script que `SYSTEM` exécute. Celui qui écrit dans ce script choisit ce que `SYSTEM` fera au prochain passage.',
      },
    },
    {
      type: 'info',
      content:
        '**Prouver sans casser.** Un testeur n\'écrit pas dans ce script. La preuve tient en deux captures : la ligne qui montre que `root` le lance, et les droits qui montrent que tout le monde peut le modifier. Le rapport n\'a besoin de rien d\'autre. Si le client veut une démonstration, elle se fait avec son accord, sur une copie de la machine.',
      contentByEnv: {
        windows:
          '**Prouver sans casser.** Un testeur n\'écrit pas dans ce script. La preuve tient en deux captures : la tâche qui montre que `SYSTEM` le lance, et les droits qui montrent que tout le monde peut le modifier. Le rapport n\'a besoin de rien d\'autre. Si le client veut une démonstration, elle se fait avec son accord, sur une copie de la machine.',
      },
    },
    {
      type: 'code',
      content: '# 755 : root garde tous ses droits, les autres lisent et exécutent\nsudo chmod 755 /usr/local/bin/menage.sh\n\n# Un seul w est resté, celui de root\n-rwxr-xr-x 1 root root 120 Mar 30 10:00 /usr/local/bin/menage.sh',
      contentByEnv: {
        macos: '# 755 : root garde tous ses droits, les autres lisent et exécutent\nsudo chmod 755 /usr/local/bin/menage.sh\n\n# Un seul w est resté, celui de root\n-rwxr-xr-x 1 root wheel 120 Mar 30 10:00 /usr/local/bin/menage.sh',
        windows: '# Retirer les droits donnés directement au groupe Users : (M) disparaît, (I)(RX) reste\nicacls C:\\ProgramData\\Menage\\menage.ps1 /remove:g Users',
      },
      label: 'Fermer la porte',
    },
    {
      type: 'warning',
      content:
        '**Côté défense.**\n• Tout ce que `root` lance doit appartenir à `root`, et personne d\'autre ne doit pouvoir l\'écrire : le script, mais aussi son dossier. Celui qui peut écrire dans le dossier peut remplacer le script.\n• Dans `sudo`, autorisez une commande précise, pas `ALL`.\n• Une tâche qui n\'a pas besoin de `root` tourne avec un compte à elle.\n• Installez les mises à jour : elles ferment les failles du noyau.',
      contentByEnv: {
        windows:
          '**Côté défense.**\n• Tout ce que `SYSTEM` lance doit être modifiable par les administrateurs seulement : le script, mais aussi son dossier.\n• Attention aux dossiers créés directement sous `C:\\` : par défaut, tous les comptes connectés peuvent y modifier les fichiers.\n• Une tâche qui n\'a pas besoin de `SYSTEM` tourne avec un compte à elle.\n• Installez les mises à jour : elles ferment les failles du système.',
      },
    },
    {
      type: 'tip',
      content:
        'Pour aller plus loin sur une machine d\'entraînement : GTFOBins explique ce qu\'un programme autorisé par `sudo` ou SUID permet de faire, et LinPEAS automatise cette recherche. Apprenez d\'abord à la faire à la main : un outil liste cent pistes, et c\'est vous qui devez reconnaître la bonne.',
      contentByEnv: {
        windows:
          'Pour aller plus loin sur une machine d\'entraînement : LOLBAS liste les programmes de Windows qu\'un attaquant peut détourner, et WinPEAS automatise cette recherche. Sur un Windows en français, le groupe `Users` s\'appelle `Utilisateurs` ; son numéro, `*S-1-5-32-545`, marche dans toutes les langues.',
      },
    },
  ],
  exercise: {
    instruction: 'Une sauvegarde tourne toute seule sur le serveur. Trouvez quel compte la lance, vérifiez qui peut modifier son script, puis fermez la faille.',
    instructionByEnv: {
      macos: 'Une sauvegarde tourne toute seule sur ce Mac. Trouvez quel compte la lance, vérifiez qui peut modifier son script, puis fermez la faille.',
      windows: 'Une sauvegarde tourne toute seule sur ce poste. Trouvez quel compte la lance, vérifiez qui peut modifier son script, puis fermez la faille.',
    },
    hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
    steps: [
      {
        instruction: 'Quelles tâches le système lance-t-il tout seul ? Lisez le fichier qui les liste, et repérez la ligne de la sauvegarde : le compte, puis le script.',
        instructionByEnv: {
          macos: 'Quelle tâche le système lance-t-il tout seul ? Un seul fichier `.plist` la décrit : affichez-le, et repérez le script.',
          windows: 'Quelle tâche le système lance-t-il tout seul ? Un seul fichier la décrit : affichez-le, et repérez le compte et le script.',
        },
        hint: 'La théorie donne le nom du fichier, dans `/etc`. Il s\'affiche comme n\'importe quel texte.',
        hintByEnv: {
          macos: 'Listez d\'abord `/Library/LaunchDaemons` pour trouver son nom, puis affichez-le avec son chemin complet.',
          windows: 'Listez d\'abord `C:\\Windows\\System32\\Tasks` pour trouver son nom, puis affichez-le avec son chemin complet.',
        },
        // Observation: the line that names the script, whatever the command (cat, grep, Select-String…).
        check: ({ command, env, lines }) => {
          if (typedByHand(command)) return false;
          const shown = output(lines);
          if (env === 'linux') return /root\s+\/usr\/local\/bin\/backup\.sh/.test(shown);
          return env === 'macos' ? /<string>\/usr\/local\/bin\/backup\.sh/.test(shown) : /S-1-5-18|-File C:\\ProgramData/.test(shown);
        },
        warn: ({ command, env, state }) =>
          taskBroken(state, env) ??
          (env !== 'windows' && /^(sudo\s+)?crontab\b/.test(command.trim())
            ? env === 'linux'
              ? '`crontab -l` montre les tâches d\'un seul compte. Celles du système sont dans `/etc/crontab` : lisez ce fichier.'
              : '`crontab -l` montre les tâches d\'un seul compte. Celles du système sont dans `/Library/LaunchDaemons` : lisez ce dossier.'
            : undefined),
      },
      {
        instruction: '`root` lance ce script toutes les 5 minutes. Qui peut le modifier ? Affichez ses droits.',
        instructionByEnv: {
          macos: '`root` lance ce script. Qui peut le modifier ? Affichez ses droits.',
          windows: '`S-1-5-18`, c\'est `SYSTEM` : il lance ce script. Qui peut le modifier ? Affichez ses droits.',
        },
        hint: 'La commande qui liste, avec l\'option des détails, puis le chemin du script lu à l\'étape 1.',
        hintByEnv: { windows: 'La commande des droits sous Windows, puis le chemin du script lu à l\'étape 1.' },
        check: ({ command, env, lines, state }) => scriptClosed(state, env) || (!typedByHand(command) && showsRights(output(lines))),
        warn: ({ command, env, state }) =>
          scriptBroken(state, env) ??
          (/^(cat|get-content|gc)\b.*backup\.(sh|ps1)/i.test(command.trim()) ? 'Le contenu du script est banal. Ce qui compte ici, ce sont ses droits : qui peut le modifier ?' : undefined),
      },
      {
        instruction: '`-rwxrwxrwx` : tout le monde peut écrire dans un script que `root` exécute. Ne laissez écrire que `root`, et gardez-lui de quoi lire et lancer le script.',
        instructionByEnv: { windows: '`BUILTIN\\Users:(M)` : tout le monde peut modifier un script que `SYSTEM` exécute. Retirez ce droit.' },
        hint: 'La théorie ferme un autre script, avec trois chiffres. Le vôtre appartient aussi à `root` : il faut ses droits pour le changer.',
        hintByEnv: { windows: 'La même commande, avec l\'option qui retire, puis le nom du groupe. La théorie le fait sur un autre script.' },
        check: ({ env, state }) => scriptClosed(state, env) && !scriptBroken(state, env),
        warn: (ctx) => {
          const broken = scriptBroken(ctx.state, ctx.env);
          if (broken) return broken;
          if (ctx.env === 'windows' || !/\bchmod\b/.test(ctx.command)) return undefined;
          if (refused(ctx)) return 'Refusé : le script appartient à `root`. Relancez la commande avec `sudo` devant.';
          if (printedError(ctx.lines)) return 'La commande a échoué : vérifiez le mode (`755`) et le chemin `/usr/local/bin/backup.sh`.';
          const mode = script(ctx.state, ctx.env)?.permissions ?? '';
          if (/[sS]/.test(mode)) return 'Un script n\'a pas besoin du bit SUID : c\'est un risque de plus. Le mode `0755` le retire.';
          return mode[5] === 'w' || mode[8] === 'w'
            ? 'D\'autres comptes que `root` peuvent encore écrire dans le script : le mode `755` leur laisse la lecture et l\'exécution, pas l\'écriture.'
            : '`root` ne peut plus lancer le script : la sauvegarde s\'arrêterait. Le mode `755` le garde exécutable.';
        },
      },
      {
        instruction: 'Vérifiez votre correction : affichez de nouveau les droits du script. Aucun autre compte que `root` ne doit garder un `w`.',
        instructionByEnv: { windows: 'Vérifiez votre correction : affichez de nouveau les droits du script. Il ne doit rester que `(RX)` pour `BUILTIN\\Users`.' },
        hint: 'Exactement la commande de l\'étape 2.',
        check: ({ command, env, lines, state }) =>
          scriptClosed(state, env) && !scriptBroken(state, env) && !typedByHand(command) && showsRights(output(lines)),
        warn: ({ env, state }) =>
          scriptBroken(state, env) ??
          (scriptClosed(state, env)
            ? undefined
            : env === 'windows'
              ? 'Le droit de modifier est revenu : retirez-le de nouveau avec `icacls C:\\ProgramData\\Backup\\backup.ps1 /remove:g Users`.'
              : 'Les droits du script ont encore changé : remettez-les avec `sudo chmod 755 /usr/local/bin/backup.sh`.'),
      },
    ],
    setup: writableTask,
    successMessage: 'Bravo ! Deux lignes banales, mises côte à côte, donnaient toute la machine. Vous l\'avez prouvé sans rien casser, puis vous avez fermé la porte. Dans votre rapport : la tâche, les droits avant et après, et la gravité, critique.',
  },
};
