/**
 * Lesson durcir-une-machine: read the setting in force, change it, check again.
 * Linux and macOS close SSH to root and to passwords; Windows turns its
 * firewall on and keeps a trace of what it blocks.
 * English in i18n/lessons/securite-offensive-2.ts (same blocks, same order).
 */
import type { EnvId, ExerciseCheckContext, Lesson } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { firewallProfile } from '../commands/firewall';
import { sshdReadsFolder, sshdRefusal, sshdSetting } from '../commands/sshd';
import { printedError, systemFile } from '../exerciseSteps';
import { openMachine } from '../offensiveSetup2';
import { output, refused, typedByHand } from './offensiveChecks';

const rootClosed = (state: TerminalState): boolean => sshdSetting(state, 'permitrootlogin') === 'no';
const passwordsClosed = (state: TerminalState): boolean => sshdSetting(state, 'passwordauthentication') === 'no';
const publicProfile = (state: TerminalState) => firewallProfile(state, 'Public');
const firstDone = (state: TerminalState, env: EnvId): boolean => (env === 'windows' ? publicProfile(state).enabled : sshdReadsFolder(state) && rootClosed(state));
const bothDone = (state: TerminalState, env: EnvId): boolean =>
  firstDone(state, env) && (env === 'windows' ? publicProfile(state).logBlocked : passwordsClosed(state));

/** `sshd -T | grep PermitRootLogin`: nothing is printed, and nothing says why. */
const CAPITALS = /\bsshd\s+-T\b.*\bgrep\b(?!.*\s-\w*i).*(Permit[Rr]oot|permitRoot|Password[Aa]uth|passwordAuth)/;
const LOWER_CASE = 'SSH répond en minuscules, et `grep` en tient compte : écrivez le nom du réglage en minuscules.';

/** Unix: the configuration is gone, or `sshd` would refuse to start with it. */
function sshBroken(state: TerminalState, env: EnvId): string | undefined {
  if (env === 'windows') return undefined;
  if (!systemFile(state, 'etc', 'ssh', 'sshd_config')) {
    return 'Le fichier `/etc/ssh/sshd_config` a disparu : le service SSH ne démarrerait plus. Cliquez sur « Réinitialiser » pour retrouver la machine de départ.';
  }
  const refusal = sshdRefusal(state);
  if (!refusal) return sshdReadsFolder(state) ? undefined : 'La ligne `Include` du fichier principal a disparu : SSH ne lit plus le dossier `/etc/ssh/sshd_config.d`. Cliquez sur « Réinitialiser » pour retrouver la machine de départ.';
  return /^\/etc\/ssh\/sshd_config[ :]/.test(refusal)
    ? 'Une ligne de `/etc/ssh/sshd_config` est refusée : au prochain démarrage, SSH resterait fermé. On ne touche pas à ce fichier principal. Cliquez sur « Réinitialiser » pour le retrouver.'
    : 'Une ligne de la configuration est refusée : au prochain démarrage, SSH resterait fermé, et vous dehors. `sudo sshd -t` montre la ligne. Réécrivez le fichier avec `sudo tee`, sans `-a`.';
}

/** Unix: a line was written and SSH still does not say `no`. Why? */
function notApplied(ctx: ExerciseCheckContext, setting: RegExp): string | undefined {
  if (refused(ctx)) return 'Refusé : `>` est ouvert par votre shell, pas par `sudo`. Passez par `tee`, comme dans l\'exemple : `echo "…" | sudo tee`.';
  if (!setting.test(ctx.command) || !/\btee\b/.test(ctx.command)) return undefined;
  if (printedError(ctx.lines)) return 'Le fichier n\'a pas été écrit : vérifiez le chemin `/etc/ssh/sshd_config.d/10-durcir.conf`.';
  // `sshd_config(?!\.d)`: the line went to the main file, where the first value wins.
  if (!/sshd_config(?!\.d)/.test(ctx.command) && !systemFile(ctx.state, 'etc', 'ssh', 'sshd_config.d', '10-durcir.conf')) {
    return 'SSH ne voit pas ce réglage : vérifiez le dossier et le nom du fichier, `/etc/ssh/sshd_config.d/10-durcir.conf`.';
  }
  return 'SSH applique toujours l\'ancienne valeur : la première lue gagne. Réécrivez `/etc/ssh/sshd_config.d/10-durcir.conf` sans `-a`, avec `no` dès la première ligne.';
}

export const durcirUneMachine: Lesson = {
  id: 'durcir-une-machine',
  title: 'Durcir une machine — Fermer ce qui ne sert pas',
  description: 'Lisez le réglage en vigueur, corrigez-le, vérifiez-le : l\'accès SSH sous Linux et macOS, le pare-feu sous Windows',
  blocks: [
    {
      type: 'text',
      content:
        'Tout ce qu\'un attaquant peut toucher s\'appelle la **surface d\'attaque**. Durcir une machine, c\'est la réduire. Cinq habitudes font l\'essentiel du travail.\n• **Mettre à jour** : la plupart des attaques utilisent des failles déjà corrigées.\n• **Fermer** : un service qui ne sert pas s\'arrête, un port inutile se bloque.\n• **Limiter les comptes** : un compte par personne, le moins de droits possible, aucun compte oublié.\n• **Protéger l\'entrée** : des clés ou un deuxième facteur plutôt qu\'un simple mot de passe.\n• **Garder des traces** : sans journal, personne ne saura ce qui s\'est passé.',
    },
    {
      type: 'code',
      content: '# Un autre réglage : combien d\'essais de mot de passe par connexion ?\n$ sudo sshd -T | grep maxauthtries\nmaxauthtries 6\n\n# tee crée le fichier, tee -a ajoute une ligne à la fin\n$ echo "MaxAuthTries 3" | sudo tee /etc/ssh/sshd_config.d/10-durcir.conf\nMaxAuthTries 3\n$ echo "X11Forwarding no" | sudo tee -a /etc/ssh/sshd_config.d/10-durcir.conf\nX11Forwarding no\n\n# Relire deux réglages d\'un coup\n$ sudo sshd -T | grep -E "maxauthtries|x11forwarding"\nmaxauthtries 3\nx11forwarding no',
      contentByEnv: {
        windows: '# Lire un profil : ici, celui de la maison\nPS> Get-NetFirewallProfile -Name Private\n\n# Changer deux de ses réglages\nPS> Set-NetFirewallProfile -Name Private -Enabled True\nPS> Set-NetFirewallProfile -Name Private -LogBlocked True',
      },
      label: 'Lire, corriger, vérifier',
      labelByEnv: { windows: 'Lire, puis corriger' },
    },
    {
      type: 'text',
      content:
        '`sshd -T` affiche les réglages **en vigueur**, pas ceux qu\'on croit avoir écrits. C\'est la différence entre une correction et une intention. `sshd -t` relit la configuration et ne dit rien quand tout va bien.\n\nOn ne touche pas au fichier principal : on ajoute un petit fichier dans `/etc/ssh/sshd_config.d`. SSH lit ce dossier en premier, dans l\'ordre alphabétique, et **la première valeur lue gagne**. D\'où le `10-` : il passe avant un éventuel `50-cloud-init.conf` posé par l\'hébergeur, le piège classique.\n\n`sudo tee` écrit le fichier à votre place. Avec `sudo echo …` suivi de `>`, seul `echo` aurait les droits de `root`, pas l\'écriture.',
      contentByEnv: {
        windows:
          'Windows garde trois profils de pare-feu : `Domain` pour le réseau de l\'entreprise, `Private` pour la maison, `Public` pour le café ou la gare. Le dernier est le plus exposé. `Enabled` doit valoir `True` sur les trois.\n\n`LogBlocked` écrit dans un journal chaque connexion refusée. Il est éteint par défaut. Allumé, il montre qui frappe à la porte : c\'est la première chose qu\'on cherche après un incident.\n\n`Get-NetFirewallProfile` relit les réglages **en vigueur**, pas ceux qu\'on croit avoir écrits. C\'est la différence entre une correction et une intention.',
      },
    },
    {
      type: 'warning',
      content:
        '**Ne vous enfermez pas dehors.** Avant de couper les mots de passe, vérifiez que votre clé SSH ouvre bien la machine. Gardez votre session ouverte, appliquez le réglage avec `sudo systemctl reload ssh`, puis testez depuis un **deuxième** terminal. Si la connexion échoue, la première session vous permet encore de réparer. Même prudence avec un pare-feu : autorisez SSH d\'abord, activez-le ensuite.',
      contentByEnv: {
        macos:
          '**Ne vous enfermez pas dehors.** Avant de couper les mots de passe, vérifiez que votre clé SSH ouvre bien la machine. Gardez votre session ouverte, puis testez depuis un **deuxième** terminal : sur un Mac, chaque nouvelle connexion relit la configuration. Si elle échoue, la première session vous permet encore de réparer. Même prudence avec un pare-feu : autorisez SSH d\'abord, activez-le ensuite.',
        windows:
          '**Ne vous enfermez pas dehors.** Si vous administrez la machine à distance, vérifiez avant tout qu\'une règle autorise votre connexion. Activer un pare-feu sans cette règle coupe votre propre session. Gardez-la ouverte et testez depuis une **deuxième** fenêtre avant de partir.',
      },
    },
    {
      type: 'info',
      content:
        '**Un durcissement se note.** Chaque réglage change la vie de quelqu\'un : un collègue qui se connectait en `root`, un vieux script qui utilisait un mot de passe. Écrivez l\'ancienne valeur, la nouvelle, la date et la raison. Le jour où quelque chose casse, vous saurez revenir en arrière en une minute.',
      contentByEnv: {
        windows:
          '**Un durcissement se note.** Chaque réglage change la vie de quelqu\'un : une imprimante partagée, un vieux logiciel qui écoutait sur le réseau. Écrivez l\'ancienne valeur, la nouvelle, la date et la raison. Le jour où quelque chose casse, vous saurez revenir en arrière en une minute.',
      },
    },
    {
      type: 'tip',
      content:
        'Pour aller plus loin : Lynis examine une machine Linux ou macOS et liste ce qu\'il reste à durcir. Les CIS Benchmarks donnent les réglages conseillés, système par système, et l\'ANSSI publie un guide gratuit en français pour Linux. N\'appliquez jamais une liste entière d\'un coup : un réglage, un test, puis le suivant.',
      contentByEnv: {
        windows:
          'Pour aller plus loin : les CIS Benchmarks et les « security baselines » de Microsoft donnent les réglages conseillés, version par version. N\'appliquez jamais une liste entière d\'un coup : un réglage, un test, puis le suivant.',
      },
    },
  ],
  exercise: {
    instruction: 'Ce serveur laisse `root` se connecter à distance avec un simple mot de passe. Constatez-le, fermez les deux portes, puis vérifiez les réglages en vigueur.',
    instructionByEnv: {
      macos: 'Ce Mac laisse `root` se connecter à distance avec un simple mot de passe. Constatez-le, fermez les deux portes, puis vérifiez les réglages en vigueur.',
      windows: 'Ce portable se connecte dans les gares et les cafés. Contrôlez son pare-feu, activez-le, gardez une trace de ce qu\'il bloque, puis vérifiez les réglages en vigueur.',
    },
    hint: 'Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.',
    steps: [
      {
        instruction: '`root` peut-il se connecter à distance ? Affichez la valeur en vigueur du réglage `PermitRootLogin`.',
        instructionByEnv: { windows: 'Le pare-feu protège-t-il ce portable sur un réseau public ? Affichez le profil concerné, et cherchez la ligne `Enabled`.' },
        hint: 'La théorie le fait pour un autre réglage. SSH répond en minuscules : écrivez son nom de la même façon.',
        hintByEnv: { windows: 'La théorie lit le profil de la maison. Celui du café ou de la gare porte un autre nom.' },
        check: ({ command, env, lines }) =>
          !typedByHand(command) &&
          (env === 'windows' ? /^Name\s+: Public\nEnabled\s+: /m.test(output(lines)) : /^permitrootlogin \S+/m.test(output(lines))),
        warn: ({ command, env, lines, state }) =>
          sshBroken(state, env) ??
          (env !== 'windows' && /^sshd\b/.test(command.trim()) ? 'Les clés du serveur ne sont lisibles que par `root` : ajoutez `sudo` devant.' : undefined) ??
          (env !== 'windows' && /^\s*PermitRootLogin \S+/m.test(output(lines)) ? 'C\'est ce qui est écrit dans un fichier, pas forcément ce que SSH applique. Demandez-le à SSH lui-même, comme dans la théorie.' : undefined) ??
          (CAPITALS.test(command) ? LOWER_CASE : undefined),
      },
      {
        instruction: '`yes` : un attaquant connaît déjà le nom du compte, il ne lui manque que le mot de passe. Interdisez-le : écrivez la ligne `PermitRootLogin no` dans un nouveau fichier `/etc/ssh/sshd_config.d/10-durcir.conf`.',
        instructionByEnv: { windows: '`Enabled : False` : sur ce profil, rien n\'est filtré. Activez le pare-feu.' },
        hint: 'Un simple `>` serait refusé. Envoyez le texte par un tube à la commande qui écrit avec les droits de `root`.',
        hintByEnv: { windows: 'L\'applet qui change un profil commence par `Set-`. Gardez le nom du profil, et donnez la valeur `True` au bon réglage.' },
        check: ({ env, state }) => firstDone(state, env),
        warn: (ctx) => {
          const broken = sshBroken(ctx.state, ctx.env);
          if (broken) return broken;
          if (ctx.env === 'windows') {
            return /^set-netfirewallprofile\b/i.test(ctx.command.trim()) ? 'Le profil `Public` est toujours éteint : vérifiez `-Name Public` et `-Enabled True`.' : undefined;
          }
          if (sshdSetting(ctx.state, 'permitrootlogin') === 'without-password') {
            return 'C\'est déjà mieux : `root` n\'entre plus qu\'avec une clé. Ici, personne n\'a besoin de ce compte à distance : fermez complètement avec `no`.';
          }
          return notApplied(ctx, /permitrootlogin/i);
        },
      },
      {
        instruction: 'Deuxième porte : les mots de passe, que des robots devinent jour et nuit. Votre clé est installée, vous pouvez les couper. Ajoutez la ligne `PasswordAuthentication no` à ce fichier, sans effacer la première.',
        instructionByEnv: { windows: 'Le pare-feu filtre, mais sans rien noter. Gardez une trace des connexions refusées.' },
        hint: 'La même commande, avec l\'option d\'une lettre qui ajoute à la fin au lieu de remplacer.',
        hintByEnv: { windows: 'Le même applet, avec le réglage que la théorie appelle `LogBlocked`.' },
        check: ({ env, state }) => bothDone(state, env),
        warn: (ctx) => {
          const broken = sshBroken(ctx.state, ctx.env);
          if (broken) return broken;
          if (!firstDone(ctx.state, ctx.env)) {
            return ctx.env === 'windows'
              ? 'Le pare-feu du profil `Public` est de nouveau éteint : rallumez-le avec `-Enabled True`.'
              : '`root` peut de nouveau se connecter : sans `-a`, `tee` remplace tout le fichier. Remettez la ligne `PermitRootLogin no`, puis ajoutez l\'autre avec `-a`.';
          }
          if (ctx.env === 'windows') {
            return /^set-netfirewallprofile\b/i.test(ctx.command.trim()) ? 'Le profil `Public` ne note toujours rien : vérifiez le nom du profil, `-Name`, et le réglage `-LogBlocked`.' : undefined;
          }
          return notApplied(ctx, /passwordauthentication/i);
        },
      },
      {
        instruction: 'Écrire une ligne ne prouve rien. Affichez ce que SSH lit pour ces deux réglages : les deux lignes doivent finir par `no`.',
        instructionByEnv: { windows: 'Ne vous fiez pas à ce que vous avez tapé. Relisez le profil : `Enabled` et `LogBlocked` doivent valoir `True`.' },
        hint: 'La commande de l\'étape 1. La théorie montre comment chercher deux mots à la fois, séparés par une barre verticale.',
        hintByEnv: { windows: 'Exactement la commande de l\'étape 1.' },
        check: ({ command, env, lines, state }) =>
          bothDone(state, env) &&
          !typedByHand(command) &&
          (env === 'windows' ? /^Name\s+: Public$/m.test(output(lines)) : /\bsshd\s+-T\b/.test(command) && /^permitrootlogin no$/m.test(output(lines)) && /^passwordauthentication no$/m.test(output(lines))),
        warn: ({ command, env, state }) =>
          sshBroken(state, env) ??
          (bothDone(state, env)
            ? env !== 'windows' && /\bsshd\s+-T\b/.test(command)
              ? CAPITALS.test(command)
                ? LOWER_CASE
                : 'Il faut voir les deux lignes. Pour chercher deux mots à la fois, `grep` a besoin de `-E`, et la barre se colle aux mots, sans espace.'
              : undefined
            : env === 'windows'
              ? 'Un réglage a encore changé : `-Enabled True` et `-LogBlocked True` sont tous les deux nécessaires.'
              : 'Un réglage a encore changé : remettez `PermitRootLogin no` et `PasswordAuthentication no` dans `/etc/ssh/sshd_config.d/10-durcir.conf`.'),
      },
    ],
    setup: openMachine,
    successMessage: 'Bravo ! Vous avez lu, corrigé, puis relu : c\'est la méthode de tout durcissement. Sur un vrai serveur, il reste à appliquer avec `sudo systemctl reload ssh`, puis à essayer depuis un deuxième terminal. Notez l\'ancienne valeur, la nouvelle et la raison.',
    successMessageByEnv: {
      macos: 'Bravo ! Vous avez lu, corrigé, puis relu : c\'est la méthode de tout durcissement. Sur un vrai Mac, la prochaine connexion relira le réglage : essayez depuis un deuxième terminal. Notez l\'ancienne valeur, la nouvelle et la raison.',
      windows: 'Bravo ! Vous avez lu, corrigé, puis relu le réglage en vigueur : c\'est la méthode de tout durcissement. Notez l\'ancienne valeur, la nouvelle et la raison : votre rapport en aura besoin.',
    },
  },
};
