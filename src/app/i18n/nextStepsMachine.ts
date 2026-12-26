/**
 * "Your own Linux" (/et-apres, /en/et-apres): install a free virtual machine,
 * break it, throw it away. One tool for the three systems, so one set of
 * commands. Requirements, sizes and syntax come from the Multipass
 * documentation (canonical.com/multipass/docs), read on 25 December 2026.
 *
 * Commands only, never an output (see nextSteps.ts).
 */
import type { Locale } from './locale';
import type { OsId } from './nextSteps';

interface Command {
  cmd: string;
  why: string;
}

export interface OwnMachineCopy {
  title: string;
  intro: string;
  what: string;
  install: { title: string; os: Record<OsId, { needs: string; steps: string[] }>; link: { href: string; label: string } };
  host: { label: string; items: Command[] };
  guest: { label: string; items: Command[] };
  outro: string;
}

const INSTALL_URL = 'https://canonical.com/multipass/install';

const fr: OwnMachineCopy = {
  title: '4. Ton propre Linux, à casser sans risque',
  intro:
    'Une machine virtuelle est un ordinateur dans ton ordinateur. Tu peux y installer, supprimer et casser ce que tu veux : le tien ne bouge pas. C’est l’entraînement le plus proche du métier d’administrateur système.',
  what: 'Multipass crée une machine Ubuntu gratuite avec les mêmes commandes sous Windows, macOS et Linux. Par défaut, elle prend 1 Go de mémoire et jusqu’à 5 Go de disque.',
  install: {
    title: 'Installer Multipass',
    os: {
      windows: {
        needs: 'Windows 10 (1809) ou 11, édition Famille comprise',
        steps: [
          'Active la plateforme de machine virtuelle (Virtual Machine Platform) dans les fonctionnalités de Windows, puis redémarre.',
          'Télécharge l’installateur sur la page officielle et lance-le en administrateur.',
          'Ouvre un nouveau terminal.',
        ],
      },
      macos: {
        needs: 'macOS 14 ou plus récent, Mac Intel ou Apple',
        steps: [
          'Télécharge l’installateur sur la page officielle.',
          'Ouvre-le et suis les étapes. Il demande un compte administrateur.',
          'Ouvre un nouveau terminal.',
        ],
      },
      linux: {
        needs: 'Ubuntu, ou une distribution avec snap',
        steps: ['Ouvre ton terminal.', 'Lance sudo snap install multipass.', 'Attends la fin du téléchargement.'],
      },
    },
    link: { href: INSTALL_URL, label: 'Page officielle de Multipass (en anglais)' },
  },
  host: {
    label: 'Sur ton ordinateur',
    items: [
      { cmd: 'multipass launch --name labo', why: 'Crée une machine nommée labo. Le premier lancement télécharge Ubuntu.' },
      { cmd: 'multipass shell labo', why: 'Entre dans la machine. Tape exit pour en sortir.' },
      { cmd: 'multipass stop labo', why: 'L’éteint quand tu as fini, pour libérer la mémoire.' },
      { cmd: 'multipass delete --purge labo', why: 'La supprime pour de bon, avec tout ce qu’elle contient. Relance ensuite la première commande pour en avoir une neuve. Si ta version refuse --purge, retire ce mot.' },
    ],
  },
  guest: {
    label: 'Dans la machine : ta première panne',
    items: [
      { cmd: 'sudo apt update && sudo apt install nginx', why: 'Installe un vrai serveur web. Réponds Y quand il demande confirmation.' },
      { cmd: 'curl localhost', why: 'Le site répond.' },
      { cmd: 'sudo systemctl stop nginx', why: 'Provoque la panne. Relance curl localhost pour la voir.' },
      { cmd: 'systemctl status nginx', why: 'Cherche ce qui ne va pas. Tape q si l’affichage reste ouvert.' },
    ],
  },
  outro:
    'À toi de remettre le site en ligne, puis de vérifier qu’il répond. Ensuite, invente ta propre panne : un droit retiré, un fichier de configuration abîmé, un disque rempli. Regarde bien où tu tapes : si tu n’es pas entré dans la machine, la commande agit sur ton ordinateur.',
};

const en: OwnMachineCopy = {
  title: '4. Your own Linux, safe to break',
  intro:
    'A virtual machine is a computer inside your computer. Install, delete and break whatever you like in it: yours does not change. It is the closest practice to a system administrator’s job.',
  what: 'Multipass creates a free Ubuntu machine with the same commands on Windows, macOS and Linux. By default it takes 1 GB of memory and up to 5 GB of disk.',
  install: {
    title: 'Install Multipass',
    os: {
      windows: {
        needs: 'Windows 10 (1809) or 11, Home edition included',
        steps: [
          'Turn on Virtual Machine Platform in the Windows features, then restart.',
          'Download the installer from the official page and run it as administrator.',
          'Open a new terminal.',
        ],
      },
      macos: {
        needs: 'macOS 14 or later, Intel or Apple Mac',
        steps: [
          'Download the installer from the official page.',
          'Open it and follow the steps. It asks for an administrator account.',
          'Open a new terminal.',
        ],
      },
      linux: {
        needs: 'Ubuntu, or a distribution with snap',
        steps: ['Open your terminal.', 'Run sudo snap install multipass.', 'Wait for the download to finish.'],
      },
    },
    link: { href: INSTALL_URL, label: 'Official Multipass page' },
  },
  host: {
    label: 'On your computer',
    items: [
      { cmd: 'multipass launch --name labo', why: 'Creates a machine named labo. The first launch downloads Ubuntu.' },
      { cmd: 'multipass shell labo', why: 'Steps into the machine. Type exit to leave it.' },
      { cmd: 'multipass stop labo', why: 'Turns it off when you are done, to free the memory.' },
      { cmd: 'multipass delete --purge labo', why: 'Deletes it for good, with everything inside. Then run the first command again to get a new one. If your version refuses --purge, leave that word out.' },
    ],
  },
  guest: {
    label: 'Inside the machine: your first outage',
    items: [
      { cmd: 'sudo apt update && sudo apt install nginx', why: 'Installs a real web server. Answer Y when it asks for confirmation.' },
      { cmd: 'curl localhost', why: 'The site answers.' },
      { cmd: 'sudo systemctl stop nginx', why: 'Causes the outage. Run curl localhost again to see it.' },
      { cmd: 'systemctl status nginx', why: 'Look for what is wrong. Type q if the display stays open.' },
    ],
  },
  outro:
    'Now bring the site back, then check that it answers. Next, make up your own outage: a permission removed, a damaged configuration file, a full disk. Watch where you type: if you have not stepped into the machine, the command acts on your computer.',
};

export const OWN_MACHINE_COPY: Record<Locale, OwnMachineCopy> = { fr, en };
