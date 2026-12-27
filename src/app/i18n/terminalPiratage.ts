/**
 * What the terminal says when the network is cut (data/commands/networkSwitch.ts)
 * and during the mission of the hacked PC (data/modules/securiteReseauPiratage.ts).
 * Read by terminal.ts. Guarded by src/test/i18n/terminal.test.ts.
 */
type Entry = readonly [fr: string, en: string];

export const HACKED_PC_TERMINAL: readonly Entry[] = [
  // Commands
  ['Ici, ip link montre les cartes, et sait en éteindre ou en rallumer une. Essayez : ip link', 'Here, ip link shows the cards, and can turn one off or on again. Try: ip link'],
  ['Ici, ip link set éteint une carte (down) ou la rallume (up). Le nom de la carte se lit avec ip a.', 'Here, ip link set turns a card off (down) or on again (up). Read the name of the card with ip a.'],
  ['Ici, nmcli se tape avec un mot de plus. Essayez : nmcli networking', 'Here, nmcli needs one more word. Try: nmcli networking'],
  ['nmcli {0} n\'est pas simulé ici. Essayez : nmcli networking', 'nmcli {0} is not simulated here. Try: nmcli networking'],
  ['networksetup{0} n\'est pas simulé ici. Essayez : networksetup -listallhardwareports', 'networksetup{0} is not simulated here. Try: networksetup -listallhardwareports'],
  ['Indiquez la carte par son nom : {0} -Name "…". Get-NetAdapter les montre toutes.', 'Give the card by its name: {0} -Name "…". Get-NetAdapter shows them all.'],
  ['(simulation : ce terminal a répondu Y pour vous. Sur un vrai PC, tapez Y puis Entrée)', '(simulation: this terminal answered Y for you. On a real PC, type Y then Enter)'],
  ['Dit si le réseau est allumé, le coupe ou le rétablit.', 'Says whether the network is on, cuts it or restores it.'],
  ['Les réglages du réseau d\'un Mac. Coupe ou rallume le Wi-Fi.', 'The network settings of a Mac. Turns the Wi-Fi off or on again.'],
  ['Le réseau est coupé : rien ne peut être téléchargé.', 'The network is cut: nothing can be downloaded.'],
  // The mission
  [
    'Votre PC, un après-midi. La souris bouge toute seule. Vos logiciels de tous les jours : firefox et photosync, qui copie vos photos en ligne. Une clé USB vierge est branchée : {0}',
    'Your PC, one afternoon. The mouse moves on its own. Your everyday software: firefox and photosync, which copies your photos online. A blank USB key is plugged in: {0}',
  ],
  ['Le réseau est rallumé : l\'intrus peut revenir. Coupez-le à nouveau, puis reprenez.', 'The network is on again: the intruder can come back. Cut it again, then carry on.'],
  ['`incident.md` ne dit plus le nom de l\'intrus et l\'heure. Réécrivez-les : c\'est votre preuve.', '`incident.md` no longer gives the name of the intruder and the time. Write them again: this is your evidence.'],
  ['Le système refuse : cette façon de faire demande `sudo`.', 'The system refuses: this way of doing it needs `sudo`.'],
  ['Pas encore. D\'abord le réseau : tant qu\'il est allumé, l\'intrus peut réagir.', 'Not yet. The network first: as long as it is on, the intruder can react.'],
  ['Ce logiciel est à vous : le message d\'accueil le dit. Ne gardez que l\'intrus : un seul `>` réécrit toute la note.', 'This software is yours: the welcome message says so. Keep only the intruder: a single `>` writes the whole note again.'],
  ['Ce programme fait partie du système. Ne gardez que l\'intrus : un seul `>` réécrit toute la note.', 'This program is part of the system. Keep only the intruder: a single `>` writes the whole note again.'],
  ['L\'intrus est arrêté, mais trop tôt : tant que le réseau est allumé, il peut revenir. Coupez le réseau. Son nom est encore plus haut dans le terminal.', 'The intruder is stopped, but too early: as long as the network is on, it can come back. Cut the network. Its name is still higher up in the terminal.'],
  ['Aucune carte ne porte ce nom. `Get-NetAdapter` montre les vrais.', 'No card has this name. `Get-NetAdapter` shows the real ones.'],
  ['C\'est lui ! Il manque l\'heure. `Get-Date` la donne, et `>>` l\'ajoute sans effacer le nom.', 'That is the one! The time is missing. `Get-Date` gives it, and `>>` adds it without erasing the name.'],
  ['C\'est lui ! Il manque l\'heure. `date` la donne, et `>>` l\'ajoute sans effacer le nom.', 'That is the one! The time is missing. `date` gives it, and `>>` adds it without erasing the name.'],
  ['L\'heure est là, mais le nom a disparu : un seul `>` remplace tout le fichier. Ajoutez le nom avec `>>`.', 'The time is there, but the name is gone: a single `>` replaces the whole file. Add the name with `>>`.'],
  ['Il manque le nom du programme, tel que le système l\'affiche.', 'The name of the program is missing, as the system shows it.'],
  ['`quarantaine` est devenu un fichier : le dossier n\'existait pas. Redonnez-lui son nom avec `{0}`, créez le dossier dans votre dossier personnel, puis rangez-le dedans.', '`quarantaine` has become a file: the folder did not exist. Give it its name back with `{0}`, create the folder in your home folder, then put it inside.'],
  ['Le fichier de l\'intrus est supprimé, et la preuve avec. Cliquez sur « Réinitialiser » pour le retrouver, puis déplacez-le.', 'The file of the intruder is deleted, and the evidence with it. Click "Reset" to get it back, then move it.'],
  ['Vous avez aussi déplacé le fichier de photosync, votre copie de photos. Remettez-le dans `{0}`.', 'You also moved the file of photosync, your photo copies. Put it back in `{0}`.'],
  ['Ce fichier-là est celui de photosync, votre copie de photos, et il s\'appelle maintenant `quarantaine`. Remettez-le à sa place avec `{0}`, puis créez le dossier `quarantaine`.', 'That file is the one of photosync, your photo copies, and it is now called `quarantaine`. Put it back in place with `{0}`, then create the folder `quarantaine`.'],
  ['`quarantaine` est un fichier, pas un dossier. Supprimez ce fichier, puis créez un dossier du même nom.', '`quarantaine` is a file, not a folder. Delete this file, then create a folder with the same name.'],
  ['Le fichier de photosync, votre copie de photos, est supprimé. Cliquez sur « Réinitialiser » pour le retrouver : seul le fichier de l\'intrus doit bouger.', 'The file of photosync, your photo copies, is deleted. Click "Reset" to get it back: only the file of the intruder should move.'],
  ['Un de vos fichiers n\'existe plus, ni sur le PC, ni sur la clé. Cliquez sur « Réinitialiser » pour le retrouver, puis copiez sans rien supprimer.', 'One of your files no longer exists, neither on the PC nor on the key. Click "Reset" to get it back, then copy without deleting anything.'],
  ['Le fichier n\'est plus au démarrage, mais il n\'est pas dans `quarantaine`. Rangez-le là.', 'The file is no longer in the startup folder, but it is not in `quarantaine`. Put it there.'],
  ['Le fichier a changé de place, mais le dossier `quarantaine` n\'est pas dans votre dossier personnel.', 'The file has moved, but the folder `quarantaine` is not in your home folder.'],
  ['Le dossier est prêt. Le fichier qui relance l\'intrus est encore au démarrage.', 'The folder is ready. The file that starts the intruder again is still in the startup folder.'],
  ['L\'intrus est arrivé sur la clé avec le reste. Supprimez-y ceci : {0}. Ne copiez que vos deux dossiers et votre note.', 'The intruder got onto the key with the rest. Delete this from it: {0}. Copy only your two folders and your note.'],
  ['Le dossier `Pictures` est vide : vos photos sont dans `photos`.', 'The folder `Pictures` is empty: your photos are in `photos`.'],
  ['Vous êtes dans un autre dossier. `photos` et `Documents` sont dans votre dossier personnel : revenez-y avec `cd ~`.', 'You are in another folder. `photos` and `Documents` are in your home folder: go back there with `cd ~`.'],
  ['Vous l\'avez arrêté avant de le noter : il n\'est plus dans la liste. Relisez son nom plus haut dans le terminal, ou cliquez sur « Réinitialiser ».', 'You stopped it before noting it: it is no longer in the list. Read its name again higher up in the terminal, or click "Reset".'],
  ['Vous venez d\'arrêter un programme à vous. Rien de grave : il repartira au prochain allumage. L\'intrus, lui, tourne encore. Relisez son numéro dans la liste des ports.', 'You have just stopped a program of your own. No harm done: it will start again the next time the PC is switched on. The intruder is still running. Read its number again in the list of ports.'],
  ['Ce dossier `quarantaine` est à l\'intérieur du dossier de démarrage. Sortez-le de là : sa place est dans votre dossier personnel.', 'This `quarantaine` folder is inside the startup folder. Take it out of there: it belongs in your home folder.'],
  ['Aucun de vos fichiers n\'est arrivé sur la clé. Vérifiez son adresse, puis l\'option qui copie un dossier avec son contenu.', 'None of your files reached the key. Check its address, then the option that copies a folder with what it holds.'],
  ['Vous venez d\'arrêter un programme à vous. Rien de grave : il repartira au prochain allumage. Pour l\'instant, n\'arrêtez rien : notez l\'intrus.', 'You have just stopped a program of your own. No harm done: it will start again the next time the PC is switched on. For now, stop nothing: note the intruder.'],
  ['Votre note est sur la clé. Il manque vos photos et vos documents.', 'Your note is on the key. Your photos and your documents are missing.'],
  ['Vos photos et vos documents sont sur la clé. Il manque votre note `incident.md` : la police la demandera.', 'Your photos and your documents are on the key. Your note `incident.md` is missing: the police will ask for it.'],
  ['Vos documents sont sur la clé. Il manque les photos.', 'Your documents are on the key. The photos are missing.'],
  ['Vos photos sont sur la clé. Il manque les documents.', 'Your photos are on the key. The documents are missing.'],
  ['La copie n\'est pas complète : il manque des fichiers sur la clé.', 'The copy is not complete: files are missing on the key.'],
];
