/** « Administrer un système », lesson 2: a newcomer gets an account, a leaver loses the use of theirs. */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { nodeAt } from '../commands/gitTree';
import { LEFT, NEW, someoneLeft } from '../systemeSetup';
import { shownLines } from './journauxChecks';
import { hasAccount, isAdmin, isBlocked } from './systemeChecks';

const RECORD = new RegExp(`^(?:uid=\\d+\\(${NEW}\\)|${NEW}:x?:\\d+|${NEW} : |RecordName: ${NEW}|${NEW}$|User name\\s+${NEW})`);
/** Her record on screen, asked for: the line PowerShell prints when it creates an account does not count. */
const recordShown = (ctx: ExerciseCheckContext): boolean =>
  !/\b(?:adduser|useradd|sysadminctl|new-localuser|nlu)\b/i.test(ctx.command) &&
  shownLines(ctx).some((l) => RECORD.test(l.trim()) || (ctx.env === 'windows' && new RegExp(`^(?:Name\\s*: )?${NEW}\\b`).test(l.trim())));
const work = ({ state }: ExerciseCheckContext): boolean => nodeAt(state.root, ['home', LEFT, 'budget-2027.csv']) !== null && nodeAt(state.root, ['home', LEFT, 'budget-2027.csv']) !== undefined;
/** On a Mac the account goes and its folder stays; elsewhere the account is locked. */
const gone = (ctx: ExerciseCheckContext): boolean => work(ctx) && (ctx.env === 'macos' ? !hasAccount(ctx, LEFT) : isBlocked(ctx, LEFT));

const denied = ({ command, env, lines }: ExerciseCheckContext): string | undefined =>
  env !== 'windows' && !/\bsudo\b/.test(command) && lines.some((l) => /Permission denied|Only root|not permitted|Only one user|superuser|root privileges/i.test(l.text))
    ? 'Les comptes concernent toute la machine : il faut les droits d\'administrateur. Mettez `sudo` devant.'
    : undefined;
const lost = (ctx: ExerciseCheckContext): string | undefined => {
  if (work(ctx)) return ctx.env === 'macos' || hasAccount(ctx, LEFT) ? undefined : `Le compte ${LEFT} n'existe plus : son travail est resté, mais plus personne ne pourra le lui rendre. Cliquez sur « Réinitialiser » et bloquez-le seulement.`;
  return 'Son dossier est parti avec le compte, et le budget 2027 avec lui. Cliquez sur « Réinitialiser » pour retrouver le poste.';
};

export const comptes: Lesson = {
  id: 'comptes',
  title: 'Les comptes — Une arrivée, un départ',
  description: 'Créer un compte pour une nouvelle collègue, et fermer celui d\'un collègue parti sans perdre son travail',
  blocks: [
    {
      type: 'text',
      content:
        '**Une personne, un compte.** Le jour où un fichier disparaît, le journal répond « c\'est `pmartin` », pas « c\'est `bureau`, donc une de six personnes ». Partager un compte, c\'est renoncer à savoir. Et quand quelqu\'un part, on ferme un seul compte, sans changer le mot de passe de tout le monde.',
    },
    {
      type: 'text',
      content:
        '**Créer.** `sudo adduser pmartin` crée le compte et son dossier personnel, puis demande un mot de passe.\n\n**Vérifier.** `getent passwd pmartin` affiche la fiche du compte : son nom, son numéro, son dossier, son shell. `id pmartin` montre son numéro et ses groupes.\n\n**Bloquer.** `sudo passwd -l pmartin` verrouille son mot de passe (`-l` pour « lock »). `-u` le déverrouille, et `sudo passwd -S pmartin` montre l\'état : `P` pour actif, `L` pour bloqué.\n\n**Supprimer.** `sudo deluser pmartin` retire le compte et laisse son dossier. On ne le fait que des semaines plus tard, une fois le travail récupéré.',
      contentByEnv: {
        macos:
          '**Créer.** `sudo sysadminctl -addUser pmartin -fullName "Paul Martin" -password -` crée le compte et son dossier personnel. Le tiret après `-password` veut dire : « demande-moi le mot de passe », il ne s\'écrit donc jamais dans la commande. Le Mac demande d\'abord le vôtre (`Password:`), puis celui du nouveau compte. Rien ne s\'affiche pendant la frappe ; ce terminal simulé passe ces demandes.\n\n**Vérifier.** `id pmartin` montre son numéro et ses groupes. `dscl . -list /Users` liste tous les comptes ; ceux qui commencent par `_` appartiennent au système, tout comme `daemon`, `nobody` et `root`.\n\n**Fermer.** `sudo sysadminctl -deleteUser pmartin -keepHome` retire le compte et **garde son dossier**. Sans `-keepHome`, son travail part avec lui.',
        windows:
          '**Créer.** `New-LocalUser pmartin -FullName "Paul Martin"` crée le compte et demande un mot de passe. Il ne s\'écrit donc jamais dans la commande. L\'invite s\'affiche en anglais : `Password:`.\n\n**Vérifier.** `Get-LocalUser pmartin` affiche sa fiche. La colonne `Enabled` dit s\'il est actif.\n\n**Bloquer.** `Disable-LocalUser pmartin` ferme le compte sans rien effacer. `Enable-LocalUser` le rouvre.\n\n**Supprimer.** `Remove-LocalUser pmartin` le retire pour de bon. On ne le fait que des semaines plus tard, une fois le travail récupéré.\n\nTout cela demande un PowerShell ouvert **en administrateur** : c\'est le cas ici.',
      },
    },
    {
      type: 'code',
      content: '$ sudo adduser pmartin\ninfo: Adding user `pmartin\' ...\ninfo: Creating home directory `/home/pmartin\' ...\n\n$ sudo passwd -l pmartin\npasswd: password changed.\n\n$ sudo passwd -S pmartin\npmartin L 2026-12-23 0 99999 7 -1',
      contentByEnv: {
        macos: '$ sudo sysadminctl -addUser pmartin -fullName "Paul Martin" -password -\nCreating home directory at /Users/pmartin\n\n$ id pmartin\nuid=503(pmartin) gid=20(staff) groups=20(staff)',
        windows: 'PS> New-LocalUser pmartin -FullName "Paul Martin"\n\nName    Enabled Description\n----    ------- -----------\npmartin True\n\nPS> Disable-LocalUser pmartin\n\nPS> Get-LocalUser pmartin\n\nName    Enabled Description\n----    ------- -----------\npmartin False',
      },
      label: 'Le même compte, créé puis bloqué',
      labelByEnv: { macos: 'Un compte créé, puis vérifié' },
    },
    {
      type: 'info',
      content:
        '**Bloquer d\'abord, supprimer plus tard.** Le jour du départ, on ferme la porte tout de suite. Mais on garde le compte : ses fichiers portent son nom, et le chef voudra souvent « juste le dernier tableau de Marc » trois semaines après.',
      contentByEnv: {
        macos:
          '**Fermer la porte, garder le travail.** Le jour du départ, on retire le compte tout de suite, jamais le dossier : le chef voudra souvent « juste le dernier tableau de Marc » trois semaines après.',
      },
    },
    {
      type: 'warning',
      content:
        'Un mot de passe verrouillé n\'arrête pas une **clé SSH** : la personne peut encore entrer à distance. `sudo usermod -e 1 pmartin` fait expirer le compte entier, clé comprise. Et ne donnez jamais le groupe `sudo` « pour que ça marche » : il rend maître de la machine.',
      contentByEnv: {
        macos: 'Ajouter `-admin` à la commande de création donne tous les droits sur le Mac. Ne le faites que pour quelqu\'un dont c\'est le travail. « Ça ne marche pas sans » est rarement une bonne raison.',
        windows: 'Sous Windows, un compte créé ainsi n\'est encore dans aucun groupe : il faut aussi `Add-LocalGroupMember Users pmartin` pour qu\'il puisse ouvrir une session. N\'ajoutez jamais quelqu\'un à `Administrators` « pour que ça marche ». Sur un Windows en français, ces groupes s\'appellent `Utilisateurs` et `Administrateurs`.',
      },
    },
    {
      type: 'tip',
      content:
        'Choisissez une règle pour les noms, et gardez-la : première lettre du prénom, puis le nom, sans accent ni espace. Paul Martin devient `pmartin`. Le prochain administrateur devinera le compte sans vous appeler.',
    },
  ],
  exercise: {
    instruction: 'À la comptabilité, Inès Bernard arrive ce matin et Marc Dupont est parti hier soir.',
    hint: 'Le nom de compte suit la règle de la maison : première lettre du prénom, puis le nom.',
    steps: [
      {
        instruction: 'Créez le compte d\'Inès Bernard, `ibernard`, avec son dossier personnel.',
        instructionByEnv: { windows: 'Créez le compte d\'Inès Bernard, `ibernard`.' },
        hint: 'Le premier paragraphe de la théorie montre la même chose pour Paul Martin.',
        check: (ctx) => hasAccount(ctx, NEW) && !isAdmin(ctx, NEW) && (ctx.env === 'windows' || Boolean(nodeAt(ctx.state.root, ['home', NEW]))),
        warn: (ctx) => {
          if (hasAccount(ctx, NEW) && isAdmin(ctx, NEW)) return 'Inès est devenue administratrice : elle n\'en a pas besoin pour travailler. Retirez-lui ce groupe, ou cliquez sur « Réinitialiser ».';
          if (hasAccount(ctx, NEW)) return 'Le compte existe, mais sans dossier personnel : `useradd` seul n\'en crée pas. Supprimez-le, puis utilisez la commande de la théorie.';
          return denied(ctx);
        },
      },
      {
        instruction: 'Aucune erreur n\'est pas une preuve. Affichez la fiche du compte `ibernard`.',
        hint: 'La théorie donne une commande pour vérifier.',
        check: (ctx) => hasAccount(ctx, NEW) && recordShown(ctx),
      },
      {
        instruction: `Marc est parti. Bloquez son compte, \`${LEFT}\`, sans rien effacer : son chef a encore besoin de ses fichiers.`,
        instructionByEnv: { macos: `Marc est parti. Retirez son compte, \`${LEFT}\`, mais gardez son dossier : son chef a encore besoin de ses fichiers.` },
        hint: 'Bloquer n\'est pas supprimer : cherchez l\'option qui verrouille.',
        hintByEnv: { macos: 'Une option garde le dossier personnel. Sans elle, tout disparaît.', windows: 'Même famille de commandes, avec le verbe qui veut dire « désactiver ».' },
        check: (ctx) => gone(ctx) && hasAccount(ctx, NEW),
        warn: (ctx) => lost(ctx) ?? denied(ctx),
      },
    ],
    setup: someoneLeft,
    successMessage: 'Inès peut travailler, Marc ne peut plus entrer, et le budget 2027 est toujours là. Une arrivée et un départ bien faits tiennent en trois commandes.',
    successMessageByEnv: { windows: 'Inès a son compte, Marc ne peut plus entrer, et le budget 2027 est toujours là. Pour qu\'Inès ouvre une session sur ce poste, il resterait à l\'ajouter au groupe `Users`, comme le dit l\'avertissement.' },
  },
};
