/** Parameters that mean the same in every cmdlet that has them. */
import type { Said } from './types';

export const FILTER: Said = ['Garde les noms qui suivent ce motif, comme `*.txt`. Plus rapide que `-Include`.', 'Keeps the names that match this pattern, such as `*.txt`. Faster than `-Include`.'];
export const INCLUDE: Said = ['Ne garde que ces noms, jokers permis. Demande `-Recurse` ou un chemin fini par `\\*`.', 'Only keeps these names, wildcards allowed. Needs `-Recurse` or a path ending with `\\*`.'];
export const EXCLUDE: Said = ['Laisse de côté ces noms, jokers permis.', 'Leaves out these names, wildcards allowed.'];
export const LITERAL: Said = ['Le chemin, pris tel quel : `*`, `?` et `[ ]` n\'y sont pas des jokers.', 'The path, taken as it is: `*`, `?` and `[ ]` are not wildcards in it.'];
export const CREDENTIAL: Said = ['Agit avec un autre compte. Les disques de Windows ne s\'en servent pas.', 'Acts with another account. The disks of Windows do not use it.'];
export const WHAT_IF: Said = ['Dit ce qui serait fait, sans rien faire. À essayer avant une commande risquée.', 'Says what would be done, without doing anything. Try it before a risky command.'];
export const CONFIRM: Said = ['Demande avant chaque action.', 'Asks before each action.'];
export const ENCODING: Said = ['Le codage du texte : `utf8` (par défaut dans PowerShell 7), `utf8BOM`, `unicode`, `ascii`...', 'The encoding of the text: `utf8` (the default in PowerShell 7), `utf8BOM`, `unicode`, `ascii`...'];
export const BYTES: Said = ['Lit ou écrit des octets, pas du texte.', 'Reads or writes bytes, not text.'];
export const STREAM: Said = ['Un flux secondaire du fichier (NTFS), comme `Zone.Identifier` des fichiers téléchargés. Windows seulement.', 'A secondary stream of the file (NTFS), such as `Zone.Identifier` of downloaded files. Windows only.'];
export const PIPED: Said = ['Le nom de ce qui arrive par le pipe. Le pipe, lui, marche ici ; ce nom ne s\'écrit presque jamais.', 'The name of what comes through the pipe. The pipe itself works here; this name is almost never written.'];
