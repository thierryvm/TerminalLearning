/**
 * Final mission of Réseau: the result is asked, never the command.
 * English in i18n/lessons/missions-2.ts, place in missionsSetup.ts.
 */
import type { ExerciseCheckContext, Lesson } from '../curriculum';
import { homeDirExists, homeFileContent, inHomeDir, printed, printedError } from '../exerciseSteps';
import { clubSite, SITE } from '../missionsSetup';
import { typedByHand } from './offensiveChecks';

const HOST = 'serveur.example.com';
const ADDRESS = '93.184.216.34';
const siteLost = ({ state }: ExerciseCheckContext): string | undefined => (homeDirExists(state, SITE) && ['index.html', 'agenda.html'].every((f) => homeFileContent(state, SITE, f) !== undefined)
  ? undefined : 'Le dossier `site-club` n\'est plus complet. Cliquez sur « Réinitialiser » pour le retrouver.');
/** What `scp` copies: the words between its options and the destination. */
const sources = (command: string): string[] => command.split(/\s+/).slice(1, -1).filter((w) => !w.startsWith('-')).map((w) => w.replace(/["']/g, ''));
/** scp of the whole folder, to the right place, and it went through. */
const siteSent = ({ command, state, lines }: ExerciseCheckContext): boolean =>
  !printedError(lines) && command.split(/&&|;/).map((c) => c.trim()).some((c) => /^scp\s(.*\s)?-[a-zA-Z0-9]*r/.test(c)
    && /\s["']?(user@)?(serveur\.example\.com|93\.184\.216\.34):\/var\/www\/?(site-club\/?)?["']?$/.test(c)
    && sources(c).some((s) => /(^|[\\/])site-club[\\/]?[.*]?$/.test(s) || (inHomeDir(state, SITE) && /^(\.|\*|\.\/\*?)$/.test(s))));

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
        instruction: 'Ce serveur héberge aussi le site `https://example.com`. Répond-il bien ? Affichez son code de réponse, sans télécharger la page.',
        hint: 'Demandez seulement les en-têtes : une option d\'une lettre, en majuscule.',
        hintByEnv: { windows: 'Demandez seulement les en-têtes : la méthode s\'appelle Head. `curl.exe` a aussi une option pour cela.' },
        check: ({ command, lines }) => /example\.com/.test(command) && !typedByHand(command) && !printedError(lines) && /^HTTP\/[\d.]+ 200|StatusCode\s*:\s*200|^\s*200\s*$/m.test(printed(lines)),
      },
      {
        instruction: 'Il manque le logo. Téléchargez `https://example.com/logo.png` dans le dossier `site-club`, sous le nom `logo.png`.',
        hint: 'Entrez d\'abord dans le dossier, ou donnez le chemin complet du fichier à écrire. Il y a une option pour garder le nom d\'origine, et une autre pour le choisir.',
        hintByEnv: { windows: 'Le paramètre OutFile reçoit le chemin du fichier à écrire.' },
        check: ({ state }) => /logo\.png/.test(homeFileContent(state, SITE, 'logo.png') ?? ''),
        warn: (ctx) => siteLost(ctx) ?? (homeFileContent(ctx.state, 'logo.png') ? 'Le logo est téléchargé, mais dans votre dossier personnel. Déplacez-le dans `site-club`.'
          : homeFileContent(ctx.state, SITE, 'logo.png') !== undefined ? 'Il y a bien un `logo.png`, mais ce n\'est pas celui du serveur. Relisez l\'adresse du téléchargement.' : undefined),
      },
      {
        instruction: 'Tout est prêt. Envoyez le dossier `site-club` entier sur le serveur, dans `/var/www`. Votre compte là-bas s\'appelle `user`, et il a le droit d\'écrire dans ce dossier.',
        hint: 'La copie passe par SSH : la source, puis le compte, l\'arobase, le serveur, deux points et le dossier d\'arrivée. Pour un dossier entier, il faut une option.',
        check: (ctx) => !siteLost(ctx) && siteSent(ctx),
        warn: (ctx) => siteLost(ctx) ?? (/is not a regular file/.test(printed(ctx.lines)) ? 'Un dossier ne part pas comme un fichier : demandez une copie de tout ce qu\'il contient.'
          : /\brsync\b/.test(ctx.command) ? '`rsync` ferait très bien ce travail, mais il n\'est pas simulé ici. L\'autre commande de copie de la leçon suffit.'
          : /\bscp\b/.test(ctx.command) && !printedError(ctx.lines) ? 'Quelque chose est parti, mais pas ce qui était demandé. Relisez la source (`site-club`, en entier) et la destination (`/var/www` sur `serveur.example.com`).' : undefined),
      },
    ],
    successMessage: 'Mission accomplie : le serveur répond, le site est complet et il est en ligne. C\'est le trajet que suit chaque mise en ligne faite à la main.',
  },
};
