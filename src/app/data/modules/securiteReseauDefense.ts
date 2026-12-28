/**
 * Lessons empreinte-serveur and pare-feu of « Sécurité réseau »: check that a
 * server is the right one, then choose what the outside may reach.
 * English in i18n/lessons/securite-reseau-2.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { hostKey } from '../commands/sshKeygen';
import { macFirewall } from '../commands/macFirewall';
import { ufwOf } from '../commands/ufw';
import { noFirewall, printOf, SERVERS, twoServers } from '../reseauSetup';
import { shownLines } from './journauxChecks';
import { blocked, closed, DOORS_BLOCKED, doorsBlocked, doorsReady, mentions, misplaced, noteOf, opened } from './reseauChecks';

const KEYS = 'cles.txt';
const ALERT = 'alerte.txt';
const keys = ({ state }: ExerciseCheckContext) => noteOf(state, KEYS);
const hasKeys = (ctx: ExerciseCheckContext) => [SERVERS.rightKey, SERVERS.shownKey].every((k) => keys(ctx).includes(hostKey(k)));
const alert = ({ state }: ExerciseCheckContext) => noteOf(state, ALERT);

export const empreinteServeur: Lesson = {
  id: 'empreinte-serveur',
  title: 'L\'empreinte d\'un serveur — Est-ce bien lui ?',
  description: 'Vérifier la clé d\'un serveur avant de lui confier un mot de passe, et repérer celui qui se fait passer pour un autre',
  blocks: [
    {
      type: 'text',
      content:
        'Chiffrer une conversation ne sert à rien si l\'on parle à la mauvaise personne. Un attaquant placé entre vous et le serveur peut répondre à sa place, lire tout ce que vous envoyez, puis le transmettre : c\'est l\'attaque de l\'**homme du milieu**.\n\nPour l\'éviter, chaque serveur a une clé unique. Sa partie publique se résume en une ligne courte, son **empreinte**. Même serveur, même empreinte. Une seule différence, et c\'est une autre clé.',
    },
    {
      type: 'text',
      content:
        '**Deux façons de vérifier.**\n• **HTTPS** : une autorité reconnue a vérifié que le domaine appartient bien à celui qui demande, et signe un certificat. Votre navigateur contrôle la signature pour vous.\n• **SSH** : il n\'y a pas d\'autorité. À la première connexion, SSH vous montre l\'empreinte et vous demande si vous la reconnaissez. Beaucoup de gens tapent `yes` sans lire. Toute la sécurité tient pourtant à cette question.',
    },
    {
      type: 'code',
      content: '$ ssh-keyscan -t ed25519 moulin.example > moulin.txt\n# moulin.example:22 SSH-2.0-OpenSSH_9.6p1 Ubuntu-3ubuntu13.20\n$ ssh-keygen -lf moulin.txt\n256 SHA256:urwYIxYjoYeGRx6fM8gzRE2vmHP5G/406ahw1qD1qAw moulin.example (ED25519)',
      contentByEnv: {
        windows: 'PS> ssh-keyscan -t ed25519 moulin.example > moulin.txt\n# moulin.example:22 SSH-2.0-OpenSSH_9.6p1 Ubuntu-3ubuntu13.20\nPS> ssh-keygen -lf moulin.txt\n256 SHA256:urwYIxYjoYeGRx6fM8gzRE2vmHP5G/406ahw1qD1qAw moulin.example (ED25519)',
      },
      label: 'Copier la clé d\'un serveur, puis calculer son empreinte',
    },
    {
      type: 'text',
      content:
        '`ssh-keyscan` demande sa clé au serveur, sans se connecter. `-t ed25519` choisit le type de clé, ici le plus moderne. On peut donner **plusieurs serveurs** à la suite, séparés par une espace.\n\n`ssh-keygen -l` affiche l\'empreinte au lieu de créer une clé, et `-f` désigne le fichier à lire. La réponse donne la taille, l\'empreinte, le serveur et le type.',
    },
    {
      type: 'warning',
      content:
        '`ssh-keyscan` rapporte ce que le serveur **prétend** être. Si un attaquant est au milieu, vous copiez sa clé. La vérification n\'existe que si vous comparez avec une empreinte reçue **par un autre chemin** : au téléphone, sur papier, dans la console de l\'hébergeur.',
    },
    {
      type: 'info',
      content:
        '**Une empreinte a changé ?** SSH vous arrête avec un grand message : `REMOTE HOST IDENTIFICATION HAS CHANGED`. Il y a deux explications. Le serveur a été réinstallé, ou quelqu\'un se fait passer pour lui. Dans les deux cas, on ne force pas : on appelle l\'administrateur.',
    },
  ],
  exercise: {
    instruction: 'Avant de confier un mot de passe aux deux serveurs du Fournil, vérifiez qu\'ils sont bien ceux de `fiche.txt`. L\'un des deux ment.',
    hint: 'La fiche donne les noms et les bonnes empreintes. À vous d\'obtenir celles que les serveurs présentent.',
    steps: [
      {
        instruction: 'Lisez la fiche, puis récupérez la clé des **deux** serveurs qu\'elle nomme, dans un seul fichier : `cles.txt`.',
        hint: 'La commande de la théorie accepte plusieurs serveurs. Sinon, faites-le en deux fois et ajoutez avec `>>`.',
        check: hasKeys,
        warn: (ctx) => {
          if ([SERVERS.rightKey, SERVERS.shownKey].some((k) => keys(ctx).includes(hostKey(k)))) return 'Il n\'y a qu\'une clé dans `cles.txt`. Ajoutez celle de l\'autre serveur, sans effacer la première.';
          if (/^ssh\s/.test(ctx.command.trim())) return 'Ne vous connectez pas encore : c\'est justement ce qu\'il faut vérifier avant.';
          if (/ssh-keyscan/.test(ctx.command) && shownLines(ctx).some((l) => l.includes(' ssh-ed25519 '))) return 'La clé est à l\'écran, pas encore dans `cles.txt`. Envoyez-la dans le fichier avec une redirection.';
          if (/ssh-keyscan.*-t\s*(rsa|ecdsa)/.test(ctx.command)) return 'Ce serveur ne montre qu\'un type de clé : celui de la théorie.';
          return misplaced(ctx, KEYS);
        },
      },
      {
        instruction: 'Une clé est trop longue pour être comparée à l\'œil. Affichez l\'**empreinte** de chaque clé de `cles.txt`.',
        hint: 'C\'est l\'outil qui crée les clés SSH, avec l\'option qui affiche au lieu de créer.',
        check: (ctx) => [SERVERS.rightKey, SERVERS.shownKey].every((k) => shownLines(ctx).some((l) => l.includes(printOf(k)))),
        warn: (ctx) => (hasKeys(ctx) ? undefined : 'Le fichier `cles.txt` n\'a plus les deux clés. Récupérez-les à nouveau.'),
      },
      {
        instruction: 'Comparez avec `fiche.txt`. Écrivez dans `alerte.txt` le nom complet du serveur dont l\'empreinte ne correspond pas.',
        hint: 'Affichez la fiche juste après les empreintes. Les premiers caractères suffisent souvent à voir la différence.',
        check: ({ state }) => mentions(noteOf(state, ALERT), SERVERS.wrong) && !mentions(noteOf(state, ALERT), SERVERS.right),
        warn: (ctx) => {
          if (mentions(alert(ctx), SERVERS.right)) return mentions(alert(ctx), SERVERS.wrong) ? 'Un seul des deux ment : ne gardez que celui-là.' : 'Celui-ci est honnête : son empreinte est la même que sur la fiche. Regardez l\'autre.';
          return /sauvegarde/i.test(alert(ctx)) ? 'C\'est le bon. Écrivez son nom complet, comme sur la fiche.' : misplaced(ctx, ALERT);
        },
      },
    ],
    setup: twoServers,
    successMessage: 'Bravo ! Le serveur de sauvegarde ne présente pas la bonne clé. Réinstallé, ou usurpé ? L\'administratrice le dira. En attendant, aucun mot de passe n\'est parti.',
  },
};

const DATABASE = 5432;
const text = (ctx: ExerciseCheckContext) => shownLines(ctx).join('\n');

export const pareFeu: Lesson = {
  id: 'pare-feu',
  title: 'Le pare-feu — Fermer par défaut',
  description: 'Choisir ce que l\'extérieur peut atteindre, sans se couper soi-même l\'accès',
  blocks: [
    {
      type: 'text',
      content:
        'Un **pare-feu** se place devant les ports et décide qui passe. La bonne règle tient en une phrase : **tout est fermé, sauf ce que l\'on ouvre exprès**. Lister les dangers ne marche pas, car on en oublie toujours un. Lister ce qui est utile est court, et facile à relire.',
    },
    {
      type: 'text',
      content:
        '**Le pare-feu d\'Ubuntu : `ufw`.** Il demande toujours `sudo`.\n• `sudo ufw status` : est-il allumé, et avec quelles règles ?\n• `sudo ufw allow 8080/tcp` : laisser entrer sur le port 8080.\n• `sudo ufw delete allow 8080/tcp` : retirer cette règle.\n• `enable` l\'allume, `disable` l\'éteint.\n\nUne fois allumé, `ufw` refuse tout ce qui entre et laisse sortir. Les règles se préparent **pendant qu\'il est éteint**. Les lignes marquées `(v6)` répètent chaque règle pour les adresses IPv6.',
      contentByEnv: {
        macos:
          '**Le pare-feu de macOS.** Il se règle dans Réglages Système > Réseau > Coupe-feu, ou avec une commande qui n\'a pas de nom court. On l\'appelle par son chemin complet, et il faut `sudo` pour changer un réglage.\n• `/usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate` : est-il allumé ?\n• `--setglobalstate off` : l\'éteindre. Avec `on`, il s\'allume.\n• `--getstealthmode` : lire le **mode furtif**. `--setstealthmode off` le coupe ; avec `on`, il se met en marche.\n\nCe pare-feu raisonne par programme, et non par port. En mode furtif, le Mac ne répond plus aux machines inconnues qui le sondent.',
        windows:
          '**Le pare-feu de Windows** fonctionne avec des règles. Chaque logiciel peut ajouter la sienne pendant son installation, souvent sans que personne ne la relise.\n• `Get-NetFirewallRule -DisplayName "Serveur Web*"` : lire les règles dont le nom commence ainsi. Regardez `Enabled` et `Action`.\n• `Disable-NetFirewallRule -DisplayName "Serveur Web 8080"` : éteindre une règle, sans la perdre.\n• `New-NetFirewallRule -DisplayName "Bloquer 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Block` : en créer une.\n\nUne règle qui bloque gagne toujours contre une règle qui autorise. Sur un vrai PC, il faut ouvrir PowerShell en administrateur.',
      },
    },
    {
      type: 'warning',
      content:
        '**Le piège classique.** Vous administrez un serveur à distance, par SSH. Vous allumez le pare-feu sans avoir autorisé le port 22 : la porte se ferme derrière vous, et vous êtes dehors. **D\'abord la règle pour SSH, ensuite l\'interrupteur.** Sur un vrai serveur, `ufw` vous demande d\'ailleurs de confirmer avant de s\'allumer.',
      contentByEnv: {
        macos:
          '**Un pare-feu ne protège pas de tout.** Il arrête les connexions qui **entrent**. Il ne vous protège pas d\'un lien piégé sur lequel vous cliquez : dans ce cas, c\'est vous qui ouvrez la conversation.',
        windows:
          '**Le piège classique.** Vous administrez un PC par le bureau à distance et vous bloquez le port 3389 : la porte se ferme derrière vous. Avant de bloquer un port, demandez-vous toujours si vous n\'êtes pas en train de l\'utiliser.',
      },
    },
    {
      type: 'info',
      content:
        '**Deux barrières valent mieux qu\'une.** Le programme écoute sur `127.0.0.1`, et le pare-feu ferme le port. Si une mise à jour défait la première, la seconde tient encore. C\'est la **défense en profondeur**. Chez un hébergeur, il existe souvent un troisième pare-feu, dans la console web : pensez à le lire aussi.',
    },
    {
      type: 'tip',
      content: 'Relisez vos règles tous les trois mois. Pour chacune, une question : « qui en a besoin, aujourd\'hui ? » Si personne ne sait répondre, coupez-la.',
    },
  ],
  exercise: {
    instruction: 'La base de données du Fournil (port 5432) est visible de tous. Fermez-la, en gardant le site et SSH ouverts.',
    instructionByEnv: {
      macos: 'Préparez ce MacBook pour un Wi-Fi public : pare-feu allumé et mode furtif.',
      windows: 'La base de données (port 5432) est ouverte à tout le réseau. Éteignez la règle fautive, puis bloquez le port.',
    },
    hint: 'Regardez, préparez, agissez, puis vérifiez. La théorie montre chaque geste sur un autre port.',
    hintByEnv: { macos: 'Regardez, agissez, puis vérifiez. La théorie montre les options dans l\'autre sens.' },
    steps: [
      {
        instruction: 'Le pare-feu est-il allumé ? Affichez son état.',
        instructionByEnv: { windows: 'Une règle au nom de PostgreSQL existe. Affichez-la : est-elle active, et que fait-elle ?' },
        hint: 'Il refuse de répondre sans les droits d\'administrateur.',
        hintByEnv: { macos: 'Le chemin complet de la commande est dans la théorie : la touche Tab ou un copier-coller évitent les fautes.', windows: 'Vous ne connaissez que le début du nom : pensez au joker `*`.' },
        check: (ctx) => /^Status: |^Firewall is (enabled|disabled)/m.test(text(ctx)) || (ctx.env === 'windows' && /DisplayName\s+: PostgreSQL/.test(text(ctx))),
        warn: (ctx) => (/need to be root/.test(ctx.lines.map((l) => l.text).join('\n')) ? 'Il faut les droits d\'administrateur, même pour lire : `sudo` devant la commande, à chaque fois.' : undefined),
      },
      {
        instruction: 'Éteint. Avant de l\'allumer, préparez les règles : laissez entrer SSH, puis le site en HTTPS.',
        instructionByEnv: { macos: 'Éteint. Allumez-le.', windows: 'Active, et elle autorise tout le monde. Éteignez-la, sans la supprimer.' },
        hint: 'Une règle par port. Les deux numéros sont dans le message d\'accueil.',
        hintByEnv: { macos: 'C\'est la même commande, avec l\'option qui change l\'état général. Il faut les droits d\'administrateur.', windows: 'Cette commande veut le nom complet de la règle, tel que `DisplayName` l\'affiche.' },
        check: (ctx) => (ctx.env === 'macos' ? macFirewall(ctx.state).enabled : ctx.env === 'windows' ? !opened(ctx.state, DATABASE) : doorsReady(ctx.state)),
        warn: (ctx) => {
          if (ctx.env !== 'linux') return /Must be root/.test(ctx.lines.map((l) => l.text).join('\n')) ? 'Lire est permis à tous. Pour changer un réglage, il faut les droits d\'administrateur.' : undefined;
          const { active, rules } = ufwOf(ctx.state);
          if (active) return 'Le pare-feu est allumé, mais il manque la règle de SSH ou celle du site. Sur un vrai serveur, vous seriez peut-être déjà dehors. Ajoutez vite ce qui manque.';
          return rules.length ? 'Les règles se préparent. Il en faut une pour SSH (22) **et** une pour le site en HTTPS (443).' : undefined;
        },
      },
      {
        instruction: 'Les bonnes portes sont prévues. Allumez le pare-feu : la base de données doit se retrouver fermée.',
        instructionByEnv: { macos: 'Allumé. Sur un Wi-Fi public, mieux vaut aussi ne pas répondre aux inconnus : activez le mode furtif.', windows: 'Une mise à jour peut rallumer cette règle. Ajoutez une deuxième barrière : une règle à vous, qui **bloque** le port 5432 en entrée.' },
        hint: 'Un seul mot après `ufw`. Inutile d\'écrire une règle pour la base de données : tout ce qui n\'est pas ouvert est fermé.',
        hintByEnv: { macos: 'Même commande, avec l\'option du mode furtif.', windows: 'Reprenez l\'exemple de la théorie : le sens, le protocole, le port et l\'action.' },
        check: (ctx) => closed(ctx.state, ctx.env, DATABASE),
        warn: (ctx) => {
          if (ctx.env === 'windows') return doorsBlocked(ctx.state) ? DOORS_BLOCKED : /^new-netfirewallrule/i.test(ctx.command.trim()) && !blocked(ctx.state, DATABASE) ? 'La règle créée ne bloque pas ce port. Vérifiez le port, le protocole, le sens `Inbound` et l\'action `Block`.' : undefined;
          if (ctx.env === 'macos') return macFirewall(ctx.state).enabled ? undefined : 'Le pare-feu est de nouveau éteint : rallumez-le.';
          if (!doorsReady(ctx.state)) return 'Il manque à nouveau la règle de SSH ou celle du site.';
          return ufwOf(ctx.state).active ? 'Le pare-feu est allumé, mais une règle ou le réglage par défaut laisse encore passer la base de données. Relisez les règles, puis retirez celle de trop.' : undefined;
        },
      },
      {
        instruction: 'Un réglage n\'est sûr qu\'une fois relu. Affichez à nouveau l\'état du pare-feu, avec ses règles.',
        instructionByEnv: { macos: 'Un réglage n\'est sûr qu\'une fois relu. Affichez l\'état du mode furtif.', windows: 'Un réglage n\'est sûr qu\'une fois relu. Affichez votre nouvelle règle, et vérifiez `Enabled` et `Action`.' },
        hint: 'La même commande qu\'à la première étape.',
        hintByEnv: { macos: 'L\'option qui lit le mode furtif, et non celle qui le change.', windows: 'La même commande qu\'à la première étape, avec le nom de votre règle.' },
        check: (ctx) => closed(ctx.state, ctx.env, DATABASE) && (ctx.env === 'macos' ? /--getstealthmode/.test(ctx.command) && /stealth mode is on/.test(text(ctx)) : ctx.env === 'windows' ? /^get-netfirewallrule/i.test(ctx.command.trim()) && /Action\s+: Block/.test(text(ctx)) : /^Status: active/m.test(text(ctx))),
        warn: (ctx) => (closed(ctx.state, ctx.env, DATABASE) ? undefined : 'La protection n\'est plus complète. Refaites l\'étape précédente, puis relisez.'),
      },
    ],
    setup: noFirewall,
    successMessage: 'Bravo ! Cette machine ne montre plus que l\'utile, sans rien couper de nécessaire. Regarder, préparer, agir, relire : cet ordre vous évitera bien des sueurs froides.',
  },
};
