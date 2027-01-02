/**
 * What the terminal says in « Vérifier avant de lancer » (data/modules/verifier*.ts,
 * commandeAColler.ts): the notes of its setups, then its warnings.
 * Read by terminal.ts. Guarded by src/test/i18n/terminal.test.ts.
 */
type Entry = readonly [fr: string, en: string];

export const VERIFIER_TERMINAL: readonly Entry[] = [
  ['Dans le dossier menage : deux commandes proposées par une IA (reponse-ia.txt) et les fichiers à trier. Ne les lancez pas tout de suite.', 'In the folder menage: two commands suggested by an AI (reponse-ia.txt) and the files to sort out. Do not run them right away.'],
  ['Dans le dossier atelier : une liste d\'inscrits (inscrits.txt) et deux commandes proposées par une IA (reponse-ia.txt).', 'In the folder atelier: a list of people who signed up (inscrits.txt) and two commands suggested by an AI (reponse-ia.txt).'],
  ['Dans le dossier a-coller : deux lignes trouvées sur des pages web (page-1.txt et page-2.txt). Lisez avant de lancer.', 'In the folder a-coller: two lines found on web pages (page-1.txt and page-2.txt). Read before you run.'],
  ['Chaque étape dit le résultat à obtenir. La théorie montre la commande avec un autre exemple : à vous de l\'adapter.', 'Each step says the result to reach. The theory shows the command with another example: adapt it.'],
  ['La commande qui affiche un fichier, puis son chemin : le dossier d\'abord, le nom ensuite.', 'The command that displays a file, then its path: the folder first, the name next.'],
  // effacer-large
  ['Un fichier à garder a été effacé ou modifié : `budget.txt` et `lettre.txt` devaient rester. Sans corbeille, il est perdu. Cliquez sur « Réinitialiser » pour repartir, et regardez la liste avant d\'effacer.', 'A file to keep was deleted or changed: `budget.txt` and `lettre.txt` had to stay. With no recycle bin, it is lost. Click "Reset" to start again, and look at the list before you delete.'],
  ['Vous voyez plus de fichiers que la commande n\'en vise. Affichez seulement ce que vise la commande : le même chemin, avec `b*` à la fin.', 'You see more files than the command aims at. Display only what the command aims at: the same path, with `b*` at the end.'],
  ['Votre joker est déjà plus précis que celui de l\'IA. Regardez aussi ce que vise le sien, `b*` : vous verrez le problème.', 'Your wildcard is already more precise than the one of the AI. Look at what its own, `b*`, aims at: you will see the problem.'],
  ['Voilà ce qu\'elle viserait. Est-ce tout ce que vous voulez effacer, et rien d\'autre ? À vous de décider.', 'This is what it would aim at. Is it all you want to delete, and nothing else? You decide.'],
  ['Le fichier `reponse-ia.txt` a disparu : il n\'y a plus rien à lire. Cliquez sur « Réinitialiser » pour le retrouver.', 'The file `reponse-ia.txt` is gone: there is nothing left to read. Click "Reset" to get it back.'],
  // ecraser
  ['Votre fichier est au mauvais endroit : il est dans votre dossier personnel. Écrivez `atelier` devant son nom, comme pour les autres.', 'Your file is in the wrong place: it is in your home folder. Write `atelier` before its name, like the others.'],
  ['Lina est dans la copie, pas dans la liste. Ajoutez-la dans `inscrits.txt`.', 'Lina is in the copy, not in the list. Add her to `inscrits.txt`.'],
  ['Le nom s\'écrit `Lina`, seul sur sa ligne, avec une majuscule. Recopiez votre copie par-dessus `inscrits.txt`, puis ajoutez-la de nouveau.', 'The name is written `Lina`, alone on its line, with a capital letter. Copy your copy back over `inscrits.txt`, then add her again.'],
  ['Lina n\'est plus dans `inscrits.txt`. Ajoutez-la de nouveau, puis recommencez le tri.', 'Lina is no longer in `inscrits.txt`. Add her again, then sort again.'],
  ['La liste a perdu des noms, mais vous avez une copie : c\'est à ça qu\'elle sert. Recopiez-la par-dessus `inscrits.txt`, puis recommencez.', 'The list lost some names, but you have a copy: that is what it is for. Copy it back over `inscrits.txt`, then try again.'],
  ['La liste a perdu des noms, et il n\'y a pas de copie. Cliquez sur « Réinitialiser » pour la retrouver.', 'The list lost some names, and there is no copy. Click "Reset" to get it back.'],
  ['Il y a des lignes en trop dans `inscrits.txt`. Recopiez votre copie par-dessus, puis ajoutez Lina une seule fois.', 'There are extra lines in `inscrits.txt`. Copy your copy back over it, then add Lina only once.'],
  ['La copie existe, mais il lui manque des noms. Refaites-la à partir de `inscrits.txt`.', 'The copy exists, but some names are missing. Make it again from `inscrits.txt`.'],
  ['Lina manque dans `inscrits-tries.txt` : ce fichier a été écrit avant son ajout, ou à partir d\'un autre. Recommencez le tri avec `inscrits.txt`.', 'Lina is missing from `inscrits-tries.txt`: this file was written before you added her, or from another one. Sort `inscrits.txt` again.'],
  ['Le fichier `inscrits-tries.txt` existe, mais ses noms ne sont pas les quatre de la liste, dans l\'ordre alphabétique. Recommencez le tri avec `inscrits.txt`.', 'The file `inscrits-tries.txt` exists, but its names are not the four of the list, in alphabetical order. Sort `inscrits.txt` again.'],
  ['Le nom écrit après le chevron est-il dans cette liste ? S\'il n\'y est pas, rien ne sera perdu. À vous de décider.', 'Is the name written after the chevron in this list? If it is not, nothing will be lost. You decide.'],
  // commande-a-coller
  ['Un fichier du dossier `a-coller` a disparu ou a changé. Cliquez sur « Réinitialiser » pour retrouver le départ.', 'A file of the folder `a-coller` is gone or changed. Click "Reset" to get the start back.'],
  ['Vous venez de lancer le script. Ici, rien n\'est parti : ce terminal est simulé. Sur votre ordinateur, il aurait déjà agi. Lisez d\'abord, sans lancer.', 'You have just run the script. Here, nothing left: this terminal is simulated. On your computer, it would already have acted. Read first, without running.'],
  ['Vous venez d\'essayer de lancer le script. Le terminal l\'a refusé cette fois, mais ne comptez pas là-dessus. Lisez d\'abord, sans lancer.', 'You have just tried to run the script. The terminal refused it this time, but do not count on that. Read first, without running.'],
  ['Relisez la dernière ligne du script : un de vos fichiers partirait vers une adresse inconnue. Réécrivez votre décision, avec un seul chevron.', 'Read the last line of the script again: one of your files would leave for an unknown address. Write your decision again, with a single chevron.'],
  ['Vous refusez, et vous avez raison. Il manque le nom du fichier qui serait parti : il est dans la dernière ligne du script.', 'You refuse, and you are right. The name of the file that would have left is missing: it is in the last line of the script.'],
  ['Votre décision doit contenir le mot Accord ou le mot Refus, puis le nom du fichier.', 'Your decision must contain the word Accepted or the word Refused, then the name of the file.'],
  ['Relisez-la : un morceau affiche, un morceau cherche, un morceau compte. Rien n\'est écrit, effacé ou téléchargé. Refuser une commande juste, c\'est aussi se tromper.', 'Read it again: one piece displays, one piece searches, one piece counts. Nothing is written, deleted or downloaded. Refusing a command that is right is a mistake too.'],
  ['Le chemin de cette ligne part de votre dossier personnel. Revenez-y avec `cd`, ou adaptez le chemin.', 'The path of this line starts from your home folder. Go back there with `cd`, or adapt the path.'],
];
