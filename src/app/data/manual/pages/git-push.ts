import { gitPage } from '../git/page';
import { DRY_RUN, LOUD_PROGRESS, opt, QUIET, VERBOSE } from '../git/rows';

export default gitPage('git-push', {
  title: ['envoie vos commits au dépôt distant', 'sends your commits to the remote repository'],
  brief: [
    'Envoie la branche actuelle à GitHub ou ailleurs. La première fois, il faut dire où, et relier les deux branches avec `-u` : `git push -u origin nom-de-la-branche`. Ensuite `git push` suffit. Si le dépôt distant contient des commits que vous n\'avez pas, git refuse : faites d\'abord `git pull`.',
    'Sends the current branch to GitHub or elsewhere. The first time, you must say where, and link the two branches with `-u`: `git push -u origin name-of-the-branch`. After that `git push` is enough. If the remote repository holds commits you do not have, git refuses: do `git pull` first.',
  ],
  examples: [
    ['git push -n', 'montre ce qui partirait, sans rien envoyer', 'shows what would go, without sending anything'],
    ['git push origin v1.0', 'envoie une étiquette de version', 'sends a version tag'],
    ['git push origin --delete essai', 'supprime une branche sur le dépôt distant', 'deletes a branch on the remote repository'],
  ],
  usage: [
    'git push [--all | --branches | --mirror | --tags] [--follow-tags] [--atomic] [-n | --dry-run] [--receive-pack=<git-receive-pack>] [--repo=<repository>] [-f | --force] [-d | --delete] [--prune] [-q | --quiet] [-v | --verbose] [-u | --set-upstream] [-o <string> | --push-option=<string>] [--[no-]signed|--signed=(true|false|if-asked)] [--force-with-lease[=<refname>[:<expect>]] [--force-if-includes]] [--no-verify] [<repository> [<refspec>...]]',
  ],
  options: [
    opt('-u, --set-upstream', 'Relie la branche à celle du dépôt distant : `git push` et `git pull` seuls sauront ensuite où aller.', 'Links the branch to that of the remote repository: `git push` and `git pull` alone will then know where to go.'),
    DRY_RUN,
    opt('--all, --branches', 'Envoie toutes les branches.', 'Sends every branch.'),
    opt('--tags', 'Envoie toutes les étiquettes de version, en plus.', 'Also sends every version tag.'),
    opt('--follow-tags', 'Envoie aussi les étiquettes annotées posées sur les commits envoyés.', 'Also sends the annotated tags put on the commits sent.'),
    opt('-d, --delete', 'Supprime les branches nommées sur le dépôt distant.', 'Deletes the branches named on the remote repository.'),
    opt('-f, --force', 'Remplace la branche distante même si des commits y sont perdus. Dangereux sur une branche partagée.', 'Replaces the remote branch even if commits are lost there. Dangerous on a shared branch.'),
    opt('--force-with-lease[=<refname>[:<expect>]], --no-force-with-lease', 'Comme `--force`, mais refuse si quelqu\'un a envoyé un commit depuis votre dernière mise à jour. Plus sûr.', 'Like `--force`, but refuses if someone sent a commit since your last update. Safer.'),
    opt('--force-if-includes, --no-force-if-includes', 'Avec `--force-with-lease`, vérifie aussi que vous avez déjà intégré les commits distants.', 'With `--force-with-lease`, also checks that you already took in the remote commits.'),
    opt('--prune', 'Supprime là-bas les branches qui n\'existent plus ici.', 'Deletes over there the branches that no longer exist here.'),
    opt('--mirror', 'Rend le dépôt distant identique au vôtre, suppressions comprises.', 'Makes the remote repository identical to yours, deletions included.'),
    opt('--atomic, --no-atomic', 'Envoie toutes les branches, ou aucune.', 'Sends every branch, or none.'),
    opt('--verify, --no-verify', 'Lance (par défaut), ou saute, les contrôles automatiques d\'avant l\'envoi.', 'Runs (the default), or skips, the automatic checks made before sending.'),
    opt('--signed[=(true|false|if-asked)], --no-signed', 'Signe l\'envoi avec votre clé, ou non.', 'Signs the sending with your key, or not.'),
    opt('-o <option>, --push-option=<option>', 'Transmet un réglage au serveur, s\'il le comprend.', 'Passes a setting to the server, if it understands it.'),
    opt('--repo=<repository>', 'Le dépôt où envoyer, comme si vous l\'écriviez à la fin.', 'The repository to send to, as if you wrote it at the end.'),
    opt('--recurse-submodules=(check|on-demand|only|no), --no-recurse-submodules', 'Vérifie que les sous-modules sont envoyés, les envoie, ou ne s\'en occupe pas.', 'Checks that the submodules are sent, sends them, or leaves them alone.'),
    opt('--thin, --no-thin', 'Envoie moins de données en s\'appuyant sur ce que le serveur a déjà (par défaut), ou non.', 'Sends less data by relying on what the server already has (the default), or not.'),
    opt('--receive-pack=<path>, --exec=<path>', 'Où se trouve le programme `git-receive-pack` sur le serveur.', 'Where the `git-receive-pack` program is on the server.'),
    opt('--porcelain', 'Un résultat fait pour les scripts.', 'A result made for scripts.'),
    QUIET, VERBOSE, LOUD_PROGRESS,
    opt('-4, --ipv4', 'N\'utilise que des adresses IPv4.', 'Uses only IPv4 addresses.'),
    opt('-6, --ipv6', 'N\'utilise que des adresses IPv6.', 'Uses only IPv6 addresses.'),
  ],
  status: [['1', 'l\'envoi a été refusé', 'the sending was refused']],
  see: ['git-pull', 'git-fetch', 'git-remote'],
  plays: '-u --set-upstream -q --quiet -f --force --force-with-lease',
});
