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
  ['Ici, nmcli se tape avec un mot de plus. Essayez : nmcli device', 'Here, nmcli needs one more word. Try: nmcli device'],
  ['nmcli {0} n\'est pas simulé ici. Essayez : nmcli device', 'nmcli {0} is not simulated here. Try: nmcli device'],
  ['networksetup{0} n\'est pas simulé ici. Essayez : networksetup -listallhardwareports', 'networksetup{0} is not simulated here. Try: networksetup -listallhardwareports'],
  ['Indiquez la carte par son nom : {0} -Name "…". Get-NetAdapter les montre toutes.', 'Give the card by its name: {0} -Name "…". Get-NetAdapter shows them all.'],
  ['(simulation : ce terminal a répondu Y pour vous. Sur un vrai PC, tapez Y puis Entrée)', '(simulation: this terminal answered Y for you. On a real PC, type Y then Enter)'],
  ['Montre les cartes réseau, et coupe ou rétablit le réseau.', 'Shows the network cards, and cuts or restores the network.'],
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
  ['Ce logiciel est à vous : le message d\'accueil le dit. Ne gardez que l\'intrus.', 'This software is yours: the welcome message says so. Keep only the intruder.'],
  ['Ce programme fait partie du système. Ne gardez que l\'intrus.', 'This program is part of the system. Keep only the intruder.'],
  ['C\'est lui ! Il manque l\'heure, comme 14:20 : ajoutez-la dans le fichier.', 'That is the one! The time is missing, such as 14:20: add it to the file.'],
  ['Il manque le nom du programme, tel que le système l\'affiche.', 'The name of the program is missing, as the system shows it.'],
  ['`quarantaine` est devenu un fichier : le dossier n\'existait pas. Redonnez son nom à ce fichier, créez le dossier, puis rangez-le dedans.', '`quarantaine` has become a file: the folder did not exist. Give this file its name back, create the folder, then put it inside.'],
  ['Le fichier de l\'intrus est supprimé, et la preuve avec. Cliquez sur « Réinitialiser » pour le retrouver, puis déplacez-le.', 'The file of the intruder is deleted, and the evidence with it. Click "Reset" to get it back, then move it.'],
  ['Vous avez aussi déplacé le fichier de photosync, votre copie de photos. Remettez-le à sa place.', 'You also moved the file of photosync, your photo copies. Put it back in its place.'],
  ['Le fichier n\'est plus au démarrage, mais il n\'est pas dans `quarantaine`. Rangez-le là.', 'The file is no longer in the startup folder, but it is not in `quarantaine`. Put it there.'],
  ['Le fichier a changé de place, mais le dossier `quarantaine` n\'est pas dans votre dossier personnel.', 'The file has moved, but the folder `quarantaine` is not in your home folder.'],
  ['Le dossier est prêt. Le fichier qui relance l\'intrus est encore au démarrage.', 'The folder is ready. The file that starts the intruder again is still in the startup folder.'],
  ['L\'intrus est monté sur la clé avec le reste. Supprimez-le de la clé, et ne copiez que vos deux dossiers.', 'The intruder got onto the key with the rest. Delete it from the key, and copy only your two folders.'],
  ['Vous l\'avez arrêté avant de le noter : il n\'est plus dans la liste. Relisez son nom plus haut dans le terminal, ou cliquez sur « Réinitialiser ».', 'You stopped it before noting it: it is no longer in the list. Read its name again higher up in the terminal, or click "Reset".'],
  ['Ce programme-là est à vous, et l\'intrus tourne encore. Relisez son numéro dans la liste des ports.', 'That program is yours, and the intruder is still running. Read its number again in the list of ports.'],
  ['Ce dossier `quarantaine` est à l\'intérieur du dossier de démarrage. Sortez-le de là : sa place est dans votre dossier personnel.', 'This `quarantaine` folder is inside the startup folder. Take it out of there: it belongs in your home folder.'],
  ['Aucun de vos fichiers n\'est arrivé sur la clé. Vérifiez son adresse, puis l\'option qui copie un dossier avec son contenu.', 'None of your files reached the key. Check its address, then the option that copies a folder with what it holds.'],
  ['Vos documents sont sur la clé. Il manque les photos.', 'Your documents are on the key. The photos are missing.'],
  ['Vos photos sont sur la clé. Il manque les documents.', 'Your photos are on the key. The documents are missing.'],
  ['La copie n\'est pas complète : il manque des fichiers sur la clé.', 'The copy is not complete: files are missing on the key.'],
];
