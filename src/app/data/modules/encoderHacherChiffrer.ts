/**
 * Lesson encoder-hacher-chiffrer: base64 hides nothing, a fingerprint proves a
 * file did not change, only a key protects. English in
 * i18n/lessons/securite-offensive.ts (same blocks, same order).
 */
import type { EnvId, Lesson } from '../curriculum';
import type { TerminalState } from '../commands/types';
import { nodeAt } from '../commands/gitTree';
import { homeDirExists, homeFileContent } from '../exerciseSteps';
import { agentOf, auditFolder, ENCODED_SECRET, fingerprint } from '../offensiveSetup';
import { output, typedByHand } from './offensiveChecks';

const agent = (state: TerminalState, env: EnvId): string | undefined => homeFileContent(state, 'audit', agentOf(env).name);
/** No file of the audit folder holds the changed program any more (a new name does not count), and the folder is still there. */
function agentGone(state: TerminalState, env: EnvId): boolean {
  const dir = nodeAt(state.root, ['home', state.user, 'audit']);
  const { released } = agentOf(env);
  return dir?.type === 'directory' && Object.entries(dir.children).every(([name, node]) =>
    node.type !== 'file' || (name !== agentOf(env).name && !node.content.startsWith(released)));
}

/** What no later command can repair: the folder, or a file the current step reads, is gone or was written over. */
function auditBroken(state: TerminalState, name: string, holds: string): string | undefined {
  if (!homeDirExists(state, 'audit')) return FOLDER_GONE;
  if (homeFileContent(state, 'audit', name)?.includes(holds)) return undefined;
  return `Le fichier \`${name}\` a disparu du dossier \`audit\`, ou son contenu a été remplacé. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.`;
}
const FOLDER_GONE = 'Tout le dossier `audit` a disparu, avec les preuves. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.';
const NOT_ENCODED = 'Recopiez la valeur exactement, avec ses deux signes `=` à la fin et ses majuscules : `U29sZWlsMjAyNg==`.';

export const encoderHacherChiffrer: Lesson = {
  id: 'encoder-hacher-chiffrer',
  title: 'Encoder, hacher, chiffrer — Trois mots, trois métiers',
  description: 'Lisez un secret « caché » en base64, repérez un programme modifié grâce à son empreinte, et sachez ce qui protège vraiment',
  blocks: [
    {
      type: 'text',
      content:
        'Trois opérations transforment un texte en charabia, et on les confond souvent.\n• **Encoder** change l\'écriture, pas le secret. Tout le monde peut revenir en arrière, sans clé. Exemple : base64.\n• **Hacher** calcule une empreinte de taille fixe. Personne ne peut revenir en arrière. Exemple : SHA-256.\n• **Chiffrer** protège avec une clé. Seul celui qui a la clé peut relire. Exemple : AES.\nUn testeur cherche les endroits où l\'on a pris l\'un pour l\'autre.',
    },
    {
      type: 'code',
      content: '$ echo U29sZWlsMjAyNg== | base64 -d\nSoleil2026',
      contentByEnv: {
        windows: 'PS> [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("U29sZWlsMjAyNg=="))\nSoleil2026',
      },
      label: 'Décoder du base64',
    },
    {
      type: 'text',
      content:
        '**Encoder.** Base64 sert à faire voyager des données dans du texte : une image dans un e-mail, par exemple. On le reconnaît à l\'œil : des lettres, des chiffres, `+` et `/`, et souvent un ou deux `=` à la fin. `base64 -d` le relit en une seconde (`-d` pour « decode »). Un mot de passe en base64 est donc un mot de passe en clair.',
      contentByEnv: {
        windows:
          '**Encoder.** Base64 sert à faire voyager des données dans du texte : une image dans un e-mail, par exemple. On le reconnaît à l\'œil : des lettres, des chiffres, `+` et `/`, et souvent un ou deux `=` à la fin. PowerShell n\'a pas de commande `base64` : `[Convert]` relit les octets, puis `[Text.Encoding]::UTF8` en refait du texte. Un mot de passe en base64 est donc un mot de passe en clair.',
      },
    },
    {
      type: 'code',
      content: '$ echo bonjour | sha256sum\n9cec0af545144159bac85c7b908d5e0b9b0ef961497401c5ad8da26f065ad926  -\n$ echo Bonjour | sha256sum\n8dc2a6966f1be1644ec6b1f7223f47e53de5ad05e1c976736d948e7977a13dd3  -',
      contentByEnv: {
        macos: '$ echo bonjour | shasum -a 256\n9cec0af545144159bac85c7b908d5e0b9b0ef961497401c5ad8da26f065ad926  -\n$ echo Bonjour | shasum -a 256\n8dc2a6966f1be1644ec6b1f7223f47e53de5ad05e1c976736d948e7977a13dd3  -',
        windows: 'PS> echo bonjour > a.txt\nPS> echo Bonjour > b.txt\nPS> (Get-FileHash a.txt).Hash\nPS> (Get-FileHash b.txt).Hash',
      },
      label: 'Une majuscule change toute l\'empreinte',
    },
    {
      type: 'text',
      content:
        '**Hacher.** Changez une seule lettre, et l\'empreinte n\'a plus rien à voir. Elle sert à deux choses.\n• **Vérifier un fichier** : l\'éditeur publie l\'empreinte, vous la recalculez avec `sha256sum`. Si les deux diffèrent, le fichier a changé : ne le lancez pas.\n• **Garder un mot de passe** : un site sérieux ne garde que l\'empreinte, avec une valeur aléatoire en plus (le « sel »), calculée par un algorithme volontairement lent comme Argon2 ou bcrypt. SHA-256 seul est trop rapide : un attaquant essaie des milliards de mots de passe par seconde.\nMD5 et SHA-1 sont cassés : on sait fabriquer deux fichiers différents avec la même empreinte.',
      contentByEnv: {
        macos:
          '**Hacher.** Changez une seule lettre, et l\'empreinte n\'a plus rien à voir. Elle sert à deux choses.\n• **Vérifier un fichier** : l\'éditeur publie l\'empreinte, vous la recalculez avec `shasum -a 256`. Si les deux diffèrent, le fichier a changé : ne le lancez pas.\n• **Garder un mot de passe** : un site sérieux ne garde que l\'empreinte, avec une valeur aléatoire en plus (le « sel »), calculée par un algorithme volontairement lent comme Argon2 ou bcrypt. SHA-256 seul est trop rapide : un attaquant essaie des milliards de mots de passe par seconde.\nMD5 et SHA-1 sont cassés : on sait fabriquer deux fichiers différents avec la même empreinte.',
        windows:
          '**Hacher.** Changez une seule lettre, et l\'empreinte n\'a plus rien à voir. Elle sert à deux choses.\n• **Vérifier un fichier** : l\'éditeur publie l\'empreinte, vous la recalculez avec `Get-FileHash`. Si les deux diffèrent, le fichier a changé : ne le lancez pas.\n• **Garder un mot de passe** : un site sérieux ne garde que l\'empreinte, avec une valeur aléatoire en plus (le « sel »), calculée par un algorithme volontairement lent comme Argon2 ou bcrypt. SHA-256 seul est trop rapide : un attaquant essaie des milliards de mots de passe par seconde.\nMD5 et SHA-1 sont cassés : on sait fabriquer deux fichiers différents avec la même empreinte.',
      },
    },
    {
      type: 'info',
      content:
        '**Chiffrer.** Deux familles.\n• **Une seule clé** pour fermer et ouvrir (AES) : pratique pour un disque ou une sauvegarde. Il faut donner la clé à l\'autre sans se la faire voler.\n• **Deux clés** : l\'une est publique, l\'autre reste chez vous. C\'est ce qu\'utilisent SSH et HTTPS.\nSur un vrai Linux, `gpg -c notes.txt` chiffre un fichier avec une phrase secrète. Le chiffrement n\'est pas simulé dans ce terminal.',
    },
    {
      type: 'warning',
      content:
        '**Côté défense.**\n• Jamais de base64 pour « protéger » un secret : rangez-le dans un gestionnaire de secrets, ou dans un fichier fermé aux autres comptes.\n• N\'inventez jamais votre propre chiffrement : prenez une bibliothèque reconnue.\n• Prenez l\'empreinte sur le site officiel, pas à côté du fichier téléchargé. Celui qui a changé le fichier a pu changer aussi l\'empreinte posée à côté.\n• Encore mieux qu\'une empreinte : une signature, qui prouve aussi qui a publié le fichier.',
    },
  ],
  exercise: {
    instruction: 'Le client vous confie son dossier `audit`. Il affirme que son mot de passe est « chiffré » et que son agent de sauvegarde vient bien de l\'éditeur. Vérifiez les deux, puis retirez ce qui est dangereux.',
    instructionByEnv: {
      macos: 'Le client vous confie son dossier `audit`. Il affirme que son mot de passe est « chiffré » et que son agent de sauvegarde vient bien de l\'éditeur. Vérifiez les deux (sur un Mac, l\'empreinte se calcule avec `shasum`), puis retirez ce qui est dangereux.',
      windows: 'Le client vous confie son dossier `audit`. Il affirme que son mot de passe est « chiffré » et que son agent de sauvegarde vient bien de l\'éditeur. Vérifiez les deux (sous Windows, l\'empreinte se calcule avec `Get-FileHash`), puis retirez ce qui est dangereux.',
    },
    hint: 'Tapez "cat audit/config.bak", puis "echo U29sZWlsMjAyNg== | base64 -d", puis "cat audit/agent.sh.sha256", puis "sha256sum audit/agent.sh", puis "rm audit/agent.sh"',
    hintByEnv: {
      macos: 'Tapez "cat audit/config.bak", puis "echo U29sZWlsMjAyNg== | base64 -d", puis "cat audit/agent.sh.sha256", puis "shasum -a 256 audit/agent.sh", puis "rm audit/agent.sh"',
      windows: 'Tapez "Get-Content audit\\config.bak", puis "[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("U29sZWlsMjAyNg=="))", puis "Get-Content audit\\agent.ps1.sha256", puis "Get-FileHash audit\\agent.ps1", puis "Remove-Item audit\\agent.ps1"',
    },
    steps: [
      {
        instruction: 'Lisez la configuration : `cat audit/config.bak`. À quoi ressemble la valeur de `DB_PASS` ?',
        instructionByEnv: { windows: 'Lisez la configuration : `Get-Content audit\\config.bak`. À quoi ressemble la valeur de `DB_PASS` ?' },
        hint: 'Tapez : cat audit/config.bak',
        hintByEnv: { windows: 'Tapez : Get-Content audit\\config.bak' },
        // Observation: the line of the file, or its decoded value for those who go straight there.
        check: ({ command, lines }) =>
          !typedByHand(command) && (/DB_PASS=U29s/.test(output(lines)) || output(lines).trim() === 'Soleil2026'),
        warn: ({ state }) => auditBroken(state, 'config.bak', ENCODED_SECRET),
      },
      {
        instruction: 'Les deux `=` à la fin trahissent du base64. Décodez la valeur : `echo U29sZWlsMjAyNg== | base64 -d`.',
        instructionByEnv: {
          windows: 'Les deux `=` à la fin trahissent du base64. Décodez la valeur : `[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("U29sZWlsMjAyNg=="))`.',
        },
        hint: 'Tapez : echo U29sZWlsMjAyNg== | base64 -d',
        hintByEnv: { windows: 'Tapez : [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("U29sZWlsMjAyNg=="))' },
        // Typing the answer (`echo Soleil2026`) is not decoding it.
        check: ({ command, lines }) => /Soleil2026/.test(output(lines)) && !/Soleil2026/.test(command),
        warn: ({ command, env }) => {
          if (env !== 'windows' && /\bbase64\b/.test(command) && !/\s(-\w*d|--d)/.test(command)) return 'Sans `-d`, `base64` encode une deuxième fois : ajoutez `-d` pour décoder.';
          if (env === 'windows' && /^\[(System\.)?Convert\]::FromBase64String/i.test(command.trim())) return 'Ces nombres sont les octets du texte. Entourez la commande de `[Text.Encoding]::UTF8.GetString(…)` pour les lire.';
          if (/base64/i.test(command) && !command.includes(ENCODED_SECRET)) return NOT_ENCODED;
          return undefined;
        },
      },
      {
        instruction: 'Le mot de passe se lit en une commande : ce n\'était pas un chiffrement. Passez à l\'agent de sauvegarde. Lisez l\'empreinte publiée par son éditeur : `cat audit/agent.sh.sha256`.',
        instructionByEnv: {
          windows: 'Le mot de passe se lit en une commande : ce n\'était pas un chiffrement. Passez à l\'agent de sauvegarde. Lisez l\'empreinte publiée par son éditeur : `Get-Content audit\\agent.ps1.sha256`.',
        },
        hint: 'Tapez : cat audit/agent.sh.sha256',
        hintByEnv: { windows: 'Tapez : Get-Content audit\\agent.ps1.sha256' },
        check: ({ env, lines }) => output(lines).includes(fingerprint(agentOf(env).released)),
        warn: ({ env, state }) => auditBroken(state, `${agentOf(env).name}.sha256`, fingerprint(agentOf(env).released)),
      },
      {
        instruction: 'Calculez l\'empreinte du fichier que le client a reçu : `sha256sum audit/agent.sh`. Comparez les premiers caractères des deux.',
        instructionByEnv: {
          macos: 'Calculez l\'empreinte du fichier que le client a reçu : `shasum -a 256 audit/agent.sh`. Comparez les premiers caractères des deux.',
          windows: 'Calculez l\'empreinte du fichier que le client a reçu : `Get-FileHash audit\\agent.ps1`. Comparez les premiers caractères des deux : les majuscules ne comptent pas.',
        },
        hint: 'Tapez : sha256sum audit/agent.sh',
        hintByEnv: { macos: 'Tapez : shasum -a 256 audit/agent.sh', windows: 'Tapez : Get-FileHash audit\\agent.ps1' },
        // Also done once the program is gone: there is nothing left to measure.
        check: ({ env, lines, state }) => {
          const content = agent(state, env);
          return content === undefined ? agentGone(state, env) : output(lines).toLowerCase().includes(fingerprint(content));
        },
        warn: ({ command, env, state }) =>
          !homeDirExists(state, 'audit') ? FOLDER_GONE : /(sum|get-filehash)\b.*\.sha256/i.test(command)
            ? `C'est l'empreinte de l'empreinte : mesurez \`${agentOf(env).name}\`, sans \`.sha256\` à la fin.`
            : undefined,
      },
      {
        instruction: 'Les deux empreintes diffèrent : quelqu\'un a modifié l\'agent après sa publication. Ne le lancez pas, supprimez-le : `rm audit/agent.sh`.',
        instructionByEnv: {
          windows: 'Les deux empreintes diffèrent : quelqu\'un a modifié l\'agent après sa publication. Ne le lancez pas, supprimez-le : `Remove-Item audit\\agent.ps1`.',
        },
        hint: 'Tapez : rm audit/agent.sh',
        hintByEnv: { windows: 'Tapez : Remove-Item audit\\agent.ps1' },
        check: ({ env, state }) => agentGone(state, env),
        warn: ({ command, env, state }) => {
          if (!homeDirExists(state, 'audit')) return FOLDER_GONE;
          return /\b(rm|remove-item|del|mv|move-item|cp|copy-item)\b/i.test(command) ? `L'agent modifié est toujours dans le dossier, sous ce nom ou un autre. Le chemin de départ : \`audit${env === 'windows' ? '\\' : '/'}${agentOf(env).name}\`.` : undefined;
        },
      },
    ],
    setup: auditFolder,
    successMessage: 'Bravo ! Deux idées reçues de moins : base64 ne cache rien, et un fichier se vérifie avant de se lancer. Dans votre rapport : changer ce mot de passe, le ranger ailleurs, et retélécharger l\'agent depuis le site officiel.',
  },
};
