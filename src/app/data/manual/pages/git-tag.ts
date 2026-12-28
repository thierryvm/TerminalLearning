import { gitPage } from '../git/page';
import { newer, opt } from '../git/rows';

export default gitPage('git-tag', {
  title: ['pose une étiquette de version sur un commit', 'puts a version tag on a commit'],
  brief: [
    'Une étiquette donne un nom qui ne bouge plus à un commit : `v1.0`. Seule, la commande les liste. `-a` crée une étiquette annotée, avec un auteur, une date et un message : c\'est celle des versions publiées. Les étiquettes ne partent pas avec `git push` : il faut les nommer.',
    'A tag gives a commit a name that no longer moves: `v1.0`. Alone, the command lists them. `-a` creates an annotated tag, with an author, a date and a message: the one for published versions. Tags do not go with `git push`: you must name them.',
  ],
  examples: [
    ['git tag -l "v1.*"', 'seulement celles de la version 1', 'only those of version 1'],
    ['git tag -n', 'avec la première ligne de leur message', 'with the first line of their message'],
    ['git tag -a v0.9 -m "Première démo" HEAD~3', 'sur un commit plus ancien', 'on an older commit'],
  ],
  usage: [
    'git tag [-a | -s | -u <key-id>] [-f] [-m <msg> | -F <file>] [-e] <tagname> [<commit> | <object>]',
    'git tag -d <tagname>...',
    'git tag [-n[<num>]] -l [--contains <commit>] [--no-contains <commit>] [--points-at <object>] [--column[=<options>] | --no-column] [--create-reflog] [--sort=<key>] [--format=<format>] [--merged <commit>] [--no-merged <commit>] [<pattern>...]',
    'git tag -v [--format=<format>] <tagname>...',
  ],
  options: [
    opt('-a, --annotate', 'Crée une étiquette annotée, avec un message.', 'Creates an annotated tag, with a message.'),
    opt('-m <msg>, --message=<msg>', 'Le message. Suppose `-a`.', 'The message. Implies `-a`.'),
    opt('-l, --list', 'Liste les étiquettes ; suivi d\'un motif, seulement celles qui correspondent.', 'Lists the tags; followed by a pattern, only those that match.'),
    opt('-n[<num>]', 'Montre aussi le début du message, sur `<num>` lignes.', 'Also shows the start of the message, on `<num>` lines.'),
    opt('-d, --delete', 'Supprime une étiquette ici. Sur le dépôt distant : `git push origin --delete v1.0`.', 'Deletes a tag here. On the remote repository: `git push origin --delete v1.0`.'),
    opt('-f, --force', 'Déplace une étiquette qui existe déjà.', 'Moves a tag that already exists.'),
    opt('-F <file>, --file=<file>', 'Lit le message dans un fichier.', 'Reads the message from a file.'),
    opt('-e, --edit', 'Ouvre l\'éditeur, même avec `-m` ou `-F`.', 'Opens the editor, even with `-m` or `-F`.'),
    newer('--trailer <token>[(=|:)<value>]', 'Ajoute une ligne de fin au message.', 'Adds an end line to the message.'),
    opt('--cleanup=<mode>', 'Comment nettoyer le message : `strip`, `whitespace` ou `verbatim`.', 'How to clean the message: `strip`, `whitespace` or `verbatim`.'),
    opt('-s, --sign, --no-sign', 'Signe l\'étiquette avec votre clé, ou non.', 'Signs the tag with your key, or not.'),
    opt('-u <key-id>, --local-user=<key-id>', 'Signe avec cette clé.', 'Signs with this key.'),
    opt('-v, --verify', 'Vérifie la signature des étiquettes nommées.', 'Checks the signature of the tags named.'),
    opt('--contains [<commit>], --no-contains [<commit>]', 'Seulement celles qui contiennent ce commit, ou qui ne l\'ont pas.', 'Only those that contain this commit, or that do not have it.'),
    opt('--merged [<commit>], --no-merged [<commit>]', 'Seulement celles qu\'on atteint depuis ce commit, ou les autres.', 'Only those reached from this commit, or the others.'),
    opt('--points-at <object>', 'Seulement celles posées exactement sur ce commit.', 'Only those put exactly on this commit.'),
    opt('--sort=<key>', 'Trie la liste : `--sort=-creatordate` met les plus récentes en tête.', 'Sorts the list: `--sort=-creatordate` puts the most recent first.'),
    opt('--format=<format>', 'Votre propre forme : `--format="%(refname:short)"`.', 'Your own shape: `--format="%(refname:short)"`.'),
    opt('--omit-empty', 'N\'écrit pas de ligne vide quand `--format` ne donne rien.', 'Writes no empty line when `--format` gives nothing.'),
    opt('-i, --ignore-case', 'Ne distingue pas les majuscules dans le tri et les motifs.', 'Makes no difference between upper and lower case when sorting and matching.'),
    opt('--column[=<options>], --no-column', 'Met la liste en colonnes, ou non.', 'Puts the list in columns, or not.'),
    opt('--color[=<when>]', 'Suit les couleurs demandées dans `--format`.', 'Follows the colours asked for in `--format`.'),
    opt('--create-reflog', 'Tient un journal des déplacements de l\'étiquette.', 'Keeps a journal of the moves of the tag.'),
  ],
  status: [['1', 'étiquette introuvable', 'tag not found']],
  see: ['git-push', 'git-show', 'git-log'],
  plays: '-a --annotate -d --delete -f --force -l --list -n -m --message --contains --no-contains --merged --no-merged --points-at',
});
