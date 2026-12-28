import { gitPage } from '../git/page';
import { newer, opt } from '../git/rows';

export default gitPage('git-config', {
  title: ['lit et change les réglages de git', 'reads and changes the settings of git'],
  brief: [
    'Un réglage a un nom en deux parties, `user.name`, et une valeur. Avec le nom seul, la commande lit ; avec une valeur, elle écrit. `--global` vaut pour tous vos projets, sans lui le réglage ne vaut que pour ce dépôt, et c\'est lui qui l\'emporte.',
    'A setting has a name in two parts, `user.name`, and a value. With the name alone, the command reads; with a value, it writes. `--global` is for all your projects; without it, the setting is only for this repository, and it wins.',
  ],
  examples: [
    ['git config --list --show-origin', 'tous les réglages, et le fichier de chacun', 'every setting, and the file of each'],
    ['git config --global core.editor nano', 'l\'éditeur ouvert pour les messages', 'the editor opened for messages'],
    ['git config --global --unset core.editor', 'oublie ce réglage', 'forgets that setting'],
  ],
  usage: [
    'git config [<file-option>] [--type=<type>] [--get] <name> [<value-pattern>]',
    'git config [<file-option>] [--type=<type>] <name> <value> [<value-pattern>]',
    'git config [<file-option>] [--type=<type>] --add <name> <value>',
    'git config [<file-option>] (--unset | --unset-all) <name> [<value-pattern>]',
    'git config [<file-option>] (--remove-section | --rename-section) <name>...',
    'git config [<file-option>] (-l | --list)',
    'git config [<file-option>] (-e | --edit)',
  ],
  options: [
    opt('--global', 'Vos réglages, pour tous vos projets : le fichier `~/.gitconfig`.', 'Your settings, for all your projects: the `~/.gitconfig` file.'),
    opt('--local', 'Ceux de ce dépôt : `.git/config`. Par défaut pour écrire.', 'Those of this repository: `.git/config`. The default for writing.'),
    opt('--system', 'Ceux de toute la machine.', 'Those of the whole machine.'),
    opt('--worktree', 'Ceux de ce dossier de travail seulement.', 'Those of this working folder only.'),
    opt('-f <config-file>, --file <config-file>', 'Lit ou écrit dans ce fichier.', 'Reads or writes in this file.'),
    opt('--blob <blob>', 'Lit les réglages dans un fichier déjà enregistré par un commit : `git config --blob main:reglages --list`.', 'Reads the settings from a file already stored by a commit: `git config --blob main:settings --list`.'),
    opt('-l, --list', 'Montre tous les réglages.', 'Shows every setting.'),
    opt('--show-origin', 'Dit dans quel fichier chaque réglage est écrit.', 'Tells in which file each setting is written.'),
    opt('--show-scope', 'Dit s\'il vient de la machine, de vous ou du dépôt.', 'Tells whether it comes from the machine, from you or from the repository.'),
    opt('--name-only', 'Seulement les noms.', 'Only the names.'),
    opt('--get, --get-all', 'Lit un réglage : la dernière valeur, ou toutes.', 'Reads a setting: the last value, or all of them.'),
    opt('--get-regexp', 'Lit tous ceux dont le nom correspond à une expression régulière.', 'Reads all those whose name matches a regular expression.'),
    opt('--get-urlmatch <name> <URL>', 'Lit celui qui s\'applique à cette adresse.', 'Reads the one that applies to this address.'),
    opt('--unset, --unset-all', 'Supprime un réglage : une valeur, ou toutes.', 'Deletes a setting: one value, or all of them.'),
    opt('--add', 'Ajoute une valeur sans remplacer les autres.', 'Adds a value without replacing the others.'),
    opt('--replace-all', 'Remplace toutes les valeurs de ce nom.', 'Replaces every value of this name.'),
    opt('--rename-section, --remove-section', 'Renomme, ou supprime, un groupe entier de réglages.', 'Renames, or deletes, a whole group of settings.'),
    opt('-e, --edit', 'Ouvre le fichier de réglages dans l\'éditeur.', 'Opens the settings file in the editor.'),
    opt('--default <value>', 'Avec `--get`, la réponse si le réglage n\'existe pas.', 'With `--get`, the answer if the setting does not exist.'),
    opt('--type <type>, --no-type', 'Vérifie et met en forme la valeur : `bool`, `int`, `bool-or-int`, `path`, `expiry-date` ou `color`.', 'Checks and shapes the value: `bool`, `int`, `bool-or-int`, `path`, `expiry-date` or `color`.'),
    opt('--bool, --int, --bool-or-int, --path, --expiry-date', 'Anciennes formes de `--type`.', 'Old forms of `--type`.'),
    opt('--get-color <name> [<default>], --get-colorbool <name>', 'Lit un réglage de couleur, pour les scripts.', 'Reads a colour setting, for scripts.'),
    opt('--fixed-value', 'La valeur cherchée est du texte exact, pas une expression régulière.', 'The value looked for is exact text, not a regular expression.'),
    opt('--includes, --no-includes', 'Suit, ou non, les fichiers cités par `include.path`.', 'Follows, or not, the files named by `include.path`.'),
    opt('-z, --null', 'Termine chaque valeur par un caractère nul, pour les scripts.', 'Ends each value with a null character, for scripts.'),
    newer('--all, --regexp, --url=<URL>, --value=<pattern>, --no-value', 'Avec les nouveaux verbes `get`, `set` et `unset` : toutes les valeurs, un nom en expression régulière, une adresse, une valeur précise.', 'With the new verbs `get`, `set` and `unset`: every value, a name as a regular expression, an address, a given value.'),
    newer('--append, --comment <message>', 'Avec `set` : ajoute une valeur, ou un commentaire au bout de la ligne.', 'With `set`: adds a value, or a comment at the end of the line.'),
    newer('--show-names, --no-show-names', 'Avec `get`, écrit le nom devant la valeur, ou non.', 'With `get`, writes the name before the value, or not.'),
  ],
  notes: [
    {
      title: ['RÉGLAGES UTILES', 'USEFUL SETTINGS'],
      text: [
        ['`user.name` et `user.email` signent vos commits. `init.defaultBranch` nomme la première branche. `core.editor` choisit l\'éditeur. `pull.rebase` choisit entre fusionner et replacer. `alias.st status` crée le raccourci `git st`.', '`user.name` and `user.email` sign your commits. `init.defaultBranch` names the first branch. `core.editor` chooses the editor. `pull.rebase` chooses between merging and moving. `alias.st status` creates the shortcut `git st`.'],
      ],
    },
    {
      title: ['LA NOUVELLE ÉCRITURE', 'THE NEW WAY OF WRITING'],
      text: [
        ['Depuis Git 2.46, on peut aussi écrire `git config list`, `git config get user.name`, `git config set user.name "Alice"`, `git config unset` et `git config edit`. Les anciennes formes marchent toujours.', 'Since Git 2.46, you can also write `git config list`, `git config get user.name`, `git config set user.name "Alice"`, `git config unset` and `git config edit`. The old forms still work.'],
      ],
    },
  ],
  status: [
    ['1', 'réglage absent, ou nom mal écrit', 'setting missing, or name written wrong'],
    ['5', 'rien à supprimer, ou plusieurs valeurs pour un seul nom', 'nothing to delete, or several values for one name'],
  ],
  see: ['git-init', 'git-commit'],
  plays: '--global --local --unset -l --list --show-origin',
});
