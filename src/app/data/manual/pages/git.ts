import { gitPage } from '../git/page';
import { newer, opt } from '../git/rows';

export default gitPage('git', {
  title: ['garde l\'historique d\'un projet', 'keeps the history of a project'],
  brief: [
    'Git photographie votre projet à chaque `commit` : vous pouvez revenir en arrière, essayer une idée dans une branche et travailler à plusieurs. Une commande s\'écrit `git` puis un verbe : `git status`, `git add`, `git commit`. Chaque verbe a son manuel : `git help commit`.',
    'Git takes a picture of your project at each `commit`: you can go back, try an idea in a branch and work with others. A command is written `git` then a verb: `git status`, `git add`, `git commit`. Each verb has its manual: `git help commit`.',
  ],
  examples: [
    ['git help switch', 'le manuel d\'une commande de git', 'the manual of a git command'],
    ['git switch -h', 'sa liste d\'options, en plus court', 'its list of options, shorter'],
    ['git -C projets/site status', 'travaille dans un autre dossier sans y aller', 'works in another folder without going there'],
  ],
  usage: ['git [<options>] <command> [<args>]', 'git help <command>'],
  options: [
    opt('-h, --help', 'Affiche les commandes les plus utiles. Suivi d\'une commande, ouvre son manuel.', 'Shows the most useful commands. Followed by a command, opens its manual.'),
    opt('-v, --version', 'Affiche la version de git.', 'Shows the version of git.'),
    opt('-C <path>', 'Fait comme si vous étiez dans ce dossier.', 'Acts as if you were in this folder.'),
    opt('-c <name>=<value>', 'Change un réglage pour cette commande seulement.', 'Changes a setting for this command only.'),
    opt('--config-env=<name>=<envvar>', 'La même chose, en prenant la valeur dans une variable d\'environnement.', 'The same, taking the value from an environment variable.'),
    opt('-P, --no-pager', 'Écrit tout d\'un coup, sans lecteur page par page.', 'Writes everything at once, without a reader page by page.'),
    opt('-p, --paginate', 'Passe toujours par le lecteur page par page.', 'Always goes through the reader page by page.'),
    opt('--git-dir=<path>', 'Où se trouve le dossier `.git`.', 'Where the `.git` folder is.'),
    opt('--work-tree=<path>', 'Où se trouvent les fichiers du projet.', 'Where the files of the project are.'),
    opt('--bare', 'Traite le dépôt comme un dépôt sans fichiers de travail, celui d\'un serveur.', 'Treats the repository as one with no working files, as on a server.'),
    opt('--namespace=<path>', 'Sépare plusieurs projets dans un même dépôt.', 'Separates several projects in one repository.'),
    opt('--exec-path[=<path>], --html-path, --man-path, --info-path', 'Le dossier des programmes de git, ou celui de sa documentation.', 'The folder of the programs of git, or that of its documentation.'),
    opt('--literal-pathspecs', 'Dans les chemins, `*` et `?` sont de simples caractères.', 'In paths, `*` and `?` are plain characters.'),
    opt('--glob-pathspecs, --noglob-pathspecs', 'Dans les chemins, `*` ne traverse pas les dossiers ; ou les jokers sont coupés.', 'In paths, `*` does not cross folders; or wildcards are off.'),
    opt('--icase-pathspecs', 'Les chemins ne distinguent pas les majuscules.', 'Paths make no difference between upper and lower case.'),
    opt('--no-replace-objects', 'Ne tient pas compte des remplacements de `git replace`.', 'Does not take the replacements of `git replace` into account.'),
    opt('--no-optional-locks', 'Évite les opérations qui demandent un verrou, utile à un programme qui surveille le dépôt.', 'Avoids operations that need a lock, useful for a program that watches the repository.'),
    newer('--no-lazy-fetch', 'Ne va pas chercher sur le serveur les fichiers laissés là-bas.', 'Does not fetch from the server the files left over there.'),
    newer('--no-advice', 'N\'affiche plus les conseils.', 'No longer shows the hints.'),
    opt('--list-cmds=<group>', 'Liste les commandes d\'un groupe, pour les scripts.', 'Lists the commands of a group, for scripts.'),
    opt('--attr-source=<tree-ish>', 'Lit les attributs des fichiers dans ce commit.', 'Reads the attributes of files in this commit.'),
  ],
  notes: [
    {
      title: ['LES TROIS ENDROITS', 'THE THREE PLACES'],
      text: [
        ['Le dossier de travail contient les fichiers que vous modifiez. L\'index est la liste de ce qui partira dans le prochain commit : `git add` y met un fichier. L\'historique contient les commits : `git commit` y range l\'index.', 'The working folder holds the files you change. The index is the list of what will go in the next commit: `git add` puts a file there. The history holds the commits: `git commit` stores the index there.'],
        ['`HEAD` désigne le commit où vous êtes, `HEAD~1` celui d\'avant. `origin` est le nom habituel du dépôt distant.', '`HEAD` is the commit where you are, `HEAD~1` the one before. `origin` is the usual name of the remote repository.'],
      ],
    },
    {
      title: ['LES COMMANDES', 'THE COMMANDS'],
      text: [
        ['Commencer : `init`, `clone`, `config`.', 'Start: `init`, `clone`, `config`.'],
        ['Au quotidien : `status`, `add`, `commit`, `restore`, `rm`, `stash`.', 'Every day: `status`, `add`, `commit`, `restore`, `rm`, `stash`.'],
        ['Regarder : `log`, `diff`, `show`.', 'Look: `log`, `diff`, `show`.'],
        ['Branches : `branch`, `switch`, `checkout`, `merge`, `rebase`, `cherry-pick`, `tag`.', 'Branches: `branch`, `switch`, `checkout`, `merge`, `rebase`, `cherry-pick`, `tag`.'],
        ['Revenir en arrière : `restore`, `reset`, `revert`.', 'Go back: `restore`, `reset`, `revert`.'],
        ['À plusieurs : `remote`, `fetch`, `pull`, `push`.', 'With others: `remote`, `fetch`, `pull`, `push`.'],
      ],
    },
  ],
  see: ['git-status', 'git-add', 'git-commit', 'git-log', 'git-switch'],
  plays: '-h --help -v --version -C -P --no-pager -p --paginate',
});
