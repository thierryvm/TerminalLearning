/**
 * Module « Administrer un système » (level 3): software, accounts, groups, and
 * the two editors met on every server. Everything is simulated.
 * Text in French here, English in i18n/lessons/systeme.ts (same blocks, same order).
 */
import type { ExerciseCheckContext, Lesson, Module } from '../curriculum';
import { TOOL, withUpdates } from '../systemeSetup';
import { shownLines } from './journauxChecks';
import { hasSoftware } from './systemeChecks';
import { comptes } from './systemeComptes';
import { editeurNano, editeurVim } from './systemeEditeurs';
import { groupes } from './systemeGroupes';
import { missionSysteme } from './systemeMission';

const listed = (ctx: ExerciseCheckContext): boolean =>
  ctx.env === 'windows' ? shownLines(ctx).some((l) => /7zip\.7zip/i.test(l)) : Boolean(ctx.state.packages?.fresh);
/** Nothing older than the shop's version is left on the machine. */
const upToDate = ({ state, env }: ExerciseCheckContext): boolean => {
  const installed = state.packages?.installed ?? {};
  const old: Record<ExerciseCheckContext['env'], [string, string][]> = {
    linux: [['curl', '8.5.0-2ubuntu10.16'], ['libcurl4t64', '8.5.0-2ubuntu10.16'], ['openssl', '3.0.13-0ubuntu3.17'], ['libssl3t64', '3.0.13-0ubuntu3.17']],
    macos: [['curl', '8.11.0'], ['git', '2.47.0']],
    windows: [['Git.Git', '2.47.0'], ['Mozilla.Firefox', '132.0.2']],
  };
  return Boolean(state.packages) && old[env].every(([name, version]) => installed[name]?.version !== version);
};
const NEEDS_SUDO = 'Installer touche à tout le système : il faut les droits d\'administrateur. Mettez `sudo` devant.';
const NO_SUDO = 'Homebrew refuse `sudo`, et il a raison : il range tout dans son propre dossier. Recommencez sans.';
const rights = ({ command, env, lines }: ExerciseCheckContext): string | undefined => {
  if (env === 'linux' && /^\s*apt\b/.test(command) && lines.some((l) => /Permission denied|are you root/.test(l.text))) return NEEDS_SUDO;
  return env === 'macos' && /sudo\s+brew/.test(command) ? NO_SUDO : undefined;
};

const paquets: Lesson = {
  id: 'paquets',
  title: 'Les logiciels — Installer et mettre à jour proprement',
  description: 'Installer un logiciel sans passer par un site au hasard, puis mettre à jour tous les autres en une ligne',
  blocks: [
    {
      type: 'text',
      content:
        'Pour installer un logiciel, beaucoup de gens cherchent son nom sur le web et cliquent sur le premier résultat. C\'est ainsi qu\'on installe des virus. Un administrateur passe par un **gestionnaire de paquets** : un catalogue vérifié, qui télécharge, installe, met à jour et retire. Un **paquet**, c\'est un logiciel emballé avec la liste de ce dont il a besoin.',
    },
    {
      type: 'text',
      content:
        '**Sous Ubuntu et Debian : `apt`.**\n• `sudo apt update` rafraîchit la **liste** des logiciels et de leurs versions. Il n\'installe rien.\n• `apt search mot` cherche, `apt show nom` décrit.\n• `sudo apt install nom` installe, `sudo apt remove nom` retire.\n• `apt list --upgradable` montre les mises à jour qui attendent, `sudo apt upgrade` les installe toutes.\n\nChercher est permis à tous. Installer change le système : il faut `sudo`.',
      contentByEnv: {
        macos:
          '**Sur un Mac : Homebrew, la commande `brew`.** Elle n\'est pas fournie par Apple : on l\'installe une fois, depuis brew.sh.\n• `brew update` rafraîchit la **liste** des logiciels et de leurs versions.\n• `brew search mot` cherche, `brew info nom` décrit.\n• `brew install nom` installe, `brew uninstall nom` retire.\n• `brew outdated` montre les mises à jour qui attendent, `brew upgrade` les installe toutes.\n\nPas de `sudo` ici : Homebrew range tout dans son propre dossier, et refuse de travailler en administrateur.',
        windows:
          '**Sous Windows : `winget`.** Il est fourni avec Windows 11.\n• `winget search mot` cherche. La colonne `Id` donne l\'**identifiant exact**, comme `Mozilla.Firefox` : c\'est lui qu\'on donne ensuite.\n• `winget install identifiant` installe, `winget uninstall identifiant` retire.\n• `winget list` montre ce qui est installé.\n• `winget upgrade`, seul, montre les mises à jour qui attendent. `winget upgrade --all` les installe toutes.\n\nWindows peut demander une confirmation au moment d\'installer.',
      },
    },
    {
      type: 'code',
      content: '$ sudo apt install cowsay\nThe following NEW packages will be installed:\n  cowsay libtext-charwidth-perl\n0 upgraded, 2 newly installed, 0 to remove and 0 not upgraded.\n\n# Où le programme a-t-il été rangé ?\n$ which cowsay\n/usr/games/cowsay',
      contentByEnv: {
        macos: '$ brew install cowsay\n==> Fetching cowsay\n==> Pouring cowsay--3.8.4.arm64_sequoia.bottle.tar.gz\n\n# Où le programme a-t-il été rangé ?\n$ which cowsay\n/opt/homebrew/bin/cowsay',
        windows: 'PS> winget search vlc\nName             Id           Version Source\n--------------------------------------------\nVLC media player VideoLAN.VLC 3.0.21  winget\n\nPS> winget install VideoLAN.VLC\nSuccessfully verified installer hash\nSuccessfully installed',
      },
      label: 'Une installation, du début à la fin',
      labelByEnv: { linux: 'Deux paquets pour un : apt ajoute ce dont le logiciel a besoin' },
    },
    {
      type: 'info',
      content:
        '**Pourquoi mettre à jour ?** La plupart des attaques passent par une faille déjà connue, et déjà corrigée. Tant que la mise à jour attend, la porte reste ouverte. Sur un serveur, on le fait chaque semaine, jamais un vendredi soir : si quelque chose casse, il faut quelqu\'un pour réparer.',
    },
    {
      type: 'warning',
      content:
        'Méfiez-vous des tutoriels qui font coller `curl https://… | sudo bash`. Cette ligne donne les clés de la machine à un inconnu, sans rien vérifier. Cherchez d\'abord dans le catalogue ; sinon, allez sur le site officiel du logiciel.',
      contentByEnv: {
        windows:
          'Méfiez-vous des tutoriels qui font coller `iwr https://… | iex` dans un PowerShell. Cette ligne télécharge un programme inconnu et le lance, sans rien vérifier. Cherchez d\'abord dans le catalogue ; sinon, allez sur le site officiel du logiciel.',
      },
    },
    {
      type: 'tip',
      content:
        'Les autres familles de Linux ont leur propre outil : `dnf` sur Fedora et Red Hat, `pacman` sur Arch, `apk` sur Alpine. Les noms changent, les gestes restent : rafraîchir, chercher, installer, mettre à jour.',
      contentByEnv: {
        macos: 'Une application avec une fenêtre s\'installe aussi par Homebrew, avec une option en plus : `brew install --cask firefox`. Pratique pour préparer un Mac neuf en dix lignes.',
        windows: 'Un poste neuf à préparer ? Mettez dix lignes `winget install` dans un script : le même café suffit pour un poste ou pour vingt.',
      },
    },
  ],
  exercise: {
    instruction: 'Le poste de l\'accueil a du retard, et il lui manque un outil : `tree`, qui dessine un dossier sous forme d\'arbre.',
    instructionByEnv: { windows: 'Le poste de l\'accueil a du retard, et il lui manque un outil : 7-Zip, qui ouvre les archives.' },
    hint: 'La liste d\'abord, le logiciel ensuite, tout le reste à la fin.',
    steps: [
      {
        instruction: 'La liste des logiciels du poste est périmée. Rafraîchissez-la.',
        instructionByEnv: { windows: 'Trouvez dans le catalogue l\'identifiant exact de 7-Zip.' },
        hint: 'Rafraîchir la liste n\'installe rien : c\'est la première commande de la théorie.',
        hintByEnv: { windows: 'Cherchez un morceau du nom, sans espace.' },
        check: listed,
        warn: rights,
      },
      {
        instruction: 'Installez `tree`.',
        instructionByEnv: { windows: 'Installez 7-Zip avec son identifiant.' },
        hint: 'Le nom du paquet est celui de l\'outil.',
        hintByEnv: { windows: 'L\'identifiant est dans la deuxième colonne du résultat précédent.' },
        check: (ctx) => hasSoftware(ctx, TOOL[ctx.env]),
        warn: rights,
      },
      {
        instruction: 'Des mises à jour attendent sur ce poste. Installez-les toutes.',
        hint: 'Ne confondez pas rafraîchir la liste et installer les nouvelles versions : deux mots qui se ressemblent.',
        hintByEnv: { windows: 'La commande qui montre les mises à jour les installe aussi, avec une option qui veut dire « toutes ».' },
        check: (ctx) => upToDate(ctx) && hasSoftware(ctx, TOOL[ctx.env]),
        warn: (ctx) => rights(ctx) ?? (/update\b/.test(ctx.command) && ctx.env !== 'windows' ? 'La liste est à jour, les logiciels pas encore : un autre mot les installe.' : undefined),
      },
    ],
    setup: withUpdates,
    successMessage: 'Poste à jour, outil installé, et aucun site louche visité. Trois commandes que vous taperez chaque semaine de votre vie d\'administrateur.',
  },
};

export const systeme: Module = {
  id: 'administrer',
  title: 'Administrer un système',
  description: 'Installer et mettre à jour des logiciels, gérer les comptes et les groupes, modifier un réglage avec nano ou vim : le quotidien de qui tient un serveur',
  iconName: 'Server',
  color: '#38bdf8',
  level: 3,
  prerequisites: ['permissions', 'processus'],
  unlocks: [],
  lessons: [paquets, comptes, groupes, editeurNano, editeurVim, missionSysteme],
};
