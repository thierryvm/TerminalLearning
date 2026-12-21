/**
 * Lesson web-ligne-de-commande: read what a web server says, find a database
 * dump it publishes by mistake, take it down, then check from the web.
 * English in i18n/lessons/securite-offensive-2.ts (same blocks, same order).
 */
import type { EnvId, Lesson } from '../curriculum';
import type { FSNode, TerminalState } from '../commands/types';
import { nodeAt } from '../commands/gitTree';
import { askSite, SITE_DIR, SITE_HOST } from '../commands/localSite';
import { printed, printedError, systemFile } from '../exerciseSteps';
import { publishedSite } from '../offensiveSetup2';
import { output, refused, typedByHand } from './offensiveChecks';

const holdsDump = (node: FSNode): boolean =>
  node.type === 'file' ? node.content.includes('INSERT INTO users') : Object.values(node.children).some(holdsDump);
/** The dump is still somewhere in the published folder, under any name. */
function published(state: TerminalState, env: EnvId): boolean {
  const site = nodeAt(state.root, SITE_DIR[env]);
  return site != null && holdsDump(site);
}
/** The address of the dump still names a file (emptied, or refused): the site publishes it all the same. */
const dumpFile = (state: TerminalState, env: EnvId): FSNode | undefined => systemFile(state, ...SITE_DIR[env], 'backup', 'site.sql');
const siteBroken = (state: TerminalState, env: EnvId): string | undefined =>
  systemFile(state, ...SITE_DIR[env], 'index.html')
    ? undefined
    : 'La page d\'accueil a disparu : le site du client ne répond plus. Cliquez sur « Réinitialiser » pour retrouver le site de départ.';
const robots = (state: TerminalState, env: EnvId): string => {
  const node = systemFile(state, ...SITE_DIR[env], 'robots.txt');
  return node?.type === 'file' ? node.content : '';
};
const DUMP_URL = /boulangerie\.example(:80)?\/backup\/site\.sql/i;
const HTTPS = 'Ce site ne répond qu\'en `http://`, sans `s`. Dans un vrai rapport, ce serait un constat de plus : sans HTTPS, tout circule en clair.';

export const webLigneDeCommande: Lesson = {
  id: 'web-ligne-de-commande',
  title: 'Le web en ligne de commande — Ce qu\'un site montre sans le vouloir',
  description: 'Lisez les en-têtes d\'un site, trouvez la sauvegarde qu\'il publie par erreur, retirez-la, puis vérifiez depuis le web',
  blocks: [
    {
      type: 'text',
      content:
        'Un navigateur montre une page. `curl` montre ce que le serveur a vraiment répondu, et c\'est là que travaille un testeur. Chaque réponse commence par un code.\n• **200** : le fichier existe, le voici.\n• **301** ou **302** : il est ailleurs.\n• **403** : interdit. Quelque chose existe donc sans doute à cette adresse.\n• **404** : rien ici.\n• **500** : le serveur s\'est trompé, et sa page d\'erreur en dit parfois trop.',
    },
    {
      type: 'code',
      content: '$ curl -I http://boulangerie.example\nHTTP/1.1 200 OK\nServer: nginx/1.24.0 (Ubuntu)\n$ curl http://boulangerie.example/robots.txt\nUser-agent: *\nDisallow: /backup/site.sql',
      contentByEnv: {
        macos: '$ curl -I http://boulangerie.example\nHTTP/1.1 200 OK\nServer: nginx/1.24.0\n$ curl http://boulangerie.example/robots.txt\nUser-agent: *\nDisallow: /backup/site.sql',
        windows: 'PS> curl.exe -I http://boulangerie.example\nHTTP/1.1 200 OK\nServer: nginx/1.24.0\nPS> curl.exe http://boulangerie.example/robots.txt\nUser-agent: *\nDisallow: /backup/site.sql',
      },
      label: 'Les en-têtes, puis robots.txt',
    },
    {
      type: 'text',
      content:
        '`-I` demande seulement les en-têtes. `Server` donne le logiciel et sa version : un attaquant cherche aussitôt les failles connues de cette version. Les absents parlent aussi. Sans `Content-Security-Policy`, ni `Strict-Transport-Security`, ni `X-Content-Type-Options`, le site se prive de protections offertes par les navigateurs.\n\n`robots.txt` demande aux moteurs de recherche de ne pas visiter certaines adresses. Ce n\'est pas une serrure : tout le monde peut le lire. Y écrire une adresse secrète revient à la publier.',
    },
    {
      type: 'text',
      content:
        '**Ce qu\'un testeur demande toujours.**\n• `/.env` et `/.git/HEAD` : les réglages et l\'historique du code, copiés avec le site.\n• `/backup.zip`, `/site.sql` : les sauvegardes posées « juste une minute ».\n• `/config.php.bak` : le serveur exécute un `.php` et cache son texte. Un `.bak`, il le donne tel quel, mots de passe compris.\n• `/admin` : la porte d\'entrée, parfois sans verrou.',
    },
    {
      type: 'info',
      content:
        '**Rester dans le périmètre.** Des outils comme `ffuf` ou `gobuster` essaient des milliers d\'adresses à la minute. Sur un petit serveur, cela ressemble à une attaque et peut le faire tomber. Ils ne se lancent que si le mandat le permet, à un rythme convenu. Et si vous tombez sur des données personnelles, arrêtez-vous à la preuve : une capture suffit, ne copiez pas la base.',
    },
    {
      type: 'warning',
      content:
        '**Côté défense.**\n• Le dossier publié ne contient que ce que tout le monde peut lire. Les sauvegardes vivent ailleurs.\n• Dans nginx, `server_tokens off;` cache la version. C\'est de la discrétion : la vraie protection, ce sont les mises à jour.\n• Retirer le fichier ne suffit pas. Quelqu\'un l\'a peut-être déjà copié : changez tous les mots de passe qu\'il contenait, puis cherchez son adresse dans les journaux du serveur.',
    },
    {
      type: 'tip',
      content:
        'Pour la suite, la Web Security Academy de PortSwigger est gratuite et propose de vrais labos légaux. Le classement OWASP Top 10 dit par quelles failles commencer : une sauvegarde publiée par erreur relève de la mauvaise configuration, l\'une des plus courantes.',
    },
  ],
  exercise: {
    instruction: 'Le client vous a donné son accord pour tester `http://boulangerie.example`. Trouvez ce que son site publie par erreur, retirez-le, puis prouvez que c\'est réparé.',
    hint: 'Tapez "curl -I http://boulangerie.example", puis "curl http://boulangerie.example/robots.txt", puis "curl http://boulangerie.example/backup/site.sql", puis "sudo rm /var/www/site/backup/site.sql", puis "curl -I http://boulangerie.example/backup/site.sql"',
    instructionByEnv: {
      windows: 'Le client vous a donné son accord pour tester `http://boulangerie.example`. Trouvez ce que son site publie par erreur, retirez-le, puis prouvez que c\'est réparé. Tapez `curl.exe` : il marche dans toutes les versions de PowerShell.',
    },
    hintByEnv: {
      windows: 'Tapez "curl.exe -I http://boulangerie.example", puis "curl.exe http://boulangerie.example/robots.txt", puis "curl.exe http://boulangerie.example/backup/site.sql", puis "Remove-Item site\\backup\\site.sql", puis "curl.exe -I http://boulangerie.example/backup/site.sql"',
    },
    steps: [
      {
        instruction: 'Que dit le serveur sur lui-même ? Demandez ses en-têtes : `curl -I http://boulangerie.example`.',
        instructionByEnv: { windows: 'Que dit le serveur sur lui-même ? Demandez ses en-têtes : `curl.exe -I http://boulangerie.example`.' },
        hint: 'Tapez : curl -I http://boulangerie.example',
        hintByEnv: { windows: 'Tapez : curl.exe -I http://boulangerie.example' },
        check: ({ command, lines }) => !typedByHand(command) && /^Server: nginx/m.test(output(lines)),
        warn: ({ command, env, state }) =>
          siteBroken(state, env) ??
          (/https:\/\/boulangerie/i.test(command)
            ? HTTPS
            : /^curl(\.exe)?\s/i.test(command.trim()) && /boulangerie\.example/.test(command)
              ? 'Vous avez reçu la page, sans ses en-têtes. Ajoutez `-I`, avec un i majuscule.'
              : undefined),
      },
      {
        instruction: 'nginx, avec son numéro de version : à noter. Que veut-il cacher aux moteurs de recherche ? Lisez `curl http://boulangerie.example/robots.txt`.',
        instructionByEnv: { windows: 'nginx, avec son numéro de version : à noter. Que veut-il cacher aux moteurs de recherche ? Lisez `curl.exe http://boulangerie.example/robots.txt`.' },
        hint: 'Tapez : curl http://boulangerie.example/robots.txt',
        hintByEnv: { windows: 'Tapez : curl.exe http://boulangerie.example/robots.txt' },
        check: ({ command, lines }) => !typedByHand(command) && /Disallow: \/backup\/site\.sql/.test(output(lines)),
        warn: ({ command, env, state }) =>
          siteBroken(state, env) ??
          (/https:\/\/boulangerie/i.test(command)
            ? HTTPS
            : !/Disallow: \/backup/.test(robots(state, env))
              ? 'Le fichier `robots.txt` a disparu, et l\'indice avec lui. Cliquez sur « Réinitialiser » pour retrouver le site de départ.'
              : undefined),
      },
      {
        instruction: 'Une adresse « interdite », donnée à tout le monde. Est-elle vraiment fermée ? Demandez-la : `curl http://boulangerie.example/backup/site.sql`.',
        instructionByEnv: { windows: 'Une adresse « interdite », donnée à tout le monde. Est-elle vraiment fermée ? Demandez-la : `curl.exe http://boulangerie.example/backup/site.sql`.' },
        hint: 'Tapez : curl http://boulangerie.example/backup/site.sql',
        hintByEnv: { windows: 'Tapez : curl.exe http://boulangerie.example/backup/site.sql' },
        // The proof is the answer of the web server. When the file was removed first, asking for it is enough.
        check: ({ command, env, lines, state }) =>
          !typedByHand(command) && DUMP_URL.test(command) && (!published(state, env) || (!printedError(lines) && !/\b40[34] /.test(output(lines)))),
        warn: ({ command, env, lines, state }) =>
          siteBroken(state, env) ??
          (/https:\/\/boulangerie/i.test(command)
            ? HTTPS
            : /INSERT INTO users/.test(output(lines))
              ? 'Vous avez lu le fichier sur le disque du serveur. La faille, c\'est que n\'importe qui l\'obtient par le web : prouvez-le avec `curl`.'
              : published(state, env) && askSite(state, env, `${SITE_HOST}/backup/site.sql`)?.status !== 200
                ? 'Le serveur ne donne plus ce fichier, alors que votre preuve n\'est pas faite : il a changé de place, de nom ou de droits. Cliquez sur « Réinitialiser » pour retrouver le site de départ.'
                : undefined),
      },
      {
        instruction: 'Le compte `admin` et son mot de passe, offerts à tout Internet. Vous avez votre preuve : retirez le fichier du site avec `sudo rm /var/www/site/backup/site.sql`.',
        instructionByEnv: { windows: 'Le compte `admin` et son mot de passe, offerts à tout Internet. Vous avez votre preuve : retirez le fichier du site avec `Remove-Item site\\backup\\site.sql`.' },
        hint: 'Tapez : sudo rm /var/www/site/backup/site.sql',
        hintByEnv: { windows: 'Tapez : Remove-Item site\\backup\\site.sql' },
        check: ({ env, state }) => !published(state, env) && !dumpFile(state, env) && !siteBroken(state, env),
        warn: (ctx) => {
          const broken = siteBroken(ctx.state, ctx.env);
          if (broken) return broken;
          if (refused(ctx)) return 'Refusé : le dossier appartient au serveur web. Relancez la commande avec `sudo` devant.';
          if (!published(ctx.state, ctx.env)) return 'Le fichier est vide, mais il est toujours publié. Supprimez-le : `rm` le retire du site.';
          return /^(sudo\s+)?(mv|cp|chmod|move-item|rename-item|ren|mi|move)\b/i.test(ctx.command.trim())
            ? 'La base de données est toujours dans le dossier du site : changer son nom ou ses droits ne suffit pas. Supprimez-la, ou sortez-la de ce dossier.'
            : undefined;
        },
      },
      {
        instruction: 'Vérifiez comme un visiteur, depuis le web : `curl -I http://boulangerie.example/backup/site.sql` doit répondre 404.',
        instructionByEnv: { windows: 'Vérifiez comme un visiteur, depuis le web : `curl.exe -I http://boulangerie.example/backup/site.sql` doit répondre 404.' },
        hint: 'Tapez : curl -I http://boulangerie.example/backup/site.sql',
        hintByEnv: { windows: 'Tapez : curl.exe -I http://boulangerie.example/backup/site.sql' },
        check: ({ command, env, lines, state }) =>
          !published(state, env) && !siteBroken(state, env) && !typedByHand(command) && DUMP_URL.test(command) && /\b404\b/.test(printed(lines)),
        warn: ({ command, env, state }) =>
          siteBroken(state, env) ??
          (published(state, env) || dumpFile(state, env)
            ? 'La base de données est revenue dans le dossier du site : retirez-la de nouveau.'
            : /https:\/\/boulangerie/i.test(command)
              ? HTTPS
              : undefined),
      },
    ],
    setup: publishedSite,
    successMessage: 'Bravo ! Vous avez suivi la piste d\'un attaquant avec une seule commande, puis vous avez vérifié votre correction de l\'extérieur. Il reste une ligne à écrire au client : changer le mot de passe `admin`, car quelqu\'un a peut-être lu ce fichier avant vous.',
  },
};
