import { gitPage } from '../git/page';
import { opt } from '../git/rows';

export default gitPage('git-remote', {
  title: ['gère les adresses des dépôts distants', 'manages the addresses of remote repositories'],
  brief: [
    'Un dépôt distant est une copie du projet ailleurs, sur GitHub par exemple. La commande lui donne un nom court, `origin` le plus souvent. Elle ne télécharge et n\'envoie rien : c\'est le travail de `git fetch`, `git pull` et `git push`.',
    'A remote repository is a copy of the project elsewhere, on GitHub for example. The command gives it a short name, most often `origin`. It downloads and sends nothing: that is the work of `git fetch`, `git pull` and `git push`.',
  ],
  examples: [
    ['git remote get-url origin', 'seulement l\'adresse', 'only the address'],
    ['git remote set-url origin https://github.com/exemple/cuisine.git', 'change l\'adresse', 'changes the address'],
    ['git remote rename origin github', 'change le nom court', 'changes the short name'],
  ],
  usage: [
    'git remote [-v | --verbose]',
    'git remote add [-t <branch>] [-m <master>] [-f] [--[no-]tags] [--mirror=(fetch|push)] <name> <URL>',
    'git remote rename [--[no-]progress] <old> <new>',
    'git remote remove <name>',
    'git remote set-head <name> (-a | --auto | -d | --delete | <branch>)',
    'git remote set-branches [--add] <name> <branch>...',
    'git remote get-url [--push] [--all] <name>',
    'git remote set-url [--push] <name> <newurl> [<oldurl>]',
    'git remote set-url --add [--push] <name> <newurl>',
    'git remote set-url --delete [--push] <name> <URL>',
    'git remote [-v | --verbose] show [-n] <name>...',
    'git remote prune [-n | --dry-run] <name>...',
    'git remote [-v | --verbose] update [-p | --prune] [(<group> | <remote>)...]',
  ],
  options: [
    opt('-v, --verbose', 'Montre l\'adresse à côté de chaque nom : une ligne pour recevoir, une pour envoyer.', 'Shows the address next to each name: one line to receive, one to send.'),
  ],
  notes: [{
    title: ['LES VERBES', 'THE VERBS'],
    text: [
      ['`add` ajoute un dépôt : `-f` va le chercher aussitôt, `-t` ne suit qu\'une branche, `-m` choisit la branche principale, `--tags` et `--no-tags` prennent ou laissent les étiquettes, `--mirror` en fait un miroir.', '`add` adds a repository: `-f` fetches it at once, `-t` follows a single branch, `-m` chooses the main branch, `--tags` and `--no-tags` take or leave the tags, `--mirror` makes it a mirror.'],
      ['`rename` le renomme. `remove`, ou `rm`, l\'oublie : rien n\'est supprimé là-bas.', '`rename` renames it. `remove`, or `rm`, forgets it: nothing is deleted over there.'],
      ['`get-url` donne son adresse, `set-url` la change. `--push` parle de l\'adresse d\'envoi, `--all` les montre toutes, `--add` en ajoute une, `--delete` en retire une.', '`get-url` gives its address, `set-url` changes it. `--push` is about the address used to send, `--all` shows them all, `--add` adds one, `--delete` removes one.'],
      ['`show` le décrit en détail ; avec `-n`, sans interroger le serveur. `prune` oublie les branches supprimées là-bas ; avec `-n`, les nomme seulement.', '`show` describes it in detail; with `-n`, without asking the server. `prune` forgets the branches deleted over there; with `-n`, only names them.'],
      ['`set-head` choisit sa branche principale : `-a` le demande au serveur, `-d` l\'oublie. `set-branches` choisit les branches suivies. `update` va voir tous les dépôts ; avec `-p`, fait aussi `prune`.', '`set-head` chooses its main branch: `-a` asks the server, `-d` forgets it. `set-branches` chooses the branches followed. `update` visits every repository; with `-p`, also does `prune`.'],
    ],
  }],
  status: [
    ['2', 'ce dépôt distant n\'existe pas', 'this remote repository does not exist'],
    ['3', 'ce nom est déjà pris', 'this name is already taken'],
  ],
  see: ['git-push', 'git-pull', 'git-clone'],
  plays: '-v --verbose',
});
