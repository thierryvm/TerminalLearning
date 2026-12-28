/** « Administrer un système », lesson 3: one folder for a whole team, through a group. */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { nodeAt } from '../commands/gitTree';
import { folderToShare, GROUP, NEW, OTHER_GROUP, SHARED } from '../systemeSetup';
import { shownLines } from './journauxChecks';
import { hasGroup, isMember } from './systemeChecks';

const shared = ({ state, env }: ExerciseCheckContext) => nodeAt(state.root, SHARED[env]);
const joined = (ctx: ExerciseCheckContext): boolean => isMember(ctx, GROUP, NEW) && isMember(ctx, OTHER_GROUP, NEW);
/** The group is on the folder: its owner group, or an entry that lets it change what is inside. */
const given = (ctx: ExerciseCheckContext): boolean => {
  const folder = shared(ctx);
  return ctx.env === 'windows' ? Boolean(folder?.acl?.some((e) => new RegExp(`\\\\${GROUP}:.*\\((?:M|F)\\)$`, 'i').test(e))) : folder?.group === GROUP;
};
/** `rwxrws---` counts too: with the SGID bit, new files take the group. */
const closed = (ctx: ExerciseCheckContext): boolean => /^d(?:rwx|---|r-x)rw[xs]---$/.test(shared(ctx)?.permissions ?? '');
const proof = (ctx: ExerciseCheckContext): boolean => {
  const folder = shared(ctx);
  return folder?.type === 'directory' && Object.values(folder.children).some((n) => n.owner === NEW);
};
const members = (ctx: ExerciseCheckContext): boolean => /groupmember|glgm|net\s+localgroup/i.test(ctx.command) && !/add-|remove-|algm|rlgm/i.test(ctx.command) && shownLines(ctx).some((l) => l.includes(NEW));
const rightsShown = (ctx: ExerciseCheckContext): boolean => shownLines(ctx).some((l) => new RegExp(`\\\\${GROUP}:`, 'i').test(l));

const lostGroup = (ctx: ExerciseCheckContext): string | undefined =>
  isMember(ctx, OTHER_GROUP, NEW) ? undefined : `Inès n'est plus dans le groupe \`${OTHER_GROUP}\` : sans \`-a\`, l'option \`-G\` remplace toute la liste. Remettez-la dans \`${OTHER_GROUP}\`, en gardant \`${GROUP}\`.`;

export const groupes: Lesson = {
  id: 'groupes',
  title: 'Les groupes — Un dossier pour toute l\'équipe',
  description: 'Partager un dossier avec une équipe : le groupe, ses membres, ses droits, puis la preuve',
  blocks: [
    {
      type: 'text',
      content:
        'Cinq personnes doivent travailler dans le même dossier. Donner des droits à chacune, c\'est cinq réglages aujourd\'hui, et un oubli le jour où l\'une d\'elles part. On crée plutôt un **groupe** : le dossier est ouvert au groupe, et les personnes entrent dans le groupe ou en sortent. Le dossier, lui, ne change plus jamais.',
    },
    {
      type: 'text',
      content:
        '**Le groupe et ses membres.**\n• `sudo addgroup photo` crée un groupe.\n• `sudo usermod -aG photo pmartin` y ajoute un compte. `-G` veut dire « groupes », `-a` veut dire *ajouter*.\n• `groups pmartin` montre ses groupes, `getent group photo` les membres.\n• `sudo gpasswd -d pmartin photo` l\'en retire.\n\n**Le dossier.** Vous connaissez déjà les deux gestes.\n• `sudo chown root:photo /srv/photo` donne le dossier au groupe.\n• `sudo chmod 770 /srv/photo` : tout pour le propriétaire et le groupe, rien pour les autres.\n\n**La preuve.** `sudo -u pmartin commande` lance une commande **à la place** de Paul, avec ses droits à lui.',
      contentByEnv: {
        macos:
          '**Le groupe et ses membres.** Une commande, `dseditgroup`, et une action après `-o`.\n• `sudo dseditgroup -o create photo` crée un groupe.\n• `sudo dseditgroup -o edit -a pmartin -t user photo` y ajoute un compte. `-d` à la place de `-a` l\'en retire.\n• `dseditgroup -o checkmember -m pmartin photo` répond par oui ou par non.\n\n**Le dossier.** Vous connaissez déjà les deux gestes.\n• `sudo chown root:photo /Users/Shared/photo` donne le dossier au groupe.\n• `sudo chmod 770 /Users/Shared/photo` : tout pour le propriétaire et le groupe, rien pour les autres.\n\n**La preuve.** `sudo -u pmartin commande` lance une commande **à la place** de Paul, avec ses droits à lui.',
        windows:
          '**Le groupe et ses membres.**\n• `New-LocalGroup photo` crée un groupe.\n• `Add-LocalGroupMember photo pmartin` y ajoute un compte, `Remove-LocalGroupMember` l\'en retire.\n• `Get-LocalGroupMember photo` liste ses membres.\n\n**Le dossier.** `icacls C:\\Photo` montre qui a quel droit. Pour en donner un :\n`icacls C:\\Photo /grant "photo:(OI)(CI)M"`\n• `M` veut dire « modifier » : lire, écrire, supprimer. `RX` ne permet que de lire.\n• `(OI)(CI)` étend ce droit aux fichiers et aux dossiers créés dedans.\n• Les guillemets sont obligatoires : sans eux, PowerShell lit les parenthèses à sa façon.',
      },
    },
    {
      type: 'code',
      content: '$ sudo addgroup photo\ninfo: Adding group `photo\' (GID 1003) ...\n\n$ sudo usermod -aG photo ibernard\n\n$ groups ibernard\nibernard : ibernard users accueil photo',
      contentByEnv: {
        macos: '$ sudo dseditgroup -o create photo\n\n$ sudo dseditgroup -o edit -a ibernard -t user photo\n\n$ dseditgroup -o checkmember -m ibernard photo\nyes ibernard is a member of photo',
        windows: 'PS> New-LocalGroup photo\n\nName  Description\n----  -----------\nphoto\n\nPS> Add-LocalGroupMember photo ibernard\n\nPS> Get-LocalGroupMember photo\n\nObjectClass Name                  PrincipalSource\n----------- ----                  ---------------\nUser        TERMINAL-LAB\\ibernard Local',
      },
      label: 'Un groupe, un membre, une vérification',
    },
    {
      type: 'warning',
      content:
        '**N\'oubliez jamais le `-a`.** `usermod -G photo pmartin` ne l\'ajoute pas : il **remplace** toute sa liste de groupes. Tapée sur votre propre compte, cette ligne vous retire de `sudo`, et vous n\'êtes plus administrateur de votre machine.',
      contentByEnv: {
        macos: '**Attention à la dernière place.** `dseditgroup` attend le nom du **groupe** à la fin, après toutes les options. Et n\'ajoutez personne au groupe `admin` pour ouvrir un simple dossier : il ouvre tout le reste avec.',
        windows: '**Donner n\'est pas fermer.** Un dossier créé à la racine de `C:` hérite de droits : tous les comptes peuvent y lire. Pour le réserver au groupe, on coupe l\'héritage en gardant les administrateurs : `icacls C:\\Photo /inheritance:r /grant "Administrators:(OI)(CI)F"`. Sans ce dernier morceau, plus personne n\'entre.',
      },
    },
    {
      type: 'info',
      content:
        '**Un groupe tout neuf compte à la prochaine connexion.** Si Paul est déjà connecté, il doit fermer sa session et la rouvrir. C\'est la cause numéro un du « ça ne marche toujours pas » qui suit cette opération.',
    },
    {
      type: 'tip',
      content:
        'Dans un dossier d\'équipe, chacun crée des fichiers à son propre nom, que les autres ne peuvent pas toujours modifier. Le bit SGID, vu avec les droits spéciaux, règle la moitié du problème : avec `chmod 2770`, tout nouveau fichier prend le groupe du dossier.',
      contentByEnv: {
        macos: 'Bonne nouvelle : sur un Mac, un nouveau fichier prend déjà le groupe du dossier où il naît. Sur un serveur Linux, il faut le demander, avec le bit SGID vu avec les droits spéciaux.',
        windows: 'Nommez les groupes d\'après le métier, pas d\'après les personnes : `compta` survivra à trois réorganisations, `equipe-de-paul` à aucune.',
      },
    },
  ],
  exercise: {
    instruction: 'La comptabilité veut un dossier à elle : `/srv/compta`. Son équipe y écrit, personne d\'autre n\'y entre.',
    instructionByEnv: {
      macos: 'La comptabilité veut un dossier à elle : `/Users/Shared/compta`. Son équipe y écrit, personne d\'autre n\'y entre.',
      windows: 'La comptabilité veut un dossier où son équipe peut écrire : `C:\\Compta`.',
    },
    hint: 'Le groupe, la personne, le dossier, puis la preuve.',
    steps: [
      {
        instruction: `Créez le groupe \`${GROUP}\`.`,
        hint: 'Première ligne de la théorie, avec un autre nom.',
        check: (ctx) => hasGroup(ctx, GROUP),
      },
      {
        instruction: `Mettez-y Inès (\`${NEW}\`), sans lui retirer son groupe actuel, \`${OTHER_GROUP}\`.`,
        hint: 'Ajouter, pas remplacer : une seule lettre fait la différence.',
        hintByEnv: { macos: 'L\'action s\'appelle `edit`, et le nom du groupe vient en dernier.', windows: 'Le groupe d\'abord, la personne ensuite.' },
        check: joined,
        warn: lostGroup,
      },
      {
        instruction: `Donnez le dossier au groupe \`${GROUP}\`.`,
        instructionByEnv: { windows: `Donnez au groupe \`${GROUP}\` le droit de modifier \`C:\\Compta\` et tout ce qu'on y créera.` },
        hint: 'On change le groupe du dossier, pas ses droits : c\'est la commande des propriétaires.',
        hintByEnv: { windows: 'Une option donne un droit, `M` veut dire modifier, et deux morceaux entre parenthèses l\'étendent au contenu.' },
        check: (ctx) => joined(ctx) && given(ctx),
        warn: (ctx) => lostGroup(ctx) ?? (ctx.env === 'windows' && (shared(ctx)?.acl?.length ?? 0) > 0 ? 'Le groupe a un droit, mais pas celui de modifier. Relisez les lettres de la théorie.' : undefined),
      },
      {
        instruction: 'Réglez ses droits : tout pour le propriétaire et le groupe, rien pour les autres.',
        instructionByEnv: { windows: `Qui est dans le groupe \`${GROUP}\` ? Affichez ses membres.` },
        hint: 'Trois chiffres : 7 veut dire tout, 0 veut dire rien.',
        hintByEnv: { windows: 'La même famille de commandes que pour ajouter, avec le verbe qui lit.' },
        check: (ctx) => joined(ctx) && given(ctx) && (ctx.env === 'windows' ? members(ctx) : closed(ctx)),
        warn: lostGroup,
      },
      {
        instruction: `Prouvez-le : à la place d'Inès, créez un fichier \`essai.txt\` dans le dossier.`,
        instructionByEnv: { windows: 'Affichez enfin les droits de `C:\\Compta` : le groupe doit y figurer.' },
        hint: 'Une option de `sudo` lance une commande sous un autre compte. Et `touch` crée un fichier vide.',
        hintByEnv: { windows: 'La commande des droits, avec le dossier seul.' },
        check: (ctx) => joined(ctx) && given(ctx) && (ctx.env === 'windows' ? rightsShown(ctx) : closed(ctx) && proof(ctx)),
        warn: (ctx) => {
          if (lostGroup(ctx)) return lostGroup(ctx);
          const folder = shared(ctx);
          const there = folder?.type === 'directory' ? folder.children['essai.txt'] : undefined;
          if (ctx.env !== 'windows' && there && there.owner !== NEW && new RegExp(`-u\\s*${NEW}`).test(ctx.command)) return `\`essai.txt\` est déjà là, et il est à \`${there.owner}\`, pas à Inès. Supprimez-le, puis laissez-la le créer.`;
          return ctx.env !== 'windows' && /touch|tee|>/.test(ctx.command) && !new RegExp(`-u\\s*${NEW}`).test(ctx.command) ? 'Ce n\'est pas Inès qui vient d\'essayer, c\'est vous. La preuve ne vaut que sous son compte à elle.' : undefined;
        },
      },
    ],
    setup: folderToShare,
    successMessage: 'Un groupe, un dossier, une preuve. Vous-même n\'y entrez plus sans droits d\'administrateur : c\'est voulu, vous n\'êtes pas du groupe. Le mois prochain, une nouvelle collègue arrivera à la comptabilité : une seule ligne suffira, et vous ne toucherez plus au dossier.',
  },
};
