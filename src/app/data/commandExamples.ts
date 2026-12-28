import type { CommandExample, EnvironmentId } from '../types/curriculum';

/**
 * Explained examples for /app/reference, keyed by command id (commandCatalogue).
 *
 * Every example is something a learner can type as is. Paths use the practice
 * terminal's files (~/Documents/notes.txt, ~/Documents/rapport.md,
 * ~/projets/README.md, ~/projets/script.sh), so an example tried in a lesson
 * terminal works instead of failing on a made-up file name.
 * `src/test/commandReference.test.ts` replays each one through the engine.
 *
 * An example without `environments` is shown on every OS the command supports;
 * Windows learners get PowerShell forms instead of bash ones where they differ.
 */

const UNIX: EnvironmentId[] = ['linux', 'macos'];
const WIN: EnvironmentId[] = ['windows'];
const LINUX: EnvironmentId[] = ['linux'];
const MACOS: EnvironmentId[] = ['macos'];

export const COMMAND_EXAMPLES: Record<string, CommandExample[]> = {
  ip: [
    { command: 'ip -br a', explanation: 'Une ligne par interface : son nom, son état et son adresse. Sans -br, le détail complet.', environments: LINUX },
    { command: 'ip route', explanation: 'Les chemins connus. La ligne qui commence par default via donne la passerelle, souvent ta box.', environments: LINUX },
    { command: 'ifconfig', explanation: 'L’équivalent macOS : l’adresse suit le mot inet.', environments: MACOS },
    { command: 'ipconfig', explanation: 'L’équivalent Windows : adresse, masque et passerelle de chaque interface.', environments: WIN },
  ],
  ssh_keyscan: [
    { command: 'ssh-keyscan -t ed25519 serveur.example.com > cle.txt', explanation: 'Copie la clé du serveur dans un fichier, sans se connecter. La ligne qui commence par # reste à l’écran.' },
    { command: 'ssh-keygen -lf cle.txt', explanation: 'Affiche l’empreinte de cette clé, à comparer avec celle que l’administrateur t’a donnée.' },
  ],
  ufw: [
    { command: 'sudo ufw status', explanation: 'Dit si le pare-feu est allumé, et avec quelles règles.', environments: LINUX },
    { command: 'sudo ufw allow 22/tcp', explanation: 'Laisse entrer SSH. À faire avant d’allumer le pare-feu d’un serveur distant.', environments: LINUX },
    { command: 'sudo ufw enable', explanation: 'Allume le pare-feu : tout ce qui n’est pas autorisé est refusé à l’entrée.', environments: LINUX },
    { command: 'New-NetFirewallRule -DisplayName "Bloquer 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Block', explanation: 'Crée une règle Windows qui bloque les connexions entrantes sur le port 8080.', environments: WIN },
  ],
  nmcli: [
    { command: 'nmcli device', explanation: 'Chaque carte réseau, avec son état : connected, disconnected ou unmanaged.', environments: LINUX },
    { command: 'nmcli networking off', explanation: 'Coupe tout, Wi-Fi et câble. Avec on, tout revient.', environments: LINUX },
    { command: 'networksetup -listallhardwareports', explanation: 'Le nom de chaque carte est à la ligne Device. Le Wi-Fi est souvent en0.', environments: MACOS },
    { command: 'networksetup -setairportpower en0 off', explanation: 'Éteint le Wi-Fi. Avec on, il revient. Un câble se débranche à la main.', environments: MACOS },
    { command: 'Get-NetAdapter', explanation: 'Chaque carte réseau, avec son nom et son état : Up quand elle est allumée.', environments: WIN },
    { command: 'Disable-NetAdapter -Name "Ethernet"', explanation: 'Éteint cette carte, après confirmation. Enable-NetAdapter la rallume. Il faut une fenêtre administrateur.', environments: WIN },
  ],
  lsof: [
    { command: 'lsof -i :3000', explanation: 'Le programme qui occupe le port 3000, avec son numéro (PID). Utile quand un serveur refuse de démarrer.', environments: UNIX },
    { command: 'lsof -iTCP -sTCP:LISTEN -P -n', explanation: 'Tous les ports TCP en attente. -P et -n gardent les chiffres au lieu des noms.', environments: UNIX },
  ],
  ss: [
    { command: 'ss -tln', explanation: 'Les ports TCP (-t) qui attendent une connexion (-l), en chiffres (-n).', environments: LINUX },
    { command: 'sudo ss -tlnp', explanation: '-p ajoute le programme et son numéro (pid) : qui a ouvert ce port ?', environments: LINUX },
    { command: 'Get-NetTCPConnection -State Listen', explanation: 'Les ports en attente sous Windows. OwningProcess est le numéro du programme.', environments: WIN },
    { command: 'netstat -ano | findstr :3000', explanation: 'La commande Windows classique : le dernier nombre est le numéro du programme qui occupe le port 3000.', environments: WIN },
  ],
  journalctl: [
    { command: 'sudo journalctl -n 5', explanation: 'Les 5 dernières lignes du journal : la date, la machine, le programme et son message.', environments: LINUX },
    { command: 'sudo journalctl -u cron', explanation: '-u ne garde que les lignes d’un service.', environments: LINUX },
    { command: 'sudo journalctl --since today -g session', explanation: '--since choisit la date de départ, -g cherche un mot dans les messages.', environments: LINUX },
    { command: 'Get-WinEvent -LogName System -MaxEvents 10', explanation: 'Les 10 derniers événements du journal System de Windows. Les autres journaux : Application et Security.', environments: WIN },
  ],
  last: [
    { command: 'last', explanation: 'Les connexions, de la plus récente à la plus ancienne : compte, terminal, origine, début, fin et durée.', environments: UNIX },
    { command: 'last -n 3', explanation: 'Seulement les 3 dernières lignes.', environments: UNIX },
    { command: 'Get-WinEvent -FilterHashtable @{ LogName=\'Security\'; Id=4624 }', explanation: 'Windows note chaque connexion réussie sous le numéro 4624, et chaque échec sous le 4625.', environments: WIN },
  ],
  who: [
    { command: 'who', explanation: 'Une ligne par session : le compte, le terminal, l’heure d’arrivée et, entre parenthèses, la machine d’origine (ou le terminal, pour une session ouverte sur place).', environments: UNIX },
    { command: 'who -b', explanation: '-b donne l’heure du dernier démarrage de la machine.', environments: UNIX },
    { command: 'query user', explanation: 'La liste des sessions Windows. Le signe > marque la tienne.', environments: WIN },
  ],
  xxd: [
    { command: 'xxd -l 32 Documents/notes.txt', explanation: 'Les 32 premiers octets : leur position, leur valeur en hexadécimal, puis le texte. Un point remplace ce qui ne s’affiche pas.', environments: UNIX },
    { command: 'echo 73616c7574 | xxd -r -p', explanation: '-r -p fait le chemin inverse : des chiffres hexadécimaux vers le texte.', environments: UNIX },
    { command: 'Format-Hex Documents\\notes.txt', explanation: 'L’équivalent PowerShell : la position, les octets, puis le texte.', environments: WIN },
  ],
  strings: [
    { command: 'strings Documents/notes.txt', explanation: 'Affiche les suites d’au moins 4 caractères lisibles. Sur un programme, on y trouve des adresses, des messages, parfois un mot de passe oublié.', environments: UNIX },
    { command: 'strings -n 12 Documents/notes.txt', explanation: '-n 12 ne garde que les suites d’au moins 12 caractères : moins de bruit.', environments: UNIX },
  ],
  // ─── Navigation ───────────────────────────────────────────
  pwd: [
    { command: 'pwd', explanation: 'Affiche le chemin complet du dossier où tu te trouves. Sous PowerShell, pwd est un raccourci de Get-Location.' },
    { command: 'Get-Location', explanation: 'La forme PowerShell complète : même résultat que pwd.', environments: WIN },
  ],
  ls: [
    { command: 'ls', explanation: 'Liste les fichiers et dossiers visibles du dossier courant.', environments: UNIX },
    { command: 'ls -la', explanation: '-l affiche le détail (droits, propriétaire, taille, date) et -a ajoute les fichiers cachés, ceux dont le nom commence par un point.', environments: UNIX },
    { command: 'ls Documents', explanation: 'Liste le contenu d\'un autre dossier sans t\'y déplacer.', environments: UNIX },
    { command: 'ls Documents/*.md', explanation: 'L\'étoile est un joker : avant même que ls démarre, le shell la remplace par les fichiers qui correspondent. Si rien ne correspond, le mot reste tel quel et ls répond qu\'il ne trouve pas « *.md ».', environments: UNIX },
    { command: 'Get-ChildItem', explanation: 'Liste le contenu du dossier courant dans un tableau : type (Mode), date de modification, taille en octets et nom. ls et dir sont des raccourcis de cette commande.', environments: WIN },
    { command: 'Get-ChildItem -Name', explanation: 'Seulement les noms, un par ligne, sans le tableau.', environments: WIN },
    { command: 'Get-ChildItem -Force', explanation: 'Ajoute les éléments cachés, comme le dossier .git. Sous Windows, un nom qui commence par un point ne cache rien : c\'est un attribut qui cache un fichier. ls -la, lui, ne fonctionne pas dans PowerShell.', environments: WIN },
    { command: 'Get-ChildItem Documents', explanation: 'Liste le contenu d\'un autre dossier sans t\'y déplacer.', environments: WIN },
  ],
  cd: [
    { command: 'cd Documents', explanation: 'Entre dans le dossier Documents, situé dans le dossier courant (chemin relatif).' },
    { command: 'cd ..', explanation: 'Remonte d\'un niveau, vers le dossier parent.' },
    { command: 'cd ~', explanation: 'Revient à ton dossier personnel, où que tu sois.' },
    { command: 'cd /tmp', explanation: 'Un chemin qui commence par / est absolu : il part de la racine du système, quel que soit le dossier courant.', environments: UNIX },
    { command: 'cd -', explanation: 'Revient au dossier où tu étais juste avant.', environments: UNIX },
    { command: 'cd C:\\Users\\user\\projets', explanation: 'Un chemin qui commence par la lettre du disque est absolu. PowerShell accepte aussi / comme séparateur.', environments: WIN },
  ],
  clear_cls: [
    { command: 'clear', explanation: 'Efface l\'écran. Les commandes précédentes restent accessibles avec la flèche du haut.', environments: UNIX },
    { command: 'cls', explanation: 'Efface l\'écran de PowerShell (raccourci de Clear-Host ; clear fonctionne aussi).', environments: WIN },
  ],
  tree: [
    { command: 'tree', explanation: 'Dessine l\'arborescence du dossier courant. Souvent à installer d\'abord : sudo apt install tree ou brew install tree.', environments: UNIX },
    { command: 'tree -L 2', explanation: 'Limite le dessin à deux niveaux de profondeur, pour les gros dossiers.', environments: UNIX },
    { command: 'tree -a', explanation: '-a montre aussi les fichiers cachés, ceux dont le nom commence par un point.', environments: UNIX },
    { command: 'tree -d', explanation: '-d ne dessine que les dossiers.', environments: UNIX },
    { command: 'tree -I node_modules', explanation: '-I ignore un dossier, ici node_modules, qui noie sinon tout le reste.', environments: UNIX },
    { command: 'tree', explanation: 'Dessine l\'arborescence des dossiers seulement.', environments: WIN },
    { command: 'tree /F', explanation: '/F ajoute les fichiers dans l\'arborescence.', environments: WIN },
  ],

  // ─── Fichiers & Dossiers ──────────────────────────────────
  mkdir: [
    { command: 'mkdir archives', explanation: 'Crée le dossier archives dans le dossier courant.' },
    { command: 'mkdir -p projets/web/css', explanation: '-p crée aussi les dossiers intermédiaires manquants (web, puis css), sans erreur s\'ils existent déjà.', environments: UNIX },
    { command: 'mkdir projets\\web\\css', explanation: 'PowerShell crée tout seul les dossiers intermédiaires manquants.', environments: WIN },
  ],
  touch: [
    { command: 'touch todo.txt', explanation: 'Crée un fichier vide. S\'il existe déjà, touch met seulement à jour sa date de modification.', environments: UNIX },
    { command: 'New-Item todo.txt -ItemType File', explanation: 'Crée un fichier vide. PowerShell n\'a pas de touch, et New-Item refuse d\'écraser un fichier qui existe déjà.', environments: WIN },
  ],
  cp: [
    { command: 'cp Documents/notes.txt Documents/notes-copie.txt', explanation: 'Copie un fichier sous un nouveau nom.', environments: UNIX },
    { command: 'cp Documents/notes.txt projets/', explanation: 'Quand la destination est un dossier existant, le fichier y est copié sous son nom d\'origine.', environments: UNIX },
    { command: 'cp -r Documents sauvegarde', explanation: '-r (récursif) copie un dossier avec tout son contenu. Sans -r, cp refuse de copier un dossier.', environments: UNIX },
    { command: 'Copy-Item Documents\\notes.txt Documents\\notes-copie.txt', explanation: 'Copie un fichier sous un nouveau nom. cp et copy sont des raccourcis de Copy-Item.', environments: WIN },
    { command: 'Copy-Item Documents sauvegarde -Recurse', explanation: '-Recurse copie le dossier avec son contenu. Sans lui, PowerShell ne crée qu\'un dossier vide.', environments: WIN },
  ],
  mv: [
    { command: 'mv Documents/rapport.md Documents/rapport-final.md', explanation: 'Renomme un fichier : mv sert à la fois à déplacer et à renommer.', environments: UNIX },
    { command: 'mv Documents/notes.txt projets/', explanation: 'Déplace le fichier dans le dossier projets, en gardant son nom.', environments: UNIX },
    { command: 'Move-Item Documents\\rapport.md Documents\\rapport-final.md', explanation: 'Renomme un fichier. mv et move sont des raccourcis de Move-Item.', environments: WIN },
    { command: 'Move-Item Documents\\notes.txt projets\\', explanation: 'Déplace le fichier dans le dossier projets, en gardant son nom.', environments: WIN },
  ],
  rm: [
    { command: 'rm Documents/rapport.md', explanation: 'Supprime le fichier définitivement : le terminal n\'a pas de corbeille.', environments: UNIX },
    { command: 'rm -r Downloads', explanation: '-r supprime un dossier et tout ce qu\'il contient. Relis la commande avant d\'appuyer sur Entrée.', environments: UNIX },
    { command: 'Remove-Item Documents\\rapport.md', explanation: 'Supprime le fichier définitivement, sans passer par la corbeille.', environments: WIN },
    { command: 'Remove-Item Downloads -Recurse', explanation: '-Recurse supprime un dossier et tout ce qu\'il contient.', environments: WIN },
  ],
  rmdir: [
    { command: 'rmdir Downloads', explanation: 'Supprime un dossier vide. Avec un dossier qui contient quelque chose, rmdir refuse : c\'est une sécurité, là où rm -r supprimerait tout.', environments: UNIX },
    { command: 'rmdir Downloads', explanation: 'Dans PowerShell, rmdir est un alias de Remove-Item : un dossier vide est supprimé ; pour un dossier plein, PowerShell demande une confirmation.', environments: WIN },
  ],

  // ─── Lecture de fichiers ──────────────────────────────────
  cat: [
    { command: 'cat Documents/notes.txt', explanation: 'Affiche tout le contenu du fichier d\'un coup. Idéal pour les fichiers courts.', environments: UNIX },
    { command: 'cat -n Documents/notes.txt', explanation: '-n numérote les lignes.', environments: UNIX },
    { command: 'Get-Content Documents\\notes.txt', explanation: 'Affiche le contenu du fichier. cat et type sont des raccourcis de Get-Content.', environments: WIN },
  ],
  less_more: [
    { command: 'less Documents/notes.txt', explanation: 'Affiche le fichier page par page : flèches ou Espace pour avancer, / pour chercher un mot, q pour quitter.', environments: UNIX },
    { command: 'more Documents\\notes.txt', explanation: 'Affiche le fichier page par page : Espace pour avancer, q pour quitter.', environments: WIN },
  ],
  head_tail: [
    { command: 'head -n 3 Documents/notes.txt', explanation: 'Affiche les 3 premières lignes. Sans -n, head en montre 10.', environments: UNIX },
    { command: 'tail -n 2 Documents/notes.txt', explanation: 'Affiche les 2 dernières lignes. Avec -f, tail continue d\'afficher les lignes ajoutées au fichier, pratique pour suivre un journal (Ctrl+C pour arrêter).', environments: UNIX },
    { command: 'Get-Content Documents\\notes.txt -TotalCount 3', explanation: 'Affiche les 3 premières lignes.', environments: WIN },
    { command: 'Get-Content Documents\\notes.txt -Tail 2', explanation: 'Affiche les 2 dernières lignes. Ajoute -Wait pour suivre le fichier en direct.', environments: WIN },
  ],

  // ─── Recherche & Inspection ───────────────────────────────
  grep: [
    { command: 'grep Apprendre Documents/notes.txt', explanation: 'Affiche les lignes qui contiennent le mot. grep distingue majuscules et minuscules : apprendre ne trouverait rien.', environments: UNIX },
    { command: 'grep -i fin Documents/notes.txt', explanation: '-i ignore la casse : la ligne « Fin du fichier » est trouvée.', environments: UNIX },
    { command: 'grep -rn bash Documents', explanation: '-r cherche dans tous les fichiers du dossier et -n ajoute le numéro de chaque ligne trouvée.', environments: UNIX },
    { command: 'Select-String -Pattern Apprendre -Path Documents\\notes.txt', explanation: 'L\'équivalent PowerShell de grep. Attention : Select-String ignore la casse par défaut (-CaseSensitive pour la respecter).', environments: WIN },
  ],
  find: [
    { command: 'find . -name "*.txt"', explanation: 'Cherche, depuis le dossier courant (.) et dans tous ses sous-dossiers, les fichiers dont le nom finit par .txt. Les guillemets empêchent le shell de remplacer * trop tôt.', environments: UNIX },
    { command: 'find . -type d', explanation: 'Liste uniquement les dossiers.', environments: UNIX },
    { command: 'find . -maxdepth 1 -type f', explanation: '-maxdepth 1 reste dans le dossier courant, sans descendre dans les sous-dossiers : ici, les fichiers (cachés compris) du dossier personnel.', environments: UNIX },
    { command: 'find . -empty', explanation: 'Les fichiers et dossiers vides : ici, le dossier Downloads.', environments: UNIX },
    { command: 'find . -name "*.md" -exec wc -l {} +', explanation: '-exec lance une commande sur ce que find trouve : {} est remplacé par les chemins, et + les donne tous en une fois. Avec \\; à la place de +, la commande tourne une fois par fichier.', environments: UNIX },
    { command: 'Get-ChildItem -Recurse -Filter *.txt', explanation: 'L\'équivalent PowerShell : cherche les fichiers .txt dans le dossier courant et tous ses sous-dossiers.', environments: WIN },
  ],
  xargs: [
    { command: 'find . -name "*.md" | xargs wc -l', explanation: 'xargs transforme les lignes reçues par le pipe en arguments : wc -l reçoit les deux chemins, comme si on les avait tapés.', environments: UNIX },
    { command: 'find . -name "*.txt" | xargs grep -l Apprendre', explanation: 'Les fichiers trouvés par find qui contiennent le mot : grep -l n\'affiche que leur nom.', environments: UNIX },
    { command: 'echo "a b c" | xargs -n 1 echo', explanation: '-n 1 lance la commande une fois par argument : trois echo, trois lignes.', environments: UNIX },
    { command: 'Get-ChildItem -Recurse -Filter *.md | ForEach-Object { Get-Content $_ }', explanation: 'PowerShell n\'a pas besoin de xargs : le pipe transmet des objets, et ForEach-Object lance une commande pour chacun ($_).', environments: WIN },
  ],
  diff: [
    { command: 'cp Documents/notes.txt copie.txt; echo "4. Relire" >> copie.txt; diff Documents/notes.txt copie.txt', explanation: 'On copie le fichier, on ajoute une ligne à la copie, puis on compare. 6a7 se lit « après la ligne 6 du premier, ajouter la ligne 7 du second » ; > montre la ligne en plus.', environments: UNIX },
    { command: 'diff -q .bashrc .zshrc', explanation: '-q dit seulement si les fichiers diffèrent, sans détailler. Pratique dans un script, avec le code de sortie : 0 identiques, 1 différents.', environments: UNIX },
    { command: 'Copy-Item Documents\\notes.txt copie.txt; Add-Content copie.txt "4. Relire"; Compare-Object (Get-Content Documents\\notes.txt) (Get-Content copie.txt)', explanation: 'PowerShell compare deux listes de lignes : => marque une ligne présente seulement dans la seconde (DifferenceObject), <= une ligne seulement dans la première. Sans Get-Content, Compare-Object comparerait les noms des fichiers.', environments: WIN },
    { command: "Get-Content Documents\\notes.txt | Where-Object { $_ -match 'commandes' }", explanation: 'Where-Object garde les lignes qui remplissent la condition : $_ est la ligne en cours, -match teste une expression régulière (comme grep).', environments: WIN },
  ],
  base64: [
    { command: 'echo bonjour | base64', explanation: 'Encode le texte reçu par le pipe. Le résultat se décode aussi facilement : ce n’est pas une protection.', environments: UNIX },
    { command: 'echo Ym9uam91cgo= | base64 -d', explanation: '-d décode : on retrouve le texte d’origine. Un mot de passe « caché » en base64 se lit en une commande.', environments: UNIX },
  ],
  sha256sum: [
    { command: 'sha256sum Documents/notes.txt', explanation: 'Affiche l’empreinte du fichier puis son nom. Un seul caractère modifié donne une empreinte complètement différente.', environments: LINUX },
    { command: 'echo bonjour | sha256sum', explanation: 'Calcule l’empreinte de ce que reçoit le pipe ; le tiret à la fin désigne l’entrée standard.', environments: LINUX },
  ],
  wc: [
    { command: 'wc Documents/notes.txt', explanation: 'Compte les lignes, les mots et les octets du fichier, dans cet ordre.', environments: UNIX },
    { command: 'wc -l Documents/notes.txt', explanation: '-l ne compte que les lignes.', environments: UNIX },
    { command: 'ls | wc -l', explanation: 'Avec un pipe, wc compte ce qu\'une autre commande produit : ici, le nombre d\'éléments du dossier.', environments: UNIX },
    { command: '(Get-Content Documents\\notes.txt).Count', explanation: 'Nombre de lignes du fichier : Get-Content renvoie une liste de lignes, .Count les compte.', environments: WIN },
  ],
  sort: [
    { command: 'sort Documents/notes.txt', explanation: 'Affiche les lignes dans l\'ordre alphabétique, sans modifier le fichier. Sur un système en français ou en anglais, majuscules et minuscules sont rangées ensemble, et la ponctuation ne compte qu\'à égalité.', environments: UNIX },
    { command: 'sort -r Documents/notes.txt', explanation: '-r inverse l\'ordre : de Z à A.', environments: UNIX },
    { command: 'sort -t= -k2 projets/.env', explanation: '-t= coupe chaque ligne sur le signe =, -k2 trie sur le deuxième morceau : ici, les valeurs des variables. Les commentaires, sans =, ont une clé vide et passent en premier.', environments: UNIX },
    { command: 'ps aux | sort -k3 -rn | head -3', explanation: 'Les processus qui utilisent le plus le processeur : -k3 trie sur la 3e colonne (%CPU), -n compare des nombres, -r met les plus grands en haut. La ligne de titre n\'est pas un nombre : elle compte comme 0 et se glisse parmi les processus.', environments: UNIX },
    { command: 'Get-Content Documents\\notes.txt | Sort-Object', explanation: 'L\'équivalent PowerShell : Get-Content lit les lignes, Sort-Object les trie. Il ignore la casse : deux lignes qui ne diffèrent que par une majuscule restent dans leur ordre de départ.', environments: WIN },
    { command: 'Get-Content Documents\\notes.txt | Sort-Object -Descending', explanation: '-Descending inverse l\'ordre, comme sort -r.', environments: WIN },
    { command: 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 3', explanation: 'Sur un tableau, Sort-Object trie par une colonne : ici, les trois processus qui ont utilisé le plus de temps processeur.', environments: WIN },
  ],
  uniq: [
    { command: 'sort .bashrc .zshrc | uniq -d', explanation: 'Les lignes présentes dans les deux fichiers : sort les rend voisines, uniq -d ne garde que celles qui se répètent.', environments: UNIX },
    { command: 'sort .bashrc .zshrc | uniq -c', explanation: '-c écrit devant chaque ligne combien de fois elle apparaît.', environments: UNIX },
    { command: 'sort .bashrc .zshrc | uniq -c | sort -rn', explanation: 'Le classique pour trouver ce qui revient le plus souvent : compter avec uniq -c, puis trier ces nombres du plus grand au plus petit.', environments: UNIX },
    { command: 'Get-Content Documents\\notes.txt | Sort-Object | Get-Unique', explanation: 'L\'équivalent PowerShell de sort | uniq. Get-Unique, comme uniq, ne retire que les doublons voisins.', environments: WIN },
    { command: 'Get-Content Documents\\notes.txt | Group-Object -NoElement', explanation: 'L\'équivalent de uniq -c : un tableau avec le nombre de fois que chaque ligne apparaît. Sans -NoElement, une colonne Group liste les lignes de chaque groupe.', environments: WIN },
  ],
  cut: [
    { command: 'cut -d= -f1 projets/.env', explanation: '-d= coupe chaque ligne sur le signe =, -f1 garde le premier morceau : les noms des variables. Une ligne sans = (un commentaire) est affichée telle quelle.', environments: UNIX },
    { command: 'cut -d= -f1 projets/.env | sort', explanation: 'Les noms des variables, triés.', environments: UNIX },
    { command: 'cut -c1-3 Documents/notes.txt', explanation: 'Les trois premiers octets de chaque ligne. Une lettre accentuée en occupe deux : « Tâches » donne « Tâ ».', environments: UNIX },
    { command: "Get-Content projets\\.env | ForEach-Object { $_.Split('=')[0] }", explanation: 'L\'équivalent PowerShell : pour chaque ligne ($_), Split coupe sur le = et [0] garde le premier morceau.', environments: WIN },
  ],

  tr: [
    { command: "cat Documents/notes.txt | tr 'a-z' 'A-Z'", explanation: 'Passe chaque lettre en majuscule. Les lettres accentuées ne changent pas.', environments: UNIX },
    { command: "cat Documents/notes.txt | tr ' ' '_'", explanation: 'Remplace chaque espace par un trait bas.', environments: UNIX },
    { command: "cat projets/.env | tr -d '\"'", explanation: '-d supprime les caractères donnés, ici les guillemets.', environments: UNIX },
    { command: "(Get-Content Documents\\notes.txt) -replace ' ', '_'", explanation: "L'équivalent PowerShell : -replace remplace partout.", environments: WIN },
    { command: '(Get-Content Documents\\notes.txt).ToUpper()', explanation: 'Tout en majuscules, lettres accentuées comprises. .ToLower() fait l\'inverse.', environments: WIN },
  ],

  sed: [
    { command: 'sed \'s/Pratiquer/Réviser/\' Documents/notes.txt', explanation: 'Affiche le fichier avec un mot remplacé. Le fichier ne change pas.', environments: UNIX },
    { command: 'sed -n \'2,3p\' Documents/notes.txt', explanation: 'Les lignes 2 et 3 seulement : -n coupe l\'affichage normal, p imprime les lignes demandées.', environments: UNIX },
    { command: 'sed \'/^#/d\' projets/.env', explanation: 'Supprime de l\'affichage les lignes qui commencent par # : les commentaires.', environments: UNIX },
    { command: 'sed -i.bak \'s/bash/zsh/g\' Documents/notes.txt', explanation: 'Modifie le fichier et garde l\'ancien sous le nom notes.txt.bak. S\'écrit de la même façon sous Linux et macOS.', environments: UNIX },
    { command: '(Get-Content Documents\\notes.txt) -replace \'Pratiquer\', \'Réviser\'', explanation: 'L\'équivalent PowerShell : -replace remplace partout, sans tenir compte des majuscules.', environments: WIN },
  ],
  awk: [
    { command: 'awk \'{ print $1 }\' Documents/notes.txt', explanation: 'Le premier mot de chaque ligne : sans -F, awk coupe aux espaces.', environments: UNIX },
    { command: 'awk \'NR > 1\' Documents/notes.txt', explanation: 'Tout sauf la première ligne : NR est le numéro de la ligne.', environments: UNIX },
    { command: 'awk -F= \'/^DB/ { print $1 }\' projets/.env', explanation: 'Les noms des réglages qui commencent par DB : -F= coupe sur le signe =.', environments: UNIX },
    { command: 'ls -l | awk \'{ total += $5 } END { print total }\'', explanation: 'Additionne la cinquième colonne de ls -l : la taille, en octets.', environments: UNIX },
    { command: 'Set-Content prix.csv \'nom,prix\', \'pain,2\', \'lait,1\'; (Import-Csv prix.csv | Measure-Object prix -Sum).Sum', explanation: 'L\'équivalent PowerShell : lire le tableau, puis additionner une colonne par son nom.', environments: WIN },
  ],
  import_csv: [
    { command: 'Set-Content prix.csv \'nom;prix\', \'pain;2\', \'lait;1\'; Import-Csv prix.csv -Delimiter \';\'', explanation: 'Crée un petit fichier, puis le lit : la première ligne donne le nom des colonnes.', environments: WIN },
    { command: 'Set-Content prix.csv \'nom;prix\', \'pain;2\', \'lait;1\'; Import-Csv prix.csv -Delimiter \';\' | Where-Object { [int]$_.prix -gt 1 }', explanation: 'Garde les lignes dont le prix dépasse 1. [int] transforme le texte en nombre.', environments: WIN },
    { command: 'Set-Content prix.csv \'nom;prix\', \'pain;2\', \'lait;1\'; Import-Csv prix.csv -Delimiter \';\' | Select-Object nom | Export-Csv noms.csv; Get-Content noms.csv', explanation: 'Garde une colonne et l\'enregistre dans un nouveau CSV. Les guillemets sont normaux.', environments: WIN },
    { command: 'awk -F= \'{ print $1 }\' projets/.env', explanation: 'L\'équivalent sous Linux et macOS : awk choisit une colonne par son numéro.', environments: UNIX },
  ],
  python: [
    { command: 'python3 -c "print(6 * 7)"', explanation: 'Lance le petit programme écrit entre les guillemets, sans créer de fichier.', environments: UNIX },
    { command: 'echo "print(12 / 5)" > calcul.py; python3 calcul.py', explanation: 'Crée un programme d\'une ligne, puis le lance.', environments: UNIX },
    { command: 'python3 --version', explanation: 'Dit si Python est installé, et dans quelle version.', environments: UNIX },
    { command: 'python -c "print(6 * 7)"', explanation: 'Sous Windows, la commande s\'appelle python, sans le 3.', environments: WIN },
    { command: 'Set-Content calcul.py \'print(12 / 5)\'; python calcul.py', explanation: 'Crée un programme d\'une ligne, puis le lance.', environments: WIN },
  ],

  // ─── Système ──────────────────────────────────────────────
  echo: [
    { command: 'echo "Bonjour"', explanation: 'Affiche le texte. Les guillemets gardent les espaces tels quels.' },
    { command: 'echo $HOME', explanation: 'Affiche la valeur d\'une variable : le $ demande au shell de la remplacer par son contenu.', environments: UNIX },
    { command: 'echo "Utilisateur : $USER"', explanation: 'Entre guillemets doubles, les variables sont remplacées. Entre guillemets simples, elles restent écrites telles quelles.', environments: UNIX },
    { command: 'echo $env:USERPROFILE', explanation: 'Dans PowerShell, les variables d\'environnement s\'écrivent $env:NOM.', environments: WIN },
  ],
  date: [
    { command: 'date', explanation: 'Affiche la date et l\'heure actuelles.', environments: UNIX },
    { command: 'date +"%Y-%m-%d %H:%M"', explanation: 'Choisit le format : année-mois-jour heure:minute, pratique pour nommer un fichier de sauvegarde.', environments: UNIX },
    { command: 'Get-Date', explanation: 'Affiche la date et l\'heure actuelles.', environments: WIN },
    { command: 'Get-Date -Format "yyyy-MM-dd HH:mm"', explanation: 'Choisit le format. Attention à la casse : MM pour les mois, mm pour les minutes.', environments: WIN },
  ],
  uname: [
    { command: 'uname', explanation: 'Affiche le nom du système : Linux, ou Darwin sur macOS.' },
    { command: 'uname -a', explanation: 'Toutes les informations : système, nom de la machine, version du noyau, architecture.' },
  ],
  df: [
    { command: 'df -h .', explanation: 'La place prise et la place libre sur le disque où l\'on se trouve. -h écrit les tailles en M et en G.', environments: UNIX },
    { command: 'df -h', explanation: 'Tous les disques et volumes du système.', environments: UNIX },
    { command: 'Get-PSDrive C', explanation: 'La place prise et la place libre sur le disque C, en gigaoctets.', environments: WIN },
  ],
  du: [
    { command: 'du -sh Documents', explanation: 'La taille totale du dossier, sur une seule ligne (-s) et facile à lire (-h).', environments: UNIX },
    { command: 'du -sh * | sort -h', explanation: 'La taille de chaque élément du dossier courant, le plus lourd en dernier.', environments: UNIX },
    { command: '(Get-ChildItem Documents -Recurse | Measure-Object Length -Sum).Sum', explanation: 'Additionne la taille de tous les fichiers du dossier, en octets. Ajoutez / 1MB pour des mégaoctets.', environments: WIN },
  ],
  nano: [
    { command: 'nano Documents/notes.txt', explanation: 'Ouvre le fichier, ou le crée. Ctrl+O enregistre, Ctrl+X quitte.', environments: UNIX },
    { command: 'nano +12 /etc/ssh/sshd_config', explanation: 'Ouvre le fichier à la ligne 12, celle que donne souvent un message d\'erreur.', environments: LINUX },
    { command: 'edit Documents\\notes.txt', explanation: 'L\'éditeur du terminal de Windows 11. Ctrl+S enregistre, Ctrl+Q quitte.', environments: WIN },
  ],
  vim: [
    { command: 'vim Documents/notes.txt', explanation: 'Ouvre le fichier. i pour écrire, Échap pour revenir aux commandes, :wq pour enregistrer et quitter.', environments: UNIX },
    { command: 'vim +12 Documents/notes.txt', explanation: 'Ouvre le fichier à la ligne 12.', environments: UNIX },
    { command: 'winget install vim.vim', explanation: 'Windows n\'a pas vim : winget l\'installe. Git pour Windows en apporte un aussi, pour les messages de commit.', environments: WIN },
  ],
  uptime: [
    { command: 'uptime', explanation: 'La durée suit le mot up. La fin de la ligne donne la charge du processeur sur 1, 5 et 15 minutes.', environments: UNIX },
    { command: 'uptime -p', explanation: 'La durée seule, en toutes lettres.', environments: LINUX },
    { command: 'Get-Uptime', explanation: 'La durée détaillée en jours, heures et minutes. Demande PowerShell 7.', environments: WIN },
    { command: 'Get-Uptime -Since', explanation: 'La date et l\'heure du dernier démarrage.', environments: WIN },
  ],
  free: [
    { command: 'free -h', explanation: 'La mémoire en unités lisibles : total est installée, available peut encore servir.', environments: LINUX },
    { command: 'sysctl -n hw.memsize', explanation: 'macOS n\'a pas free : ce réglage donne la mémoire installée, en octets.', environments: MACOS },
    { command: 'Get-ComputerInfo CsTotalPhysicalMemory', explanation: 'La mémoire installée, en octets. Divise par 1GB pour des gigaoctets.', environments: WIN },
  ],
  systemctl: [
    { command: 'systemctl status cron', explanation: 'L\'état du service, depuis quand, et ses dernières lignes de journal.', environments: LINUX },
    { command: 'systemctl --failed', explanation: 'Les services qui se sont arrêtés sur une erreur.', environments: LINUX },
    { command: 'sudo systemctl restart cron', explanation: 'Arrête puis redémarre le service. Aucun message : tout va bien.', environments: LINUX },
    { command: 'sudo systemctl enable --now cups', explanation: 'Le service démarrera avec la machine (enable), et il démarre aussi tout de suite (--now).', environments: LINUX },
    { command: 'sudo launchctl list', explanation: 'Les services de macOS : le numéro du processus, la dernière erreur, le nom.', environments: MACOS },
    { command: 'sudo launchctl kickstart -k system/com.openssh.sshd', explanation: 'Relance un service de macOS, ici celui des connexions SSH.', environments: MACOS },
    { command: 'Get-Service Spooler', explanation: 'L\'état du service d\'impression de Windows : Running ou Stopped.', environments: WIN },
    { command: 'Restart-Service Spooler', explanation: 'Arrête puis redémarre le service, dans un PowerShell ouvert en administrateur.', environments: WIN },
    { command: 'Set-Service W32Time -StartupType Automatic', explanation: 'Le service démarrera tout seul avec Windows.', environments: WIN },
  ],
  getcomputerinfo: [
    { command: 'Get-ComputerInfo', explanation: 'Liste des centaines d\'informations sur Windows et la machine. Peut prendre quelques secondes.' },
    { command: '(Get-ComputerInfo).WindowsProductName', explanation: 'Les parenthèses exécutent d\'abord la commande, puis le point lit une seule propriété : ici, l\'édition de Windows.' },
    { command: '$PSVersionTable.PSVersion', explanation: 'Affiche la version de PowerShell.' },
  ],
  history: [
    { command: 'history', explanation: 'Affiche les commandes tapées précédemment, numérotées.', environments: UNIX },
    { command: 'history | grep cd', explanation: 'Retrouve une ancienne commande en filtrant l\'historique.', environments: UNIX },
    { command: 'Get-History', explanation: 'Affiche les commandes tapées dans cette session PowerShell (history est un raccourci).', environments: WIN },
  ],
  man: [
    { command: 'man ls', explanation: 'Ouvre le manuel de ls : flèches pour défiler, / pour chercher, q pour quitter.', environments: UNIX },
    { command: 'man grep', explanation: 'Chaque commande a son manuel : la section OPTIONS liste tout ce qu\'on peut ajouter.', environments: UNIX },
    { command: 'Get-Help Get-ChildItem', explanation: 'Aide d\'une commande PowerShell.', environments: WIN },
    { command: 'Get-Help Get-ChildItem -Examples', explanation: 'Seulement des exemples prêts à l\'emploi : souvent le plus utile.', environments: WIN },
  ],
  alias: [
    { command: 'alias ll=\'ls -la\'', explanation: 'Crée un raccourci : taper ll lancera ls -la. Il disparaît à la fermeture du terminal, sauf si tu l\'ajoutes dans ~/.bashrc ou ~/.zshrc.', environments: UNIX },
    { command: 'alias', explanation: 'Liste les raccourcis définis.', environments: UNIX },
    { command: 'Set-Alias -Name np -Value notepad', explanation: 'Crée un raccourci PowerShell. Il ne peut pas contenir d\'options : pour l\'équivalent de ls -la, il faut écrire une fonction.', environments: WIN },
    { command: 'Get-Alias', explanation: 'Liste les raccourcis : on y découvre que ls, cat ou cd sont des raccourcis de commandes PowerShell.', environments: WIN },
  ],
  open: [
    { command: 'open Documents/notes.txt', explanation: 'Ouvre le fichier avec l\'application par défaut, comme un double-clic dans le Finder.' },
    { command: 'open .', explanation: 'Ouvre le dossier courant dans le Finder.' },
    { command: 'open https://terminallearning.dev', explanation: 'Ouvre l\'adresse dans le navigateur par défaut.' },
  ],
  pbcopy_pbpaste: [
    { command: 'cat Documents/notes.txt | pbcopy', explanation: 'Copie le contenu du fichier dans le presse-papiers, prêt à être collé ailleurs.' },
    { command: 'pbpaste > copie.txt', explanation: 'Colle le contenu du presse-papiers dans un nouveau fichier.' },
  ],
  apt: [
    { command: 'sudo apt update', explanation: 'Rafraîchit la liste des logiciels et de leurs versions. À lancer avant toute installation.', environments: LINUX },
    { command: 'apt search tree', explanation: 'Cherche un logiciel par son nom ou sa description.', environments: LINUX },
    { command: 'sudo apt install tree', explanation: 'Installe le logiciel et tout ce dont il a besoin.', environments: LINUX },
    { command: 'sudo apt upgrade', explanation: 'Installe les nouvelles versions de tout ce qui est installé.', environments: LINUX },
    { command: 'sudo apt remove tree', explanation: 'Retire le logiciel, mais garde ses réglages. purge les efface aussi.', environments: LINUX },
    { command: 'brew install tree', explanation: 'Le gestionnaire de macOS est Homebrew : il ne demande pas sudo.', environments: MACOS },
    { command: 'winget install vim.vim', explanation: 'Sous Windows, winget installe un logiciel par son identifiant exact.', environments: WIN },
  ],
  brew: [
    { command: 'brew install tree', explanation: 'Installe un programme : Homebrew le télécharge et le rend disponible dans le terminal. Pour une application avec fenêtre, ajoute --cask : brew install --cask firefox.' },
    { command: 'brew update', explanation: 'Met à jour la liste des programmes disponibles. Ensuite, brew upgrade met à jour ceux qui sont installés, ou un seul si tu donnes son nom.' },
    { command: 'brew list', explanation: 'Liste les programmes installés avec Homebrew. Pour en chercher un : brew search suivi d\'un mot. Pour en retirer un : brew uninstall suivi de son nom.' },
  ],
  winget: [
    { command: 'winget search vscode', explanation: 'Cherche un logiciel dans le catalogue et affiche son identifiant.' },
    { command: 'winget install Git.Git', explanation: 'Installe un logiciel à partir de son identifiant exact.' },
    { command: 'winget list', explanation: 'Liste les logiciels installés sur la machine.' },
  ],

  // ─── Permissions & Utilisateurs ───────────────────────────
  chmod: [
    { command: 'chmod +x projets/script.sh', explanation: 'Rend le script exécutable. Sans ce droit, ./script.sh répond « Permission denied ».', environments: UNIX },
    { command: 'chmod 644 Documents/notes.txt', explanation: 'Notation octale : 6 (lecture + écriture) pour toi, 4 (lecture seule) pour le groupe et pour les autres.', environments: UNIX },
    { command: 'chmod go-r projets/.env', explanation: 'Retire la lecture au groupe (g) et aux autres (o). Utile pour un fichier qui contient des mots de passe.', environments: UNIX },
    { command: 'icacls Documents\\notes.txt', explanation: 'Affiche les droits du fichier. Windows ne gère pas les droits avec rwx mais avec des listes d\'accès (ACL).', environments: WIN },
  ],
  chown: [
    { command: 'sudo chown user:user Documents/notes.txt', explanation: 'Change le propriétaire et le groupe du fichier (propriétaire:groupe). Il faut presque toujours sudo.', environments: UNIX },
    { command: 'sudo chown -R user:user projets', explanation: '-R applique le changement au dossier et à tout son contenu.', environments: UNIX },
    { command: 'sudo chown -R $USER projets', explanation: '$USER est remplacé par ton nom de compte. Pratique pour récupérer un dossier créé par erreur avec sudo.', environments: UNIX },
    { command: 'sudo chown :user Documents/notes.txt', explanation: 'Avec les deux-points devant, seul le groupe change.', environments: UNIX },
    { command: 'ls -l Documents', explanation: 'Vérifie le résultat : le propriétaire puis le groupe sont écrits après les droits.', environments: UNIX },
    { command: 'icacls Documents\\notes.txt /setowner user', explanation: 'Change le propriétaire du fichier sous Windows (dans un terminal administrateur).', environments: WIN },
  ],
  adduser: [
    { command: 'sudo adduser lea', explanation: 'Crée le compte, son dossier personnel, puis demande un mot de passe.', environments: LINUX },
    { command: 'getent passwd lea', explanation: 'Affiche la fiche du compte : numéro, dossier personnel, shell. Rien : le compte n\'existe pas.', environments: LINUX },
    { command: 'sudo deluser lea', explanation: 'Supprime le compte. Son dossier personnel reste, sauf avec --remove-home.', environments: LINUX },
    { command: 'sudo sysadminctl -addUser lea -fullName "Lea Petit" -password -', explanation: 'Crée un compte sur un Mac. Le tiret après -password fait demander le mot de passe.', environments: MACOS },
    { command: 'New-LocalUser lea -FullName "Lea Petit"', explanation: 'Crée le compte et demande un mot de passe, dans un PowerShell ouvert en administrateur.', environments: WIN },
    { command: 'Get-LocalUser', explanation: 'Liste les comptes de la machine, avec leur état.', environments: WIN },
  ],
  usermod: [
    { command: 'sudo addgroup compta', explanation: 'Crée un groupe.', environments: LINUX },
    { command: 'sudo usermod -aG compta lea', explanation: 'Ajoute le compte au groupe, sans toucher à ses autres groupes.', environments: LINUX },
    { command: 'groups lea', explanation: 'Liste les groupes du compte.', environments: LINUX },
    { command: 'getent group compta', explanation: 'Liste les membres du groupe, après le dernier deux-points.', environments: LINUX },
    { command: 'sudo gpasswd -d lea compta', explanation: 'Retire le compte du groupe.', environments: LINUX },
    { command: 'sudo dseditgroup -o edit -a lea -t user compta', explanation: 'Ajoute le compte au groupe sur un Mac. -d à la place de -a l\'en retire.', environments: MACOS },
    { command: 'Add-LocalGroupMember compta lea', explanation: 'Ajoute le compte au groupe. Remove-LocalGroupMember l\'en retire.', environments: WIN },
    { command: 'Get-LocalGroupMember compta', explanation: 'Liste les membres du groupe.', environments: WIN },
  ],
  passwd: [
    { command: 'passwd', explanation: 'Change ton propre mot de passe : l\'ancien, puis deux fois le nouveau.', environments: UNIX },
    { command: 'sudo passwd -l lea', explanation: 'Bloque le mot de passe du compte. -u le débloque.', environments: LINUX },
    { command: 'sudo passwd -S lea', explanation: 'Affiche l\'état : P pour actif, L pour bloqué.', environments: LINUX },
    { command: 'Disable-LocalUser lea', explanation: 'Bloque le compte entier. Enable-LocalUser le rouvre.', environments: WIN },
  ],
  whoami: [
    { command: 'whoami', explanation: 'Affiche le nom de l\'utilisateur connecté. Utile avant une commande sensible, ou après sudo.' },
  ],
  id: [
    { command: 'id', explanation: 'Affiche ton identifiant (uid), ton groupe principal et tous les groupes dont tu fais partie.', environments: UNIX },
    { command: 'id -Gn', explanation: 'Seulement les noms de tes groupes.', environments: UNIX },
    { command: 'whoami /groups', explanation: 'Liste les groupes de ton compte Windows.', environments: WIN },
  ],
  sudo: [
    { command: 'sudo apt update', explanation: 'Lance la commande en administrateur (root). Le terminal demande ton mot de passe, qui ne s\'affiche pas pendant que tu le tapes.', environments: LINUX },
    { command: 'sudo whoami', explanation: 'Répond root : la commande tourne bien en administrateur.', environments: UNIX },
    { command: 'Start-Process powershell -Verb RunAs', explanation: 'Ouvre un nouveau PowerShell en administrateur, après une confirmation de Windows. Windows 11 propose aussi une commande sudo, à activer dans les paramètres.', environments: WIN },
  ],
  umask: [
    { command: 'umask', explanation: 'Affiche le masque actuel : les droits retirés d\'office aux nouveaux fichiers. 022 est la valeur la plus courante.' },
    { command: 'umask 027', explanation: 'Les nouveaux fichiers ne seront plus lisibles par les autres utilisateurs. Valable jusqu\'à la fermeture du terminal.' },
  ],
  getacl: [
    { command: 'Get-Acl Documents\\notes.txt', explanation: 'Affiche le propriétaire et les droits d\'accès du fichier.' },
    { command: 'Get-Acl Documents\\notes.txt | Format-List', explanation: 'Format-List affiche chaque propriété sur sa propre ligne : plus lisible.' },
  ],

  // ─── Processus & Tâches ───────────────────────────────────
  ps: [
    { command: 'ps', explanation: 'Liste les processus lancés depuis ce terminal.', environments: UNIX },
    { command: 'ps aux', explanation: 'Tous les processus de la machine, avec leur propriétaire, leur numéro (PID) et leur usage du processeur et de la mémoire.', environments: UNIX },
    { command: 'Get-Process', explanation: 'Liste les processus en cours, avec leur numéro (Id) et leur mémoire.', environments: WIN },
    { command: 'tasklist', explanation: 'La commande Windows classique, qui fonctionne aussi dans PowerShell.', environments: WIN },
  ],
  kill: [
    { command: 'kill 2048', explanation: 'Demande au processus n° 2048 de s\'arrêter proprement (signal TERM). Son numéro se trouve avec ps. Rien ne s\'affiche quand le signal est parti.', environments: UNIX },
    { command: 'kill -l', explanation: 'Liste les signaux. Le 9 (KILL) force l\'arrêt immédiat, sans laisser le programme sauvegarder : kill -9 suivi du PID, en dernier recours.', environments: UNIX },
    { command: 'pkill node', explanation: 'Arrête tous les programmes qui s\'appellent node, sans chercher leur numéro.', environments: UNIX },
    { command: 'Get-Process node', explanation: 'Retrouve un programme par son nom, avec son numéro (Id).', environments: WIN },
    { command: 'Stop-Process -Id 2048', explanation: 'Arrête le processus n° 2048. Par son nom : Stop-Process -Name node.', environments: WIN },
  ],
  top_htop: [
    { command: 'top', explanation: 'Tableau de bord en direct des processus, triés par usage du processeur. q pour quitter.', environments: UNIX },
    { command: 'htop', explanation: 'Une version plus lisible et colorée de top, souvent à installer (apt install htop, brew install htop).', environments: UNIX },
    { command: 'tasklist', explanation: 'Liste les processus. Pour une vue en direct, ouvre le Gestionnaire des tâches (Ctrl+Maj+Échap).', environments: WIN },
  ],
  jobs: [
    { command: 'sleep 100 &', explanation: 'Le & lance la commande en arrière-plan : le terminal te rend la main tout de suite.', environments: UNIX },
    { command: 'jobs', explanation: 'Liste les tâches en arrière-plan de ce terminal, avec leur numéro.', environments: UNIX },
    { command: 'Start-Job { Start-Sleep 100 }', explanation: 'Lance le bloc de commandes entre accolades en arrière-plan.', environments: WIN },
    { command: 'Get-Job', explanation: 'Liste les tâches en arrière-plan et leur état.', environments: WIN },
  ],
  bg: [
    { command: 'bg %1', explanation: 'Relance en arrière-plan la tâche n° 1, par exemple après l\'avoir mise en pause avec Ctrl+Z.', environments: UNIX },
    { command: 'Start-Job { Start-Sleep 100 }', explanation: 'PowerShell n\'a pas de bg : on lance directement la tâche en arrière-plan.', environments: WIN },
  ],
  fg: [
    { command: 'fg %1', explanation: 'Ramène la tâche n° 1 au premier plan : elle reprend le contrôle du terminal.', environments: UNIX },
    { command: 'fg', explanation: 'Sans numéro, ramène la dernière tâche lancée.', environments: UNIX },
    { command: 'Receive-Job -Id 1 -Wait', explanation: 'Attend la fin de la tâche n° 1 et affiche son résultat.', environments: WIN },
  ],

  // ─── Pipes & Redirections ─────────────────────────────────
  redirect_output: [
    { command: 'echo "Bonjour" > salut.txt', explanation: '> envoie la sortie dans un fichier au lieu de l\'écran. Le fichier est créé, ou écrasé s\'il existait.' },
    { command: 'echo "Encore" >> salut.txt', explanation: '>> ajoute à la fin du fichier sans effacer ce qu\'il contient.' },
    { command: 'ls > liste.txt', explanation: 'Enregistre la liste des fichiers dans liste.txt.', environments: UNIX },
    { command: 'Get-ChildItem | Out-File liste.txt', explanation: 'Out-File est la forme longue de > dans PowerShell.', environments: WIN },
  ],
  pipes: [
    { command: 'ls | wc -l', explanation: 'Le | envoie la sortie de ls à wc, qui compte les lignes.', environments: UNIX },
    { command: 'cat Documents/notes.txt | grep Pratiquer', explanation: 'Filtre le contenu du fichier pour ne garder que la ligne qui contient « Pratiquer ».', environments: UNIX },
    { command: 'ps aux | grep bash', explanation: 'Cherche un programme précis dans la longue liste des processus.', environments: UNIX },
    { command: 'Get-Content Documents\\notes.txt | Select-String Pratiquer', explanation: 'Dans PowerShell, le pipe transporte des objets : ici, les lignes du fichier, filtrées par Select-String.', environments: WIN },
  ],
  tee: [
    { command: 'ls | tee liste.txt', explanation: 'Affiche la sortie à l\'écran ET l\'écrit dans liste.txt, comme un raccord en T de plomberie.', environments: UNIX },
    { command: 'ls | tee -a liste.txt', explanation: '-a ajoute au fichier au lieu de l\'écraser.', environments: UNIX },
    { command: 'Get-ChildItem | Tee-Object liste.txt', explanation: 'L\'équivalent PowerShell de tee.', environments: WIN },
  ],
  redirect_stderr: [
    { command: 'ls inexistant 2> erreurs.txt', explanation: '2> envoie les messages d\'erreur dans un fichier. Les résultats normaux, eux, restent à l\'écran.', environments: UNIX },
    { command: 'ls inexistant 2>/dev/null', explanation: '/dev/null est un trou noir : le message d\'erreur disparaît.', environments: UNIX },
    { command: 'Get-ChildItem inexistant 2>$null', explanation: 'Dans PowerShell, $null joue le rôle de /dev/null.', environments: WIN },
  ],
  redirect_stderr_stdout: [
    { command: 'ls Documents inexistant > tout.txt 2>&1', explanation: 'Envoie la sortie normale ET les erreurs dans le même fichier. L\'ordre compte : > d\'abord, 2>&1 ensuite.', environments: UNIX },
    { command: 'ls inexistant 2>&1 | grep inexistant', explanation: 'Fait passer les erreurs dans le pipe, pour pouvoir les filtrer comme du texte normal.', environments: UNIX },
    { command: 'Get-ChildItem inexistant *> tout.txt', explanation: '*> redirige tous les flux de PowerShell (sortie, erreurs, avertissements) vers le fichier.', environments: WIN },
  ],

  // ─── Archives & Compression ───────────────────────────────
  tar: [
    { command: 'tar -czf sauvegarde.tar.gz Documents', explanation: 'Crée (c) une archive compressée (z) dans le fichier (f) sauvegarde.tar.gz, avec le dossier Documents.' },
    { command: 'tar -tzf sauvegarde.tar.gz', explanation: 'Liste (t) le contenu de l\'archive sans l\'extraire.' },
    { command: 'tar -xzf sauvegarde.tar.gz', explanation: 'Extrait (x) l\'archive dans le dossier courant. Windows 10 et 11 incluent aussi tar.' },
  ],
  zip_unzip: [
    { command: 'zip -r documents.zip Documents', explanation: '-r inclut le dossier et tout son contenu dans l\'archive.', environments: UNIX },
    { command: 'zip notes.zip Documents/notes.txt', explanation: 'Pour un seul fichier, pas besoin de -r.', environments: UNIX },
    { command: 'unzip -l documents.zip', explanation: '-l montre ce que contient l\'archive, sans rien extraire.', environments: UNIX },
    { command: 'unzip documents.zip -d extrait', explanation: '-d choisit le dossier où extraire. Il est créé s\'il n\'existe pas.', environments: UNIX },
    { command: 'unzip documents.zip', explanation: 'Extrait l\'archive dans le dossier courant.', environments: UNIX },
    { command: 'Compress-Archive -Path Documents -DestinationPath documents.zip', explanation: 'Crée une archive .zip avec le dossier Documents.', environments: WIN },
    { command: 'Expand-Archive documents.zip -DestinationPath extrait', explanation: 'Extrait l\'archive dans le dossier extrait.', environments: WIN },
  ],

  // ─── Variables & Scripts ──────────────────────────────────
  export: [
    { command: 'export EDITOR=nano', explanation: 'Crée une variable d\'environnement, transmise aux programmes lancés depuis ce terminal. Pas d\'espace autour du =.', environments: UNIX },
    { command: 'export PATH="$PATH:$HOME/bin"', explanation: 'Ajoute un dossier au PATH, la liste des dossiers où le shell cherche les commandes. $PATH au début garde les dossiers déjà présents.', environments: UNIX },
    { command: 'echo $EDITOR', explanation: 'Vérifie la valeur de la variable.', environments: UNIX },
    { command: '$env:EDITOR = "notepad"', explanation: 'Crée une variable d\'environnement pour cette session PowerShell. Ici, les espaces autour du = sont permis.', environments: WIN },
    { command: '$env:Path += ";C:\\outils"', explanation: 'Ajoute un dossier au PATH. Sous Windows, les dossiers sont séparés par ; et non par :.', environments: WIN },
  ],
  env: [
    { command: 'env', explanation: 'Liste toutes les variables d\'environnement et leur valeur.', environments: UNIX },
    { command: 'env | grep HOME', explanation: 'Ne garde que les lignes qui parlent de HOME.', environments: UNIX },
    { command: 'Get-ChildItem Env:', explanation: 'Liste toutes les variables d\'environnement : PowerShell les présente comme un disque nommé Env:.', environments: WIN },
    { command: '$env:USERNAME', explanation: 'Affiche une seule variable.', environments: WIN },
  ],
  source: [
    { command: 'source ~/.bashrc', explanation: 'Relit ta configuration dans le terminal actuel : un alias ou une variable que tu viens d\'ajouter s\'applique tout de suite, sans rouvrir le terminal.', environments: LINUX },
    { command: '. ~/.bashrc', explanation: 'Le point suivi d\'une espace est un raccourci de source.', environments: LINUX },
    { command: 'source ~/.zshrc', explanation: 'Même chose pour zsh, le shell par défaut de macOS.', environments: MACOS },
    { command: 'Test-Path $PROFILE', explanation: 'Dit si ton profil PowerShell existe (True ou False). S\'il existe, . $PROFILE le relit, comme source ~/.bashrc.', environments: WIN },
  ],
  run_script: [
    { command: 'cd projets', explanation: 'Le script de l\'exemple se trouve dans le dossier projets.' },
    { command: 'chmod +x script.sh', explanation: 'Donne le droit d\'exécution au script. Une seule fois suffit.', environments: UNIX },
    { command: './script.sh', explanation: 'Lance le script du dossier courant. Le ./ est obligatoire : par sécurité, le shell ne cherche pas les commandes dans le dossier courant.', environments: UNIX },
    { command: 'bash script.sh', explanation: 'Lance le script avec bash, même sans droit d\'exécution.', environments: UNIX },
    { command: 'Set-Content bonjour.ps1 \'Write-Output "Bonjour"\'', explanation: 'Crée un petit script PowerShell : les scripts Windows finissent par .ps1.', environments: WIN },
    { command: 'Set-ExecutionPolicy -Scope CurrentUser RemoteSigned', explanation: 'Un PC neuf refuse les scripts. Cette commande autorise les tiens, une fois pour toutes.', environments: WIN },
    { command: '.\\bonjour.ps1', explanation: 'Lance le script.', environments: WIN },
  ],
  crontab: [
    { command: 'crontab -l', explanation: 'Liste tes tâches planifiées.', environments: UNIX },
    { command: 'crontab -e', explanation: 'Ouvre l\'éditeur pour ajouter une tâche. Une ligne comme 0 8 * * * ~/sauvegarde.sh lance le script chaque jour à 8 h. Les cinq premiers champs : minute, heure, jour du mois, mois, jour de la semaine. */15 dans le premier veut dire toutes les 15 minutes.', environments: UNIX },
    { command: 'crontab -l > cron-sauvegarde.txt', explanation: 'Copie tes tâches dans un fichier avant de les modifier. Pour les remettre : crontab cron-sauvegarde.txt.', environments: UNIX },
    { command: 'Get-ScheduledTask', explanation: 'Liste les tâches planifiées de Windows, l\'équivalent de cron.', environments: WIN },
  ],
  printenv: [
    { command: 'printenv', explanation: 'Liste toutes les variables d\'environnement.' },
    { command: 'printenv HOME', explanation: 'Affiche une seule variable. Ici, pas de $ devant le nom.' },
  ],

  // ─── Réseau & SSH ─────────────────────────────────────────
  ping: [
    { command: 'ping -c 4 google.com', explanation: 'Envoie 4 paquets et mesure le temps de réponse. Sans -c, Linux et macOS continuent jusqu\'à Ctrl+C.', environments: UNIX },
    { command: 'ping -c 4 8.8.8.8', explanation: 'On peut viser une adresse IP. Si l\'IP répond mais pas le nom de domaine, le problème vient du DNS.', environments: UNIX },
    { command: 'ping google.com', explanation: 'Windows envoie 4 paquets par défaut, puis s\'arrête.', environments: WIN },
    { command: 'ping -n 10 google.com', explanation: 'Sous Windows, -n choisit le nombre de paquets (et non -c).', environments: WIN },
  ],
  curl: [
    { command: 'curl https://api.github.com', explanation: 'Télécharge la réponse d\'une adresse et l\'affiche dans le terminal.' },
    { command: 'curl -I https://example.com', explanation: '-I ne demande que les en-têtes de la réponse : code de statut, type de contenu, taille.' },
    { command: 'curl -L -o page.html https://example.com', explanation: '-o enregistre la réponse dans un fichier et -L suit les redirections.' },
    { command: 'Invoke-WebRequest -Uri https://api.github.com', explanation: 'La commande PowerShell équivalente, qui renvoie un objet avec le code de statut, les en-têtes et le contenu.', environments: WIN },
  ],
  wget: [
    { command: 'wget https://example.com/fichier.zip', explanation: 'Télécharge le fichier dans le dossier courant.', environments: LINUX },
    { command: 'wget -O archive.zip https://example.com/fichier.zip', explanation: '-O choisit le nom du fichier enregistré.', environments: LINUX },
    { command: 'wget -c https://example.com/fichier.zip', explanation: '-c reprend un téléchargement interrompu au lieu de tout recommencer.', environments: LINUX },
    { command: 'curl -O https://example.com/fichier.zip', explanation: 'macOS n\'a pas wget par défaut : curl -O télécharge le fichier sous son nom d\'origine.', environments: MACOS },
    { command: 'Invoke-WebRequest -Uri https://example.com/fichier.zip -OutFile fichier.zip', explanation: '-OutFile enregistre le fichier. Sans lui, la réponse est seulement affichée.', environments: WIN },
  ],
  dns: [
    { command: 'nslookup google.com', explanation: 'Demande à ton serveur DNS l\'adresse IP qui correspond au nom de domaine.' },
    { command: 'dig +short google.com', explanation: 'Réponse courte : seulement les adresses IP.', environments: UNIX },
    { command: 'dig @1.1.1.1 google.com', explanation: 'Pose la question à un serveur DNS précis (ici celui de Cloudflare), pour comparer avec le tien.', environments: UNIX },
    { command: 'Resolve-DnsName google.com', explanation: 'L\'équivalent PowerShell, plus détaillé que nslookup.', environments: WIN },
  ],
  ssh: [
    { command: 'ssh user@serveur.example.com', explanation: 'Ouvre une session sur une machine distante, au nom de l\'utilisateur user. Tape exit pour revenir.' },
    { command: 'ssh -p 2222 user@serveur.example.com', explanation: '-p (minuscule) choisit le port, quand le serveur n\'écoute pas sur le port 22 habituel.' },
    { command: 'ssh-keygen -t ed25519 -C "moi@example.com"', explanation: 'Crée une paire de clés. La clé privée ne quitte jamais ta machine ; la clé publique (.pub) se dépose sur les serveurs.' },
    { command: 'ssh-copy-id user@serveur.example.com', explanation: 'Dépose ta clé publique sur le serveur : tu t\'y connecteras ensuite sans mot de passe.', environments: UNIX },
  ],
  scp: [
    { command: 'scp Documents/notes.txt user@serveur.example.com:/home/user/', explanation: 'Copie un fichier vers une machine distante. Le : sépare le nom du serveur du chemin sur ce serveur.' },
    { command: 'scp -r Documents user@serveur.example.com:/home/user/', explanation: '-r copie un dossier entier.' },
    { command: 'scp -P 2222 Documents/notes.txt user@serveur.example.com:/home/user/', explanation: '-P (majuscule) choisit le port, alors que ssh utilise -p minuscule.' },
    { command: 'scp user@serveur.example.com:/home/user/rapport.pdf .', explanation: 'Dans l\'autre sens : récupère un fichier distant dans le dossier courant (.).' },
  ],

  // ─── Git Fondamentaux ─────────────────────────────────────
  git_init: [
    { command: 'git init', explanation: 'Transforme le dossier courant en dépôt Git : un dossier caché .git apparaît pour stocker l\'historique.' },
    { command: 'git init mon-projet', explanation: 'Crée le dossier mon-projet et l\'initialise directement.' },
  ],
  git_config: [
    { command: 'git config --global user.name "Alice Martin"', explanation: 'Ton nom, inscrit dans chacun de tes commits. --global : valable pour tous tes dépôts.' },
    { command: 'git config --global user.email "alice@example.com"', explanation: 'Ton adresse, inscrite dans chaque commit. Sur GitHub, elle relie tes commits à ton compte.' },
    { command: 'git config --list', explanation: 'Affiche la configuration active.' },
  ],
  git_add: [
    { command: 'git add README.md', explanation: 'Place le fichier dans la zone de préparation : il fera partie du prochain commit.' },
    { command: 'git add .', explanation: 'Prépare tous les changements du dossier courant. Vérifie d\'abord avec git status ce qui va partir.' },
    { command: 'git add -A', explanation: 'Prépare tout le dépôt : fichiers modifiés, nouveaux et supprimés, même hors du dossier courant.' },
    { command: 'git add -u', explanation: 'Prépare les fichiers que Git suit déjà, modifiés ou supprimés. Les nouveaux fichiers sont laissés de côté.' },
    { command: 'git add -p', explanation: 'Montre chaque changement et demande lesquels préparer : y pour oui, n pour non, q pour arrêter.' },
    { command: 'git restore --staged README.md', explanation: 'Annule un git add : le fichier sort de la zone de préparation, ses changements restent.' },
  ],
  git_commit: [
    { command: 'git commit -m "feat: ajoute la page contact"', explanation: 'Enregistre les changements préparés, avec un message qui dit ce qui change.' },
    { command: 'git commit -am "fix: corrige le lien du menu"', explanation: '-a prépare d\'abord les fichiers déjà suivis et modifiés. Les fichiers nouveaux, eux, demandent toujours un git add.' },
  ],
  git_status: [
    { command: 'git status', explanation: 'Montre ta branche et l\'état des fichiers : modifiés, préparés pour le commit, ou pas encore suivis.' },
    { command: 'git status -s', explanation: 'Version courte : une ligne par fichier (M modifié, A ajouté, ?? pas suivi).' },
  ],
  git_log: [
    { command: 'git log', explanation: 'L\'historique complet des commits, du plus récent au plus ancien. q pour quitter.' },
    { command: 'git log --oneline', explanation: 'Un commit par ligne : identifiant court et message.' },
    { command: 'git log --graph --oneline --all', explanation: 'Dessine toutes les branches et leurs fusions.' },
  ],
  git_diff: [
    { command: 'git diff', explanation: 'Les changements pas encore préparés avec git add.' },
    { command: 'git diff --staged', explanation: 'Les changements préparés, ceux qui partiront dans le prochain commit.' },
    { command: 'git diff main feature/login', explanation: 'Compare deux branches.' },
  ],
  gitignore: [
    { command: 'echo "node_modules/" >> .gitignore', explanation: 'Ajoute une règle au fichier .gitignore : Git ignorera tout le dossier node_modules.' },
    { command: 'echo "*.log" >> .gitignore', explanation: '* remplace n\'importe quel texte : tous les fichiers qui finissent par .log sont ignorés.' },
    { command: 'cat .gitignore', explanation: 'Affiche les règles : une par ligne.', environments: UNIX },
    { command: 'Get-Content .gitignore', explanation: 'Affiche les règles : une par ligne.', environments: WIN },
  ],
  git_branch: [
    { command: 'git branch', explanation: 'Liste les branches ; l\'étoile marque celle où tu te trouves.' },
    { command: 'git branch feature/contact', explanation: 'Crée la branche, sans t\'y déplacer.' },
    { command: 'git switch feature/contact', explanation: 'Bascule sur la branche.' },
    { command: 'git switch -c feature/menu', explanation: 'Crée la branche et bascule dessus en une seule commande.' },
    { command: 'git branch -a', explanation: '-a liste aussi les branches du dépôt distant, notées remotes/origin/…' },
    { command: 'git branch -m feature/contact feature/formulaire', explanation: '-m renomme une branche : l\'ancien nom, puis le nouveau. Avec un seul nom, c\'est la branche courante qui change.' },
    { command: 'git branch -d feature/formulaire', explanation: '-d supprime une branche déjà fusionnée. Git refuse si du travail serait perdu ; -D force la suppression.' },
  ],
  git_merge: [
    { command: 'git merge feature/login', explanation: 'Intègre dans ta branche actuelle les commits de feature/login.' },
    { command: 'git merge --no-ff feature/login', explanation: 'Crée toujours un commit de fusion, même quand Git pourrait simplement avancer ta branche : l\'historique garde la trace de la branche.' },
  ],

  // ─── GitHub & Collaboration ───────────────────────────────
  git_remote: [
    { command: 'git remote -v', explanation: 'Liste les dépôts distants et leurs adresses.' },
    { command: 'git remote add upstream https://github.com/alice/mon-projet.git', explanation: 'Relie ton dépôt à un autre dépôt distant, sous le nom upstream. Le premier s\'appelle en général origin.' },
  ],
  git_push: [
    { command: 'git push -u origin main', explanation: 'Premier envoi : publie la branche main et la relie à origin. Ensuite, git push suffit.' },
    { command: 'git push', explanation: 'Envoie tes nouveaux commits vers la branche distante reliée.' },
  ],
  git_pull: [
    { command: 'git pull', explanation: 'Récupère les nouveaux commits du dépôt distant et les fusionne dans ta branche.' },
    { command: 'git pull origin main', explanation: 'Précise le dépôt distant et la branche à récupérer.' },
    { command: 'git pull --rebase', explanation: 'Replace tes commits après ceux du dépôt distant, au lieu de créer un commit de fusion.' },
    { command: 'git pull --ff-only', explanation: 'Refuse de fusionner si les deux historiques ont divergé : rien ne change sans que tu le décides.' },
  ],
  git_fetch: [
    { command: 'git fetch', explanation: 'Télécharge les nouveautés du dépôt distant sans toucher à tes fichiers : tu décides ensuite quoi fusionner.' },
    { command: 'git fetch origin', explanation: 'Précise le dépôt distant à interroger.' },
  ],
  git_clone: [
    { command: 'git clone https://github.com/alice/mon-projet.git', explanation: 'Copie le dépôt complet, avec tout son historique, dans un nouveau dossier mon-projet.' },
    { command: 'git clone git@github.com:alice/site.git', explanation: 'Même chose par SSH, ici pour le dépôt site : il faut une clé SSH ajoutée à ton compte GitHub.' },
    { command: 'git clone https://github.com/alice/mon-projet.git copie', explanation: 'Le dernier mot choisit le nom du dossier créé.' },
    { command: 'git clone -b develop https://github.com/alice/app.git', explanation: '-b place directement sur la branche develop.' },
    { command: 'git clone --depth 1 https://github.com/alice/blog.git', explanation: 'Ne télécharge que le dernier commit : bien plus rapide pour un gros dépôt, mais sans son historique.' },
  ],
  git_rebase: [
    { command: 'git rebase main', explanation: 'Rejoue tes commits par-dessus la dernière version de main, pour un historique en ligne droite.' },
    { command: 'git rebase -i HEAD~3', explanation: 'Mode interactif : réordonne, fusionne ou renomme tes 3 derniers commits.' },
  ],
  git_cherry_pick: [
    { command: 'git cherry-pick a1b2c3d', explanation: 'Copie un seul commit, repéré par son identifiant (git log --oneline), dans ta branche actuelle.' },
    { command: 'git cherry-pick a1b2c3d..e4f5a6b', explanation: 'Copie une série de commits. Attention : le premier de la plage (a1b2c3d) n\'est pas inclus.' },
  ],
};

/**
 * Commands the practice terminal does not simulate yet, per environment. The
 * reference says so, so a learner who tries one in a lesson knows why it fails.
 * `commandReference.test.ts` keeps this list in sync with the engine.
 */
export const NOT_SIMULATED: Record<string, EnvironmentId[]> = {
  tree: ['linux', 'macos', 'windows'],
  cut: ['windows'],
  sed: ['windows'],
  awk: ['windows'],
  import_csv: ['linux', 'macos'],
  xargs: ['windows'],
  getcomputerinfo: ['windows'],
  alias: ['windows'],
  id: ['windows'],
  umask: ['linux', 'macos'],
  jobs: ['linux', 'macos', 'windows'],
  bg: ['linux', 'macos', 'windows'],
  fg: ['linux', 'macos', 'windows'],
};
