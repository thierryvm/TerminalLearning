import { gitPage } from '../git/page';
import { newer, opt, QUIET } from '../git/rows';

export default gitPage('git-init', {
  title: ['transforme un dossier en dépôt git', 'turns a folder into a git repository'],
  brief: [
    'Crée un dossier caché `.git` où git gardera l\'historique. Vos fichiers ne changent pas. Relancer la commande dans un dépôt n\'efface rien.',
    'Creates a hidden `.git` folder where git will keep the history. Your files do not change. Running it again in a repository erases nothing.',
  ],
  examples: [
    ['git init -b principal', 'choisit le nom de la première branche', 'chooses the name of the first branch'],
    ['git init --quiet', 'sans message', 'without a message'],
  ],
  usage: ['git init [-q | --quiet] [--bare] [-b <branch-name>] [--template=<template-directory>] [--separate-git-dir <git-dir>] [--object-format=<format>] [--shared[=<permissions>]] [<directory>]'],
  options: [
    opt('-b <branch-name>, --initial-branch=<branch-name>', 'Le nom de la première branche. Sans elle, c\'est le réglage `init.defaultBranch`, puis `master`.', 'The name of the first branch. Without it, the `init.defaultBranch` setting, then `master`.'),
    QUIET,
    opt('--bare', 'Un dépôt sans fichiers de travail : celui qu\'on met sur un serveur.', 'A repository with no working files: the one you put on a server.'),
    opt('--shared[=<perm>]', 'Partage le dépôt entre plusieurs comptes : `false`, `true`, `group`, `all`, ou des droits comme `0660`.', 'Shares the repository between several accounts: `false`, `true`, `group`, `all`, or permissions such as `0660`.'),
    opt('--template=<template-directory>', 'Copie le contenu de ce dossier dans `.git`.', 'Copies the content of this folder into `.git`.'),
    opt('--separate-git-dir=<git-dir>', 'Range l\'historique ailleurs ; `.git` devient un fichier qui dit où.', 'Stores the history elsewhere; `.git` becomes a file that says where.'),
    opt('--object-format=<format>', 'Comment git calcule le numéro de chaque commit : `sha1`, l\'habituel, ou `sha256`, plus récent.', 'How git computes the number of each commit: `sha1`, the usual one, or `sha256`, more recent.'),
    newer('--ref-format=<format>', 'Comment ranger les branches : `files` ou `reftable`.', 'How to store branches: `files` or `reftable`.'),
  ],
  notes: [{
    title: ['ICI', 'HERE'],
    text: [['Dans ce terminal d\'entraînement, la première branche s\'appelle `main`, comme sur GitHub.', 'In this training terminal, the first branch is called `main`, as on GitHub.']],
  }],
  see: ['git-clone', 'git-add', 'git-config'],
  plays: '-q --quiet -b --initial-branch',
});
