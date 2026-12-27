/**
 * "La machine" (/app/machine, /en/app/machine): a real Debian and three
 * outages. The scripts that break and check it are in lib/machine/outages.ts.
 * The hints name the tool or the place, never the line to type: the full
 * commands wait behind the last button.
 */
import { OUTAGE_NAMES } from '@/lib/machine/outageLessons';
import type { OutageId } from '@/lib/machine/outages';
import type { Locale } from './locale';

export interface OutageCopy {
  name: string;
  skill: string;
  ticket: string;
  goal: string;
  know: string[];
  first: string;
  hints: [string, string, string];
  /** For the variant of this start (OUTAGES[id].setups). */
  solution: (variant: number) => { cmd: string; why: string }[];
  /** The words a check can print, besides `ok`. */
  reasons: Record<string, string>;
  after: string;
  lessons: { to: string; label: string }[];
}

export interface MachineCopy {
  metaTitle: string;
  title: string;
  intro: string;
  closed: string;
  preview: string;
  back: string;
  facts: string[];
  small: string;
  choose: string;
  start: string;
  size: (mb: number) => string;
  loading: (percent: number) => string;
  slow: string;
  preparing: string;
  ready: string;
  failed: Record<'download' | 'busy' | 'start' | 'stopped', string>;
  retry: string;
  frame: string;
  leave: string;
  ticket: string;
  goal: string;
  know: string;
  first: string;
  home: string;
  check: string;
  checking: string;
  unknown: string;
  silent: string;
  fixed: string;
  after: string;
  hint: (n: number) => string;
  hintLabel: (n: number) => string;
  solution: string;
  showSolution: string;
  read: string;
  missing: (n: number) => string;
  done: string;
  advised: string;
  free: string;
  hold: string;
  linux: string;
  kept: string;
  another: string;
  again: string;
  confirm: string;
  outages: Record<OutageId, OutageCopy>;
}

/** What the variants change, in the order of OUTAGES[id].setups. */
const SETTINGS = ['/srv/intranet', 'listen 80', 'index.html'];
const BIG_FILES = ['.transfert/export-test.tmp', '.essais/copie-test.img', '.temporaire/test-disque.bin'];

const fr: MachineCopy = {
  metaTitle: 'La machine : réparer un vrai Linux',
  title: 'La machine',
  intro: 'Un vrai Linux démarre dans cette page, avec une panne dedans. À toi de la trouver et de la réparer.',
  closed: 'La machine n’est pas encore ouverte. Elle arrive bientôt.',
  preview: 'Tu es sur une version d’essai du site : la machine ne peut pas y démarrer. Ouvre-la sur le vrai site :',
  back: 'Voir le parcours Administration système',
  facts: [
    'C’est toujours un Linux (un vrai Debian), même si tu apprends sur macOS ou Windows. Il répond en anglais, comme beaucoup de serveurs.',
    'Tu ne peux rien abîmer : la machine vit dans cet onglet et disparaît quand tu le fermes.',
    'Elle n’a pas accès à Internet : apt ne peut rien télécharger.',
    'Elle est plus lente qu’un vrai serveur. Une commande peut prendre plusieurs secondes.',
    'Rien n’est enregistré : cet exercice ne compte ni dans ta progression ni dans ton attestation.',
    'Tu utilises le tuteur IA ? Enregistre ta clé avant de démarrer. Par sécurité, taper une clé ou une phrase de passe demande de fermer la machine, donc de recommencer la panne. Une clé chiffrée redemande sa phrase à chaque page.',
  ],
  small: 'Prévue pour un ordinateur : sur un téléphone, l’écran est étroit et la machine peut être très lente.',
  choose: 'Choisis une panne',
  start: 'Démarrer la machine',
  size: (mb) => `Environ ${mb} Mo à télécharger la première fois.`,
  loading: (percent) => `Téléchargement de la machine : ${percent} %`,
  slow: 'Ta connexion est lente. Laisse cette page ouverte : si le téléchargement se coupe, il reprend tout seul où il en était.',
  preparing: 'Téléchargement terminé. La machine s’allume et la panne se met en place : compte dix à trente secondes.',
  ready: 'La machine est prête. Le clavier est dans son terminal.',
  failed: {
    download: 'Le téléchargement de la machine a échoué. Vérifie ta connexion, puis réessaie : il reprendra où il en était.',
    busy: 'La machine a été téléchargée trop de fois depuis ta connexion, peut-être par d’autres personnes du même réseau. Attends dix minutes, puis réessaie.',
    start: 'La machine est téléchargée, mais elle n’a pas démarré. Réessaie, ou essaie un autre navigateur à jour, sur un ordinateur.',
    stopped: 'La machine s’est arrêtée. Réessaie : elle repartira de la panne du début.',
  },
  retry: 'Réessayer',
  frame: 'Terminal de la machine virtuelle',
  leave: 'Une longue réponse s’ouvre dans un lecteur : les flèches la parcourent, y compris vers la droite, et q la ferme. Pour coller : Ctrl + Maj + V, ou Cmd + V sur un Mac. Pour copier : sélectionne le texte, puis clic droit. Au clavier, Maj + Tab sort du terminal.',
  ticket: 'Le message reçu',
  goal: 'C’est réparé quand',
  know: 'Ce que tu sais du serveur',
  first: 'Par où commencer',
  home: 'Le dossier où tu arrives est vide : ls n’y affiche rien, et c’est normal.',
  check: 'Vérifier la réparation',
  checking: 'Vérification…',
  unknown: 'Pas encore réparé.',
  silent: 'La machine ne répond pas. Elle est peut-être occupée : attends un peu, puis vérifie encore. Sinon, recommence la panne.',
  fixed: 'Réparé !',
  after: 'Et dans un vrai service ?',
  hint: (n) => `Afficher l’indice ${n} sur 3`,
  hintLabel: (n) => `Indice ${n}`,
  solution: 'Une réparation possible',
  showSolution: 'Voir une réparation possible',
  read: 'À lire avant',
  missing: (n) => (n === 1 ? 'Encore une leçon avant d’ouvrir cette panne.' : `Encore ${n} leçons avant d’ouvrir cette panne.`),
  done: 'faite',
  advised: '(conseillée)',
  free: 'Chaque panne s’ouvre quand tu as fait ses leçons : elles donnent tout ce qu’il faut pour réparer. Tu connais déjà les bases ? Tu peux tout débloquer, les modules aussi.',
  hold: 'Tout débloquer',
  linux: 'La machine est toujours un Linux. Ces leçons s’ouvrent donc en version Linux, et ton système revient quand tu les quittes.',
  kept: 'La machine reste ouverte pendant que tu lis : reviens par « Machine Linux », dans le menu.',
  another: 'Choisir une autre panne',
  again: 'Recommencer cette panne',
  confirm: 'La machine actuelle sera effacée. Continuer ?',
  outages: {
    config: {
      name: OUTAGE_NAMES.config.fr,
      skill: 'Lire un journal et corriger un réglage',
      ticket: '« Quelqu’un a modifié un réglage du serveur web ce matin. Depuis, l’intranet ne s’affiche plus du tout. »',
      goal: 'le service nginx tourne et que l’intranet répond sur http://localhost.',
      know: [
        'Le serveur web s’appelle nginx. C’est un service.',
        'Il lit tous les fichiers du dossier /etc/nginx/sites-enabled. Si tu fais une copie, range-la ailleurs, dans ton dossier personnel par exemple.',
        'Ton compte peut utiliser sudo, sans mot de passe.',
      ],
      first: 'Vois la panne de tes yeux : tape curl localhost, puis Entrée. curl demande la page de l’intranet, comme le ferait un navigateur. Demande ensuite dans quel état est le service.',
      hints: [
        'Demande d’abord à systemctl dans quel état se trouve le service.',
        'Le journal du service donne un nom de fichier et un numéro de ligne. L’oubli se trouve souvent une ou deux lignes plus haut.',
        'Dans ce fichier, compare la fin de chaque ligne : l’une d’elles n’est pas terminée comme les autres. Corrige-la avec sudo nano, puis redémarre le service.',
      ],
      solution: (variant) => [
        { cmd: 'systemctl status nginx', why: 'Le service est en échec, et la raison est affichée.' },
        { cmd: 'sudo nano /etc/nginx/sites-enabled/intranet.conf', why: `Ajoute le point-virgule oublié après ${SETTINGS[variant]}. Ctrl+O et Entrée enregistrent, Ctrl+X quitte.` },
        { cmd: 'sudo nginx -t', why: 'Contrôle les réglages sans toucher au service.' },
        { cmd: 'sudo systemctl start nginx', why: 'Relance le service.' },
        { cmd: 'curl localhost', why: 'Prouve que le site répond.' },
      ],
      reasons: {
        stopped: 'Le service nginx ne tourne toujours pas. Relis son journal : quel fichier et quelle ligne cite-t-il maintenant ?',
        'by-hand': 'Le site répond, mais nginx a été lancé à la main : il ne reviendra pas tout seul. Arrête-le avec sudo nginx -s stop, puis passe par systemctl.',
        'as-root': 'nginx tourne maintenant avec tous les pouvoirs. Une faille du site donnerait toute la machine : rends-lui son compte www-data.',
        'no-page': 'nginx tourne, mais la page d’origine de l’intranet, dans /srv/intranet, ne s’affiche pas.',
      },
      after: 'Teste les réglages avec nginx -t avant chaque redémarrage, et garde une copie de l’ancien fichier, hors de sites-enabled. Cette panne n’aurait jamais atteint les utilisateurs.',
      lessons: [
        { to: '/app/learn/depannage/services', label: 'Relancer un service' },
        { to: '/app/learn/administrer/editeur-nano', label: 'Modifier un fichier avec nano' },
      ],
    },
    rights: {
      name: OUTAGE_NAMES.rights.fr,
      skill: 'Comprendre qui a le droit de lire quoi',
      ticket: '« Hier soir, on a voulu mieux protéger les fichiers du serveur. Ce matin, l’intranet répond 403 Forbidden à tout le monde. »',
      goal: 'l’intranet s’affiche de nouveau, sans que n’importe quel compte puisse modifier ses fichiers.',
      know: [
        'Les pages de l’intranet sont dans /srv/intranet.',
        'Le serveur web lit ces fichiers avec le compte www-data.',
        'Ses erreurs sont écrites dans /var/log/nginx/error.log.',
      ],
      first: 'Vois la panne de tes yeux : tape curl localhost, puis Entrée. curl demande la page de l’intranet, comme le ferait un navigateur. Cherche ensuite la raison du refus dans les erreurs du serveur.',
      hints: [
        'Le service tourne : le problème est ailleurs. Lis la fin de son journal d’erreurs.',
        'Regarde les droits du dossier de l’intranet lui-même, avec ls -ld, puis ceux du fichier qu’il contient.',
        'Pour lire une page, www-data doit pouvoir entrer dans le dossier et lire le fichier. Sur un dossier, c’est le droit x qui permet d’entrer. Il n’a pas besoin d’écrire.',
      ],
      solution: (variant) => [
        { cmd: 'sudo tail /var/log/nginx/error.log', why: 'Permission denied : nginx n’a pas le droit d’ouvrir la page.' },
        ...[
          [{ cmd: 'ls -ld /srv/intranet', why: 'Seul root peut entrer dans le dossier.' }, { cmd: 'sudo chmod 755 /srv/intranet', why: 'Tout le monde peut entrer et lire, seul root peut écrire.' }],
          [{ cmd: 'ls -l /srv/intranet', why: 'On peut entrer dans le dossier, mais seul root peut lire la page.' }, { cmd: 'sudo chmod 644 /srv/intranet/index.html', why: 'Tout le monde peut lire la page, seul root peut la modifier.' }],
          [{ cmd: 'ls -ld /srv/intranet', why: 'Les autres comptes ont le droit r, mais pas le x : ils ne peuvent pas entrer.' }, { cmd: 'sudo chmod 755 /srv/intranet', why: 'Tout le monde peut entrer et lire, seul root peut écrire.' }],
        ][variant],
        { cmd: 'curl localhost', why: 'Prouve que le site répond.' },
      ],
      reasons: {
        stopped: 'Le service nginx est arrêté : relance-le.',
        'by-hand': 'Le site répond, mais nginx a été lancé à la main : il ne reviendra pas tout seul. Arrête-le avec sudo nginx -s stop, puis passe par systemctl.',
        'as-root': 'nginx tourne maintenant avec tous les pouvoirs. Une faille du site donnerait toute la machine : rends-lui son compte www-data.',
        'no-page': 'La page d’origine de l’intranet, dans /srv/intranet, ne s’affiche pas encore.',
        'too-open': 'Le site répond, mais tout le monde peut modifier ses fichiers, ou un dossier qui les contient. Retire le droit d’écriture aux autres, dans /srv aussi.',
      },
      after: 'Donne le droit le plus petit qui suffit. chmod 777 fait disparaître l’erreur, et ouvre la porte à n’importe quel compte de la machine.',
      lessons: [
        { to: '/app/learn/permissions/comprendre-permissions', label: 'Comprendre les permissions' },
        { to: '/app/learn/permissions/chmod', label: 'Changer les droits avec chmod' },
        { to: '/app/learn/permissions/droits-dossiers', label: 'Les droits sur un dossier' },
        { to: '/app/learn/journaux/lire-un-journal', label: 'Lire un journal' },
      ],
    },
    disk: {
      name: OUTAGE_NAMES.disk.fr,
      skill: 'Libérer un disque sans perdre de données',
      ticket: '« La sauvegarde de cette nuit est en erreur. Les précédentes sont précieuses : surtout, ne les efface pas. »',
      goal: 'la sauvegarde du jour existe, que les trois anciennes sont intactes et que le disque a de la place.',
      know: [
        'Les sauvegardes sont rangées dans /sauvegardes, sur un petit disque à part.',
        'Le service s’appelle sauvegarde. Il fait son travail, puis s’arrête : c’est normal.',
        'Tu peux le relancer toi-même avec systemctl.',
      ],
      first: 'Regarde ce qui existe déjà : tape ls -l /sauvegardes, puis Entrée. Demande ensuite dans quel état est le service.',
      hints: [
        'Lis le journal du service avec journalctl : il dit pourquoi l’écriture a échoué.',
        'Mesure la place qui reste sur ce disque, puis cherche ce qui la prend. Un simple ls ne montre pas tout.',
        'Un dossier caché contient un gros fichier de test oublié là. Ce n’est pas une sauvegarde. Une fois la place libérée, relance le service.',
      ],
      solution: (variant) => [
        { cmd: 'journalctl -u sauvegarde', why: 'No space left on device : le disque est plein. Tape q pour quitter.' },
        { cmd: 'df -h /sauvegardes', why: 'Confirme : 100 % utilisés.' },
        { cmd: 'sudo du -ah /sauvegardes', why: 'Montre la taille de chaque fichier, dossiers cachés compris.' },
        { cmd: `sudo rm /sauvegardes/${BIG_FILES[variant]}`, why: 'Supprime le fichier de test, et rien d’autre.' },
        { cmd: 'sudo systemctl start sauvegarde', why: 'Refait la sauvegarde.' },
        { cmd: 'ls -l /sauvegardes', why: 'La sauvegarde du jour est là, et elle n’est pas vide.' },
      ],
      reasons: {
        'no-disk': 'Le disque /sauvegardes n’est plus là. Recommence la panne.',
        'lost-backup': 'Une ancienne sauvegarde a disparu ou n’est plus lisible. Dans un vrai service, elle serait perdue : recommence la panne.',
        full: 'Le disque des sauvegardes est encore plein.',
        failed: 'Il y a de la place, mais la sauvegarde est toujours en échec. As-tu relancé le service ?',
        'no-backup': 'La sauvegarde du jour manque, ou elle est vide.',
      },
      after: 'Avant de supprimer un fichier inconnu, demande à qui il est. Ensuite, surveille la place libre : une alerte à 80 % évite la panne.',
      lessons: [
        { to: '/app/learn/fichiers/espace-disque', label: 'Trouver ce qui prend de la place' },
        { to: '/app/learn/journaux/lire-un-journal', label: 'Lire un journal' },
        { to: '/app/learn/depannage/services', label: 'Relancer un service' },
      ],
    },
  },
};

const en: MachineCopy = {
  metaTitle: 'The machine: repair a real Linux',
  title: 'The machine',
  intro: 'A real Linux starts in this page, with something broken inside. Find it and repair it.',
  closed: 'The machine is not open yet. It is coming soon.',
  preview: 'You are on a test version of the site: the machine cannot start here. Open it on the real site:',
  back: 'See the System administration path',
  facts: [
    'It is always a Linux (a real Debian), even if you learn on macOS or Windows.',
    'You cannot damage anything: the machine lives in this tab and disappears when you close it.',
    'It has no Internet access: apt cannot download anything.',
    'It is slower than a real server. A command can take several seconds.',
    'Nothing is saved: this exercise counts neither in your progress nor in your certificate.',
    'Do you use the AI tutor? Save your key before you start. To be safe, typing a key or a passphrase means closing the machine, so starting the outage again. An encrypted key asks for its passphrase on each page.',
  ],
  small: 'Made for a computer: on a phone, the screen is narrow and the machine can be very slow.',
  choose: 'Choose an outage',
  start: 'Start the machine',
  size: (mb) => `About ${mb} MB to download the first time.`,
  loading: (percent) => `Downloading the machine: ${percent}%`,
  slow: 'Your connection is slow. Keep this page open: if the download stops, it carries on by itself from where it was.',
  preparing: 'Download finished. The machine is starting and the outage is being set up: allow ten to thirty seconds.',
  ready: 'The machine is ready. The keyboard is in its terminal.',
  failed: {
    download: 'The machine could not be downloaded. Check your connection, then try again: it will carry on from where it was.',
    busy: 'The machine was downloaded too many times from your connection, maybe by other people on the same network. Wait ten minutes, then try again.',
    start: 'The machine is downloaded, but it did not start. Try again, or try another up-to-date browser, on a computer.',
    stopped: 'The machine stopped. Try again: it will start over from the outage.',
  },
  retry: 'Try again',
  frame: 'Terminal of the virtual machine',
  leave: 'A long answer opens in a reader: the arrows move through it, to the right too, and q closes it. To paste: Ctrl + Shift + V, or Cmd + V on a Mac. To copy: select the text, then right-click. On the keyboard, Shift + Tab leaves the terminal.',
  ticket: 'The message you received',
  goal: 'It is repaired when',
  know: 'What you know about the server',
  first: 'Where to start',
  home: 'The folder you start in is empty: ls prints nothing there, and that is normal.',
  check: 'Check the repair',
  checking: 'Checking…',
  unknown: 'Not repaired yet.',
  silent: 'The machine does not answer. It may be busy: wait a little, then check again. Otherwise, start this outage over.',
  fixed: 'Repaired!',
  after: 'And at work?',
  hint: (n) => `Show hint ${n} of 3`,
  hintLabel: (n) => `Hint ${n}`,
  solution: 'One possible repair',
  showSolution: 'Show one possible repair',
  read: 'Read this first',
  missing: (n) => (n === 1 ? 'One more lesson before this outage opens.' : `${n} more lessons before this outage opens.`),
  done: 'done',
  advised: '(recommended)',
  free: 'Each outage opens once you have done its lessons: they give you all you need for the repair. Do you already know the basics? You can unlock everything, the modules too.',
  hold: 'Unlock everything',
  linux: 'The machine is always a Linux. So these lessons open in their Linux version, and your system comes back when you leave them.',
  kept: 'The machine stays open while you read: come back with “Linux machine”, in the menu.',
  another: 'Choose another outage',
  again: 'Start this outage over',
  confirm: 'The current machine will be erased. Continue?',
  outages: {
    config: {
      name: OUTAGE_NAMES.config.en,
      skill: 'Read a log and fix a setting',
      ticket: '“Someone changed a setting of the web server this morning. Since then, the intranet does not show at all.”',
      goal: 'the nginx service is running and the intranet answers on http://localhost.',
      know: [
        'The web server is called nginx. It is a service.',
        'It reads every file of the folder /etc/nginx/sites-enabled. If you make a copy, keep it elsewhere, in your home folder for example.',
        'Your account can use sudo, without a password.',
      ],
      first: 'See the outage for yourself: type curl localhost, then Enter. curl asks for the page of the intranet, as a browser would. Then ask what state the service is in.',
      hints: [
        'First, ask systemctl what state the service is in.',
        'The service log gives a file name and a line number. What is missing is often one or two lines higher.',
        'In that file, compare the end of each line: one of them does not finish like the others. Fix it with sudo nano, then start the service again.',
      ],
      solution: (variant) => [
        { cmd: 'systemctl status nginx', why: 'The service has failed, and the reason is shown.' },
        { cmd: 'sudo nano /etc/nginx/sites-enabled/intranet.conf', why: `Add the missing semicolon after ${SETTINGS[variant]}. Ctrl+O then Enter saves, Ctrl+X quits.` },
        { cmd: 'sudo nginx -t', why: 'Checks the settings without touching the service.' },
        { cmd: 'sudo systemctl start nginx', why: 'Starts the service again.' },
        { cmd: 'curl localhost', why: 'Proves that the site answers.' },
      ],
      reasons: {
        stopped: 'The nginx service is still not running. Read its log again: which file and which line does it name now?',
        'by-hand': 'The site answers, but nginx was started by hand: it would not come back on its own. Stop it with sudo nginx -s stop, then use systemctl.',
        'as-root': 'nginx now runs with full powers. One flaw in the site would hand over the whole machine: give it back its www-data account.',
        'no-page': 'nginx is running, but the original page of the intranet, in /srv/intranet, does not show.',
      },
      after: 'Test the settings with nginx -t before every restart, and keep a copy of the old file, outside sites-enabled. This outage would never have reached the users.',
      lessons: [
        { to: '/app/learn/depannage/services', label: 'Restart a service' },
        { to: '/app/learn/administrer/editeur-nano', label: 'Edit a file with nano' },
      ],
    },
    rights: {
      name: OUTAGE_NAMES.rights.en,
      skill: 'Understand who may read what',
      ticket: '“Last night, we wanted to protect the server files better. This morning, the intranet answers 403 Forbidden to everyone.”',
      goal: 'the intranet shows again, and not just any account can change its files.',
      know: [
        'The pages of the intranet are in /srv/intranet.',
        'The web server reads these files with the www-data account.',
        'Its errors are written in /var/log/nginx/error.log.',
      ],
      first: 'See the outage for yourself: type curl localhost, then Enter. curl asks for the page of the intranet, as a browser would. Then look for the reason in the errors of the server.',
      hints: [
        'The service is running: the problem is elsewhere. Read the end of its error log.',
        'Look at the permissions of the intranet folder itself, with ls -ld, then those of the file inside.',
        'To read a page, www-data must be able to enter the folder and read the file. On a folder, the x permission is what lets an account in. It does not need to write.',
      ],
      solution: (variant) => [
        { cmd: 'sudo tail /var/log/nginx/error.log', why: 'Permission denied: nginx may not open the page.' },
        ...[
          [{ cmd: 'ls -ld /srv/intranet', why: 'Only root can enter the folder.' }, { cmd: 'sudo chmod 755 /srv/intranet', why: 'Everyone can enter and read, only root can write.' }],
          [{ cmd: 'ls -l /srv/intranet', why: 'Anyone can enter the folder, but only root can read the page.' }, { cmd: 'sudo chmod 644 /srv/intranet/index.html', why: 'Everyone can read the page, only root can change it.' }],
          [{ cmd: 'ls -ld /srv/intranet', why: 'The other accounts have the r permission, but not the x: they cannot enter.' }, { cmd: 'sudo chmod 755 /srv/intranet', why: 'Everyone can enter and read, only root can write.' }],
        ][variant],
        { cmd: 'curl localhost', why: 'Proves that the site answers.' },
      ],
      reasons: {
        stopped: 'The nginx service is stopped: start it again.',
        'by-hand': 'The site answers, but nginx was started by hand: it would not come back on its own. Stop it with sudo nginx -s stop, then use systemctl.',
        'as-root': 'nginx now runs with full powers. One flaw in the site would hand over the whole machine: give it back its www-data account.',
        'no-page': 'The original page of the intranet, in /srv/intranet, does not show yet.',
        'too-open': 'The site answers, but everyone can change its files, or a folder that holds them. Take the write permission away from others, in /srv too.',
      },
      after: 'Give the smallest permission that is enough. chmod 777 makes the error go away, and opens the door to any account of the machine.',
      lessons: [
        { to: '/app/learn/permissions/comprendre-permissions', label: 'Understand permissions' },
        { to: '/app/learn/permissions/chmod', label: 'Change permissions with chmod' },
        { to: '/app/learn/permissions/droits-dossiers', label: 'Permissions on a folder' },
        { to: '/app/learn/journaux/lire-un-journal', label: 'Read a log' },
      ],
    },
    disk: {
      name: OUTAGE_NAMES.disk.en,
      skill: 'Free a disk without losing data',
      ticket: '“Last night’s backup is in error. The earlier ones are precious: whatever you do, do not delete them.”',
      goal: 'today’s backup exists, the three older ones are intact and the disk has free space.',
      know: [
        'The backups are kept in /sauvegardes (French for “backups”), on a small disk of its own.',
        'The service is called sauvegarde. It does its work, then stops: that is normal.',
        'You can start it yourself with systemctl.',
      ],
      first: 'Look at what is already there: type ls -l /sauvegardes, then Enter. Then ask what state the service is in.',
      hints: [
        'Read the service log with journalctl: it says why the writing failed.',
        'Measure the space left on that disk, then look for what takes it. A plain ls does not show everything.',
        'A hidden folder holds a big test file someone left there. It is not a backup. Once there is space, start the service again.',
      ],
      solution: (variant) => [
        { cmd: 'journalctl -u sauvegarde', why: 'No space left on device: the disk is full. Type q to quit.' },
        { cmd: 'df -h /sauvegardes', why: 'Confirms it: 100% used.' },
        { cmd: 'sudo du -ah /sauvegardes', why: 'Shows the size of every file, hidden folders included.' },
        { cmd: `sudo rm /sauvegardes/${BIG_FILES[variant]}`, why: 'Deletes the test file, and nothing else.' },
        { cmd: 'sudo systemctl start sauvegarde', why: 'Makes the backup again.' },
        { cmd: 'ls -l /sauvegardes', why: 'Today’s backup is there, and it is not empty.' },
      ],
      reasons: {
        'no-disk': 'The /sauvegardes disk is gone. Start this outage over.',
        'lost-backup': 'An older backup is gone or can no longer be read. At work, it would be lost: start this outage over.',
        full: 'The backup disk is still full.',
        failed: 'There is space, but the backup is still in error. Did you start the service again?',
        'no-backup': 'Today’s backup is missing, or it is empty.',
      },
      after: 'Before deleting a file you do not know, ask whose it is. Then watch the free space: an alert at 80% prevents the outage.',
      lessons: [
        { to: '/app/learn/fichiers/espace-disque', label: 'Find what takes up space' },
        { to: '/app/learn/journaux/lire-un-journal', label: 'Read a log' },
        { to: '/app/learn/depannage/services', label: 'Restart a service' },
      ],
    },
  },
};

export const MACHINE_COPY: Record<Locale, MachineCopy> = { fr, en };
