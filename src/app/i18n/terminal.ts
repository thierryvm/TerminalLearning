/**
 * English for what the practice terminal prints in French: the simulator's own
 * messages (help, man, ai-help, "not simulated here"), the feedback of an
 * exercise in steps, and the notes of a prepared exercise.
 *
 * The engine (data/terminalEngine.ts, data/commands/*.ts) and the exercises
 * (data/curriculum.ts) keep their French text and are not touched: the
 * translation is laid over a line when it is displayed, so an exercise is
 * checked on the same output in every language. What a real tool prints
 * (git, ls, PowerShell errors) is already English and passes through as is,
 * and so do the learner's files.
 *
 * Each entry is [French, English]. `{0}`, `{1}`… stand for the values the
 * engine puts in the message, in the order of the French text.
 * Guarded by src/test/i18n/terminal.test.ts, which reads the engine's source:
 * a French message added there without an entry here fails the build.
 */

import { KEYWORD_HELP, UNIX_HELP, WINDOWS_HELP } from '../data/commands/lessonHelp';
import { MISSION_TERMINAL } from './terminalMissions';
import { VERIFIER_TERMINAL } from './terminalVerifier';
import { HACKED_PC_TERMINAL } from './terminalPiratage';
import { WORKSHOP_CASE_TERMINAL } from './terminalAtelier';
import { GIT_TEAM_TERMINAL } from './terminalGitTeam';

type Entry = readonly [fr: string, en: string];

const NOT_SIMULATED = 'is not simulated in this practice terminal.';

/** Messages of the shell itself and of the commands it simulates. */
const ENGINE: Entry[] = [
  // nano, vim
  ['[ Ce raccourci n\'est pas simulé ici ]', '[ This shortcut is not simulated here ]'],
  ['Cette commande de vim n\'est pas simulée ici', 'This vim command is not simulated here'],

  // Module « Dépanner un poste »
  [
    '{0} n\'est pas simulé ici. Pour les services : Get-Service, Start-Service, Stop-Service et Set-Service.',
    '{0} is not simulated here. For services: Get-Service, Start-Service, Stop-Service and Set-Service.',
  ],
  [
    'Ici, systeminfo se tape seul.',
    'Here, systeminfo is typed alone.',
  ],
  [
    'Ici, resolvectl connaît status et dns.',
    'Here, resolvectl knows status and dns.',
  ],
  [
    'Ici, scutil connaît --dns, qui montre les serveurs DNS.',
    'Here, scutil knows --dns, which shows the DNS servers.',
  ],
  [
    'Vous êtes sur le poste de l\'accueil de la mairie, le lundi 14 décembre 2026, à 9 h 05.',
    'You are on the computer of the town hall reception desk, on Monday 14 December 2026, at 9:05.',
  ],
  [
    'Vous êtes sur le poste de l\'accueil. Personne ne l\'a mis à jour depuis un moment.',
    'You are on the computer of the reception desk. Nobody has updated it for a while.',
  ],
  [
    'Vous êtes sur le poste de la comptabilité. Un compte y existe déjà : mdupont.',
    'You are on the computer of the accounting department. One account already exists there: mdupont.',
  ],
  [
    'Le compte ibernard existe déjà. Le dossier à partager est {0}.',
    'The account ibernard already exists. The folder to share is {0}.',
  ],
  [
    'Les réglages de la borne d\'accueil sont dans borne.conf.',
    'The settings of the information kiosk are in borne.conf.',
  ],
  [
    'Une annonce à corriger vous attend : annonce.txt.',
    'A notice to correct is waiting for you: annonce.txt.',
  ],
  [
    'Une annonce à corriger vous attend : annonce.txt. Vim est déjà installé.',
    'A notice to correct is waiting for you: annonce.txt. Vim is already installed.',
  ],
  [
    'Vous êtes sur le poste de la comptabilité. Le groupe compta existe déjà, et les réglages du partage sont dans partage.conf.',
    'You are on the computer of the accounting department. The compta group already exists, and the settings of the share are in partage.conf.',
  ],
  [
    'Vous êtes sur le poste du service urbanisme. Son navigateur n\'ouvre plus aucun site.',
    'You are on the computer of the planning department. Its browser no longer opens any site.',
  ],
  [
    'Vous êtes sur le poste de l\'état civil. Plus rien ne sort de l\'imprimante depuis 8 h 41.',
    'You are on the computer of the registry office. Nothing has come out of the printer since 8:41.',
  ],
  [
    'Vous êtes sur le poste de la comptabilité. Deux dossiers : budget (son travail) et archives (de vieilles sauvegardes).',
    'You are on the computer of the accounting department. Two folders: budget (her work) and archives (old backups).',
  ],
  [
    'Ici, launchctl list se tape seul, puis se filtre avec grep.',
    'Here, launchctl list is typed alone, then filtered with grep.',
  ],
  [
    'Le détail d\'un service n\'est pas simulé ici. Filtrez la liste avec grep.',
    'The details of a service are not simulated here. Filter the list with grep.',
  ],
  [
    'Ici, launchctl connaît list et kickstart, par exemple : sudo launchctl kickstart -k system/com.openssh.sshd',
    'Here, launchctl knows list and kickstart, for example: sudo launchctl kickstart -k system/com.openssh.sshd',
  ],
  [
    'systemctl n\'existe que sous Linux. L\'équivalent sur macOS : sudo launchctl list',
    'systemctl only exists on Linux. The equivalent on macOS: sudo launchctl list',
  ],
  [
    'launchctl n\'existe que sur macOS. L\'équivalent sous Linux : systemctl',
    'launchctl only exists on macOS. The equivalent on Linux: systemctl',
  ],
  [
    'Ici, uptime connaît -p (en toutes lettres) et -s (depuis quand).',
    'Here, uptime knows -p (in words) and -s (since when).',
  ],
  [
    'Ici, free connaît -h (unités lisibles), -m (mébioctets) et -g (gibioctets).',
    'Here, free knows -h (readable units), -m (mebibytes) and -g (gibibytes).',
  ],
  [
    'Ici, hostnamectl lit la fiche de la machine, sans rien changer. Tapez-le seul.',
    'Here, hostnamectl reads the sheet of the machine, without changing anything. Type it alone.',
  ],
  [
    'Ici, sw_vers connaît -productName, -productVersion et -buildVersion.',
    'Here, sw_vers knows -productName, -productVersion and -buildVersion.',
  ],
  [
    'Ici, sysctl lit une valeur à la fois, par exemple : sysctl -n hw.ncpu',
    'Here, sysctl reads one value at a time, for example: sysctl -n hw.ncpu',
  ],
  [
    'Ici, sysctl connaît hw.memsize, hw.ncpu et kern.hostname, pas {0}.',
    'Here, sysctl knows hw.memsize, hw.ncpu and kern.hostname, not {0}.',
  ],
  [
    'Ici, Test-Connection connaît le nom ou l\'adresse, -Count et -Quiet.',
    'Here, Test-Connection knows the name or the address, -Count and -Quiet.',
  ],
  [
    'Indiquez la machine : Test-Connection 127.0.0.1',
    'Give the machine: Test-Connection 127.0.0.1',
  ],
  [
    'Ici, Test-NetConnection connaît le nom ou l\'adresse, et -Port.',
    'Here, Test-NetConnection knows the name or the address, and -Port.',
  ],
  [
    'Ici, -Port attend un numéro, de 1 à 65535.',
    'Here, -Port expects a number, from 1 to 65535.',
  ],
  [
    'Ici, systemctl connaît status, start, stop, restart, reload, enable, disable, is-active, is-enabled, is-failed et list-units.',
    'Here, systemctl knows status, start, stop, restart, reload, enable, disable, is-active, is-enabled, is-failed and list-units.',
  ],
  [
    'Ici, systemctl list-units montre les services : --type=service',
    'Here, systemctl list-units shows the services: --type=service',
  ],
  [
    'Indiquez le service : systemctl status cron',
    'Give the service: systemctl status cron',
  ],
  [
    '{0} n\'a pas de réglage de démarrage : d\'autres services le lancent quand il faut.',
    '{0} has no startup setting: other services start it when needed.',
  ],
  [
    '(simulation : un extrait, une vraie machine affiche plus de 150 lignes)',
    '(simulation: an extract, a real machine shows more than 150 lines)',
  ],
  [
    'Ici, Get-Uptime se tape seul, ou avec -Since.',
    'Here, Get-Uptime is typed alone, or with -Since.',
  ],
  // Services Windows
  [
    'Ici, {0} connaît le nom du service, -StartupType et -Status.',
    'Here, {0} knows the name of the service, -StartupType and -Status.',
  ],
  [
    'Ici, {0} connaît le nom du service et -DisplayName.',
    'Here, {0} knows the name of the service and -DisplayName.',
  ],
  [
    'Ici, {0} connaît le nom du service, -DisplayName et -WhatIf.',
    'Here, {0} knows the name of the service, -DisplayName and -WhatIf.',
  ],
  [
    'Indiquez le service : {0} Spooler',
    'Name the service: {0} Spooler',
  ],
  [
    'Ici, -StartupType connaît Automatic, Manual et Disabled ; -Status connaît Running et Stopped.',
    'Here, -StartupType knows Automatic, Manual and Disabled; -Status knows Running and Stopped.',
  ],
  [
    'Ici, donnez les propriétés à lire : Get-Service Spooler | Format-List Name,Status,StartType',
    'Here, name the properties to read: Get-Service Spooler | Format-List Name,Status,StartType',
  ],
  // Module « Sécurité réseau »
  [
    '{0} n\'est pas simulé ici. Essayez : ipconfig',
    '{0} is not simulated here. Try: ipconfig',
  ],
  [
    'route print n\'est pas simulé ici. La passerelle est aussi dans : ipconfig',
    'route print is not simulated here. The gateway is also in: ipconfig',
  ],
  [
    'Ici, ssh-keygen calcule les empreintes en SHA256, le format que ssh affiche.',
    'Here, ssh-keygen computes fingerprints in SHA256, the format that ssh shows.',
  ],
  [
    'ip {0} n\'est pas simulé ici. Essayez : ip -br a',
    'ip {0} is not simulated here. Try: ip -br a',
  ],
  [
    'ip {0} n\'est pas simulé ici. Essayez : ip a ou ip route',
    'ip {0} is not simulated here. Try: ip a or ip route',
  ],
  [
    'Ici, ip a lit les adresses, sans filtre ni changement. Essayez : ip a',
    'Here, ip a reads the addresses, with no filter and no change. Try: ip a',
  ],
  [
    'Ici, ip route lit le chemin vers l\'extérieur, sans rien changer. Essayez : ip route',
    'Here, ip route reads the way out, without changing anything. Try: ip route',
  ],
  [
    'Ici, ifconfig lit les adresses, sans rien changer. Essayez : ifconfig',
    'Here, ifconfig reads the addresses, without changing anything. Try: ifconfig',
  ],
  [
    'Ici, route ne connaît que la route par défaut : route -n get default',
    'Here, route only knows the default route: route -n get default',
  ],
  [
    'Sur macOS, ipconfig lit une carte à la fois : ipconfig getifaddr en0. Pour toutes les voir : ifconfig',
    'On macOS, ipconfig reads one card at a time: ipconfig getifaddr en0. To see them all: ifconfig',
  ],
  [
    'ipconfig {0} n\'est pas simulé ici. Essayez ipconfig seul.',
    'ipconfig {0} is not simulated here. Try ipconfig alone.',
  ],
  [
    '{0} n\'est plus installé d\'office sous Linux. L\'équivalent : {1}',
    '{0} is no longer installed by default on Linux. The equivalent: {1}',
  ],
  [
    'ssh-keyscan {0} n\'est pas simulé ici. Essayez : ssh-keyscan -t ed25519 serveur',
    'ssh-keyscan {0} is not simulated here. Try: ssh-keyscan -t ed25519 server',
  ],
  [
    'Ici, le terminal répond « no » : comparez d\'abord l\'empreinte avec celle que l\'administrateur vous a donnée.',
    'Here, the terminal answers "no": first compare the fingerprint with the one the administrator gave you.',
  ],
  [
    'dig -x (d\'une adresse vers un nom) n\'est pas simulé ici.',
    'dig -x (from an address to a name) is not simulated here.',
  ],
  [
    'Ici, socketfilterfw connaît --getglobalstate, --setglobalstate on, --getstealthmode et --setstealthmode on.',
    'Here, socketfilterfw knows --getglobalstate, --setglobalstate on, --getstealthmode and --setstealthmode on.',
  ],
  [
    'Ici, ufw show ne connaît que : ufw show added',
    'Here, ufw show only knows: ufw show added',
  ],
  [
    'Les règles pour ce qui sort ne sont pas simulées ici.',
    'Outgoing rules are not simulated here.',
  ],
  [
    'ufw {0} n\'est pas simulé ici. Essayez : status, allow, deny, delete, default, enable, disable.',
    'ufw {0} is not simulated here. Try: status, allow, deny, delete, default, enable, disable.',
  ],
  [
    'Le paramètre -{0} n\'est pas simulé ici.',
    'The parameter -{0} is not simulated here.',
  ],
  [
    'Indiquez la règle par son nom : {0} -DisplayName "…"',
    'Name the rule: {0} -DisplayName "…"',
  ],
  [
    'Aucune règle à montrer : ce terminal ne liste que les règles ajoutées, pas les centaines que Windows installe.',
    'No rule to show: this terminal only lists the rules that were added, not the hundreds Windows installs.',
  ],
  [
    'Montre les adresses de la machine et le chemin vers l\'extérieur.',
    'Shows the addresses of the machine and the way out.',
  ],
  [
    'Le pare-feu d\'Ubuntu : choisit les ports visibles de l\'extérieur.',
    'The firewall of Ubuntu: picks the ports seen from outside.',
  ],
  [
    'Copie la clé publique qu\'un serveur SSH présente.',
    'Copies the public key an SSH server shows.',
  ],
  [
    'ssh-keyscan [-t type] serveur',
    'ssh-keyscan [-t type] server',
  ],
  [
    "query session n'est pas simulé ici. Essayez query user.",
    'query session is not simulated here. Try query user.',
  ],
  [
    'Ici, Select-Object choisit des lignes avec -First, -Last et -Skip, pas des propriétés de cet objet.',
    'Here, Select-Object picks rows with -First, -Last and -Skip, not properties of this object.',
  ],
  [
    "Ces octets ne forment pas du texte. Sur une vraie machine, xxd -r les écrirait tels quels ; ici, les fichiers ne contiennent que du texte.",
    'These bytes are not text. On a real machine, xxd -r would write them as they are; here, files only hold text.',
  ],
  ["{0} n'existe que sous Linux et macOS. L'équivalent sous {1} : {2}", '{0} only exists on Linux and macOS. The equivalent on {1}: {2}'],
  ["{0} n'existe que sous Linux et macOS.", '{0} only exists on Linux and macOS.'],
  ["{0} n'existe que sous Linux. L'équivalent sous {1} : {2}", '{0} only exists on Linux. The equivalent on {1}: {2}'],
  ["{0} n'existe que sous Linux.", '{0} only exists on Linux.'],
  ["{0} n'existe que sous macOS. L'équivalent sous {1} : {2}", '{0} only exists on macOS. The equivalent on {1}: {2}'],
  ["{0} n'existe que sous Windows. L'équivalent sous {1} : {2}", '{0} only exists on Windows. The equivalent on {1}: {2}'],
  ["{0} s'utilise surtout sous macOS. L'équivalent sous {1} : {2}", '{0} is mostly used on macOS. The equivalent on {1}: {2}'],
  ["sysctl existe sous Linux, mais ce terminal ne le simule pas.", 'sysctl exists on Linux, but this terminal does not simulate it.'],
  ["{0} n'existe que sous macOS.", '{0} only exists on macOS.'],
  ["Ce fichier n'existe que sous Linux. Votre terminal est réglé sur {0}.", 'This file only exists on Linux. Your terminal is set to {0}.'],
  ['{0} est un réglage de macOS.', '{0} is a setting of macOS.'],
  ["{0} est un réglage de macOS. L'équivalent sous Linux : {1}", '{0} is a setting of macOS. The equivalent on Linux: {1}'],
  [
    '{0} n\'existe que sous Linux. L\'équivalent sur macOS : {1}',
    '{0} only exists on Linux. The equivalent on macOS: {1}',
  ],
  [
    'Le journal de macOS (log show) n\'est pas simulé ici : il compte des millions de lignes. Pour apprendre à lire un journal, passez le terminal sous Linux.',
    'The macOS log (log show) is not simulated here: it holds millions of lines. To learn to read a log, switch the terminal to Linux.',
  ],
  [
    'xxd {0} attend un nombre : xxd {1} 16 fichier',
    'xxd {0} expects a number: xxd {1} 16 file',
  ],
  [
    'Indiquez un fichier : Format-Hex Documents\\notes.txt',
    'Give a file: Format-Hex Documents\\notes.txt',
  ],
  [
    'Ici, journalctl -o connaît short, short-iso et cat.',
    'Here, journalctl -o knows short, short-iso and cat.',
  ],
  [
    'Sur une vraie machine, -f attend les nouvelles lignes jusqu\'à Ctrl+C. Ici, le journal ne bouge pas.',
    'On a real machine, -f waits for new lines until Ctrl+C. Here, the log does not move.',
  ],
  [
    'Ici, Get-WinEvent connaît -LogName, -MaxEvents, -FilterHashtable et -Oldest.',
    'Here, Get-WinEvent knows -LogName, -MaxEvents, -FilterHashtable and -Oldest.',
  ],
  [
    'Écrivez le filtre ainsi : Get-WinEvent -FilterHashtable @{ LogName=\'Security\'; Id=4625 }',
    'Write the filter like this: Get-WinEvent -FilterHashtable @{ LogName=\'Security\'; Id=4625 }',
  ],
  [
    'Ici, -FilterHashtable connaît LogName, Id et Level.',
    'Here, -FilterHashtable knows LogName, Id and Level.',
  ],
  [
    'Indiquez le journal : Get-WinEvent -LogName Security -MaxEvents 10',
    'Give the log: Get-WinEvent -LogName Security -MaxEvents 10',
  ],
  [
    'Les filtres de ss ne sont pas simulés ici. Filtrez avec grep : ss -tln | grep :22',
    'The filters of ss are not simulated here. Filter with grep: ss -tln | grep :22',
  ],
  [
    'Ici, lsof -s ne connaît que -sTCP:LISTEN.',
    'Here, lsof -s only knows -sTCP:LISTEN.',
  ],
  [
    'lsof {0} n\'est pas simulé ici. Pour les ports ouverts : lsof -i -P -n',
    'lsof {0} is not simulated here. For the open ports: lsof -i -P -n',
  ],
  [
    'lsof sur un fichier n\'est pas simulé ici. Pour les ports ouverts : lsof -i -P -n',
    'lsof on a file is not simulated here. For the open ports: lsof -i -P -n',
  ],
  [
    'Sans option, lsof liste des milliers de fichiers ouverts. Pour les ports : lsof -i -P -n',
    'Without an option, lsof lists thousands of open files. For the ports: lsof -i -P -n',
  ],
  [
    'netstat {0} n\'est pas simulé ici. Essayez netstat -ano.',
    'netstat {0} is not simulated here. Try netstat -ano.',
  ],
  [
    'Get-Command {0} n\'est pas simulé ici. Essayez -Name, -Verb ou -Noun.',
    'Get-Command {0} is not simulated here. Try -Name, -Verb or -Noun.',
  ],
  [
    'Un dossier vide, temporaire, attend dans votre dossier personnel.',
    'An empty folder, temporaire, is waiting in your home folder.',
  ],
  [
    'Le dossier projets contient le travail qu\'un collègue vous a transmis.',
    'The projets folder holds the work a colleague handed to you.',
  ],
  [
    'Ce n\'est pas le dossier à vérifier : celui que votre collègue vous a transmis s\'appelle `projets`.',
    'This is not the folder to check: the one your colleague handed to you is called `projets`.',
  ],
  [
    'Compress-Archive chemin archive.zip [-Force] [-Update]',
    'Compress-Archive path archive.zip [-Force] [-Update]',
  ],
  [
    'Range des fichiers ou un dossier dans une archive zip. D\'abord ce qu\'on range, puis le nom de l\'archive.',
    'Puts files or a folder into a zip archive. First what goes in, then the name of the archive.',
  ],
  [
    'Expand-Archive archive.zip [dossier] [-Force]',
    'Expand-Archive archive.zip [folder] [-Force]',
  ],
  [
    'Sort les fichiers d\'une archive zip, dans le dossier que vous nommez.',
    'Takes the files out of a zip archive, into the folder you name.',
  ],
  [
    'Get-PSDrive [nom]',
    'Get-PSDrive [name]',
  ],
  [
    'Affiche les lecteurs de la machine, avec la place prise et la place libre.',
    'Shows the drives of the machine, with the space used and the space left.',
  ],
  [
    'Le netstat de macOS n\'est pas simulé ici. Pour les ports ouverts, utilisez lsof.',
    'The netstat of macOS is not simulated here. For open ports, use lsof.',
  ],
  [
    'netstat n\'est plus installé d\'office sous Linux. La commande qui le remplace s\'appelle ss.',
    'netstat is no longer installed by default on Linux. The command that replaces it is called ss.',
  ],
  [
    'Trop de $(…) imbriqués pour ce terminal d\'entraînement.',
    'Too many nested $(…) for this practice terminal.',
  ],
  [
    'Ce terminal d\'entraînement s\'arrête à {0} éléments pour une liste entre accolades.',
    'This practice terminal stops at {0} items for a list between braces.',
  ],
  [
    'Les affectations dans $((…)) (i++, x=1…) ne sont pas simulées dans ce terminal d\'entraînement.',
    'Assignments inside $((…)) (i++, x=1…) are not simulated in this practice terminal.',
  ],
  [
    'Ce calcul dépasse les grands nombres que ce terminal d\'entraînement sait traiter.',
    'This calculation goes beyond the large numbers this practice terminal can handle.',
  ],
  [
    'L\'écriture ${{0}} n\'est pas simulée dans ce terminal d\'entraînement.',
    'The form ${{0}} is not simulated in this practice terminal.',
  ],
  [
    'Cette écriture de [[ … ]] n\'est pas simulée dans ce terminal d\'entraînement. Il connaît ==, !=, -eq, -f et les autres tests simples, reliés par && ou ||.',
    'This way of writing [[ … ]] is not simulated in this practice terminal. It knows ==, !=, -eq, -f and the other simple tests, joined by && or ||.',
  ],
  [
    'Cette écriture de PowerShell n\'est pas simulée dans ce terminal d\'entraînement. Vérifiez-la, ou reprenez celle de la leçon.',
    'This way of writing PowerShell is not simulated in this practice terminal. Check it, or go back to the one in the lesson.',
  ],
  [
    'La commande n\'est pas finie : il manque de quoi fermer une parenthèse, une accolade ou un guillemet. Un vrai terminal attendrait la suite ; ici, écrivez tout sur une seule ligne.',
    'The command is not finished: a bracket, a brace or a quote is not closed. A real terminal would wait for the rest; here, write everything on one line.',
  ],
  [
    'Cette écriture (case, select, ((…)), (…), << ou & dans une boucle) n\'est pas simulée dans ce terminal d\'entraînement. Elle fonctionne dans un vrai terminal.',
    'This way of writing it (case, select, ((…)), (…), << or & inside a loop) is not simulated in this practice terminal. It works in a real terminal.',
  ],
  [
    'La commande n\'est pas finie : une boucle se termine par done, une condition par fi, une fonction par }. Un vrai terminal attendrait la suite ; ici, écrivez tout sur une seule ligne.',
    'The command is not finished: a loop ends with done, a condition with fi, a function with }. A real terminal would wait for the rest; here, write everything on a single line.',
  ],
  [
    'Ce terminal d\'entraînement arrête la boucle après {0} tours, sa limite. Si elle devait s\'arrêter plus tôt, vérifiez sa condition.',
    'This practice terminal stops the loop after {0} turns, its limit. If it was meant to stop earlier, check its condition.',
  ],
  [
    'Ce terminal d\'entraînement ne pose pas de question pendant une commande. Donnez la valeur en argument ($1), ou par un pipe : echo Ada | ./script.sh',
    'This practice terminal does not ask questions while a command runs. Give the value as an argument ($1), or through a pipe: echo Ada | ./script.sh',
  ],
  [
    '(Un vrai tail -f reste ouvert et affiche les nouvelles lignes au fur et à mesure ; Ctrl+C pour le quitter. Ici, il rend la main tout de suite.)',
    '(A real tail -f stays open and prints the new lines as they come; Ctrl+C to quit it. Here, it gives the prompt back straight away.)',
  ],
  [
    '(Un vrai rm -i pose une question avant chaque suppression. Ici, la question n\'est posée que pour des fichiers, avec rm -i seul sur la ligne : cette fois, rm a supprimé sans demander.)',
    '(A real rm -i asks a question before each deletion. Here, the question is only asked for files, with rm -i alone on the line: this time, rm deleted without asking.)',
  ],
  [
    'Ce terminal d\'entraînement s\'arrête à {0} mots pour une commande.',
    'This practice terminal stops at {0} words for a command.',
  ],
  [
    'Ce terminal d\'entraînement s\'arrête à {0} fichiers et dossiers : rien n\'a été changé.',
    'This practice terminal stops at {0} files and folders: nothing was changed.',
  ],
  [
    '{0} est une commande d\'Unix, absente de PowerShell. L\'équivalent : {1}',
    '{0} is a Unix command, missing from PowerShell. The equivalent: {1}',
  ],
  [
    'Get-FileHash: indiquez un fichier, par exemple Get-FileHash rapport.txt',
    'Get-FileHash: give a file, for example Get-FileHash report.txt',
  ],
  [
    'Get-FileHash -Algorithm {0} n\'est pas simulé ici : seul SHA256 l\'est.',
    'Get-FileHash -Algorithm {0} is not simulated here: only SHA256 is.',
  ],
  [
    'Ce terminal d\'entraînement ne calcule que SHA-256 : tapez shasum -a 256 fichier.',
    'This practice terminal only computes SHA-256: type shasum -a 256 file.',
  ],
  [
    'Ici, icacls donne un droit (/grant "groupe:(OI)(CI)M"), le refuse (/deny), retire un compte (/remove groupe) ou coupe l\'héritage (/inheritance:r).',
    'Here, icacls gives a right (/grant "group:(OI)(CI)M"), refuses it (/deny), removes an account (/remove group) or cuts inheritance (/inheritance:r).',
  ],
  ['(simulateur : la réponse est « n », rien n\'est écrasé)', '(simulator: the answer is "n", nothing is overwritten)'],
  [
    'Ce terminal d\'entraînement ne connaît que quelques paquets : {0}… Sur votre machine, apt en propose des dizaines de milliers.',
    'This practice terminal only knows a few packages: {0}… On your machine, apt offers tens of thousands of them.',
  ],
  [
    'Ce terminal d\'entraînement ne connaît que quelques logiciels. Sur votre machine, {0} en propose des milliers.',
    'This practice terminal only knows a few programs. On your machine, {0} offers thousands of them.',
  ],
  [
    'apt-get installe et retire. Pour chercher ou lire une fiche : apt {0}',
    'apt-get installs and removes. To search or read a package\'s details: apt {0}',
  ],
  [
    'Ici, gpasswd ajoute (-a) ou retire (-d) un compte d\'un groupe : gpasswd -a compte groupe',
    'Here, gpasswd adds an account to a group (-a) or removes it (-d): gpasswd -a account group',
  ],
  [
    'Ici, usermod connaît -aG, -rG et -G (groupes), -g (groupe principal), -s (shell), -c (nom complet), -e (expiration), -L et -U (verrou).',
    'Here, usermod knows -aG, -rG and -G (groups), -g (main group), -s (shell), -c (full name), -e (expiry), -L and -U (lock).',
  ],
  [
    'Ici, passwd change un mot de passe, le verrouille (-l), le déverrouille (-u) ou montre son état (-S).',
    'Here, passwd changes a password, locks it (-l), unlocks it (-u) or shows its state (-S).',
  ],
  [
    'Ici, tree connaît -a, -d, -F, -L, --dirsfirst et --noreport.',
    'Here, tree knows -a, -d, -F, -L, --dirsfirst and --noreport.',
  ],
  [
    'Ici, getent lit deux listes : passwd (les comptes) et group (les groupes).',
    'Here, getent reads two lists: passwd (the accounts) and group (the groups).',
  ],
  [
    'Ici, {0} ne connaît pas -WhatIf, -Confirm et -SID.',
    'Here, {0} does not know -WhatIf, -Confirm and -SID.',
  ],
  [
    'Indiquez le groupe : {0} -Group Users',
    'Give the group: {0} -Group Users',
  ],
  [
    'Indiquez le compte : {0} -Group {1} -Member lea',
    'Give the account: {0} -Group {1} -Member lea',
  ],
  [
    'Indiquez le nom : {0} -Name lea',
    'Give the name: {0} -Name lea',
  ],
  [
    'Ici, sysadminctl crée un compte (-addUser nom -fullName "Nom complet" -password -) ou le supprime (-deleteUser nom).',
    'Here, sysadminctl creates an account (-addUser name -fullName "Full name" -password -) or deletes it (-deleteUser name).',
  ],
  [
    'Ici, dseditgroup connaît -o create, -o delete, -o edit -a compte -t user, -o edit -d compte -t user et -o checkmember -m compte.',
    'Here, dseditgroup knows -o create, -o delete, -o edit -a account -t user, -o edit -d account -t user and -o checkmember -m account.',
  ],
  [
    'Ici, dscl lit les comptes et les groupes : dscl . -list /Users, dscl . -read /Users/lea, dscl . -read /Groups/staff.',
    'Here, dscl reads the accounts and the groups: dscl . -list /Users, dscl . -read /Users/lea, dscl . -read /Groups/staff.',
  ],
  [
    'Ici, nginx sait vérifier ses réglages : sudo nginx -t. Pour le lancer ou l\'arrêter : systemctl.',
    'Here, nginx can check its settings: sudo nginx -t. To start or stop it: systemctl.',
  ],
  [
    'Ici, brew connaît update, outdated, upgrade, search, info, install, list et uninstall.',
    'Here, brew knows update, outdated, upgrade, search, info, install, list and uninstall.',
  ],
  [
    'Ici, winget connaît search, show, install, upgrade, list et uninstall.',
    'Here, winget knows search, show, install, upgrade, list and uninstall.',
  ],
  [
    'net user et net localgroup ne sont pas simulés ici. En PowerShell : Get-LocalUser, New-LocalUser, Get-LocalGroup et Add-LocalGroupMember.',
    'net user and net localgroup are not simulated here. In PowerShell: Get-LocalUser, New-LocalUser, Get-LocalGroup and Add-LocalGroupMember.',
  ],
  ['[Simulation] top interactif non disponible — utilisez q pour quitter en vrai.', '[Simulation] interactive top is not available — on a real system, press q to quit.'],
  ["(Le terminal est occupé par « {0} ». Ctrl+C l'arrête, Ctrl+Z la suspend.)", '(The terminal is held by “{0}”. Ctrl+C stops it, Ctrl+Z suspends it.)'],
  ["(Le terminal est occupé par « {0} ». Ctrl+C l'arrête.)", '(The terminal is held by “{0}”. Ctrl+C stops it.)'],
  ['Cette fois, la commande garde le terminal : rendez-vous la main, puis relancez-la en arrière-plan.', 'This time the command holds the terminal: get the prompt back, then start it again in the background.'],
  ['Aucune tâche ne tourne plus en arrière-plan : relancez une pause de 600 secondes, sans perdre la main.', 'No task runs in the background any more: start a 600-second pause again, without losing the prompt.'],
  ['Vous avez gardé la main : c\'est le but des étapes suivantes. Ici, lancez la pause seule, pour voir le terminal se bloquer.', 'You kept the prompt: that is the goal of the next steps. Here, start the pause alone, to see the terminal get stuck.'],
  ['Le terminal est de nouveau bloqué : reprenez la main, puis demandez l\'arrière-plan dès le départ.', 'The terminal is stuck again: get the prompt back, then ask for the background from the start.'],
  ['Cette pause est trop courte pour l\'exercice : demandez bien 600 secondes.', 'This pause is too short for the exercise: ask for 600 seconds.'],
  ['Cette pause est trop courte pour l\'exercice : reprenez la main, puis demandez bien 600 secondes.', 'This pause is too short for the exercise: get the prompt back, then ask for 600 seconds.'],
  ['Sans le signe `%`, ce nombre désigne un processus, pas une tâche.', 'Without the `%` sign, this number names a process, not a task.'],
  ['La tâche est suspendue : elle n\'avance plus. Faites-la repartir en arrière-plan.', 'The task is suspended: it no longer moves on. Start it again in the background.'],
  ['La tâche s\'est terminée toute seule. Relancez-en une de 600 secondes en arrière-plan, puis arrêtez-la.', 'The task ended by itself. Start another one of 600 seconds in the background, then stop it.'],
  ['Une tâche est arrêtée, mais il en reste : affichez la liste.', 'One task is stopped, but some are left: display the list.'],
  ["Ce terminal d'entraînement s'arrête à {0} tâches en arrière-plan. Arrêtez-en d'abord.", 'This practice terminal stops at {0} background tasks. Stop some first.'],
  ["Ce terminal d'entraînement connaît `Start-Job { … }`, avec `-Name` pour lui donner un nom.", 'This practice terminal knows `Start-Job { … }`, with `-Name` to give it a name.'],
  ["Ce terminal d'entraînement s'arrête là : la tâche en arrière-plan en fait trop.", 'This practice terminal stops here: the background task does too much.'],
  ['tee copie ce qui arrive par un pipe. Par exemple : ls | tee {0}', 'tee copies what comes through a pipe. For example: ls | tee {0}'],
  ['{0} attend des lignes par le pipe. Par exemple : Get-ChildItem | {1}', '{0} expects lines from the pipe. For example: Get-ChildItem | {1}'],
  ['trop de scripts imbriqués (limite du simulateur)', 'too many nested scripts (simulator limit)'],
  // zsh puts the name last.
  ['zsh: trop de scripts imbriqués (limite du simulateur): {0}', 'zsh: too many nested scripts (simulator limit): {0}'],
  ['zsh: trop de fonctions imbriquées (limite du simulateur): {0}', 'zsh: too many nested functions (simulator limit): {0}'],
  ['Ce terminal d\'entraînement arrête la boucle : elle a déjà affiché plus de {0} lignes.', 'This practice terminal stops the loop: it has already printed more than {0} lines.'],
  ['Ce terminal d\'entraînement s\'arrête là : trop de boucles, de conditions ou de fonctions s\'appellent les unes les autres.', 'This practice terminal stops here: too many loops, conditions or functions call one another.'],
  ['trop de fonctions imbriquées (limite du simulateur)', 'too many nested functions (simulator limit)'],
  ["Ce terminal d'entraînement s'arrête là : la commande produit trop de texte.", 'This practice terminal stops here: the command produces too much text.'],
  ['{0}{1}: script interrompu après {2} lignes exécutées (limite du simulateur)', '{0}{1}: script stopped after {2} lines run (simulator limit)'],
  ['Entre guillemets, seul le nom : & "{0}" puis ses options, hors des guillemets.', 'In quotes, only the name: & "{0}", then its options outside the quotes.'],
  ['{0}: commande introuvable.', '{0}: command not found.'],
  ['Le `$` du début est l\'invite de l\'exemple : ne le recopiez pas, tapez seulement la commande.', 'The leading `$` is the prompt of the example: do not copy it, type only the command.'],
  ['{0} est une commande de Windows (PowerShell), absente de ce shell.', '{0} is a Windows (PowerShell) command; this shell does not have it.'],
  ['{0}: commande introuvable. Tapez \'help\' pour la liste des commandes.', '{0}: command not found. Type \'help\' for the list of commands.'],
  ['Le paramètre -{0} de Compare-Object n\'est pas simulé dans ce terminal d\'entraînement.', `The -{0} parameter of Compare-Object ${NOT_SIMULATED}`],
  [
    'Ce terminal d\'entraînement simule Compare-Object sur des fichiers lus par Get-Content, (Get-Content a.txt), ou sur des mots. Les variables et les sous-expressions ne sont pas simulées.',
    'This practice terminal simulates Compare-Object on files read by Get-Content, (Get-Content a.txt), or on words. Variables and subexpressions are not simulated.',
  ],
  ['Les blocs de script { … } de {0} ne sont pas simulés dans ce terminal d\'entraînement.', 'The script blocks { … } of {0} are not simulated in this practice terminal.'],
  ['{0}: indiquez un fichier, par exemple {1} sortie.txt', '{0}: give a file, for example {1} output.txt'],
  [
    '(claude reçoit {0} ligne(s) par le pipe — Claude Code n\'est pas simulé dans ce terminal, essayez-le sur votre machine.)',
    '(claude receives {0} line(s) through the pipe — Claude Code is not simulated in this terminal, try it on your machine.)',
  ],
  ['tr travaille octet par octet : avec une lettre accentuée, il abîme le texte. Pour remplacer un accent, prenez sed.', 'tr works byte by byte: with an accented letter, it damages the text. To replace an accent, use sed.'],
  ["tr attend du texte : donnez-lui la sortie d'une autre commande (cat notes.txt | tr ';' ',') ou un fichier (tr ';' ',' < notes.txt).", "tr waits for text: give it the output of another command (cat notes.txt | tr ';' ',') or a file (tr ';' ',' < notes.txt)."],
  ["more {0} n'est pas simulé dans ce terminal d'entraînement.", "more {0} is not simulated in this training terminal."],
  ["L'option {0} de more n'est pas simulée dans ce terminal d'entraînement. Son aide : more /?", "The option {0} of more is not simulated in this training terminal. Its help: more /?"],
  ["L'aide de jq s'ouvre ici avec : man jq", "The help of jq opens here with: man jq"],
  ["{0} n'est pas simulé dans ce terminal d'entraînement. Essayez +G (la fin) ou +/mot (chercher).", "{0} is not simulated in this training terminal. Try +G (the end) or +/word (search)."],
  ["L'option {0} de less n'est pas simulée dans ce terminal d'entraînement.", "The option {0} of less is not simulated in this training terminal."],
  ["L'option {0} de more n'est pas simulée dans ce terminal d'entraînement.", "The option {0} of more is not simulated in this training terminal."],
  ["more attend un texte : donnez-lui un fichier (more Documents\\notes.txt) ou la sortie d'une autre commande (Get-Process | more).", "more expects a text: give it a file (more Documents\\notes.txt) or the output of another command (Get-Process | more)."],
  ["Ce terminal d'entraînement ouvre un seul fichier à la fois avec {0}. Ouvrez-les l'un après l'autre.", "This training terminal opens a single file at a time with {0}. Open them one after the other."],
  ["Ce filtre de jq n'est pas simulé dans ce terminal d'entraînement. Il connaît . , .nom , .a.b , .[0] , .[] , keys et length, reliés par |.", "This jq filter is not simulated in this training terminal. It knows . , .name , .a.b , .[0] , .[] , keys and length, joined with |."],
  ["L'option {0} de jq n'est pas simulée dans ce terminal d'entraînement. Il connaît -r et -c.", "The option {0} of jq is not simulated in this training terminal. It knows -r and -c."],
  ["Ce terminal d'entraînement donne un seul fichier à la fois à jq.", "This training terminal gives jq a single file at a time."],
  ["jq attend du JSON : donnez-lui un fichier (jq . data.json) ou la sortie d'une autre commande (curl -s … | jq .).", "jq expects JSON: give it a file (jq . data.json) or the output of another command (curl -s … | jq .)."],
  ["jq n'a pas pu lire ce texte : ce n'est pas du JSON valide. Un vrai jq répond « parse error », avec la ligne et la colonne.", "jq could not read this text: it is not valid JSON. A real jq answers \"parse error\", with the line and the column."],
  ["Ce JSON est trop long, ou a trop de niveaux, pour ce terminal d'entraînement.", "This JSON is too long, or has too many levels, for this training terminal."],
  ["Ce texte est trop long pour s'ouvrir dans ce terminal d'entraînement ({0} lignes au plus). Un vrai {1} n'a pas cette limite.", "This text is too long to open in this training terminal ({0} lines at most). A real {1} has no such limit."],
  ["Cette écriture de tr n'est pas simulée dans ce terminal d'entraînement.", 'This form of tr is not simulated in this training terminal.'],
  ["New-Item: les liens (-ItemType {0}) ne sont pas simulés dans ce terminal d'entraînement.", 'New-Item: links (-ItemType {0}) are not simulated in this training terminal.'],
  ["Ce motif de {0} n'est pas simulé dans ce terminal d'entraînement.", 'This pattern of {0} is not simulated in this training terminal.'],
  ["Cette option de {0} n'est pas simulée dans ce terminal d'entraînement.", 'This option of {0} is not simulated in this training terminal.'],
  ["Cette colonne de ps n'est pas simulée dans ce terminal d'entraînement.", 'This column of ps is not simulated in this training terminal.'],
  ['La variable $env:{0} n\'est pas définie.', 'The variable $env:{0} is not set.'],
  [
    'Dans PowerShell, find est find.exe, l\'outil de recherche de texte de Windows. Pour chercher des fichiers : Get-ChildItem -Recurse -Filter *.txt',
    'In PowerShell, find is find.exe, the Windows text search tool. To look for files: Get-ChildItem -Recurse -Filter *.txt',
  ],
  ['{0} n\'est pas disponible sur Windows. Utilisez icacls ou takeown.', '{0} is not available on Windows. Use icacls or takeown.'],
  [
    'sudo n\'est pas disponible sur Windows. Utilisez "Exécuter en tant qu\'administrateur" ou Start-Process -Verb RunAs.',
    'sudo is not available on Windows. Use "Run as administrator" or Start-Process -Verb RunAs.',
  ],
  ['Usage: {0} fichier', 'Usage: {0} file'],
  ['uname: commande non disponible. Utilisez \'Get-ComputerInfo\' sous PowerShell.', 'uname: command not available. Use \'Get-ComputerInfo\' in PowerShell.'],
  ['help: pas d\'aide disponible pour \'{0}\'', 'help: no help available for \'{0}\''],
  ['man: quelle commande voulez-vous ?', 'man: which command do you want?'],
  ['Manuel complet, avec toutes les options : man {0}', 'Full manual, with every option: man {0}'],
  ["man: la section {0} du manuel n'est pas simulée dans ce terminal d'entraînement, seulement les commandes (section 1).", 'man: section {0} of the manual is not simulated in this training terminal, only the commands (section 1).'],
  ['Les pipes et les redirections sont expliqués ici : {0}', 'Pipes and redirections are explained here: {0}'],
  ['man: pas de page de manuel pour \'{0}\'', 'man: no manual entry for \'{0}\''],
  ['Aide abrégée du simulateur. Pour des exemples, tapez « Get-Help {0} -Examples ».', 'Short help from the simulator. For examples, type "Get-Help {0} -Examples".'],
  [
    'gh (GitHub CLI) agit sur votre compte GitHub. Ce terminal n\'en joue que les Pull Requests d\'un dépôt fictif : gh pr create, list, view, diff, checkout et review. Pour le reste, installez-le sur votre ordinateur (https://cli.github.com), puis connectez-vous avec gh auth login.',
    'gh (GitHub CLI) acts on your GitHub account. This terminal only plays the Pull Requests of an invented repository: gh pr create, list, view, diff, checkout and review. For the rest, install it on your computer (https://cli.github.com), then sign in with gh auth login.',
  ],

  // about, hall-of-fame
  ['Application interactive d\'apprentissage', 'An interactive app for learning'],
  ['du terminal pour débutants.', 'the terminal, for beginners.'],
  ['Licence   : MIT', 'Licence:    MIT'],
  ['Auteur    : Thierry Vanmeeteren', 'Author:     Thierry Vanmeeteren'],
  ['GitHub    : github.com/thierryvm/TerminalLearning', 'GitHub:     github.com/thierryvm/TerminalLearning'],
  ['Live      : terminallearning.dev', 'Live:       terminallearning.dev'],
  ['Stack     : React 18 · Vite 6 · Tailwind 4', 'Stack:      React 18 · Vite 6 · Tailwind 4'],
  ['Hall of Fame — Contributeurs', 'Hall of Fame — Contributors'],
  ['Aucun contributeur pour le moment.', 'No contributors yet.'],
  ['Star le repo GitHub pour soutenir le projet.', 'Star the GitHub repo to support the project.'],

  // crontab, environment
  ['# Crontab — tâches planifiées', '# Crontab — scheduled jobs'],
  ['# Format: minute heure jour mois jour_semaine commande', '# Format: minute hour day month day_of_week command'],
  ['# Tous les jours de semaine à 9h', '# Every weekday at 9am'],
  ['# Toutes les 30 minutes', '# Every 30 minutes'],
  [
    'crontab: ouverture de l\'éditeur (nano). En mode simulé, utilisez "crontab -l" pour voir les entrées.',
    'crontab: opening the editor (nano). In simulated mode, use "crontab -l" to see the entries.',
  ],
  ['crontab supprimé.', 'crontab removed.'],
  ['Utilisez $env:VAR = "value" en PowerShell pour définir une variable.', 'Use $env:VAR = "value" in PowerShell to set a variable.'],

  // find, xargs, text tools
  ['Cette expression de {0} n\'est pas simulée dans ce terminal d\'entraînement.', `This {0} expression ${NOT_SIMULATED}`],
  [
    'Le test -newer de find n\'est pas simulé dans ce terminal d\'entraînement : les fichiers n\'y ont pas de date de modification.',
    'The -newer test of find is not simulated in this practice terminal: files have no modification date here.',
  ],
  ['Le test {0} de find n\'est pas simulé dans ce terminal d\'entraînement.', `The {0} test of find ${NOT_SIMULATED}`],
  ['L\'option -{0} de xargs n\'est pas simulée dans ce terminal d\'entraînement.', `The -{0} option of xargs ${NOT_SIMULATED}`],
  [
    'xargs attend du texte tapé au clavier quand il n\'a pas de pipe. Donnez-lui la sortie d\'une autre commande, par exemple find . -name "*.txt" | xargs {0}.',
    'xargs waits for text typed on the keyboard when it has no pipe. Give it the output of another command, for example find . -name "*.txt" | xargs {0}.',
  ],
  ['L\'option {0} de {1} n\'est pas simulée dans ce terminal d\'entraînement.', `The {0} option of {1} ${NOT_SIMULATED}`],
  [
    'Sur un vrai système, {0} --help affiche le mode d\'emploi complet de {1}. Ici, la page Référence en donne l\'essentiel, avec des exemples à essayer.',
    'On a real system, {0} --help prints the full usage of {1}. Here, the Reference page gives the essentials, with examples to try.',
  ],
  ['Dans awk, `=` range une valeur et `==` compare deux valeurs. Pour une condition, écrivez `==`.', 'In awk, `=` stores a value and `==` compares two values. For a condition, write `==`.'],
  ['Ce motif peut demander un temps énorme sur ce texte : ce terminal d\'entraînement ne l\'essaie pas. Écrivez-le plus simplement.', 'This pattern may take a huge time on this text: this practice terminal does not try it. Write it more simply.'],
  ['PowerShell compare avec `-gt` (plus grand), `-lt` (plus petit) et `-eq` (égal). `>` écrit dans un fichier, et `=` range une valeur.', 'PowerShell compares with `-gt` (greater), `-lt` (less) and `-eq` (equal). `>` writes to a file, and `=` stores a value.'],
  ['`Import-Csv` attend le nom d\'un fichier. Pour du texte qui arrive par `|`, prenez `ConvertFrom-Csv`.', '`Import-Csv` expects the name of a file. For text that comes through `|`, use `ConvertFrom-Csv`.'],
  ['Ce sont des lignes de texte, sans colonnes. `Import-Csv` lit un fichier CSV comme un tableau, avec ses colonnes.', 'These are lines of text, without columns. `Import-Csv` reads a CSV file as a table, with its columns.'],
  ['Cette écriture de sed n\'est pas simulée dans ce terminal d\'entraînement. Vérifiez-la, ou reprenez celle de la leçon.', 'This way of writing sed is not simulated in this practice terminal. Check it, or go back to the one in the lesson.'],
  ['Cette écriture de awk n\'est pas simulée dans ce terminal d\'entraînement. Vérifiez-la, ou reprenez celle de la leçon.', 'This way of writing awk is not simulated in this practice terminal. Check it, or go back to the one in the lesson.'],
  [
    'Ce programme awk travaille trop longtemps pour ce terminal d\'entraînement : il s\'arrête ici. Une boucle ne se termine peut-être jamais.',
    'This awk program works too long for this practice terminal, so it stops here. One of its loops may never end.',
  ],
  [
    'Sur un vrai système, {0} --version affiche sa version et sa licence. Ce terminal d\'entraînement imite {1}.',
    'On a real system, {0} --version prints its version and licence. This practice terminal imitates {1}.',
  ],
  [
    '{0} attend du texte tapé au clavier quand il n\'a ni fichier ni pipe. Donnez-lui un fichier ({1} fichier.txt) ou la sortie d\'une autre commande (cat fichier.txt | {2}).',
    '{0} waits for text typed on the keyboard when it has neither a file nor a pipe. Give it a file ({1} file.txt) or the output of another command (cat file.txt | {2}).',
  ],
  [
    'Comparer deux dossiers avec diff n\'est pas simulé dans ce terminal d\'entraînement : comparez les fichiers un par un.',
    'Comparing two folders with diff is not simulated in this practice terminal: compare the files one by one.',
  ],

  // network
  ['ssh: connexion simulée vers {0}', 'ssh: simulated connection to {0}'],
  ['(Dans un vrai terminal, vous seriez connecté à l\'hôte distant)', '(In a real terminal, you would be connected to the remote host)'],
  ['{0}\'s password: (simulé)', '{0}\'s password: (simulated)'],

  // processes
  ['(simulation : init, le premier processus du système, ignore ce signal)', '(simulation: init, the first process of the system, ignores this signal)'],
  [
    '(simulation : ce signal fermerait le terminal dans lequel vous tapez, il est ignoré ici)',
    '(simulation: this signal would close the terminal you are typing in, it is ignored here)',
  ],
  [
    '(simulation : l\'option {0} de killall n\'est pas simulée. Formes reconnues : killall nom, killall -9 nom, killall -s TERM nom)',
    '(simulation: the {0} option of killall is not simulated. Recognised forms: killall name, killall -9 name, killall -s TERM name)',
  ],
  [
    '(simulation : arrêter ce processus fermerait le terminal dans lequel vous tapez, il est conservé ici)',
    '(simulation: stopping this process would close the terminal you are typing in, it is kept here)',
  ],

  // PowerShell
  [
    'Ce terminal d\'entraînement simule Where-Object sur des textes, des nombres et des fichiers (Get-ChildItem), pas sur ces objets-là.',
    'This practice terminal simulates Where-Object on texts, numbers and files (Get-ChildItem), not on these objects.',
  ],
  [
    'Ce terminal d\'entraînement ne simule pas cette condition de Where-Object. Il connaît -match, -like, -eq, -ne, -gt, -lt, reliés par -and ou -or.',
    'This practice terminal does not simulate this Where-Object condition. It knows -match, -like, -eq, -ne, -gt, -lt, joined by -and or -or.',
  ],
  ['Le paramètre -{0} de {1} n\'est pas simulé dans ce terminal d\'entraînement.', `The -{0} parameter of {1} ${NOT_SIMULATED}`],
  ['Get-Item: indiquez un chemin, par exemple Get-Item Documents', 'Get-Item: give a path, for example Get-Item Documents'],
  ['Start-Process: indiquez un programme, par exemple Start-Process notepad', 'Start-Process: give a program, for example Start-Process notepad'],
  [
    '(Windows demanderait une confirmation (UAC), puis ouvrirait « {0} » en administrateur dans une nouvelle fenêtre.)',
    '(Windows would ask for confirmation (UAC), then open "{0}" as administrator in a new window.)',
  ],
  ['(« {0} » s\'ouvrirait dans une nouvelle fenêtre.)', '("{0}" would open in a new window.)'],
  ['Sauvegarde du soir', 'Evening backup'],
  ['New-Item: -Name ou chemin requis', 'New-Item: -Name or a path is required'],
  [
    'PowerShell demande une confirmation avant de supprimer un dossier qui n\'est pas vide. Ce terminal d\'entraînement ne pose pas la question : ajoute -Recurse pour supprimer le dossier et tout son contenu.',
    'PowerShell asks for confirmation before deleting a folder that is not empty. This practice terminal does not ask the question: add -Recurse to delete the folder and everything in it.',
  ],
  [
    'Stop-Process: Cannot bind parameter \'InputObject\'. Cannot convert the "{0}" value of type "System.String" to type "System.Diagnostics.Process". Pour un nom : Stop-Process -Name {1}',
    'Stop-Process: Cannot bind parameter \'InputObject\'. Cannot convert the "{0}" value of type "System.String" to type "System.Diagnostics.Process". For a name: Stop-Process -Name {1}',
  ],
  [
    'Set-ExecutionPolicy: indiquez une politique, par exemple Set-ExecutionPolicy -Scope CurrentUser RemoteSigned',
    'Set-ExecutionPolicy: give a policy, for example Set-ExecutionPolicy -Scope CurrentUser RemoteSigned',
  ],
  ['Politique d\'exécution définie sur {0} (portée {1}). Vérifiez avec Get-ExecutionPolicy.', 'Execution policy set to {0} (scope {1}). Check with Get-ExecutionPolicy.'],
  ['[contenu copié dans le presse-papiers]', '[content copied to the clipboard]'],
  ['[contenu du presse-papiers]', '[clipboard content]'],
  ['Ouverture de \'{0}\'…', 'Opening \'{0}\'…'],
  ['Ce terminal d\'entraînement n\'ouvre pas de fenêtre : pour lire un fichier ici, utilisez `cat` ; pour voir un dossier, `ls`.', 'This practice terminal opens no window: to read a file here, use `cat`; to see a folder, `ls`.'],
];

/** What `help`, `man` and `Get-Help` print: the simulator's short manual. */
const HELP: Entry[] = [
  ['du [-h] [-s] [dossier]', 'du [-h] [-s] [folder]'],
  ['Mesure la place que prend un dossier.', 'Measures the room a folder takes.'],
  ['df [-h] [dossier]', 'df [-h] [folder]'],
  ['Affiche la place libre sur le disque.', 'Shows the free room on the disk.'],
  ['tar -czf archive.tar.gz dossier', 'tar -czf archive.tar.gz folder'],
  ['Crée, liste ou extrait une archive.', 'Creates, lists or extracts an archive.'],
  ['zip [-r] archive.zip fichiers', 'zip [-r] archive.zip files'],
  ['Crée une archive zip.', 'Creates a zip archive.'],
  ['unzip [-l] [-d dossier] archive.zip', 'unzip [-l] [-d folder] archive.zip'],
  ['Liste ou extrait une archive zip.', 'Lists or extracts a zip archive.'],
  ['Afficher la place libre sur le disque', 'Show the free room on the disk'],
  ['Créer une archive zip (Expand-Archive pour l\'ouvrir)', 'Create a zip archive (Expand-Archive to open it)'],
  [
    'Liste les ports ouverts et les connexions en cours.',
    'Lists the open ports and the current connections.',
  ],
  [
    'Montre quel programme occupe un port.',
    'Shows which program uses a port.',
  ],
  [
    'Liste les sessions ouvertes sur la machine.',
    'Lists the open sessions on the machine.',
  ],
  [
    'Affiche l\'historique des connexions.',
    'Shows the history of logins.',
  ],
  [
    'Affiche les journaux du système (systemd).',
    'Shows the logs of the system (systemd).',
  ],
  ['apt update | install nom', 'apt update | install name'],
  ['Installe, met à jour ou retire un logiciel (Ubuntu, Debian).', 'Installs, updates or removes a piece of software (Ubuntu, Debian).'],
  ['adduser compte', 'adduser account'],
  ['Crée un compte et son dossier personnel.', 'Creates an account and its home folder.'],
  ['sysadminctl -addUser nom', 'sysadminctl -addUser name'],
  ['Crée ou supprime un compte sur un Mac.', 'Creates or deletes an account on a Mac.'],
  ['usermod -aG groupe compte', 'usermod -aG group account'],
  ['Modifie un compte : ses groupes, son blocage.', 'Changes an account: its groups, whether it is locked.'],
  ['-aG  ajoute un groupe sans retirer les autres', '-aG  adds a group without removing the others'],
  ['-L   bloque le mot de passe (-U le débloque)', '-L   locks the password (-U unlocks it)'],
  ['dseditgroup -o action nom', 'dseditgroup -o action name'],
  ['Crée un groupe sur un Mac, y ajoute un compte.', 'Creates a group on a Mac, adds an account to it.'],
  ['passwd [-l|-u] [compte]', 'passwd [-l|-u] [account]'],
  ['Change un mot de passe, bloque un compte.', 'Changes a password, locks an account.'],
  ['getent passwd|group [nom]', 'getent passwd|group [name]'],
  ['Affiche la fiche d\'un compte ou d\'un groupe.', 'Shows the record of an account or a group.'],
  ['nano fichier', 'nano file'],
  ['Ouvre un fichier pour le modifier. Ctrl+O enregistre, Ctrl+X quitte.', 'Opens a file to change it. Ctrl+O saves, Ctrl+X leaves.'],
  ['vim fichier', 'vim file'],
  ['Ouvre un fichier : i pour écrire, Échap puis :wq pour enregistrer et quitter.', 'Opens a file: i to write, Esc then :wq to save and leave.'],
  ['edit fichier', 'edit file'],
  ['Ouvre un fichier pour le modifier. Ctrl+S enregistre, Ctrl+Q quitte.', 'Opens a file to change it. Ctrl+S saves, Ctrl+Q leaves.'],
  ['Lister les comptes (New-LocalUser, Disable-LocalUser, Remove-LocalUser)', 'List the accounts (New-LocalUser, Disable-LocalUser, Remove-LocalUser)'],
  ['Mettre un compte dans un groupe (New-LocalGroup, Get-LocalGroupMember)', 'Put an account in a group (New-LocalGroup, Get-LocalGroupMember)'],
  [
    'Lit, démarre, arrête ou active un service (systemd).',
    'Reads, starts, stops or enables a service (systemd).',
  ],
  [
    'Liste les services de macOS, ou en relance un.',
    'Lists the services of macOS, or starts one again.',
  ],
  [
    'Dit depuis quand la machine tourne, et sa charge.',
    'Says since when the machine has been running, and its load.',
  ],
  [
    'Affiche la mémoire installée, prise et disponible.',
    'Shows the memory installed, used and available.',
  ],
  [
    'sysctl -n réglage',
    'sysctl -n setting',
  ],
  [
    'Lit un réglage du système, comme la mémoire installée.',
    'Reads a setting of the system, such as the installed memory.',
  ],
  [
    'Lister les services (Start-Service, Stop-Service, Restart-Service)',
    'List the services (Start-Service, Stop-Service, Restart-Service)',
  ],
  [
    'Afficher la fiche du poste : système, mémoire, durée',
    'Show the sheet of the computer: system, memory, uptime',
  ],
  [
    'Tester une machine, ou un port avec -Port',
    'Test a machine, or a port with -Port',
  ],
  [
    'Affiche le texte lisible d\'un fichier binaire.',
    'Shows the readable text of a binary file.',
  ],
  [
    'Affiche les octets d\'un fichier en hexadécimal.',
    'Shows the bytes of a file in hexadecimal.',
  ],
  [
    'journalctl [-u service] [-n lignes]',
    'journalctl [-u service] [-n lines]',
  ],
  [
    'strings [-n longueur] fichier',
    'strings [-n length] file',
  ],
  [
    'xxd [-l octets] [-p] [-r] fichier',
    'xxd [-l bytes] [-p] [-r] file',
  ],
  [
    'last [-n nombre] [compte]',
    'last [-n number] [account]',
  ],
  ['Commandes disponibles — Linux / bash:', 'Available commands — Linux / bash:'],
  ['Commandes disponibles — macOS / zsh:', 'Available commands — macOS / zsh:'],
  ['Commandes disponibles — PowerShell / Windows:', 'Available commands — PowerShell / Windows:'],
  ['Options :', 'Options:'],
  ['Exemples :', 'Examples:'],
  ['man [commande]', 'man [command]'],
  ['help [commande]', 'help [command]'],
  ['less fichier', 'less file'],
  ['Manuel d\'une commande', 'The manual of a command'],
  ['Aide sur une commande', 'Help on a command'],
  ['Lire un long fichier page par page (q pour quitter)', 'Read a long file page by page (q to quit)'],
  ['Remplacer des caractères dans le texte reçu par un pipe', 'Replace characters in the text received through a pipe'],
  ['Informations sur le projet', 'About the project'],
  ['Liste des contributeurs', 'List of contributors'],
  ['Compter les lignes, les mots ou les caractères', 'Count lines, words or characters'],
  ['Afficher ou modifier les droits d\'un fichier', 'Display or change the permissions of a file'],
  ['Définir une variable d\'environnement', 'Set an environment variable'],
  ['Lister toutes les variables d\'env', 'List all environment variables'],
  ['Lancer un job en arrière-plan', 'Start a background job'],
  ['Gérer les jobs PowerShell', 'Manage PowerShell jobs'],
  ['💡 Dans un vrai terminal Linux, cherche de l\'aide avec :', '💡 In a real Linux terminal, look for help with:'],
  ['💡 Dans un vrai terminal macOS, cherche de l\'aide avec :', '💡 In a real macOS terminal, look for help with:'],
  ['💡 Dans un vrai PowerShell, cherche de l\'aide avec :', '💡 In a real PowerShell, look for help with:'],
  ['man <commande>', 'man <command>'],
  ['<commande> --help', '<command> --help'],
  ['whatis <commande>', 'whatis <command>'],
  ['apropos <mot-clé>', 'apropos <keyword>'],
  ['Get-Help <commande>', 'Get-Help <command>'],
  ['<commande> -?', '<command> -?'],
  ['# manuel complet (q pour quitter)', '# full manual (q to quit)'],
  ['# les pipes, les redirections, les opérateurs', '# pipes, redirections, operators'],
  ['# les redirections ; about_Pipelines, about_Operators', '# redirections; about_Pipelines, about_Operators'],
  ['# aide rapide', '# quick help'],
  ['# description en une ligne', '# one-line description'],
  ['# trouver une commande par description', '# find a command by its description'],
  ['# aide complète (ex: Get-Help Get-ChildItem)', '# full help (e.g. Get-Help Get-ChildItem)'],
  ['# lister toutes les commandes disponibles', '# list all the available commands'],
  ['# explorer les propriétés et méthodes d\'un objet', '# explore the properties and methods of an object'],

  // Syntax lines: the words that stand for what the learner types.
  ['ls [-la] [chemin]', 'ls [-la] [path]'],
  ['cd [répertoire]', 'cd [directory]'],
  ['mkdir [-p] nom', 'mkdir [-p] name'],
  ['touch fichier', 'touch file'],
  ['cat fichier [fichier2...]', 'cat file [file2...]'],
  ['echo texte', 'echo text'],
  ['rm [-r] fichier', 'rm [-r] file'],
  ['grep [-ni] motif fichier', 'grep [-ni] pattern file'],
  ['head [-n N] fichier', 'head [-n N] file'],
  ['tail [-n N] fichier', 'tail [-n N] file'],
  ['wc [-lwc] fichier', 'wc [-lwc] file'],
  ['chmod mode fichier', 'chmod mode file'],
  ['man commande', 'man command'],
  ['brew install|update|list [paquet]', 'brew install|update|list [package]'],
  ['winget install|list [paquet]', 'winget install|list [package]'],
  ['open fichier|dossier|URL', 'open file|folder|URL'],
  ['chown [user][:group] fichier...', 'chown [user][:group] file...'],
  ['sudo commande [args...]', 'sudo command [args...]'],
  ['tee [-a] fichier...', 'tee [-a] file...'],
  ['export [NOM[=VALEUR]]', 'export [NAME[=VALUE]]'],
  ['printenv [NOM...]', 'printenv [NAME...]'],
  ['source fichier ou . fichier', 'source file or . file'],
  ['SOURCE — source fichier ou . fichier', 'SOURCE — source file or . file'],

  // Descriptions
  ['Affiche le chemin absolu du répertoire courant.', 'Prints the absolute path of the current directory.'],
  ['Liste le contenu d\'un répertoire.', 'Lists the contents of a directory.'],
  ['Change le répertoire courant. Sans argument, retourne dans ~.', 'Changes the current directory. With no argument, goes back to ~.'],
  ['Crée un ou plusieurs répertoires.', 'Creates one or more directories.'],
  ['Crée un fichier vide ou met à jour sa date.', 'Creates an empty file or updates its date.'],
  ['Affiche le contenu d\'un ou plusieurs fichiers.', 'Prints the contents of one or more files.'],
  ['Affiche du texte dans le terminal. Supporte la redirection.', 'Prints text in the terminal. Supports redirection.'],
  ['Supprime un fichier ou un répertoire.', 'Deletes a file or a directory.'],
  ['Copie un fichier ou répertoire.', 'Copies a file or a directory.'],
  ['Déplace ou renomme un fichier.', 'Moves or renames a file.'],
  ['Recherche les lignes correspondant à un motif dans un fichier.', 'Searches a file for the lines that match a pattern.'],
  ['Affiche les premières lignes d\'un fichier (10 par défaut).', 'Prints the first lines of a file (10 by default).'],
  ['Trie les lignes d\'un fichier ou d\'un pipe.', 'Sorts the lines of a file or of a pipe.'],
  ['-n  trier comme des nombres', '-n  sort as numbers'],
  ['-r  ordre inverse', '-r  reverse order'],
  ['Fusionne les lignes identiques qui se suivent (triez d\'abord).', 'Merges identical lines that follow each other (sort first).'],
  ['-c  compter chaque ligne', '-c  count each line'],
  ['cut -d séparateur -f N fichier', 'cut -d separator -f N file'],
  ['sed \'s/ancien/nouveau/g\' fichier', 'sed \'s/old/new/g\' file'],
  ['awk -F séparateur \'{ print $1 }\' fichier', 'awk -F separator \'{ print $1 }\' file'],
  ['-F  le caractère qui sépare les colonnes', '-F  the character that separates the columns'],
  ['Import-Csv clients.csv | Select-Object nom', 'Import-Csv clients.csv | Select-Object name'],
  ['Remplace du texte dans chaque ligne.', 'Replaces text in each line.'],
  ['-i.bak  modifie le fichier et garde l\'ancien', '-i.bak  changes the file and keeps the old one'],
  ['-n      n\'affiche que les lignes demandées avec p', '-n      prints only the lines asked for with p'],
  ['-E      motifs étendus : +, ?, |, ( )', '-E      extended patterns: +, ?, |, ( )'],
  ['Choisit des colonnes, filtre des lignes et calcule.', 'Chooses columns, filters lines and calculates.'],
  ['$1  la première colonne ; NR le numéro de la ligne', '$1  the first column; NR the number of the line'],
  ['Lire ou écrire un tableau CSV', 'Read or write a CSV table'],
  ['Extrait une colonne de chaque ligne.', 'Extracts one column from each line.'],
  ['-d  le caractère qui sépare les colonnes', '-d  the character between the columns'],
  ['-f  le numéro de la colonne', '-f  the number of the column'],
  ['diff ancien nouveau', 'diff old new'],
  ['Montre ce qui change entre deux fichiers.', 'Shows what changes between two files.'],
  ['find dossier -name motif', 'find folder -name pattern'],
  ['Cherche des fichiers et des dossiers dans toute une arborescence.', 'Looks for files and folders in a whole tree.'],
  ['-name  le nom à chercher (* remplace n\'importe quoi)', '-name  the name to look for (* stands for anything)'],
  ['-type f  les fichiers seulement', '-type f  files only'],
  ['Calcule l\'empreinte d\'un fichier : elle change dès qu\'un caractère change.', 'Computes the fingerprint of a file: it changes as soon as one character changes.'],
  ['Ce terminal n\'ouvre pas de session root. Sur une vraie machine, l\'invite deviendrait root@{0}:~# ; ici, tapez sudo devant chaque commande qui en a besoin.', 'This terminal does not open a root session. On a real machine the prompt would become root@{0}:~#; here, type sudo before each command that needs it.'],
  ['grep motif', 'grep pattern'],
  ['Sur un vrai PC, PowerShell ne lit pas ce fichier lui-même : donnez-le au programme qui comprend bash, avant son nom.', 'On a real PC, PowerShell does not read this file itself: hand it to the program that understands bash, before its name.'],
  ['Teste si une machine répond sur le réseau.', 'Tests whether a machine answers on the network.'],
  ['Envoie une requête à une adresse web et affiche la réponse.', 'Sends a request to a web address and shows the answer.'],
  ['Télécharge le fichier d\'une adresse web.', 'Downloads the file at a web address.'],
  ['Demande au DNS l\'adresse IP d\'un nom.', 'Asks DNS for the IP address of a name.'],
  ['Interroge le DNS en détail.', 'Queries DNS in detail.'],
  ['Ouvre un terminal sur une machine distante, de façon chiffrée.', 'Opens a terminal on a remote machine, encrypted.'],
  ['Copie un fichier vers ou depuis une machine distante.', 'Copies a file to or from a remote machine.'],
  ['Enregistre l\'historique d\'un projet.', 'Records the history of a project.'],
  ['ping hôte', 'ping host'],
  ['curl adresse', 'curl address'],
  ['wget adresse', 'wget address'],
  ['nslookup nom', 'nslookup name'],
  ['dig nom', 'dig name'],
  ['ssh utilisateur@serveur', 'ssh user@server'],
  ['git commande', 'git command'],
  ['(simulation : l\'affichage s\'arrête après {0} réponses)', '(simulation: the display stops after {0} replies)'],
  ['(simulation : sur un vrai PC, ping -t continue jusqu\'à Ctrl+C)', '(simulation: on a real PC, ping -t goes on until Ctrl+C)'],
  ['(simulation : sur une vraie machine, sans -c, ping continue jusqu\'à Ctrl+C)', '(simulation: on a real machine, without -c, ping goes on until Ctrl+C)'],
  ['(simulation : sur un vrai PC, le journal Security ne s\'ouvre que dans un PowerShell administrateur)', '(simulation: on a real PC, the Security log only opens in an administrator PowerShell)'],
  ['Votre classement mélange des adresses avec des heures et des numéros : votre motif doit exiger les points d\'une adresse.', 'Your ranking mixes addresses with times and numbers: your pattern must require the dots of an address.'],
  ['Un rapport tranche : gardez seulement ce qui concerne l\'intrus. Réécrivez la note avec `>`.', 'A report makes a call: keep only what concerns the intruder. Write the note again with `>`.'],
  ['La comparaison est à l\'envers : l\'ancien fichier d\'abord, le nouveau ensuite.', 'The comparison is backwards: the old file first, then the new one.'],
  ['Sur une vraie machine, cette commande effacerait tout le système, sans retour possible. Ici, rien n\'est supprimé.', 'On a real machine this command would erase the whole system, for good. Here, nothing is deleted.'],
  ['Rename-Item: Cannot process command because of one or more missing mandatory parameters: Path, NewName. Exemple : Rename-Item ancien.txt nouveau.txt', 'Rename-Item: Cannot process command because of one or more missing mandatory parameters: Path, NewName. Example: Rename-Item old.txt new.txt'],
  ['sort [-nr] fichier', 'sort [-nr] file'],
  ['uniq [-c] fichier', 'uniq [-c] file'],
  ['sha256sum fichier', 'sha256sum file'],
  ['Seul `sudo -u root` est simulé ici : ce terminal ne change pas d\'utilisateur.', 'Only `sudo -u root` is simulated here: this terminal does not switch users.'],
  ['Select-String: Cannot process command because of one or more missing mandatory parameters: Path. Exemple : Select-String motif fichier.txt', 'Select-String: Cannot process command because of one or more missing mandatory parameters: Path. Example: Select-String pattern file.txt'],
  ['grep attend du texte tapé au clavier quand il n\'a ni fichier ni pipe. Donnez-lui un fichier (grep motif fichier.txt) ou la sortie d\'une autre commande (cat fichier.txt | grep motif).', 'grep waits for text typed at the keyboard when it has neither a file nor a pipe. Give it a file (grep pattern file.txt) or the output of another command (cat file.txt | grep pattern).'],
  ['Affiche les dernières lignes d\'un fichier (10 par défaut).', 'Prints the last lines of a file (10 by default).'],
  ['Compte les lignes, mots et octets d\'un fichier.', 'Counts the lines, words and bytes of a file.'],
  ['Change les permissions d\'un fichier ou répertoire.', 'Changes the permissions of a file or a directory.'],
  ['Affiche le nom de l\'utilisateur courant.', 'Prints the name of the current user.'],
  ['Liste les processus en cours d\'exécution.', 'Lists the running processes.'],
  ['Arrête un processus à partir de son numéro.', 'Stops a process from its number.'],
  ['Affiche l\'historique des commandes de la session.', 'Prints the command history of the session.'],
  ['Efface l\'écran du terminal.', 'Clears the terminal screen.'],
  ['Affiche l\'aide d\'une commande. Équivalent de "help <commande>".', 'Prints the help of a command. Same as "help <command>".'],
  ['Gestionnaire de paquets Homebrew (macOS).', 'Homebrew package manager (macOS).'],
  ['Gestionnaire de paquets Windows (winget).', 'Windows package manager (winget).'],
  ['Ouvre un fichier, dossier ou URL avec l\'application par défaut (macOS).', 'Opens a file, folder or URL with the default application (macOS).'],
  ['Change le propriétaire et/ou le groupe d\'un fichier (requiert sudo).', 'Changes the owner and/or the group of a file (requires sudo).'],
  [
    'Exécute une commande avec les droits superutilisateur (root). Principe du moindre privilège.',
    'Runs a command with superuser (root) permissions. Principle of least privilege.',
  ],
  [
    'Affiche les processus en temps réel avec leur consommation CPU/mémoire. q=quitter, k=kill, M=tri mémoire.',
    'Shows the processes in real time with their CPU/memory usage. q=quit, k=kill, M=sort by memory.',
  ],
  [
    'Lit stdin et écrit simultanément vers stdout et vers un fichier. -a pour ajouter.',
    'Reads stdin and writes to stdout and to a file at the same time. -a to append.',
  ],
  ['Liste les tâches lancées en arrière-plan dans ce terminal, avec leur numéro et leur état.', 'Lists the tasks started in the background in this terminal, with their number and their state.'],
  ['jobs -l  # avec le PID', 'jobs -l  # with the PID'],
  ['Définit ou affiche les variables d\'environnement exportées.', 'Sets or prints the exported environment variables.'],
  ['Affiche toutes les variables d\'environnement.', 'Prints all the environment variables.'],
  ['Affiche la valeur d\'une ou plusieurs variables d\'environnement.', 'Prints the value of one or more environment variables.'],
  [
    'Exécute un fichier de configuration dans le shell courant (recharge .bashrc, .zshrc, etc.).',
    'Runs a configuration file in the current shell (reloads .bashrc, .zshrc, etc.).',
  ],
  ['Gère les tâches planifiées (cron jobs). -l liste, -e édite, -r supprime.', 'Manages scheduled jobs (cron jobs). -l lists, -e edits, -r removes.'],
  ['Affiche les informations du système (nom, version, architecture).', 'Prints information about the system (name, version, architecture).'],
  ['Affiche la date et l\'heure courante.', 'Prints the current date and time.'],
  ['Copie stdin vers / colle depuis le presse-papiers (macOS).', 'Copies stdin to / pastes from the clipboard (macOS).'],

  // Options
  ['format long (permissions, taille, date)', 'long format (permissions, size, date)'],
  ['inclure les fichiers cachés', 'include hidden files'],
  ['répertoire parent', 'parent directory'],
  ['répertoire home', 'home directory'],
  ['racine', 'root'],
  ['crée les répertoires parents si nécessaire', 'creates the parent directories if needed'],
  ['suppression récursive d\'un répertoire', 'deletes a directory recursively'],
  ['copie récursive d\'un répertoire', 'copies a directory recursively'],
  ['afficher les numéros de lignes', 'show line numbers'],
  ['ignorer la casse', 'ignore case'],
  ['afficher les N premières lignes', 'show the first N lines'],
  ['afficher les N dernières lignes', 'show the last N lines'],
  ['lignes seulement', 'lines only'],
  ['mots seulement', 'words only'],
  ['octets seulement', 'bytes only'],
  ['rwxr-xr-x (exécutable)', 'rwxr-xr-x (executable)'],
  ['rw-r--r-- (lecture)', 'rw-r--r-- (read)'],
  ['ajouter l\'exécution', 'add execute'],
  ['rw------- (toi seul)', 'rw------- (you only)'],
  ['u g o  le propriétaire, le groupe, les autres ; + ajoute un droit, - le retire', 'u g o  the owner, the group, the others; + adds a right, - takes it away'],
  ['TXT  les textes publiés par le domaine (sans type : son adresse)', 'TXT  the texts the domain publishes (without a type: its address)'],
  ['dig nom [type]', 'dig name [type]'],
  ['base64 [-d] fichier', 'base64 [-d] file'],
  ['Encode un fichier en texte Base64, ou le décode.', 'Encodes a file as Base64 text, or decodes it.'],
  ['-d  décoder : retrouver le texte d\'origine', '-d  decode: get the original text back'],
  ['commande > fichier', 'command > file'],
  ['| ssh-keygen -lf -  calcule son empreinte', '| ssh-keygen -lf -  computes its fingerprint'],
  ['Écrire le résultat dans un fichier (>> pour ajouter)', 'Write the result into a file (>> to add)'],
  ['commande1 | commande2', 'command1 | command2'],
  ['Donner le résultat de l\'une à l\'autre', 'Hand the result of one to the next'],
  ['afficher tous les processus avec détails', 'show all processes with details'],
  ['-i  : ouvrir un shell root interactif', '-i:  open an interactive root shell'],
  ['-l  : lister les commandes autorisées', '-l:  list the allowed commands'],
  ['-s  : shell root sans changer de répertoire', '-s:  root shell without changing directory'],

  // Examples: only the notes and the stand-in names change, never the command.
  ['(alias court)', '(short alias)'],
  ['ls -G  (couleurs)', 'ls -G  (colours)'],
  ['gci -Hidden  (fichiers cachés)', 'gci -Hidden  (hidden files)'],
  ['echo "Bonjour"', 'echo "Hello"'],
  ['echo "texte" > fichier.txt', 'echo "text" > file.txt'],
  ['Write-Host "Bonjour"', 'Write-Host "Hello"'],
  ['Write-Output "texte"', 'Write-Output "text"'],
  ['rm -r dossier/', 'rm -r folder/'],
  ['Remove-Item -Recurse dossier', 'Remove-Item -Recurse folder'],
  ['mv a.txt dossier/', 'mv a.txt folder/'],
  ['grep "erreur" log.txt', 'grep "error" log.txt'],
  ['Select-String "erreur" log.txt', 'Select-String "error" log.txt'],
  ['(Get-Content notes.txt).Count  # lignes', '(Get-Content notes.txt).Count  # lines'],
  ['# Permissions gérées via ACL sous Windows', '# Permissions are handled by ACLs on Windows'],
  ['icacls fichier.txt /grant User:F', 'icacls file.txt /grant User:F'],
  ['cat fichier | tee -a log.txt', 'cat file | tee -a log.txt'],
  ['npm run dev &  # puis jobs pour voir', 'npm run dev &  # then jobs to see it'],
  ['echo "texte" | pbcopy', 'echo "text" | pbcopy'],

  // git help
  ["Commencer un projet :", "Start a project:"],
  ["Commencer un projet", "Start a project"],
  ["Préparer le prochain commit :", "Prepare the next commit:"],
  ["Préparer le prochain commit", "Prepare the next commit"],
  ["Regarder l'état et l'historique :", "Look at the state and the history:"],
  ["Regarder l'état et l'historique", "Look at the state and the history"],
  ["Faire avancer l'historique :", "Grow and change the history:"],
  ["Faire avancer l'historique", "Grow and change the history"],
  ["Travailler à plusieurs :", "Work with others:"],
  ["Travailler à plusieurs", "Work with others"],
  ["Le manuel d'une commande : git help commit. Ses options en plus court : git commit -h", "The manual of a command: git help commit. Its options, shorter: git commit -h"],
  ["Cette page n'est pas dans ce terminal d'entraînement. La vraie, en anglais : https://git-scm.com/docs/git{0}{1}", "This page is not in this training terminal. The real one: https://git-scm.com/docs/git{0}{1}"],
  ["git help : git n'a pas de commande « {0} ». La liste : git help", "git help: git has no command \"{0}\". The list: git help"],
  ["Les options de git {0} : git {1} -h", "The options of git {0}: git {1} -h"],
  ["Les options de git : git help git", "The options of git: git help git"],
  ["Toutes les options de {0} : {1} sans rien derrière en rappelle la liste.", "All the options of {0}: {1} with nothing after it lists them."],
  ["« {0} » existe dans un vrai terminal, mais n'est pas simulé dans ce terminal d'entraînement.", "\"{0}\" exists in a real terminal, but is not simulated in this training terminal."],
  ['Initialiser un nouveau dépôt', 'Initialise a new repository'],
  ['Cloner un dépôt distant', 'Clone a remote repository'],
  ['Préparer des fichiers pour le prochain commit (dans l\'index)', 'Prepare files for the next commit (in the index)'],
  ['Retirer des fichiers du suivi (et du disque)', 'Remove files from tracking (and from the disk)'],
  ['Annuler une modification ou un git add', 'Undo a change or a git add'],
  ['Enregistrer les modifications indexées', 'Record the staged changes'],
  ['Afficher l\'état du répertoire de travail', 'Show the state of the working directory'],
  ['Afficher l\'historique des commits', 'Show the commit history'],
  ['Comparer les modifications', 'Compare changes'],
  ['Dire quelle règle du .gitignore ignore un fichier', 'Tell which .gitignore rule ignores a file'],
  ['Lister, créer ou supprimer des branches', 'List, create or delete branches'],
  ['Changer de branche ou restaurer des fichiers', 'Switch branches or restore files'],
  ['Changer de branche (commande moderne)', 'Switch branches (modern command)'],
  ['Fusionner une branche dans la branche active', 'Merge a branch into the current branch'],
  ['Rejouer des commits sur une autre base (historique linéaire)', 'Replay commits on another base (linear history)'],
  ['Ré-appliquer un commit précis sur la branche courante', 'Re-apply one specific commit on the current branch'],
  ['Annuler un commit par un commit inverse', 'Undo a commit with a reverse commit'],
  ['Gérer les dépôts distants', 'Manage remote repositories'],
  ['Envoyer les commits vers le dépôt distant', 'Send the commits to the remote repository'],
  ['Récupérer et intégrer les commits distants', 'Fetch and integrate the remote commits'],
  ['Récupérer sans intégrer (pull sans merge)', 'Fetch without integrating (pull without merge)'],
  ['Mettre de côté des modifications temporairement', 'Set changes aside temporarily'],
  ['Créer un tag sur un commit', 'Create a tag on a commit'],
  ['Afficher un commit en détail', 'Show a commit in detail'],
  ['Annuler des modifications', 'Undo changes'],
  ['Configurer git (user.name, user.email…)', 'Configure git (user.name, user.email…)'],
];

/** What git leaves out, and how the simulator says so. */
const GIT: Entry[] = [
  ['{0} n\'est pas simulé dans ce terminal d\'entraînement.', `{0} ${NOT_SIMULATED}`],
  ['L\'option {0} de git {1} n\'est pas simulée dans ce terminal d\'entraînement.', `The {0} option of git {1} ${NOT_SIMULATED}`],
  ['Le mode interactif de git add (-p)', 'The interactive mode of git add (-p)'],
  ['git restore --source sur un fichier en conflit', 'git restore --source on a file in conflict'],
  ['git log --graph avec --grep ou --author', 'git log --graph with --grep or --author'],
  ['Le dessin de git log --graph d\'une partie seulement d\'un historique qui se sépare en branches', 'The drawing of git log --graph for only part of a history that splits into branches'],
  ['git diff sur un fichier en conflit (diff combiné)', 'git diff on a file in conflict (combined diff)'],
  ['La tête détachée (git switch --detach)', 'Detached HEAD (git switch --detach)'],
  ['git switch - sans branche précédente', 'git switch - with no previous branch'],
  ['La tête détachée (git checkout sur un commit)', 'Detached HEAD (git checkout on a commit)'],
  ['La fusion de plusieurs branches à la fois', 'Merging several branches at once'],
  ['git merge sur une branche sans commit', 'git merge on a branch with no commit'],
  ['Un conflit pendant git merge --squash', 'A conflict during git merge --squash'],
  ['git clone --depth sur un projet qui a un historique', 'git clone --depth on a project with a history'],
  [
    'Vos commits et ceux qui arrivent ont changé les mêmes lignes. Un conflit pendant git rebase n\'est pas simulé dans ce terminal d\'entraînement : rien n\'a bougé. Fusionnez plutôt, avec git merge ou git pull --no-rebase.',
    'Your commits and the ones coming in changed the same lines. A conflict during git rebase is not simulated in this practice terminal: nothing moved. Merge instead, with git merge or git pull --no-rebase.',
  ],
  ['git show sur un dossier', 'git show on a folder'],
  ['git show avec plusieurs commits', 'git show with several commits'],
  ['git show sur un tag annoté avec des chemins', 'git show on an annotated tag with paths'],
  ['git show sur une fusion corrigée à la main (diff combiné)', 'git show on a merge fixed by hand (combined diff)'],
  ['Les options de git revert', 'Passing options to git revert'],
  ['git revert sur une branche sans commit', 'git revert on a branch with no commit'],
  ['git revert sur une plage de commits', 'git revert on a range of commits'],
  ['Un conflit pendant git revert', 'A conflict during git revert'],
  ['Un revert qui ne change rien', 'A revert that changes nothing'],
  ['Un alias qui lance une commande du shell', 'An alias that runs a shell command'],
  ['Les options de git cherry-pick', 'Passing options to git cherry-pick'],
  ['git cherry-pick sur une branche sans commit', 'git cherry-pick on a branch with no commit'],
  ['Un conflit pendant git cherry-pick', 'A conflict during git cherry-pick'],
  ['Un cherry-pick qui ne change rien (commit déjà présent)', 'A cherry-pick that changes nothing (commit already there)'],
  ['Le rebase interactif (git rebase -i, qui ouvre un éditeur)', 'Interactive rebase (git rebase -i, which opens an editor)'],
  ['git rebase d\'un commit sans branche (HEAD détachée)', 'git rebase of a commit with no branch (detached HEAD)'],
  ['git rebase sur une branche sans commit', 'git rebase on a branch with no commit'],
  ['L\'option {0}{1} de git restore', 'The {0}{1} option of git restore'],
  ['L\'option {0}{1} de git log', 'The {0}{1} option of git log'],
  ['Autant de -C sur une ligne git', 'That many -C on one git line'],
  ['L\'option -{0} de git commit avec un nom de fichier', 'The -{0} option of git commit with a file name'],
  ['L\'option {0}{1} de git push', 'The {0}{1} option of git push'],
  ['L\'option {0}{1} de git show', 'The {0}{1} option of git show'],
  ['L\'option {0} de git remote set-url', 'The {0} option of git remote set-url'],
  ['L\'option {0} de git pull', 'The {0} option of git pull'],
  ['git remote get-url sans nom', 'git remote get-url with no name'],
  ['git remote set-url sans nom ni adresse', 'git remote set-url with no name or address'],
  [
    'Sans -m, git ouvre un éditeur sur le message proposé (non simulé ici) : ce terminal le garde tel quel, « {0} ».',
    'Without -m, git opens an editor on the proposed message (not simulated here): this terminal keeps it as it is, "{0}".',
  ],
  [
    'Sans -m, git commit ouvre un éditeur pour écrire le message : il n\'est pas simulé ici. Écrivez git commit -m "votre message".',
    'Without -m, git commit opens an editor to write the message: it is not simulated here. Write git commit -m "your message".',
  ],
  [
    'Sans -m, git tag -a ouvre un éditeur pour écrire le message : il n\'est pas simulé ici. Écrivez git tag -a v1.0 -m "votre message".',
    'Without -m, git tag -a opens an editor to write the message: it is not simulated here. Write git tag -a v1.0 -m "your message".',
  ],
  ['Une valeur avec des espaces se met entre guillemets : git config {0} "{1}"', 'A value with spaces goes between quotes: git config {0} "{1}"'],
];

/** `ai-help`: one entry per line of its boxes, which are 48 characters wide. */
const AI_HELP: Entry[] = [
  ['ai-help — Guide IA pour développeurs', 'ai-help — AI guide for developers'],
  ['Commandes disponibles :', 'Available commands:'],
  ['ai-help capabilities  → Ce que l\'IA sait faire', 'ai-help capabilities  → What AI can do'],
  ['ai-help limits        → Ce qu\'elle ne sait pas faire', 'ai-help limits        → What it cannot do'],
  ['ai-help prompts       → Écrire un bon prompt', 'ai-help prompts       → Writing a good prompt'],
  ['ai-help context       → Prompts avancés avec contexte', 'ai-help context       → Advanced prompts with context'],
  ['ai-help validate      → Valider la sortie d\'une IA', 'ai-help validate      → Validating AI output'],
  ['ai-help debug         → Déboguer avec l\'IA', 'ai-help debug         → Debugging with AI'],
  ['ai-help security      → Ce qu\'il ne faut jamais partager', 'ai-help security      → What you must never share'],
  ['ai-help careers       → L\'IA par parcours métier', 'ai-help careers       → AI by career path'],
  ['ai-help senior        → Posture senior avec l\'IA', 'ai-help senior        → The senior stance with AI'],
  ['ai-help workflow      → Du brief au déploiement', 'ai-help workflow      → From brief to deployment'],
  ['L\'IA est un outil. Vous êtes le développeur.', 'AI is a tool. You are the developer.'],

  ['Capacités réelles de l\'IA (2026)', 'What AI can really do (2026)'],
  ['CE QUE L\'IA FAIT BIEN :', 'WHAT AI DOES WELL:'],
  ['✓ Générer du code à partir d\'une description', '✓ Generate code from a description'],
  ['✓ Expliquer du code existant ligne par ligne', '✓ Explain existing code line by line'],
  ['✓ Déboguer une erreur avec contexte fourni', '✓ Debug an error when given context'],
  ['✓ Écrire des tests unitaires', '✓ Write unit tests'],
  ['✓ Rédiger de la documentation', '✓ Write documentation'],
  ['✓ Refactorer du code selon un pattern donné', '✓ Refactor code to a given pattern'],
  ['✓ Traduire entre langages (Python → TypeScript)', '✓ Translate between languages (Python → TypeScript)'],
  ['✓ Suggérer des alternatives architecturales', '✓ Suggest architectural alternatives'],
  ['✓ Expliquer un concept technique en langage simple', '✓ Explain a technical concept in plain words'],
  ['→ Prochain : ai-help limits', '→ Next: ai-help limits'],
  ['→ Prochain : ai-help prompts', '→ Next: ai-help prompts'],
  ['→ Prochain : ai-help context', '→ Next: ai-help context'],
  ['→ Prochain : ai-help validate', '→ Next: ai-help validate'],
  ['→ Prochain : ai-help debug', '→ Next: ai-help debug'],
  ['→ Prochain : ai-help security', '→ Next: ai-help security'],
  ['→ Prochain : ai-help claude-cli', '→ Next: ai-help claude-cli'],
  ['→ Prochain : ai-help careers', '→ Next: ai-help careers'],
  ['→ Prochain : ai-help senior', '→ Next: ai-help senior'],
  ['→ Prochain : ai-help workflow', '→ Next: ai-help workflow'],

  ['Limites connues — ne pas ignorer', 'Known limits — do not ignore them'],
  ['CE QUE L\'IA NE SAIT PAS FAIRE :', 'WHAT AI CANNOT DO:'],
  ['✗ Connaître votre codebase sans le lire', '✗ Know your codebase without reading it'],
  ['✗ Garantir que le code généré fonctionne', '✗ Guarantee that the generated code works'],
  ['✗ Rester à jour sur les dernières versions', '✗ Stay up to date with the latest versions'],
  ['✗ Comprendre le contexte métier implicite', '✗ Understand the implicit business context'],
  ['✗ Détecter les bugs de concurrence complexes', '✗ Detect complex concurrency bugs'],
  ['✗ Remplacer une revue de code humaine experte', '✗ Replace an expert human code review'],
  ['RISQUES COURANTS :', 'COMMON RISKS:'],
  ['⚠ Hallucinations : API inexistantes, args inventés', '⚠ Hallucinations: APIs that do not exist, made-up args'],
  ['⚠ Dette technique : code qui fonctionne mais fragile', '⚠ Technical debt: code that works but is fragile'],
  ['⚠ Dépendances : versions obsolètes ou vulnérables', '⚠ Dependencies: outdated or vulnerable versions'],

  ['Écrire un bon prompt — les bases', 'Writing a good prompt — the basics'],
  ['RÈGLE N°1 : Soyez spécifique', 'RULE No. 1: Be specific'],
  ['✗ Mauvais : "Fix my code"', '✗ Bad:  "Fix my code"'],
  ['✓ Bon    : "TypeError: Cannot read properties of', '✓ Good: "TypeError: Cannot read properties of'],
  ['undefined (reading \'id\') — ligne 42 de', 'undefined (reading \'id\') — line 42 of'],
  ['fetchUser(). L\'user peut être null si', 'fetchUser(). The user can be null when'],
  ['déconnecté. Corrige avec un guard."', 'signed out. Fix it with a guard."'],
  ['STRUCTURE EFFICACE :', 'A STRUCTURE THAT WORKS:'],
  ['1. Contexte  : langage, framework, version', '1. Context:    language, framework, version'],
  ['2. Problème  : erreur exacte ou comportement attendu', '2. Problem:    exact error or expected behaviour'],
  ['3. Contrainte: ce que vous ne voulez pas changer', '3. Constraint: what you do not want to change'],
  ['4. Format    : type de réponse souhaité', '4. Format:     the kind of answer you want'],

  ['Prompts avancés — donner du contexte', 'Advanced prompts — giving context'],
  ['CONTEXTE TECHNIQUE COMPLET :', 'FULL TECHNICAL CONTEXT:'],
  ['Stack    : "React 18, TypeScript strict, Supabase"', 'Stack:     "React 18, TypeScript strict, Supabase"'],
  ['Fichier  : "Voici mon composant AuthContext.tsx :"', 'File:      "Here is my AuthContext.tsx component:"'],
  ['Erreur   : coller le message exact avec stack trace', 'Error:     paste the exact message with stack trace'],
  ['Objectif : "Je veux que l\'user reste connecté 30j"', 'Goal:      "I want the user to stay signed in 30d"'],
  ['Interdit : "Ne change pas la signature de useAuth"', 'Off limits: "Do not change the signature of useAuth"'],
  ['PATTERNS POUR ENSEIGNANTS :', 'PATTERNS FOR TEACHERS:'],
  ['"Génère 5 exercices progressifs sur la commande ls', '"Generate 5 graded exercises on the ls command'],
  ['pour des débutants, avec corrigés et erreurs types"', 'for beginners, with answers and typical mistakes"'],
  ['"Adapte ce cours terminal pour Windows PowerShell"', '"Adapt this terminal course to Windows PowerShell"'],

  ['Valider la sortie — checklist critique', 'Validating the output — critical checklist'],
  ['AVANT D\'UTILISER DU CODE GÉNÉRÉ PAR L\'IA :', 'BEFORE USING AI-GENERATED CODE:'],
  ['□ Lisez-le entièrement — jamais de copier-coller aveugle', '□ Read all of it — never copy and paste blindly'],
  ['□ Comprenez chaque ligne : si non, demandez l\'explication', '□ Understand every line: if not, ask for an explanation'],
  ['□ Testez dans un environnement isolé d\'abord', '□ Test in an isolated environment first'],
  ['□ Vérifiez les dépendances : version, licence, sécurité', '□ Check the dependencies: version, licence, security'],
  ['□ Cherchez les hallucinations : fonctions qui n\'existent pas', '□ Look for hallucinations: functions that do not exist'],
  ['□ Lancez vos tests unitaires — l\'IA peut casser l\'existant', '□ Run your unit tests — AI can break what exists'],
  ['□ Vérifiez les edge cases que l\'IA a peut-être ignorés', '□ Check the edge cases AI may have ignored'],
  ['RÈGLE D\'OR :', 'GOLDEN RULE:'],
  ['Vous êtes responsable du code que vous signez,', 'You are responsible for the code you sign,'],
  ['que l\'IA l\'ait écrit ou non.', 'whether AI wrote it or not.'],

  ['Déboguer avec l\'IA — workflow pratique', 'Debugging with AI — a practical workflow'],
  ['WORKFLOW DE DEBUG ASSISTÉ :', 'ASSISTED DEBUGGING WORKFLOW:'],
  ['1. Isolez : reproduisez le bug dans le plus petit', '1. Isolate: reproduce the bug in the smallest'],
  ['contexte possible (minimal reproducible example)', 'possible context (minimal reproducible example)'],
  ['2. Collez : message d\'erreur + stack trace complète', '2. Paste: error message + full stack trace'],
  ['+ le code concerné (pas tout le projet)', '+ the code involved (not the whole project)'],
  ['3. Décrivez : comportement attendu vs observé', '3. Describe: expected vs observed behaviour'],
  ['+ ce que vous avez déjà essayé', '+ what you have already tried'],
  ['4. Itérez : si la 1ère réponse ne résout pas,', '4. Iterate: if the 1st answer does not solve it,'],
  ['précisez — ne recommencez pas de zéro', 'be more specific — do not start from scratch'],
  ['5. Comprenez : demandez "pourquoi ce bug existe"', '5. Understand: ask "why does this bug exist"'],
  ['pas juste le correctif', 'not just for the fix'],

  ['Sécurité & IA — règles absolues', 'Security & AI — absolute rules'],
  ['NE JAMAIS ENVOYER À UNE IA :', 'NEVER SEND TO AN AI:'],
  ['✗ Clés API, tokens, mots de passe', '✗ API keys, tokens, passwords'],
  ['✗ Variables d\'environnement (.env)', '✗ Environment variables (.env)'],
  ['✗ Données personnelles de clients (RGPD)', '✗ Personal data of customers (GDPR)'],
  ['✗ Code source propriétaire confidentiel', '✗ Confidential proprietary source code'],
  ['✗ Données de production (logs, DB exports)', '✗ Production data (logs, DB exports)'],
  ['✗ Contrats, informations légales internes', '✗ Contracts, internal legal information'],
  ['BONNE PRATIQUE : anonymisez avant de coller', 'GOOD PRACTICE: anonymise before pasting'],
  ['Les IA cloud peuvent logger vos échanges.', 'Cloud AIs may log your conversations.'],
  ['En cas de doute → IA locale (Ollama, LM Studio)', 'When in doubt → local AI (Ollama, LM Studio)'],

  ['Claude Code CLI — l\'IA dans le terminal', 'Claude Code CLI — AI in the terminal'],
  ['CLAUDE CODE = IA agentique dans votre terminal', 'CLAUDE CODE = agentic AI in your terminal'],
  ['# Démarrer une session interactive', '# Start an interactive session'],
  ['# Poser une question directe', '# Ask a direct question'],
  ['claude "Explique ce que fait ce fichier"', 'claude "Explain what this file does"'],
  ['# Mode non-interactif (scripts, CI)', '# Non-interactive mode (scripts, CI)'],
  ['claude --print "Génère un README pour ce projet"', 'claude --print "Generate a README for this project"'],
  ['# Lire un fichier et l\'analyser', '# Read a file and analyse it'],
  ['claude "Trouve les bugs dans src/auth.ts"', 'claude "Find the bugs in src/auth.ts"'],
  ['WORKFLOW TERMINAL-FIRST :', 'TERMINAL-FIRST WORKFLOW:'],
  ['grep + claude = debug ultra-rapide', 'grep + claude = very fast debugging'],
  ['git diff | claude = revue de code automatique', 'git diff | claude = automatic code review'],
  ['cat error.log | claude = analyse d\'erreur', 'cat error.log | claude = error analysis'],

  ['L\'IA par parcours métier', 'AI by career path'],
  ['DÉVELOPPEUR·SE :', 'DEVELOPER:'],
  ['→ Revue de diff, tests générés puis relus', '→ Diff review, tests generated then reviewed'],
  ['→ Expliquer une erreur avant de la corriger', '→ Explain an error before fixing it'],
  ['ADMIN SYSTÈME ET DEVOPS :', 'SYSADMIN AND DEVOPS:'],
  ['→ Lire des logs, rédiger un runbook', '→ Read logs, write a runbook'],
  ['→ Scripts de maintenance relus ligne à ligne', '→ Maintenance scripts reviewed line by line'],
  ['DATA ET SCIENCES :', 'DATA AND SCIENCE:'],
  ['→ Nettoyer un CSV, écrire une requête', '→ Clean a CSV, write a query'],
  ['→ Vérifier les chiffres sur un échantillon', '→ Check the figures on a sample'],
  ['CYBERSÉCURITÉ (DÉFENSIVE) :', 'CYBERSECURITY (DEFENSIVE):'],
  ['→ Expliquer une alerte, durcir une config', '→ Explain an alert, harden a config'],
  ['→ Masquer les données sensibles des logs', '→ Mask sensitive data in logs'],
  ['HACKING ÉTHIQUE :', 'ETHICAL HACKING:'],
  ['→ Expliquer une faille, rédiger le rapport', '→ Explain a flaw, write the report'],
  ['→ Jamais sans autorisation écrite du client', "→ Never without the client's written consent"],
  ['SUPPORT INFORMATIQUE :', 'IT SUPPORT:'],
  ['→ Diagnostic guidé, procédure pour l\'usager', '→ Guided diagnosis, procedure for the user'],
  ['→ Tester la commande avant de la transmettre', '→ Test the command before passing it on'],
  ['CRÉATIFS ET BUREAUTIQUE :', 'CREATIVES AND OFFICE WORK:'],
  ['→ Renommer ou convertir des fichiers en lot', '→ Rename or convert files in bulk'],
  ['→ Essayer sur une copie, jamais l\'original', '→ Try on a copy, never the original'],
  ['ÉTUDES EN INFORMATIQUE :', 'COMPUTING STUDIES:'],
  ['→ Exercices progressifs avec corrigés', '→ Graded exercises with answers'],
  ['→ Demander le pourquoi, pas la solution', '→ Ask for the why, not the solution'],
  ['Ton parcours complet : page /parcours', 'Your full path: the /en/parcours page'],

  ['Posture senior — l\'IA comme amplificateur', 'The senior stance — AI as an amplifier'],
  ['JUNIOR AVEC IA ≠ SENIOR :', 'JUNIOR WITH AI ≠ SENIOR:'],
  ['Un junior avec IA produit plus vite du code qu\'il', 'A junior with AI produces code faster than they'],
  ['ne comprend pas. La dette technique s\'accumule.', 'understand it. Technical debt piles up.'],
  ['Un senior avec IA produit 5–10× plus, en gardant', 'A senior with AI produces 5–10× more, and keeps'],
  ['la maîtrise architecturale et la qualité.', 'control of the architecture and the quality.'],
  ['CE QUE L\'IA N\'APPREND PAS À VOTRE PLACE :', 'WHAT AI DOES NOT LEARN FOR YOU:'],
  ['✗ Comprendre les trade-offs d\'architecture', '✗ Understanding architecture trade-offs'],
  ['✗ Lire et déboguer un codebase inconnu', '✗ Reading and debugging an unknown codebase'],
  ['✗ Anticiper les problèmes de scalabilité', '✗ Anticipating scalability problems'],
  ['✗ Communiquer et documenter pour une équipe', '✗ Communicating and documenting for a team'],
  ['✗ Prendre des décisions sous contrainte', '✗ Making decisions under constraints'],
  ['L\'IA amplifie ce que vous savez déjà.', 'AI amplifies what you already know.'],
  ['Apprenez les bases — l\'IA fera le reste.', 'Learn the basics — AI will do the rest.'],

  ['Workflow complet — du brief au déploiement', 'Full workflow — from brief to deployment'],
  ['CYCLE COMPLET AVEC IA :', 'FULL CYCLE WITH AI:'],
  ['1. BRIEF     → IA aide à clarifier les specs', '1. BRIEF     → AI helps clarify the specs'],
  ['"Quelles questions poser au client ?"', '"Which questions to ask the client?"'],
  ['2. ARCHI     → IA propose des structures', '2. ARCHI     → AI proposes structures'],
  ['vous validez et adaptez', 'you validate and adapt'],
  ['3. CODE      → IA génère, vous relisez et testez', '3. CODE      → AI generates, you review and test'],
  ['jamais de copier-coller aveugle', 'never copy and paste blindly'],
  ['revue automatique avant PR', 'automatic review before the PR'],
  ['5. TESTS     → IA génère les cas de test', '5. TESTS     → AI generates the test cases'],
  ['vous ajoutez les edge cases', 'you add the edge cases'],
  ['6. DEPLOY    → IA explique les erreurs CI/CD', '6. DEPLOY    → AI explains the CI/CD errors'],
  ['vous corrigez et comprenez', 'you fix and understand'],
  ['Félicitations — Module 11 terminé. 🎓', 'Congratulations — Module 11 complete. 🎓'],
  ['Vous êtes un développeur augmenté.', 'You are an augmented developer.'],
];

/** What the terminal says while an exercise in steps goes on, and the notes of a prepared exercise. */
const EXERCISE: Entry[] = [
  // Notes shown above a prepared terminal
  [
    'Le journal du serveur de la boulangerie est dans journaux/serveur.log (un extrait). Nous sommes le lundi 14 décembre 2026.',
    'The log of the bakery\'s server is in journaux/serveur.log (an extract). Today is Monday 14 December 2026.',
  ],
  [
    'Vous êtes dans le dossier ~/atelier.',
    'You are in the ~/atelier folder.',
  ],
  [
    'Vous êtes dans le dossier ~/atelier, avec trois fichiers de réglages.',
    'You are in the ~/atelier folder, with three settings files.',
  ],
  [
    'Vous êtes dans le dossier ~/atelier, avec un contrat, un dossier archives et le script salut de la théorie.',
    'You are in the ~/atelier folder, with a contract, an archives folder and the salut script of the theory.',
  ],
  [
    'Vous êtes dans le dossier ~/atelier, avec quatre photos à renommer.',
    'You are in the ~/atelier folder, with four photos to rename.',
  ],
  [
    'Vous êtes dans le dossier ~/atelier, avec deux listes de noms.',
    'You are in the ~/atelier folder, with two lists of names.',
  ],
  [
    'Vous êtes dans le dossier ~/atelier, avec les tableaux de la comptable.',
    'You are in the ~/atelier folder, with the accountant\'s tables.',
  ],
  [
    'Vous êtes dans le dossier ~/boutique, avec un menu et les réglages d\'un site.',
    'You are in the ~/boutique folder, with a menu and the settings of a site.',
  ],
  [
    'Vous êtes dans le dossier ~/boutique, avec un stock et des factures.',
    'You are in the ~/boutique folder, with a stock list and invoices.',
  ],
  [
    'Vous êtes dans le dossier ~/boutique, avec des trajets et des ventes.',
    'You are in the ~/boutique folder, with trips and sales.',
  ],
  [
    'Vous êtes dans le dossier ~/boutique, avec les ventes de deux semaines.',
    'You are in the ~/boutique folder, with two weeks of sales.',
  ],
  [
    'Vous êtes sur le serveur de la boulangerie, le lundi 14 décembre 2026 au matin. Ce journal est un extrait de la nuit.',
    'You are on the bakery\'s server, on the morning of Monday 14 December 2026. This log is an extract of the night.',
  ],
  [
    'Lundi 14 décembre 2026, 8 h 05. Vous venez de vous connecter au serveur de la boulangerie.',
    'Monday 14 December 2026, 8:05. You have just logged in to the bakery\'s server.',
  ],
  [
    'Le journal SSH de la nuit du 14 décembre est dans journaux/ssh.log.',
    'The SSH log of the night of 14 December is in journaux/ssh.log.',
  ],
  [
    'Le journal du site est dans journaux/access.log, à côté de ssh.log.',
    'The log of the site is in journaux/access.log, next to ssh.log.',
  ],
  [
    'Les journaux du magasin de vélos, nuit du 16 décembre, sont dans le dossier journaux.',
    'The logs of the bike shop, night of 16 December, are in the journaux folder.',
  ],
  ['Deux dossiers sont bien remplis : photos et Downloads.', 'Two folders are well filled: photos and Downloads.'],
  [
    'Deux dossiers d\'images (photos et affiches) et deux archives reçues : partitions.zip et Downloads/voyage.zip.',
    'Two folders of images (photos and affiches, the posters) and two archives you received: partitions.zip and Downloads/voyage.zip.',
  ],
  [
    'Le dossier `{0}` n\'est plus complet. Cliquez sur « Réinitialiser » pour le retrouver.',
    'The `{0}` folder is no longer complete. Click "Reset" to get it back.',
  ],
  [
    'L\'archive s\'appelle maintenant `z` : `tar` prend pour nom ce qui suit `f`. Placez `f` en dernier, juste avant le nom.',
    'The archive is now called `z`: `tar` takes what follows `f` as the name. Put `f` last, right before the name.',
  ],
  [
    'L\'archive existe, mais elle n\'est pas compressée : son nom promet pourtant du `gz`. Ajoutez la lettre qui compresse.',
    'The archive exists, but it is not compressed, although its name promises `gz`. Add the letter that compresses.',
  ],
  [
    'Il manque des fichiers dans l\'archive. Elle doit contenir tout le dossier `Documents`.',
    'Files are missing from the archive. It must contain the whole `Documents` folder.',
  ],
  [
    'Cette commande a ouvert l\'archive. Pour cette étape, regardez seulement son contenu.',
    'This command opened the archive. For this step, only look at its content.',
  ],
  [
    'L\'archive a été ouverte ailleurs que dans `restauration`. Il faut lui dire d\'aller dans ce dossier.',
    'The archive was opened somewhere other than `restauration`. You have to tell it to go into that folder.',
  ],
  [
    'La sauvegarde n\'est restaurée qu\'en partie. Extrayez toute l\'archive, sans citer de fichier.',
    'The backup is only partly restored. Extract the whole archive, without naming a file.',
  ],
  [
    'Une archive a été créée, mais pas sous ce nom ou pas à cet endroit. Elle doit s\'appeler `documents.tar.gz`, dans votre dossier personnel.',
    'An archive was created, but not with this name or not in this place. It must be called `documents.tar.gz`, in your home folder.',
  ],
  [
    'L\'archive `documents.tar.gz` n\'est plus là. Recréez-la comme à la première étape, puis continuez.',
    'The archive `documents.tar.gz` is gone. Create it again as in the first step, then go on.',
  ],
  [
    '`{0}` existe déjà, mais c\'est un fichier. Supprimez-le, puis recommencez.',
    '`{0}` already exists, but it is a file. Delete it, then try again.',
  ],
  [
    'Le dossier doit s\'appeler exactement `restauration`, et se trouver dans votre dossier personnel.',
    'The folder must be called exactly `restauration`, and sit in your home folder.',
  ],
  [
    'Ce fichier porte un nom de zip, mais `tar` l\'a créé dans son propre format : votre client ne pourra pas l\'ouvrir. Utilisez l\'outil des zip.',
    'This file has a zip name, but `tar` created it in its own format: your client will not be able to open it. Use the tool for zip files.',
  ],
  // Lesson « themes »
  [
    'La ligne est arrivée abîmée dans le fichier. Entourez-la de guillemets simples, puis ajoutez-la de nouveau.',
    'The line arrived damaged in the file. Put single quotes around it, then add it again.',
  ],
  [
    'La ligne n\'est pas arrivée entière dans le profil. Entourez-la de guillemets doubles, puis ajoutez-la de nouveau.',
    'The line did not arrive whole in the profile. Put double quotes around it, then add it again.',
  ],
  [
    'La ligne est bien dans le fichier. Il reste à le faire relire par le terminal.',
    'The line is in the file. The terminal still has to read it again.',
  ],
  [
    'Le thème est là, mais seulement jusqu\'à la fermeture du terminal. Écrivez la ligne dans votre fichier de configuration.',
    'The theme is there, but only until you close the terminal. Write the line in your configuration file.',
  ],
  [
    'C\'est bien un préréglage, mais pas celui demandé : cherchez `gruvbox-rainbow`.',
    'It is a preset, but not the one you were asked for: look for `gruvbox-rainbow`.',
  ],
  [
    'C\'est le bon préréglage, mais Starship ne le lit pas encore. Écrivez-le dans `~/.config/starship.toml`, avec l\'option `-o`.',
    'It is the right preset, but Starship does not read it yet. Write it to `~/.config/starship.toml`, with the `-o` option.',
  ],
  [
    'Le préréglage est en place, mais Starship est éteint. Faites relire votre `~/.bashrc`, qui l\'allume.',
    'The preset is in place, but Starship is off. Make the terminal read your `~/.bashrc` again: it turns it on.',
  ],
  [
    'Cette ligne marcherait sur un vrai système, mais ce terminal-ci ne connaît que celle de la théorie, avec `eval`.',
    'This line would work on a real system, but this terminal only knows the one from the theory, with `eval`.',
  ],
  [
    'Cette ligne arrive trop tard : dans `~/.zshrc`, le thème et les plugins se choisissent avant la ligne qui met Oh My Zsh en marche. Cliquez sur « Réinitialiser », puis laissez Oh My Zsh modifier le fichier lui-même.',
    'This line comes too late: in `~/.zshrc`, the theme and the plugins are chosen before the line that starts Oh My Zsh. Click "Reset", then let Oh My Zsh change the file itself.',
  ],
  [
    'Votre aide-mémoire est vide ou a disparu. Écrivez au moins une ligne dans `~/memo.txt`, ou cliquez sur « Réinitialiser » pour retrouver l\'ancien.',
    'Your memo is empty or gone. Write at least one line in `~/memo.txt`, or click "Reset" to get the old one back.',
  ],
  [
    'Le thème a changé, mais ce n\'est pas `agnoster`.',
    'The theme changed, but it is not `agnoster`.',
  ],
  [
    'Le thème est là, mais seulement pour cette session. Oh My Zsh a une autre commande, qui l\'écrit dans votre `~/.zshrc`.',
    'The theme is there, but only for this session. Oh My Zsh has another command, which writes it in your `~/.zshrc`.',
  ],
  [
    'Le plugin `git` a disparu de la liste. Remettez-le : les deux doivent être allumés.',
    'The `git` plugin is gone from the list. Put it back: both must be on.',
  ],
  [
    'Vous êtes dans `projets`, mais l\'invite n\'a plus de thème. Faites relire votre fichier de configuration.',
    'You are in `projets`, but the prompt has no theme any more. Read your configuration file again.',
  ],
  [
    '`menu` marche, mais seulement jusqu\'à la fermeture du terminal. Écrivez-le dans votre fichier de configuration.',
    '`menu` works, but only until you close the terminal. Write it in your configuration file.',
  ],
  [
    'Dans le fichier, le chemin de l\'aide-mémoire doit commencer par `~`. Sinon `menu` ne marche que depuis un seul dossier.',
    'In the file, the path of the memo must start with `~`. Otherwise `menu` works from a single folder only.',
  ],
  [
    '`menu` est bien écrit dans le fichier. Il reste à le faire relire par le terminal.',
    '`menu` is written in the file. Now make the terminal read it again.',
  ],
  [
    'Une fonction marcherait sur un vrai système, mais ce terminal-ci ne la lit pas. Faites `menu` avec un alias, comme `notes` dans la théorie.',
    'A function would work on a real system, but this terminal does not read it. Build `menu` with an alias, like `notes` in the theory.',
  ],
  [
    'La ligne de `menu` n\'est pas encore juste dans le fichier. Relisez-la : le mot du début, les guillemets, le chemin de l\'aide-mémoire.',
    'The `menu` line is not right yet in the file. Read it again: the first word, the quotes, the path of the memo.',
  ],
  [
    'Starship est installé. Votre aide-mémoire est dans ~/memo.txt.',
    'Starship is installed. Your memo is in ~/memo.txt.',
  ],
  [
    'Oh My Zsh est installé. Votre aide-mémoire est dans ~/memo.txt.',
    'Oh My Zsh is installed. Your memo is in ~/memo.txt.',
  ],
  [
    'Oh My Posh est installé. Votre profil ($PROFILE) existe déjà, votre aide-mémoire est dans ~\\memo.txt.',
    'Oh My Posh is installed. Your profile ($PROFILE) already exists, your memo is in ~\\memo.txt.',
  ],
  [
    'Ce terminal est en bash : ici, seul starship init bash est simulé.',
    'This terminal runs bash: here, only starship init bash is simulated.',
  ],
  [
    'Ici, starship connaît init bash, preset, config et --version.',
    'Here, starship knows init bash, preset, config and --version.',
  ],
  [
    'Ce préréglage existe, mais ce terminal ne sait dessiner que : {0}.',
    'This preset exists, but this terminal can only draw: {0}.',
  ],
  [
    'Ici, Oh My Zsh ne connaît que les plugins {0} : {1} n\'est pas simulé.',
    'Here, Oh My Zsh only knows the plugins {0}: {1} is not simulated.',
  ],
  [
    'Le vrai Oh My Zsh en propose plus de 140.',
    'The real Oh My Zsh offers more than 140 of them.',
  ],
  [
    'Le vrai Oh My Zsh en propose plus de 300.',
    'The real Oh My Zsh offers more than 300 of them.',
  ],
  [
    'Ici, omz connaît theme list, theme set, theme use, plugin list, plugin enable, plugin disable et reload.',
    'Here, omz knows theme list, theme set, theme use, plugin list, plugin enable, plugin disable and reload.',
  ],
  [
    'Ici, Oh My Posh ne sait dessiner que {0} : vous voyez son thème de base.',
    'Here, Oh My Posh can only draw {0}: you see its basic theme.',
  ],
  [
    'Cette commande écrit le programme qui dessine l\'invite. Pour le lancer, ajoutez à la fin : | Invoke-Expression',
    'This command writes the program that draws the prompt. To run it, add at the end: | Invoke-Expression',
  ],
  [
    'Ici, les icônes sont déjà dessinées : pas de police à installer.',
    'Here, the icons are already drawn: no font to install.',
  ],
  [
    'Ici, oh-my-posh connaît init pwsh, config export, font install et version.',
    'Here, oh-my-posh knows init pwsh, config export, font install and version.',
  ],
  [
    '# (contenu abrégé par ce terminal d\'entraînement)',
    '# (content shortened by this practice terminal)',
  ],
  [
    'Entourez de guillemets simples le texte cherché et son remplaçant : -replace \'ancien\', \'nouveau\'.',
    'Put single quotes around the text to find and its replacement: -replace \'old\', \'new\'.',
  ],
  [
    'Ce terminal d\'entraînement ne remplace que des textes simples, sans répétition ni groupe.',
    'This practice terminal only replaces plain texts, without repetition or group.',
  ],
  [
    'Sans rien après lui, starship config ouvre le fichier dans un éditeur, que ce terminal n\'a pas. Donnez-lui une option et sa valeur.',
    'With nothing after it, starship config opens the file in an editor, which this terminal does not have. Give it an option and its value.',
  ],
  [
    'Le nom d\'une option s\'écrit module.option, par exemple directory.style.',
    'The name of an option is written module.option, for example directory.style.',
  ],
  [
    'Ce terminal ne sait pas retoucher un préréglage. Effacez ~/.config/starship.toml pour partir de vos propres réglages.',
    'This terminal cannot change a preset. Delete ~/.config/starship.toml to start from your own settings.',
  ],
  [
    'C\'est écrit, mais ce terminal ne dessine pas ce module.',
    'It is written, but this terminal does not draw this module.',
  ],
  [
    'Ici, Oh My Zsh ne connaît que {0} et les thèmes de ~/.oh-my-zsh/custom/themes : {1} n\'y est pas.',
    'Here, Oh My Zsh only knows {0} and the themes of ~/.oh-my-zsh/custom/themes: {1} is not there.',
  ],
  [
    'CONFIG PARSE ERROR : ce fichier n\'est plus un thème valide. Oh My Posh dessine son thème de base.',
    'CONFIG PARSE ERROR: this file is no longer a valid theme. Oh My Posh draws its basic theme.',
  ],
  [
    'Ce terminal ne sait dessiner que les thèmes exportés par oh-my-posh config export, avec d\'autres couleurs.',
    'This terminal can only draw the themes exported by oh-my-posh config export, with other colours.',
  ],
  [
    'Ici, oh-my-posh n\'écrit ses thèmes qu\'en JSON.',
    'Here, oh-my-posh only writes its themes in JSON.',
  ],
  [
    'Ici, oh-my-posh ne sait exporter que {0}.',
    'Here, oh-my-posh can only export {0}.',
  ],
  // Lesson « theme-perso »
  [
    'Cette écriture marcherait dans un vrai PowerShell. Ce terminal-ci ne connaît que -replace \'ancien\', \'nouveau\'.',
    'This would work in a real PowerShell. This terminal only knows -replace \'old\', \'new\'.',
  ],
  [
    'Votre format écrit le signe à la main. Pour lui donner une couleur ici, remplacez-le par le module `$character`.',
    'Your format writes the sign by hand. To give it a colour here, replace it with the `$character` module.',
  ],
  [
    'Les guillemets simples autour de l\'invite se sont perdus en route. Entourez toute la ligne de guillemets doubles, et le contenu de `PROMPT=` de guillemets simples, sans espace autour du `=`.',
    'The single quotes around the prompt got lost on the way. Put double quotes around the whole line, and single quotes around the content of `PROMPT=`, without a space around the `=`.',
  ],
  [
    'Starship est déjà allumé, avec ses couleurs d\'origine.',
    'Starship is already on, with its original colours.',
  ],
  [
    'Oh My Zsh est déjà installé, avec le thème robbyrussell.',
    'Oh My Zsh is already installed, with the robbyrussell theme.',
  ],
  [
    'Oh My Posh est déjà allumé, avec le thème jandedobbeleer.',
    'Oh My Posh is already on, with the jandedobbeleer theme.',
  ],
  [
    'La couleur est là, mais le texte se lit mal dessus. Éloignez les deux : un fond foncé avec un texte clair, ou l\'inverse.',
    'The colour is there, but the text is hard to read on it. Move the two apart: a dark background with a light text, or the opposite.',
  ],
  [
    'Le texte se lit mal sur le fond du terminal. Prenez une couleur plus claire.',
    'The text is hard to read on the background of the terminal. Take a lighter colour.',
  ],
  [
    'L\'invite n\'a plus de thème. Faites relire votre fichier de configuration.',
    'The prompt has no theme any more. Make the terminal read your configuration file again.',
  ],
  [
    'Le dossier n\'a pas encore de fond. Un fond s\'écrit `bg:`, puis `#` et six signes ; le texte, `fg:` de la même façon.',
    'The folder has no background yet. A background is written `bg:`, then `#` and six characters; the text, `fg:` in the same way.',
  ],
  [
    'Cette couleur n\'existe pas pour Starship : il l\'a ignorée sans rien dire. Un code s\'écrit `#`, puis six signes de 0 à 9 ou de a à f.',
    'This colour does not exist for Starship: it ignored it without a word. A code is written `#`, then six characters from 0 to 9 or from a to f.',
  ],
  [
    'Il manque un morceau : il faut le dossier, la branche Git et le signe, dans cet ordre.',
    'A piece is missing: the folder, the Git branch and the sign are needed, in this order.',
  ],
  [
    'Il reste deux lignes. Écrivez le format vous-même, avec seulement les trois morceaux.',
    'There are still two lines. Write the format yourself, with only the three pieces.',
  ],
  [
    'Le signe a disparu, ou n\'a pas de couleur. Il s\'écrit entre crochets, et sa couleur juste après, entre parenthèses.',
    'The sign is gone, or has no colour. It is written in square brackets, and its colour right after, in round ones.',
  ],
  [
    'Le thème doit s\'appeler `moi` : un fichier `moi.zsh-theme`, dans `~/.oh-my-zsh/custom/themes`.',
    'The theme must be called `moi`: a file `moi.zsh-theme`, in `~/.oh-my-zsh/custom/themes`.',
  ],
  [
    'Le fichier est là, mais l\'invite qu\'il dessine ne montre pas le dossier. Son code est `%1~`, et tout s\'écrit dans `PROMPT=`.',
    'The file is there, but the prompt it draws does not show the folder. Its code is `%1~`, and everything is written in `PROMPT=`.',
  ],
  [
    'L\'invite montre le dossier, mais sans fond. Le fond s\'écrit `%K{…}` et le texte `%F{…}`, avec `#` et six signes entre les accolades.',
    'The prompt shows the folder, but without background. The background is written `%K{…}` and the text `%F{…}`, with `#` and six characters between the braces.',
  ],
  [
    'Votre thème est là, mais seulement pour cette session. Oh My Zsh a une autre commande, qui l\'écrit dans votre `~/.zshrc`.',
    'Your theme is there, but only for this session. Oh My Zsh has another command, which writes it in your `~/.zshrc`.',
  ],
  [
    'Le fichier est juste. Il reste à le faire relire par Oh My Zsh.',
    'The file is right. Now make Oh My Zsh read it again.',
  ],
  [
    'La branche a été calculée trop tôt : le fichier ne contient plus `$(git_prompt_info)`, ou ne l\'a pas entre guillemets simples. Dans la commande, écrivez `\\$` devant la parenthèse.',
    'The branch was worked out too early: the file no longer holds `$(git_prompt_info)`, or does not have it in single quotes. In the command, write `\\$` before the bracket.',
  ],
  [
    'Votre thème a perdu son dossier en couleur : le fichier a été remplacé au lieu d\'être complété. Écrivez-le de nouveau, puis ajoutez la suite.',
    'Your theme lost its coloured folder: the file was replaced instead of being added to. Write it again, then add the rest.',
  ],
  [
    'La branche n\'a pas encore de couleur. `%F{…}` l\'ouvre dans le texte d\'avant, `%f` la ferme dans celui d\'après.',
    'The branch has no colour yet. `%F{…}` opens it in the text before, `%f` closes it in the text after.',
  ],
  [
    'Le thème s\'est affiché à l\'écran. Donnez-lui un fichier où s\'écrire : `~/moi.omp.json`.',
    'The theme was shown on the screen. Give it a file to be written to: `~/moi.omp.json`.',
  ],
  [
    'C\'est bien un thème, mais partez de `jandedobbeleer` : c\'est lui que les étapes suivantes recolorent.',
    'It is a theme, but start from `jandedobbeleer`: it is the one the next steps recolour.',
  ],
  [
    'Le fichier de votre thème est vide ou abîmé. Exportez-le de nouveau, puis reprenez vos couleurs.',
    'The file of your theme is empty or damaged. Export it again, then put your colours back.',
  ],
  [
    'La ligne est bien dans le profil. Il reste à le faire relire par le terminal.',
    'The line is in the profile. Now make the terminal read it again.',
  ],
  [
    'Votre fichier est lu, mais seulement jusqu\'à la fermeture du terminal. Écrivez la ligne dans votre profil.',
    'Your file is read, but only until the terminal closes. Write the line in your profile.',
  ],
  [
    'Le fichier a changé, mais Oh My Posh garde l\'ancien en mémoire. Faites relire votre profil.',
    'The file has changed, but Oh My Posh keeps the old one in memory. Make the terminal read your profile again.',
  ],
  [
    'Ce code n\'est pas une couleur : `#`, puis six signes de 0 à 9 ou de a à f. Exportez le thème de nouveau, puis recommencez.',
    'This code is not a colour: `#`, then six characters from 0 to 9 or from a to f. Export the theme again, then start over.',
  ],
  [
    'La branche a changé. Il reste le violet de votre nom.',
    'The branch has changed. The purple of your name is left.',
  ],
  [
    'Votre nom a changé. Il reste le jaune de la branche.',
    'Your name has changed. The yellow of the branch is left.',
  ],
  // Lessons « raccourcis » and « invite »
  [
    'Vos anciennes lignes ont disparu : le fichier a été remplacé au lieu d\'être complété. Remettez votre copie à sa place, puis recommencez avec la commande qui ajoute à la fin.',
    'Your old lines are gone: the file was replaced instead of being added to. Put your copy back in its place, then start again with the command that adds at the end.',
  ],
  [
    'Vos anciennes lignes ont disparu, et il n\'y a pas de copie. Cliquez sur « Réinitialiser » pour les retrouver.',
    'Your old lines are gone, and there is no copy. Click "Reset" to get them back.',
  ],
  [
    'La copie doit s\'appeler exactement `{0}`, dans votre dossier personnel.',
    'The copy must be called exactly `{0}`, in your home folder.',
  ],
  [
    'Ce raccourci marche, mais seulement jusqu\'à la fermeture du terminal. Il faut l\'écrire dans votre fichier de configuration.',
    'This shortcut works, but only until you close the terminal. You need to write it in your configuration file.',
  ],
  [
    'Des guillemets se sont perdus en route : il en faut autour de la commande, dans le fichier. Entourez toute la ligne de guillemets doubles, et la commande de guillemets simples.',
    'Some quotes got lost on the way: the command needs them around it, in the file. Put double quotes around the whole line, and single quotes around the command.',
  ],
  [
    'Ce raccourci ne marche que depuis votre dossier personnel. Pour qu\'il marche partout, le chemin doit commencer par `~/`.',
    'This shortcut only works from your home folder. For it to work everywhere, the path must start with `~/`.',
  ],
  [
    'Un alias PowerShell remplace un seul mot. Pour garder une commande et son dossier, il faut une fonction.',
    'A PowerShell alias replaces a single word. To keep a command and its folder, you need a function.',
  ],
  [
    'La ligne `pro` n\'est pas encore juste dans le fichier : relisez-la, puis ajoutez-la de nouveau. La dernière ligne écrite gagne.',
    'The `pro` line is not right yet in the file: read it again, then add it once more. The last line written wins.',
  ],
  [
    'Le terminal ne connaît pas encore `pro` : relisez d\'abord votre fichier de configuration.',
    'The terminal does not know `pro` yet: read your configuration file again first.',
  ],
  [
    'Vous y êtes, mais sans votre raccourci. Tapez simplement son nom.',
    'You are there, but without your shortcut. Just type its name.',
  ],
  [
    'L\'invite a changé, mais elle ne montre pas encore seulement le nom du dossier, suivi de ` > `. Comparez votre ligne avec la liste des codes.',
    'The prompt changed, but it does not show only the name of the folder followed by ` > ` yet. Compare your line with the list of codes.',
  ],
  [
    'L\'invite montre le chemin entier. Cherchez dans la liste celui qui ne garde que le dernier dossier.',
    'The prompt shows the whole path. Look in the list for the one that keeps only the last folder.',
  ],
  [
    'Le nom du dossier n\'a pas encore sa couleur. Placez le code de la couleur juste avant lui.',
    'The name of the folder does not have its colour yet. Put the code of the colour just before it.',
  ],
  [
    'La couleur déborde sur ce que vous tapez : il manque le code qui remet la couleur normale, juste après le nom du dossier.',
    'The colour spills over what you type: the code that brings the normal colour back is missing, just after the name of the folder.',
  ],
  [
    'Le nom du dossier se trouve entre `\\[` et `\\]` : bash croit qu\'il ne prend pas de place. Fermez `\\]` juste après chaque code de couleur.',
    'The name of the folder stands between `\\[` and `\\]`: bash believes that it takes no room. Close `\\]` right after each colour code.',
  ],
  [
    'Il manque le début de la ligne : le mot qui dit au terminal « ceci est un raccourci ». Relisez l\'exemple avec `gs`.',
    'The start of the line is missing: the word that tells the terminal "this is a shortcut". Read the example with `gs` again.',
  ],
  [
    "Ce terminal d'entraînement s'arrête là : la ligne lance trop de commandes.",
    'This practice terminal stops here: the line runs too many commands.',
  ],
  [
    'La couleur est bonne, mais bash compte ces codes comme du texte visible : une longue commande s\'afficherait mal. Entourez chaque code de couleur de `\\[` et `\\]`.',
    'The colour is right, but bash counts these codes as visible text: a long command would be shown badly. Put each colour code between `\\[` and `\\]`.',
  ],
  [
    'La ligne est dans le fichier, mais ses guillemets se sont perdus. Entourez toute la ligne de guillemets doubles, et l\'invite de guillemets simples, puis ajoutez-la de nouveau.',
    'The line is in the file, but its quotes got lost. Put double quotes around the whole line, and single quotes around the prompt, then add it again.',
  ],
  [
    'PowerShell a calculé l\'invite avant de l\'écrire : le fichier contient un texte figé. Entourez toute la ligne de guillemets simples, puis ajoutez-la de nouveau.',
    'PowerShell worked out the prompt before writing it: the file holds a frozen text. Put single quotes around the whole line, then add it again.',
  ],
  [
    'L\'invite écrite dans le fichier n\'est pas celle de l\'étape précédente. Rappelez-la avec la flèche ↑, puis ajoutez-la de nouveau : la dernière ligne écrite gagne.',
    'The prompt written in the file is not the one of the previous step. Bring it back with the ↑ arrow, then add it again: the last line written wins.',
  ],
  [
    'La ligne de votre invite n\'est plus dans le fichier. Ajoutez-la de nouveau, puis relisez le fichier.',
    'The line of your prompt is no longer in the file. Add it again, then read the file again.',
  ],
  [
    'Vos anciennes lignes ont disparu : le fichier a été remplacé au lieu d\'être complété. Cliquez sur « Réinitialiser » pour les retrouver.',
    'Your old lines are gone: the file was replaced instead of being added to. Click "Reset" to get them back.',
  ],
  [
    'L\'archive `affiches.zip` existe, mais il y manque des images du dossier `affiches`. Refaites-la avec le dossier entier.',
    'The archive `affiches.zip` exists, but images of the `affiches` folder are missing from it. Make it again with the whole folder.',
  ],
  [
    'Les fichiers sont sortis de l\'archive, mais pas dans `voyage`. Recommencez en donnant ce nom de dossier.',
    'The files came out of the archive, but not into `voyage`. Try again, giving this folder name.',
  ],
  [
    'Ce terminal d\'entraînement s\'arrête à {0} noms pour unzip.',
    'This practice terminal stops at {0} names for unzip.',
  ],
  [
    'L\'archive `Downloads/voyage.zip` n\'est plus là. Cliquez sur « Réinitialiser » pour la retrouver.',
    'The archive `Downloads/voyage.zip` is gone. Click "Reset" to get it back.',
  ],
  [
    'L\'archive ne contient que le dossier, vide. Il manque l\'option qui prend aussi son contenu.',
    'The archive only contains the folder, empty. The option that also takes its content is missing.',
  ],
  [
    'Les images sont dans l\'archive, mais sans leur dossier. Donnez le dossier `affiches` lui-même à la commande.',
    'The images are in the archive, but without their folder. Give the `affiches` folder itself to the command.',
  ],
  [
    'Les fichiers se sont répandus dans le dossier où vous êtes : cette archive n\'a pas de dossier à elle. Recommencez en indiquant le dossier `voyage`.',
    'The files scattered in the folder you are in: this archive has no folder of its own. Try again, giving the `voyage` folder.',
  ],
  [
    'Cette commande a extrait les fichiers. Pour cette étape, affichez seulement la liste.',
    'This command extracted the files. For this step, only display the list.',
  ],
  [
    'Un fichier à garder a disparu de `Downloads`, et il n\'y a pas de corbeille ici. Cliquez sur « Réinitialiser » pour repartir du début.',
    'A file to keep has disappeared from `Downloads`, and there is no Trash or Recycle Bin here. Click "Reset" to start again.',
  ],
  [
    'C\'est le total de `Downloads`. Pour trouver le coupable, il faut la taille de chacun de ses dossiers.',
    'This is the total of `Downloads`. To find the culprit, you need the size of each of its folders.',
  ],
  [
    'Voilà la taille d\'un dossier, mais ce n\'est pas le plus lourd. Mesurez aussi les autres.',
    'That is the size of one folder, but not the heaviest one. Measure the others too.',
  ],
  [
    'Le fichier n\'est plus dans son dossier, mais il est toujours sur le disque, ailleurs ou dans une archive : il prend autant de place qu\'avant.',
    'The file is no longer in its folder, but it is still on the disk, elsewhere or in an archive: it takes as much room as before.',
  ],
  [
    'zip attend le nom de l\'archive à créer, puis ce qu\'elle doit contenir.',
    'zip expects the name of the archive to create, then what it must contain.',
  ],
  ['unzip attend le nom de l\'archive à ouvrir.', 'unzip expects the name of the archive to open.'],
  [
    'Ce fichier existe déjà : unzip demande quoi faire. Ce terminal ne pose pas la question et ne remplace rien. Extrayez dans un autre dossier avec -d, ou remplacez avec -o.',
    'This file already exists: unzip asks what to do. This terminal does not ask the question and replaces nothing. Extract into another folder with -d, or replace with -o.',
  ],
  [
    'Compress-Archive: indiquez ce qu\'il faut archiver (-Path) et le nom de l\'archive (-DestinationPath).',
    'Compress-Archive: say what to archive (-Path) and the name of the archive (-DestinationPath).',
  ],
  [
    'Compress-Archive: dans ce terminal d\'entraînement, l\'archive doit finir par .zip (reçu : {0}).',
    'Compress-Archive: in this practice terminal, the archive must end in .zip (received: {0}).',
  ],
  ['Expand-Archive: indiquez l\'archive à ouvrir (-Path).', 'Expand-Archive: say which archive to open (-Path).'],
  ['Expand-Archive: {0} n\'est pas une archive zip.', 'Expand-Archive: {0} is not a zip archive.'],
  ['Étape {0}/{1} : {2}', 'Step {0}/{1}: {2}'],
  ['✓ Exercice réussi ! {0}', '✓ Exercise passed! {0}'],
  ['✓ Étape {0}/{1} réussie.', '✓ Step {0}/{1} passed.'],
  ['✓ Étapes {0} à {1} sur {2} réussies.', '✓ Steps {0} to {1} of {2} passed.'],

  ['Dépôt Git prêt dans ~/projets (initialisé, aucun commit ; un .gitignore protège déjà .env).', 'Git repository ready in ~/projets (initialised, no commit; a .gitignore already protects .env).'],
  ['Dépôt Git prêt dans ~/projets (branche main, 1 commit).', 'Git repository ready in ~/projets (main branch, 1 commit).'],
  ['Dépôt Git prêt dans ~/projets (1 commit, puis une ligne de README.md modifiée).', 'Git repository ready in ~/projets (1 commit, then one line of README.md changed).'],
  ['Dépôt Git prêt dans ~/projets (vous êtes sur main ; la branche {0} a un commit d\'avance).', 'Git repository ready in ~/projets (you are on main; the {0} branch is one commit ahead).'],
  [
    'Dépôt Git prêt dans ~/projets (vous êtes sur main ; main et {0} ont chacune changé le titre de index.html).',
    'Git repository ready in ~/projets (you are on main; main and {0} have each changed the title of index.html).',
  ],
  ['Dépôt Git prêt dans ~/projets (main envoyée sur GitHub et suivie).', 'Git repository ready in ~/projets (main pushed to GitHub and tracked).'],
  [
    'Dépôt Git prêt dans ~/projets (main envoyée sur GitHub et suivie ; depuis, une collègue a poussé un commit).',
    'Git repository ready in ~/projets (main pushed to GitHub and tracked; since then, a colleague has pushed a commit).',
  ],
  [
    'Dépôt Git prêt dans ~/projets (main envoyée sur GitHub et suivie ; un workflow ci.yml attend à la racine, pas encore suivi).',
    'Git repository ready in ~/projets (main pushed to GitHub and tracked; a ci.yml workflow waits at the root, not tracked yet).',
  ],
  ['Votre profil PowerShell ($PROFILE) existe déjà.', 'Your PowerShell profile ($PROFILE) already exists.'],
  ['Un dossier ~/.ssh (simulé) contient une paire de clés.', 'A ~/.ssh folder (simulated) contains a key pair.'],
  [
    'Quatre listes en désordre dans Documents : prenoms.txt, scores.txt, courses.txt et depenses.txt.',
    'Four untidy lists in Documents: prenoms.txt, scores.txt, courses.txt and depenses.txt.',
  ],
  [
    'Deux listes avec des répétitions dans Documents : votes.txt et visites.txt.',
    'Two lists with repetitions in Documents: votes.txt and visites.txt.',
  ],
  [
    'Deux longs textes dans Documents : guide-gite.txt et carnet-velo.txt.',
    'Two long texts in Documents: guide-gite.txt (a holiday home) and carnet-velo.txt (a bicycle trip).',
  ],
  [
    'Le carnet `Documents/carnet-velo.txt` n\'est plus celui du départ. Cliquez sur « Réinitialiser » pour le retrouver.',
    'The diary `Documents/carnet-velo.txt` is no longer the starting one. Click "Reset" to get it back.',
  ],
  [
    'Tout le carnet est passé d\'un coup, et le début est déjà loin. Ouvrez-le avec la commande qui s\'arrête à chaque écran.',
    'The whole diary went by at once, and its beginning is already far away. Open it with the command that stops at each screen.',
  ],
  [
    'Vous savez ouvrir un texte page par page. Il reste à le faire avec le bon fichier : le carnet, `Documents/carnet-velo.txt`.',
    'You can open a text page by page. Now do it with the right file: the diary, `Documents/carnet-velo.txt`.',
  ],
  [
    'La ville est la bonne, mais vous avez créé un fichier. Supprimez-le, puis créez un dossier du même nom.',
    'The town is the right one, but you created a file. Delete it, then create a folder with the same name.',
  ],
  [
    'À {0}, le vélo roulait encore. Rouvrez le carnet et cherchez la ligne qui parle de la panne.',
    'In {0}, the bicycle was still running. Open the diary again and look for the line about the breakdown ("panne").',
  ],
  [
    'Deux tableaux dans Documents : contacts.csv et stock.csv.',
    'Two tables in Documents: contacts.csv and stock.csv.',
  ],
  [
    'Dans Documents : deux listes de présence (lundi.txt, mardi.txt) et trois fichiers de réglages (config-avant.txt, config-apres.txt, config-copie.txt).',
    'In Documents: two attendance lists (lundi.txt for Monday, mardi.txt for Tuesday) and three settings files (config-avant.txt, config-apres.txt, config-copie.txt).',
  ],
  [
    'Le fichier du mois est arrivé : Documents/ventes.csv.',
    'The file of the month has arrived: Documents/ventes.csv.',
  ],
  [
    'Le fichier `Documents/{0}` n\'est plus celui du départ. Cliquez sur « Réinitialiser » pour le retrouver.',
    'The file `Documents/{0}` is no longer the starting one. Click "Reset" to get it back.',
  ],
  [
    'Ici, 60 passe avant 230 : le tri compare les caractères un à un, et 6 vient après 2. Demandez un tri par nombre.',
    'Here, 60 comes before 230: the sort compares characters one by one, and 6 comes after 2. Ask for a sort by number.',
  ],
  [
    'Ces montants sont triés comme du texte : 9 passe avant 230. Demandez un tri par nombre.',
    'These amounts are sorted as text: 9 comes before 230. Ask for a sort by number.',
  ],
  [
    'Les villes se répètent encore : les lignes identiques ne sont fusionnées que si elles se suivent. Il manque une étape avant.',
    'The cities still repeat: identical lines are only merged when they follow each other. One step is missing before.',
  ],
  [
    'Les comptes sont bons. Il reste à les classer, du plus grand au plus petit.',
    'The counts are right. They still have to be ranked, from largest to smallest.',
  ],
  [
    'Vous avez déjà les comptes. Pour cette étape, affichez les villes seules, chacune une fois.',
    'You already have the counts. For this step, display the cities alone, each one once.',
  ],
  [
    'Une même ville revient sur plusieurs lignes : rapprochez les lignes identiques avant de compter.',
    'The same city comes up on several lines: bring identical lines together before counting.',
  ],
  [
    'Le séparateur est bon, mais il reste plusieurs colonnes. Cette étape n\'en demande qu\'une.',
    'The separator is right, but several columns are left. This step asks for only one.',
  ],
  [
    'Pour le shell, un `;` sans apostrophes termine la commande. Mettez le séparateur entre apostrophes.',
    'For the shell, a `;` without quotes ends the command. Put the separator between quotes.',
  ],
  [
    'Les lignes sortent entières : le séparateur demandé n\'est pas dans ce fichier. Regardez ce qui sépare les colonnes de `stock.csv`.',
    'The lines come out whole: the separator you asked for is not in this file. Look at what separates the columns of `stock.csv`.',
  ],
  [
    'C\'est la bonne colonne. Il reste la ligne de titre, `quantite`, à laisser de côté.',
    'This is the right column. The title line, `quantite`, still has to be left aside.',
  ],
  [
    'PowerShell a comparé les deux noms, pas les contenus. Chaque fichier doit d\'abord être lu, entre parenthèses.',
    'PowerShell compared the two names, not the contents. Each file must first be read, between parentheses.',
  ],
  [
    'Vérifiez les fichiers comparés : cette étape porte sur `config-avant.txt` et `config-copie.txt`.',
    'Check the files you compare: this step is about `config-avant.txt` and `config-copie.txt`.',
  ],
  [
    'La ligne de titre est encore là : elle fausserait les comptes. Commencez à la deuxième ligne.',
    'The title line is still there: it would distort the counts. Start at the second line.',
  ],
  [
    'Ce terminal d\'entraînement simule ForEach-Object sur des textes, des nombres et des fichiers (Get-ChildItem), pas sur ces objets-là.',
    'This practice terminal simulates ForEach-Object on texts, numbers and files (Get-ChildItem), not on these objects.',
  ],
  [
    'Ce terminal d\'entraînement simule Sort-Object avec un bloc simple, sur des lignes de texte : { [int]$_ }, { $_.Length } ou { [int]$_.Split(\',\')[1] }.',
    'This practice terminal simulates Sort-Object with a simple block, on lines of text: { [int]$_ }, { $_.Length } or { [int]$_.Split(\',\')[1] }.',
  ],
  ['Le dossier Downloads est en désordre : factures, photos et notes mélangées.', 'The downloads folder is a mess: invoices, photos and notes all mixed up.'],
  [
    'Un dossier ~/.ssh (simulé) contient une paire de clés. La clé privée y est lisible par tout le monde.',
    'A ~/.ssh folder (simulated) contains a key pair. Its private key can be read by everyone.',
  ],
  ['Le script projets/script.sh a perdu son droit d\'exécution.', 'The script projets/script.sh has lost its right to execute.'],
  ['Un serveur python3 oublié tourne dans ce terminal.', 'A forgotten python3 server is running in this terminal.'],
  ['Le fichier Documents/rapport.txt appartient à root.', 'The file Documents/rapport.txt belongs to root.'],
  ['Le dossier /usr contient les programmes du système : à auditer.', 'The /usr folder holds the system programs: audit them.'],
  ['Le compte alice partage ce serveur avec vous.', 'The alice account shares this server with you.'],
  [
    'Vous êtes connecté à la machine à auditer, avec l\'autorisation écrite de son propriétaire.',
    'You are logged in to the machine under audit, with its owner\'s written permission.',
  ],
  ['Le site web du client est dans /var/www/site : à auditer.', 'The client\'s web site is in /var/www/site: audit it.'],
  ['Le site web du client est dans le dossier site : à auditer.', 'The client\'s web site is in the site folder: audit it.'],
];

/**
 * Warnings and restarts of the exercises in steps (`warn` and `restart` in
 * data/curriculum.ts). « Réinitialiser » is the button above the terminal:
 * its English name comes from APP_COPY.en.lesson.reset ("Reset").
 */
const STEP_FEEDBACK: Entry[] = [
  ...MISSION_TERMINAL,
  ...VERIFIER_TERMINAL,
  ...HACKED_PC_TERMINAL,
  ...WORKSHOP_CASE_TERMINAL,
  ...GIT_TEAM_TERMINAL,
  // Module « Dépanner un poste »
  [
    'Il manque le début : le nom du service s\'écrit après `system/`.',
    'The start is missing: the name of the service is written after `system/`.',
  ],
  [
    'Le fichier a changé de place, mais il pèse toujours autant : le disque est encore plein.',
    'The file changed places, but it weighs just as much: the disk is still full.',
  ],
  [
    'L\'imprimante s\'est de nouveau arrêtée : relancez son service avant d\'écrire que tout marche.',
    'The printer stopped again: start its service again before writing that everything works.',
  ],
  [
    'Le nombre de jours n\'y est pas encore. Relisez la durée affichée : les jours viennent en premier.',
    'The number of days is not there yet. Read the duration shown again: the days come first.',
  ],
  [
    'La mémoire totale n\'y est pas encore : donnez-la en gigaoctets, arrondie.',
    'The total memory is not there yet: give it in gigabytes, rounded.',
  ],
  [
    'Votre fiche compte en semaines. Donnez le total en jours : une semaine en vaut 7.',
    'Your sheet counts in weeks. Give the total in days: a week is worth 7 of them.',
  ],
  [
    'Le système refuse : seul un administrateur relance un service. Recommencez avec `sudo` devant.',
    'The system refuses: only an administrator starts a service again. Try again with `sudo` in front.',
  ],
  [
    'Windows refuse de démarrer un service **désactivé**. Changez d\'abord son type de démarrage, puis démarrez-le.',
    'Windows refuses to start a **disabled** service. First change its startup type, then start it.',
  ],
  [
    'Ce nom n\'est pas celui du service. Retrouvez le nom exact dans la liste ou dans la théorie.',
    'This name is not that of the service. Find the exact name in the list or in the theory.',
  ],
  [
    'Il manque le programme qui occupait le processeur : donnez son nom.',
    'The program that kept the processor busy is missing: give its name.',
  ],
  [
    'Il manque ce qui remplissait le disque.',
    'What was filling the disk is missing.',
  ],
  [
    'Il manque ce que vous avez fait pour l\'impression.',
    'What you did for the printing is missing.',
  ],
  [
    'Un fichier à garder a disparu : le travail de la comptabilité est dans `budget`, et `archives` contient un mot d\'explication. Cliquez sur « Réinitialiser » pour retrouver le poste.',
    'A file to keep has disappeared: the work of the accounting department is in `budget`, and `archives` holds a note that explains. Click "Reset" to get the computer back.',
  ],
  [
    'Vous avez aussi arrêté le tableur ou le navigateur : la personne y travaillait. Cliquez sur « Réinitialiser » pour retrouver le poste.',
    'You also stopped the spreadsheet or the browser: the person was working in it. Click "Reset" to get the computer back.',
  ],
  [
    'Il tourne, mais il ne reviendra pas au prochain démarrage : Nadia vous rappellera demain matin.',
    'It is running, but it will not come back at the next start: Nadia will call you again tomorrow morning.',
  ],
  [
    'Il démarrera tout seul demain, mais il est encore arrêté maintenant.',
    'It will start by itself tomorrow, but it is still stopped now.',
  ],
  [
    'Nadia ne lira pas le résultat d\'une commande. Recommencez le fichier avec vos propres phrases.',
    'Nadia will not read the output of a command. Start the file again with your own sentences.',
  ],
  [
    'Le nom ne donne rien : c\'est bien le symptôme. Mais où est la coupure ? Commencez par la machine la plus proche, avec son adresse.',
    'The name gives nothing: that is indeed the symptom. But where is the cut? Start with the nearest machine, with its address.',
  ],
  [
    'Vous avez testé un nom : il faut le DNS pour le traduire. Testez une adresse, écrite en chiffres.',
    'You tested a name: the DNS is needed to translate it. Test an address, written in digits.',
  ],
  [
    'Vous interrogez toujours le serveur du poste, et il se tait. Ajoutez l\'adresse d\'un autre serveur à la fin de la commande.',
    'You are still asking the server of the computer, and it stays silent. Add the address of another server at the end of the command.',
  ],
  [
    'Cette adresse est celle de la passerelle, et elle répond. Cherchez le serveur qui se tait.',
    'This address is that of the gateway, and it answers. Look for the server that stays silent.',
  ],
  [
    'Ce n\'est pas l\'adresse du serveur DNS de ce poste. La théorie dit où la lire.',
    'This is not the address of the DNS server of this computer. The theory says where to read it.',
  ],
  [
    'Sans les droits d\'administrateur, vous ne voyez que vos propres programmes. Recommencez avec `sudo` devant.',
    'Without administrator rights, you only see your own programs. Try again with `sudo` in front.',
  ],
  [
    'Le service est de nouveau arrêté. Relancez-le, puis affichez son état.',
    'The service is stopped again. Start it again, then show its state.',
  ],
  // Module « Sécurité réseau »
  [
    'Pour le système, une majuscule change le nom. Le fichier attendu s\'appelle `{0}`, tout en minuscules.',
    'For the system, a capital letter changes the name. The expected file is called `{0}`, all in lower case.',
  ],
  [
    'Votre règle bloque aussi SSH ou le site. Retirez-la avec `Remove-NetFirewallRule`, puis bloquez un seul port.',
    'Your rule also blocks SSH or the website. Remove it with `Remove-NetFirewallRule`, then block a single port.',
  ],
  [
    'C\'est l\'adresse du poste de Claire. Elle cherche celle de **ce** serveur.',
    'That is the address of Claire\'s computer. She is looking for the one of **this** server.',
  ],
  [
    'La clé est à l\'écran, pas encore dans `cles.txt`. Envoyez-la dans le fichier avec une redirection.',
    'The key is on the screen, not yet in `cles.txt`. Send it into the file with a redirection.',
  ],
  [
    'Ce serveur ne montre qu\'un type de clé : celui de la théorie.',
    'This server shows only one type of key: the one in the theory.',
  ],
  [
    'Vous êtes sur le serveur du Fournil des Dunes. Il est branché au réseau de la boutique et à un VPN.',
    'You are on the server of the Fournil bakery. It is plugged into the network of the shop and into a VPN.',
  ],
  [
    'Vous êtes sur le serveur du Fournil des Dunes. Seuls le site (443) et SSH (22) doivent se voir de l\'extérieur.',
    'You are on the server of the bakery. Only the website (443) and SSH (22) should be seen from outside.',
  ],
  [
    'Un client du Fournil des Dunes vous transmet un message étrange : il est dans courriel.txt.',
    'A customer of the bakery forwards you a strange message: it is in courriel.txt.',
  ],
  [
    'L\'administratrice du Fournil vous a dicté les empreintes de ses deux serveurs : elles sont dans fiche.txt.',
    'The administrator of the bakery dictated the fingerprints of her two servers to you: they are in fiche.txt.',
  ],
  [
    'Vous êtes connecté en SSH au serveur du Fournil : site sur 443, SSH sur 22, et une base de données sur 5432.',
    'You are connected over SSH to the server of the bakery: website on 443, SSH on 22, and a database on 5432.',
  ],
  [
    'Ce MacBook du Fournil part demain en salon professionnel, sur un Wi-Fi public.',
    'This MacBook of the bakery leaves tomorrow for a trade show, on a public Wi-Fi.',
  ],
  [
    'Sur ce PC du Fournil, un installateur a ouvert la base de données (port 5432) à tout le réseau.',
    'On this computer of the bakery, an installer opened the database (port 5432) to the whole network.',
  ],
  [
    'Vous êtes sur le serveur de la Librairie du Port. La fiche des empreintes et deux courriels suspects sont dans votre dossier.',
    'You are on the server of the bookshop. The sheet of fingerprints and two suspicious emails are in your folder.',
  ],
  [
    'Un constat déjà écrit n\'est plus dans le fichier : `>` remplace tout. Réécrivez ce qui manque, puis ajoutez la suite avec `>>`.',
    'A finding you already wrote is no longer in the file: `>` replaces everything. Write what is missing again, then add the rest with `>>`.',
  ],
  [
    'Le fichier contient tout le résultat d\'une commande. Un constat tient en une ligne : recommencez avec la réponse seulement.',
    'The file holds the whole output of a command. A finding fits on one line: start again with the answer only.',
  ],
  [
    'Ce fichier n\'est pas dans votre dossier personnel. Revenez-y, puis écrivez `{0}` là.',
    'This file is not in your home folder. Go back there, then write `{0}` there.',
  ],
  [
    '`127.0.0.1` désigne toujours la machine sur laquelle on se trouve. Chez Claire, ce serait son propre poste.',
    '`127.0.0.1` always means the machine you are on. For Claire, that would be her own computer.',
  ],
  [
    'Cette adresse est celle du VPN : Claire n\'y est pas branchée. Comparez les trois premiers nombres avec les siens, et ne gardez que la bonne adresse.',
    'This is the address of the VPN: Claire is not on it. Compare the first three numbers with hers, and keep only the right address.',
  ],
  [
    'Cette adresse est celle de la passerelle, pas celle de ce serveur.',
    'This is the address of the gateway, not of this server.',
  ],
  [
    'Des noms à la place des numéros : ajoutez l\'option qui garde les chiffres.',
    'Names instead of numbers: add the option that keeps the digits.',
  ],
  [
    'Il manque des ports. Demandez ceux qui **attendent**, pas les connexions en cours.',
    'Some ports are missing. Ask for those that **wait**, not for the current connections.',
  ],
  [
    'Vous ne voyez que vos propres programmes. Recommencez avec les droits d\'administrateur.',
    'You only see your own programs. Try again with administrator rights.',
  ],
  [
    'La base de données écoute sur `127.0.0.1` : seule la machine peut l\'atteindre. Cherchez un port visible de partout, et ne gardez que lui.',
    'The database listens on `127.0.0.1`: only the machine can reach it. Look for a port seen from everywhere, and keep only that one.',
  ],
  [
    'Ce port est ouvert exprès : c\'est le site, ou la porte des administrateurs. Ne gardez que l\'intrus.',
    'This port is open on purpose: it is the website, or the administrators\' door. Keep only the odd one out.',
  ],
  [
    'C\'est bien lui. Écrivez le nom du programme en entier, comme le système l\'affiche.',
    'That is the one. Write the full name of the program, as the system shows it.',
  ],
  [
    'Le nom manque : ce programme appartient à un autre compte. Il faut les droits d\'administrateur.',
    'The name is missing: this program belongs to another account. You need administrator rights.',
  ],
  [
    'C\'est le domaine de la théorie. Interrogez celui de l\'expéditeur.',
    'This is the domain of the theory. Question the one of the sender.',
  ],
  [
    'Vous avez bien interrogé le domaine, mais pas le bon type de fiche. Relisez les trois types de la théorie.',
    'You questioned the right domain, but not the right type of record. Read the three types of the theory again.',
  ],
  [
    'Vérifiez le nom du domaine, lettre par lettre.',
    'Check the name of the domain, letter by letter.',
  ],
  [
    'C\'est une copie du message. Un verdict tient en une ligne : gardez seulement l\'adresse.',
    'This is a copy of the message. A verdict fits on one line: keep only the address.',
  ],
  [
    'Cette adresse est justement celle qui a le droit d\'écrire. Cherchez d\'où vient **ce** message, et ne gardez que cette adresse.',
    'This address is precisely the one allowed to write. Look for where **this** message comes from, and keep only that address.',
  ],
  [
    'Vous avez écrit le vrai domaine. Regardez de près le dernier caractère avant le point, dans le lien.',
    'You wrote the real domain. Look closely at the last character before the dot, in the link.',
  ],
  [
    'Il n\'y a qu\'une clé dans `cles.txt`. Ajoutez celle de l\'autre serveur, sans effacer la première.',
    'There is only one key in `cles.txt`. Add the one of the other server, without erasing the first.',
  ],
  [
    'Ne vous connectez pas encore : c\'est justement ce qu\'il faut vérifier avant.',
    'Do not log in yet: this is precisely what must be checked first.',
  ],
  [
    'Le fichier `cles.txt` n\'a plus les deux clés. Récupérez-les à nouveau.',
    'The file `cles.txt` no longer has both keys. Fetch them again.',
  ],
  [
    'Un seul des deux ment : ne gardez que celui-là.',
    'Only one of the two is lying: keep only that one.',
  ],
  [
    'Celui-ci est honnête : son empreinte est la même que sur la fiche. Regardez l\'autre.',
    'This one is honest: its fingerprint is the same as on the sheet. Look at the other one.',
  ],
  [
    'C\'est le bon. Écrivez son nom complet, comme sur la fiche.',
    'That is the one. Write its full name, as on the sheet.',
  ],
  [
    'Il faut les droits d\'administrateur, même pour lire : `sudo` devant la commande, à chaque fois.',
    'You need administrator rights, even to read: `sudo` in front of the command, every time.',
  ],
  [
    'Lire est permis à tous. Pour changer un réglage, il faut les droits d\'administrateur.',
    'Anyone may read. To change a setting, you need administrator rights.',
  ],
  [
    'Le pare-feu est allumé, mais il manque la règle de SSH ou celle du site. Sur un vrai serveur, vous seriez peut-être déjà dehors. Ajoutez vite ce qui manque.',
    'The firewall is on, but the rule of SSH or of the website is missing. On a real server, you might already be locked out. Add what is missing, quickly.',
  ],
  [
    'Les règles se préparent. Il en faut une pour SSH (22) **et** une pour le site en HTTPS (443).',
    'The rules are getting ready. You need one for SSH (22) **and** one for the website over HTTPS (443).',
  ],
  [
    'La règle créée ne bloque pas ce port. Vérifiez le port, le protocole, le sens `Inbound` et l\'action `Block`.',
    'The rule you created does not block this port. Check the port, the protocol, the `Inbound` direction and the `Block` action.',
  ],
  [
    'Le pare-feu est de nouveau éteint : rallumez-le.',
    'The firewall is off again: turn it back on.',
  ],
  [
    'Il manque à nouveau la règle de SSH ou celle du site.',
    'The rule of SSH or of the website is missing again.',
  ],
  [
    'Le pare-feu est allumé, mais une règle ou le réglage par défaut laisse encore passer la base de données. Relisez les règles, puis retirez celle de trop.',
    'The firewall is on, but a rule or the default setting still lets the database through. Read the rules again, then remove the one too many.',
  ],
  [
    'La protection n\'est plus complète. Refaites l\'étape précédente, puis relisez.',
    'The protection is no longer complete. Do the previous step again, then read once more.',
  ],
  [
    'Ce service écoute sur `127.0.0.1` : il est à l\'abri. Cherchez celui que tout le monde peut atteindre, et ne gardez que lui.',
    'This service listens on `127.0.0.1`: it is safe. Look for the one everybody can reach, and keep only that one.',
  ],
  [
    'Ce port est ouvert exprès. Ne gardez que l\'intrus.',
    'This port is open on purpose. Keep only the odd one out.',
  ],
  [
    'L\'empreinte de la caisse est la bonne. Ne gardez que le serveur qui ne correspond pas.',
    'The fingerprint of the checkout server is the right one. Keep only the server that does not match.',
  ],
  [
    'Cette adresse a le droit d\'écrire : elle est dans la liste du domaine. Ne gardez que l\'autre.',
    'This address may write: it is in the list of the domain. Keep only the other one.',
  ],
  [
    'Un des deux réglages est fait. Il manque l\'autre.',
    'One of the two settings is done. The other is missing.',
  ],
  [
    'Le port n\'est pas encore bloqué. Il faut une règle active, en entrée, en TCP, sur ce port, avec l\'action `Block`.',
    'The port is not blocked yet. You need an active rule, inbound, over TCP, on this port, with the `Block` action.',
  ],
  [
    'Le pare-feu est allumé, mais SSH ou le site est coupé. Ajoutez vite la règle qui manque.',
    'The firewall is on, but SSH or the website is cut off. Add the missing rule, quickly.',
  ],
  [
    'Une règle ou le réglage par défaut laisse encore passer ce port. Relisez les règles.',
    'A rule or the default setting still lets this port through. Read the rules again.',
  ],
  [
    'Les règles se préparent, mais le pare-feu est encore éteint.',
    'The rules are getting ready, but the firewall is still off.',
  ],
  [
    'Ce compte n\'est pas le bon : l\'étape parle de `deploy`.',
    'This is not the right account: the step is about `deploy`.',
  ],
  [
    'Le classement est bon, mais il manque des adresses : affichez-les toutes.',
    'The ranking is right, but addresses are missing: show them all.',
  ],
  [
    'Ce fichier est dans le dossier `journaux`. Revenez dans votre dossier personnel, puis écrivez-le là.',
    'This file is in the folder `journaux`. Go back to your home folder, then write it there.',
  ],
  [
    'C\'est une copie du journal. Un rapport donne des faits : recommencez la note avec l\'adresse seulement.',
    'This is a copy of the log. A report gives facts: start the note again with the address only.',
  ],
  [
    'Il manque l\'empreinte de l\'autre journal.',
    'The fingerprint of the other log is missing.',
  ],
  [
    'Le journal vous cache les lignes des autres comptes : recommencez avec les droits d\'administrateur.',
    'The log hides the lines of the other accounts from you: start again with administrator rights.',
  ],
  [
    'Aucune ligne : vérifiez le nom du service.',
    'No line: check the name of the service.',
  ],
  [
    'Vous voyez aussi des lignes moins graves. Choisissez le niveau des erreurs, un cran au-dessus de `warning`.',
    'You also see less serious lines. Choose the level of errors, one step above `warning`.',
  ],
  [
    'Le tableau coupe le message. Demandez le détail en liste pour voir l\'adresse d\'origine.',
    'The table cuts the message. Ask for the details as a list to see the address of origin.',
  ],
  [
    'Vous voyez tous les comptes. Ajoutez le nom de celui qui vous intéresse.',
    'You see all the accounts. Add the name of the one you are interested in.',
  ],
  [
    'Le fichier existe, mais il ne contient pas tout l\'historique de `deploy` : la connexion de la nuit et les précédentes, avec leurs adresses. Enregistrez le résultat de l\'étape précédente.',
    'The file exists, but it does not hold the whole history of `deploy`: the login of the night and the ones before, with their addresses. Save the result of the previous step.',
  ],
  [
    'Le fichier `journaux/{0}` a changé ou disparu. Cliquez sur « Réinitialiser » : dans une vraie enquête, on travaille toujours sur une copie.',
    'The file `journaux/{0}` changed or is gone. Click "Reset": in a real investigation, you always work on a copy.',
  ],
  [
    'Les lignes sont là, mais vous n\'allez pas les compter à la main : demandez le nombre à la commande.',
    'The lines are there, but you are not going to count them by hand: ask the command for the number.',
  ],
  [
    'Vous comptez aussi la connexion réussie. Gardez d\'abord les échecs seulement.',
    'You are also counting the successful login. First keep the failures only.',
  ],
  [
    'Les comptes sont justes. Il manque le classement : le plus grand nombre doit être en haut.',
    'The counts are right. The ranking is missing: the largest number must be at the top.',
  ],
  [
    '`uniq` ne réunit que des lignes voisines : triez avant de compter, et ne gardez que l\'adresse.',
    '`uniq` only merges lines that are next to each other: sort before you count, and keep only the address.',
  ],
  [
    'La preuve est peut-être dans ces lignes, mais elle doit être seule : combinez deux filtres.',
    'The proof may be in these lines, but it must stand alone: combine two filters.',
  ],
  [
    'Il reste des pages introuvables (404) : ajoutez un filtre sur le code de réponse.',
    'Pages that were not found (404) remain: add a filter on the response code.',
  ],
  [
    '`{0}` ne contient pas encore toute la décision : le nom du fichier à chercher, puis les deux réponses, `OK` et `ABSENT`.',
    '`{0}` does not hold the whole decision yet: the name of the file to look for, then the two answers, `OK` and `ABSENT`.',
  ],
  [
    'Il répond `OK` alors que le fichier n\'existe pas : les deux réponses sont inversées. Réécrivez le script.',
    'It answers `OK` although the file does not exist: the two answers are swapped. Rewrite the script.',
  ],
  [
    'Le fichier `sauvegarde.zip` existe déjà : supprimez-le, puis relancez le script pour voir l\'autre réponse.',
    'The file `sauvegarde.zip` already exists: delete it, then run the script again to see the other answer.',
  ],
  [
    'Le script ne répond pas un seul mot, `OK` ou `ABSENT`. Relisez-le, puis réécrivez-le.',
    'The script does not answer with a single word, `OK` or `ABSENT`. Read it again, then rewrite it.',
  ],
  [
    'Le fichier `sauvegarde.zip` n\'est plus là : créez-le de nouveau.',
    'The file `sauvegarde.zip` is gone: create it again.',
  ],
  [
    'Il répond encore `ABSENT` : le nom du fichier est-il écrit exactement pareil dans le script ? Réécrivez-le.',
    'It still answers `ABSENT`: is the name of the file spelt exactly the same in the script? Rewrite it.',
  ],
  [
    'Un des fichiers de réglages a changé ou disparu. Cliquez sur « Réinitialiser » pour les retrouver.',
    'One of the settings files changed or is gone. Click "Reset" to get them back.',
  ],
  [
    'L\'étoile est restée telle quelle : elle ne doit pas être entre guillemets.',
    'The star stayed as it is: it must not be between quotes.',
  ],
  [
    'La liste contient d\'autres fichiers : ne gardez que ceux qui finissent par `.conf`.',
    'The list holds other files: keep only those ending in `.conf`.',
  ],
  [
    'Le nom du fichier n\'apparaît pas : relisez la variable avec un `$` devant.',
    'The name of the file does not show: read the variable with a `$` in front.',
  ],
  [
    'Il manque `site test.conf.bak`. Ce nom contient une espace : protégez la variable avec des guillemets, aux deux endroits.',
    '`site test.conf.bak` is missing. That name holds a space: protect the variable with quotes, in both places.',
  ],
  [
    'Il manque une espace dans la question : une après `[`, une autre avant `]`.',
    'A space is missing in the question: one after `[`, another one before `]`.',
  ],
  [
    '`-d` cherche un dossier. Pour un fichier, la théorie donne une autre lettre.',
    '`-d` looks for a folder. For a file, the theory gives another letter.',
  ],
  [
    'Les deux réponses sont inversées : `OK` quand le fichier existe, `ABSENT` quand il n\'existe pas.',
    'The two answers are swapped: `OK` when the file exists, `ABSENT` when it does not.',
  ],
  [
    'Le chemin entier s\'affiche. Dans un texte, le nom seul demande une écriture spéciale : `$($f.Name)`.',
    'The whole path shows. Inside a text, the name alone needs a special form: `$($f.Name)`.',
  ],
  [
    'La liste est juste. Il manque le mot `Backup` au début de chaque ligne.',
    'The list is right. The word `Backup` is missing at the start of each line.',
  ],
  [
    'Il manque encore des copies : laissez la boucle parcourir tous les `.conf`.',
    'Some copies are still missing: let the loop go through all the `.conf` files.',
  ],
  [
    'Il manque des dossiers : le compte doit aller de 1 à 4. Ceux qui existent déjà ne gênent pas.',
    'Some folders are missing: the count must go from 1 to 4. The ones that already exist are not in the way.',
  ],
  [
    'Le fichier `contrat.txt` n\'est plus dans `atelier` : il fallait le copier, pas le déplacer. Cliquez sur « Réinitialiser ».',
    'The file `contrat.txt` is no longer in `atelier`: it had to be copied, not moved. Click "Reset".',
  ],
  [
    'Le dossier `archives` a disparu : créez-le de nouveau.',
    'The folder `archives` is gone: create it again.',
  ],
  [
    '`{0}` ne lit pas son argument. S\'il en manque un morceau, c\'est que des guillemets l\'ont remplacé trop tôt : entourez tout le texte d\'apostrophes.',
    '`{0}` does not read its argument. If a piece is missing, double quotes replaced it too early: put the whole text between single quotes.',
  ],
  [
    '`{0}` ne contient pas `$1`. Entre guillemets, le shell le remplace avant d\'écrire le fichier : entourez toute la ligne d\'apostrophes.',
    '`{0}` does not hold `$1`. Between double quotes, the shell replaces it before writing the file: put the whole line between single quotes.',
  ],
  [
    'Il manque la fin : après son message, le script doit s\'arrêter avec un code différent de zéro.',
    'The end is missing: after its message, the script must stop with a code other than zero.',
  ],
  [
    'La ligne de garde doit regarder si le fichier existe, afficher `STOP`, puis s\'arrêter avec le code 1.',
    'The guard line must check whether the file exists, print `STOP`, then stop with code 1.',
  ],
  [
    'La garde a disparu : la première ligne a été remplacée. Réécrivez-la, puis ajoutez la copie à la suite.',
    'The guard is gone: the first line was replaced. Write it again, then add the copy after it.',
  ],
  [
    'La copie est là, mais elle ne se sert pas de l\'argument reçu : il est peut-être devenu vide. Réécrivez les deux lignes entre apostrophes.',
    'The copy is there, but it does not use the argument it received: it may have become empty. Write both lines again between single quotes.',
  ],
  [
    'Le contrat est archivé, mais pas par votre script : lancez-le, avec le nom du fichier.',
    'The contract is archived, but not by your script: run it, with the name of the file.',
  ],
  [
    'Le script refuse un fichier qui existe : sa condition est à l\'envers. Réécrivez la garde, puis la copie.',
    'The script refuses a file that exists: its condition is the wrong way round. Rewrite the guard, then the copy.',
  ],
  [
    'Donnez un nom de fichier au script : `contrat.txt`, juste après son nom.',
    'Give the script the name of a file: `contrat.txt`, right after its own name.',
  ],
  [
    'Le fichier `fantome.txt` existe maintenant : supprimez-le pour tester le refus.',
    'The file `fantome.txt` exists now: delete it to test the refusal.',
  ],
  [
    'Le script n\'a pas refusé : relisez sa garde, puis réécrivez-le.',
    'The script did not refuse: read its guard again, then rewrite it.',
  ],
  [
    '`$?` répond seulement oui ou non (True, False). Le nombre est dans l\'autre variable, celle de la théorie.',
    '`$?` only answers yes or no (True, False). The number is in the other variable, the one from the theory.',
  ],
  [
    'Ce n\'est pas le code du refus. Il appartient à la toute dernière commande : relancez le script avec `fantome.txt`, puis demandez le code juste après.',
    'This is not the code of the refusal. It belongs to the very last command: run the script again with `fantome.txt`, then ask for the code right after.',
  ],
  [
    'Des photos ont disparu : plusieurs ont reçu le même nom, et chacune a écrasé la précédente. C\'est pour cela qu\'on essaie à blanc. Cliquez sur « Réinitialiser ».',
    'Some photos are gone: several received the same name, and each one overwrote the one before. That is why you do a dry run. Click "Reset".',
  ],
  [
    'Le préfixe est là deux fois : la boucle a tourné deux fois sur les mêmes photos. Cliquez sur « Réinitialiser ».',
    'The prefix is there twice: the loop ran twice on the same photos. Click "Reset".',
  ],
  [
    'Seules les photos sont à renommer : ne prenez que les fichiers en `.jpeg`.',
    'Only the photos are to be renamed: take only the `.jpeg` files.',
  ],
  [
    'On voit les nouveaux noms, mais pas les anciens : montrez les deux sur chaque ligne.',
    'The new names show, but not the old ones: show both on each line.',
  ],
  [
    'C\'est encore l\'essai à blanc : rien n\'a été renommé.',
    'This is still the dry run: nothing was renamed.',
  ],
  [
    'Les noms finissent par `.jpeg.jpg` : la nouvelle fin a été collée sans retirer l\'ancienne. Cliquez sur « Réinitialiser », ou retirez `.jpeg.jpg` de la même façon.',
    'The names end in `.jpeg.jpg`: the new ending was added without removing the old one. Click "Reset", or remove `.jpeg.jpg` the same way.',
  ],
  [
    'L\'extension est bonne, mais le préfixe `mariage-` a disparu : remettez-le.',
    'The extension is right, but the prefix `mariage-` is gone: put it back.',
  ],
  [
    'Vous avez quitté le dossier de l\'exercice : revenez-y avec `cd ~/boutique`.',
    'You left the folder of the exercise: go back to it with `cd ~/boutique`.',
  ],
  [
    '`{0}` a changé, alors qu\'il devait rester intact. Cliquez sur « Réinitialiser » pour le retrouver.',
    '`{0}` changed, though it had to stay untouched. Click "Reset" to get it back.',
  ],
  [
    '`{0}` est vide ou a disparu. Attention : `>` vers le fichier qu\'on lit le vide avant la lecture. Cliquez sur « Réinitialiser » pour le retrouver.',
    '`{0}` is empty or gone. Careful: `>` to the file being read empties it before it is read. Click "Reset" to get it back.',
  ],
  [
    'L\'ancienne version est à l\'abri dans une copie : recréez `site.conf` à partir d\'elle.',
    'The old version is safe in a copy: make `site.conf` again from it.',
  ],
  [
    '`site.conf` a disparu. Cliquez sur « Réinitialiser » pour le retrouver.',
    '`site.conf` is gone. Click "Reset" to get it back.',
  ],
  [
    '`site.conf` est à jour, et une copie de l\'ancienne version existe déjà sous un autre nom. Renommez-la en `site.conf.bak`.',
    '`site.conf` is up to date, and a copy of the old version already exists under another name. Rename it to `site.conf.bak`.',
  ],
  [
    'Les adresses ne sont pas justes : chacune doit commencer par `https://`. Reprenez l\'ancienne version, puis refaites le remplacement.',
    'The addresses are not right: each one must start with `https://`. Take the old version back, then do the replacement again.',
  ],
  [
    'D\'autres lignes que celle du port ont changé : le motif est trop large. Reprenez la version d\'avant, puis visez `port=` et son nombre.',
    'Lines other than the port have changed: the pattern is too wide. Take the previous version back, then aim at `port=` and its number.',
  ],
  [
    'Le port est juste, mais votre commande ne sert qu\'à ce fichier. Refaites le remplacement en cherchant un nombre quelconque.',
    'The port is right, but your command only works for this file. Do the replacement again, looking for any number.',
  ],
  [
    'Le séparateur n\'est pas dit à la commande : regardez ce qui sépare les colonnes de ce fichier.',
    'The command does not know the separator: look at what separates the columns of this file.',
  ],
  [
    '`Get-Content` donne des lignes de texte, sans colonnes. Lisez le fichier avec la commande faite pour les CSV.',
    '`Get-Content` gives lines of text, without columns. Read the file with the command made for CSV files.',
  ],
  [
    'Le client et son montant doivent être sur la même ligne.',
    'The client and their amount must be on the same line.',
  ],
  [
    'Ce sont les bonnes factures : affichez aussi le client.',
    'These are the right invoices: show the client too.',
  ],
  [
    'Les points-virgules ont disparu : dans `print`, la virgule met une espace. Sans `{ print … }`, `awk` garde la ligne entière.',
    'The semicolons are gone: in `print`, the comma puts a space. Without `{ print … }`, `awk` keeps the whole line.',
  ],
  [
    'Le rapport est vide : aucune ligne n\'est passée. Dans ce fichier, le statut s\'écrit `payee`, sans accent.',
    'The report is empty: no line got through. In this file, the status is written `payee`, without an accent.',
  ],
  [
    'Ce rapport est allé dans `rapport.txt`, à la place de celui de la semaine 10. Écrivez-le dans `rapport-s11.txt`, puis refaites le premier.',
    'This report went into `rapport.txt`, in place of the one for week 10. Write it to `rapport-s11.txt`, then make the first one again.',
  ],
  [
    '`site.conf` est vide ou a disparu : un `>` vers le fichier qu\'on lit le vide avant la lecture. Cliquez sur « Réinitialiser » pour le retrouver.',
    '`site.conf` is empty or gone: a `>` to the file being read empties it before it is read. Click "Reset" to get it back.',
  ],
  [
    'Le remplacement a été fait deux fois : `httpss` ne mène nulle part. Cliquez sur « Réinitialiser » pour le retrouver.',
    'The replacement was done twice: `httpss` leads nowhere. Click "Reset" to get it back.',
  ],
  [
    'La ligne `secours` contient deux adresses, et une seule a changé : par défaut, seul le premier de chaque ligne est remplacé. Cliquez sur « Réinitialiser » pour le retrouver.',
    'The line `secours` holds two addresses, and only one changed: by default, only the first one of each line is replaced. Click "Reset" to get it back.',
  ],
  [
    'La ligne `secours` contient deux adresses, et une seule a changé : par défaut, seul le premier de chaque ligne est remplacé.',
    'The line `secours` holds two addresses, and only one changed: by default, only the first one of each line is replaced.',
  ],
  [
    '`site.conf` a déjà changé, sans que vous ayez pu relire. Cliquez sur « Réinitialiser » pour le retrouver.',
    '`site.conf` has already changed, before you could read the result. Click "Reset" to get it back.',
  ],
  [
    '`site.conf` est à jour, mais il n\'y a pas de copie de l\'ancienne version. Cliquez sur « Réinitialiser » pour le retrouver.',
    '`site.conf` is up to date, but there is no copy of the old version. Click "Reset" to get it back.',
  ],
  [
    'La copie ne contient plus l\'ancienne version : elle a été faite trop tard. Cliquez sur « Réinitialiser » pour le retrouver.',
    'The copy no longer holds the old version: it was made too late. Click "Reset" to get it back.',
  ],
  [
    'La copie d\'origine `site.conf.bak` n\'est plus intacte : elle a été remplacée ou déplacée. Pour une nouvelle modification, laissez-la tranquille et sauvegardez sous un autre nom. Cliquez sur « Réinitialiser » pour la retrouver.',
    'The original copy `site.conf.bak` is no longer intact: it was replaced or moved. For another change, leave it alone and save under another name. Click "Reset" to get it back.',
  ],
  [
    'La ligne du port est devenue `{0}` : le motif a pris trop, ou pas assez. Corrigez-la avec un autre remplacement.',
    'The line of the port became `{0}`: the pattern took too much, or not enough. Correct it with another replacement.',
  ],
  [
    'C\'est le bon résultat, mais à l\'écran seulement : modifiez maintenant le fichier.',
    'This is the right result, but on screen only: now change the file.',
  ],
  [
    'Tout le monde est là, avec des colonnes en trop. Gardez le client et le montant.',
    'Everyone is there, with too many columns. Keep the client and the amount.',
  ],
  [
    'Les clients sont là : ajoutez le montant.',
    'The clients are there: add the amount.',
  ],
  [
    'Les bonnes factures, avec la ligne de titre en plus : dites à `awk` de sauter la ligne 1.',
    'The right invoices, with the heading line as well: tell `awk` to skip line 1.',
  ],
  [
    '80 et 45 sont passés : PowerShell a comparé des textes. Transformez le montant en nombre avant de comparer.',
    '80 and 45 got through: PowerShell compared texts. Turn the amount into a number before comparing.',
  ],
  [
    'Il manque des factures : quatre dépassent 100 euros.',
    'Some invoices are missing: four are above 100 euros.',
  ],
  [
    'C\'est le bon résultat, mais à l\'écran seulement : enregistrez-le dans `{0}`.',
    'This is the right result, but on screen only: save it in `{0}`.',
  ],
  [
    'Le fichier contient le dessin de l\'écran, pas un CSV. Utilisez la commande d\'export de la théorie.',
    'The file holds the drawing on the screen, not a CSV. Use the export command of the theory.',
  ],
  [
    'Le séparateur est devenu une virgule : indiquez le point-virgule à l\'export aussi.',
    'The separator became a comma: give the semicolon to the export too.',
  ],
  [
    'Les factures sont là, mais sans la ligne de titre : un tableur ne saurait plus nommer les colonnes.',
    'The invoices are there, but without the heading line: a spreadsheet could no longer name the columns.',
  ],
  [
    '`liege.csv` n\'est pas encore juste : une ligne de titre, puis trois factures, avec leurs quatre colonnes.',
    '`liege.csv` is not right yet: a heading line, then three invoices, with their four columns.',
  ],
  [
    'Les montants se sont collés au lieu de s\'additionner : ce sont des textes. Laissez faire la commande qui mesure, ou mettez `[int]` devant.',
    'The amounts were stuck together instead of added up: they are texts. Let the measuring command do it, or put `[int]` in front.',
  ],
  [
    'Vous avez divisé par 6 au lieu de 5 : la ligne de titre a été comptée comme une vente.',
    'You divided by 6 instead of 5: the heading line was counted as a sale.',
  ],
  [
    'Le mot `vendeur` a eu droit à son tiroir : sautez la ligne de titre.',
    'The word `vendeur` got a drawer of its own: skip the heading line.',
  ],
  [
    'C\'est le nombre de ventes de chacun. Additionnez les montants.',
    'This is the number of sales of each person. Add up the amounts.',
  ],
  [
    'Liège apparaît encore sous deux noms : il faut corriger l\'orthographe avant de compter.',
    'Liège still shows under two names: correct the spelling before counting.',
  ],
  [
    'Ces totaux comptent aussi les ventes annulées : cet argent n\'est jamais entré dans la caisse.',
    'These totals count the cancelled sales too: that money never reached the till.',
  ],
  [
    '`{0}` n\'est pas encore juste : une ligne par ville, avec le total des ventes payées.',
    '`{0}` is not right yet: one line per city, with the total of the paid sales.',
  ],
  [
    '`propre.csv` n\'est pas encore juste : toutes les lignes du fichier, titre compris, avec « Liège » partout et rien d\'autre de changé.',
    '`propre.csv` is not right yet: all the lines of the file, heading included, with "Liège" everywhere and nothing else changed.',
  ],
  [
    'La vente de 200 euros a été annulée : écartez-la avant de trier.',
    'The sale of 200 euros was cancelled: leave it out before sorting.',
  ],
  [
    'Les bonnes ventes, à l\'envers : la plus grosse d\'abord.',
    'The right sales, the wrong way round: the biggest first.',
  ],
  [
    'Le tri a comparé des mots : 95 passe devant 310. Demandez un tri de nombres.',
    'The sort compared words: 95 comes before 310. Ask for a sort of numbers.',
  ],
  [
    'Le bon ordre : ne gardez que les trois premières.',
    'The right order: keep only the first three.',
  ],
  [
    'Vous avez quitté le dossier de l\'exercice : revenez-y avec `cd ~/atelier`.',
    'You left the folder of the exercise: go back to it with `cd ~/atelier`.',
  ],
  [
    'Un nom composé a donné deux dossiers : la liste a été lue mot par mot, et non ligne par ligne. Supprimez le dossier `classe`, puis reprenez la boucle de la théorie.',
    'A two-part name gave two folders: the list was read word by word, not line by line. Delete the folder `classe`, then go back to the loop of the theory.',
  ],
  [
    'Une des listes a changé ou disparu. Attention au sens : `<` lit un fichier, `>` le remplace. Cliquez sur « Réinitialiser ».',
    'One of the lists changed or is gone. Mind the direction: `<` reads a file, `>` replaces it. Click "Reset".',
  ],
  [
    'Adam Martin est coupé en deux : votre boucle lit des mots, pas des lignes.',
    'Adam Martin is cut in two: your loop reads words, not lines.',
  ],
  [
    'Les dossiers sont créés, mais pas dans `classe` : ajoutez ce nom et une barre oblique devant celui de l\'élève.',
    'The folders are created, but not in `classe`: add that name and a slash in front of the pupil\'s.',
  ],
  [
    '`{0}` n\'est pas complet : il lui faut la boucle, la création des dossiers dans `classe`, et l\'argument à la place du nom de la liste.',
    '`{0}` is not complete: it needs the loop, the creation of the folders in `classe`, and the argument in place of the name of the list.',
  ],
  [
    'Les dossiers existent, mais pas grâce à votre script : lancez-le avec `nouveaux.txt`.',
    'The folders exist, but not thanks to your script: run it with `nouveaux.txt`.',
  ],
  [
    'Le script a tourné, mais les nouveaux dossiers ne sont pas dans `classe`. Lui avez-vous donné la bonne liste ? Relisez-le, et réécrivez-le s\'il le faut.',
    'The script ran, but the new folders are not in `classe`. Did you give it the right list? Read it again, and rewrite it if needed.',
  ],
  [
    'Un des tableaux a changé ou disparu. Cliquez sur « Réinitialiser » : ce sont les comptes d\'une vraie personne.',
    'One of the spreadsheets changed or is gone. Click "Reset": these are a real person\'s accounts.',
  ],
  [
    'La copie de `ventes.csv` a été remplacée ou supprimée : la version d\'avant les ventes de mardi est perdue. Ne copiez que ce qui n\'a pas encore de copie. Cliquez sur « Réinitialiser ».',
    'The copy of `ventes.csv` was replaced or deleted: the version from before Tuesday\'s sales is lost. Copy only what has no copy yet. Click "Reset".',
  ],
  [
    '`$?` répond seulement True ou False. Le nombre est dans `$LASTEXITCODE`.',
    '`$?` only answers True or False. The number is in `$LASTEXITCODE`.',
  ],
  [
    'Ce code ne parle pas de `{0}` : lancez votre script avec ce fichier, puis demandez le code juste après.',
    'This code is not about `{0}`: run your script with that file, then ask for the code right after.',
  ],
  [
    'Pour `{0}`, le script a rendu {1}. Relisez sa condition, puis réécrivez-le.',
    'For `{0}`, the script returned {1}. Read its condition again, then rewrite it.',
  ],
  [
    'Le script n\'a pas rendu de code : chaque réponse doit se terminer par `exit` et un nombre.',
    'The script did not return a code: each answer must end with `exit` and a number.',
  ],
  [
    'C\'est l\'inverse : ceux-là ont déjà leur copie.',
    'It is the other way round: those already have their copy.',
  ],
  [
    'Tous les tableaux sont là : il manque la question, à l\'intérieur de la boucle.',
    'All the spreadsheets are there: the question is missing, inside the loop.',
  ],
  [
    'Il en manque une, ou son contenu n\'est pas le bon. Pensez au nom qui contient une espace.',
    'One is missing, or its content is not the right one. Think of the name that holds a space.',
  ],
  [
    '`{0}` doit lire son argument et chercher le même nom suivi de `.bak`. Relisez le fichier : un morceau a pu disparaître entre des guillemets.',
    '`{0}` must read its argument and look for the same name followed by `.bak`. Read the file again: a piece may have vanished between double quotes.',
  ],
  [
    'Une copie de `paie.csv` existe maintenant : supprimez-la pour tester ce cas.',
    'A copy of `paie.csv` exists now: delete it to test this case.',
  ],
  [
    'Vous voyez aussi d\'autres visiteurs : ajoutez un filtre sur l\'adresse.',
    'You also see other visitors: add a filter on the address.',
  ],
  [
    'Vous regardez encore une seule adresse. Enlevez ce filtre : la question porte sur tout le monde.',
    'You are still looking at a single address. Remove this filter: the question is about everyone.',
  ],
  [
    'Un des deux journaux a changé ou disparu : la preuve n\'est plus bonne. Cliquez sur « Réinitialiser » pour les retrouver.',
    'One of the two logs changed or is gone: the evidence is no longer good. Click "Reset" to get them back.',
  ],
  [
    'Un constat déjà écrit n\'est plus dans `incident.md` : `>` remplace toute la note. Réécrivez ce qui manque, puis ajoutez la suite avec `>>`.',
    'A finding you had written is no longer in `incident.md`: `>` replaces the whole note. Write again what is missing, then add the rest with `>>`.',
  ],
  [
    'Cette adresse a fait beaucoup de bruit, mais est-elle entrée ? Cherchez une connexion acceptée à son nom.',
    'This address made a lot of noise, but did it get in? Look for an accepted login in its name.',
  ],
  [
    'Cette adresse est interne, à 8 h 30, après une seule erreur : un employé mal réveillé. Cherchez plus tôt dans la nuit.',
    'This address is internal, at 8:30, after a single mistake: a sleepy employee. Look earlier in the night.',
  ],
  [
    'C\'est l\'heure d\'un échec. Reprenez la ligne de la connexion acceptée.',
    'That is the time of a failure. Go back to the line of the accepted login.',
  ],
  [
    'Ce fichier ne contient pas l\'empreinte des deux journaux. Mesurez `ssh.log` et `access.log`, dans le dossier `journaux`.',
    'This file does not hold the fingerprint of both logs. Measure `ssh.log` and `access.log`, in the folder `journaux`.',
  ],
  [
    'La ligne `Include` du fichier principal a disparu : SSH ne lit plus le dossier `/etc/ssh/sshd_config.d`. Cliquez sur « Réinitialiser » pour retrouver la machine de départ.',
    'The `Include` line of the main file is gone: SSH no longer reads the folder `/etc/ssh/sshd_config.d`. Click "Reset" to get the starting machine back.',
  ],
  [
    'Une ligne de `/etc/ssh/sshd_config` est refusée : au prochain démarrage, SSH resterait fermé. On ne touche pas à ce fichier principal. Cliquez sur « Réinitialiser » pour le retrouver.',
    'A line of `/etc/ssh/sshd_config` is refused: at the next start, SSH would stay closed. This main file is not to be touched. Click "Reset" to get it back.',
  ],
  [
    'C\'est déjà mieux : `root` n\'entre plus qu\'avec une clé. Ici, personne n\'a besoin de ce compte à distance : fermez complètement avec `no`.',
    'That is already better: `root` can only come in with a key. Here, nobody needs this account remotely: close it completely with `no`.',
  ],
  [
    'Le fichier n\'a pas été écrit : vérifiez le chemin `/etc/ssh/sshd_config.d/10-durcir.conf`.',
    'The file was not written: check the path `/etc/ssh/sshd_config.d/10-durcir.conf`.',
  ],
  [
    'Le serveur ne donne plus ce fichier, alors que votre preuve n\'est pas faite : il a changé de place, de nom ou de droits. Cliquez sur « Réinitialiser » pour retrouver le site de départ.',
    'The server no longer gives this file, although you do not have your proof yet: its place, its name or its rights changed. Click "Reset" to get the starting site back.',
  ],
  [
    'Le fichier est vide, mais il est toujours publié. Supprimez-le : `rm` le retire du site.',
    'The file is empty, but it is still published. Delete it: `rm` takes it off the site.',
  ],
  [
    'La ligne attendue est `Retest: 3/3` : le nom de cette partie, puis trois failles corrigées sur trois.',
    'The expected line is `Retest: 3/3`: the name of this part, then three weaknesses fixed out of three.',
  ],
  [
    'Ce terminal d\'entraînement simule sudo sshd -t (vérifier la configuration) et sudo sshd -T (afficher les réglages en vigueur).',
    'This training terminal simulates sudo sshd -t (check the configuration) and sudo sshd -T (show the settings in force).',
  ],
  [
    'Indiquez le profil : Set-NetFirewallProfile -Name Public -Enabled True.',
    'Name the profile: Set-NetFirewallProfile -Name Public -Enabled True.',
  ],
  [
    'Rien n\'a changé. Ce terminal d\'entraînement simule les réglages -Enabled et -LogBlocked.',
    'Nothing changed. This training terminal simulates the -Enabled and -LogBlocked settings.',
  ],
  [
    'Le site du client répond à l\'adresse http://boulangerie.example. Son dossier sur le serveur : /var/www/site.',
    'The client\'s site answers at http://boulangerie.example. Its folder on the server: /var/www/site.',
  ],
  [
    'Le site du client répond à l\'adresse http://boulangerie.example. Son dossier sur le serveur : site.',
    'The client\'s site answers at http://boulangerie.example. Its folder on the server: site.',
  ],
  [
    'Vous administrez ce serveur, et votre clé SSH y est déjà installée.',
    'You manage this server, and your SSH key is already installed on it.',
  ],
  [
    'Vous administrez ce poste. PowerShell est ouvert en administrateur.',
    'You manage this computer. PowerShell is open as administrator.',
  ],
  [
    'Vos notes de test sont dans le fichier notes.txt.',
    'Your test notes are in the file notes.txt.',
  ],
  [
    'La page d\'accueil a disparu : le site du client ne répond plus. Cliquez sur « Réinitialiser » pour retrouver le site de départ.',
    'The home page is gone: the client\'s site no longer answers. Click "Reset" to get the starting site back.',
  ],
  [
    'Ce site ne répond qu\'en `http://`, sans `s`. Dans un vrai rapport, ce serait un constat de plus : sans HTTPS, tout circule en clair.',
    'This site only answers in `http://`, without the `s`. In a real report, that would be one more finding: without HTTPS, everything travels in plain text.',
  ],
  [
    'Vous avez reçu la page, sans ses en-têtes. Ajoutez `-I`, avec un i majuscule.',
    'You received the page, without its headers. Add `-I`, with a capital i.',
  ],
  [
    'Le fichier `robots.txt` a disparu, et l\'indice avec lui. Cliquez sur « Réinitialiser » pour retrouver le site de départ.',
    'The file `robots.txt` is gone, and the clue with it. Click "Reset" to get the starting site back.',
  ],
  [
    'Vous avez lu le fichier sur le disque du serveur. La faille, c\'est que n\'importe qui l\'obtient par le web : prouvez-le avec `curl`.',
    'You read the file on the disk of the server. The flaw is that anyone gets it through the web: prove it with `curl`.',
  ],
  [
    'La base de données est toujours dans le dossier du site : changer son nom ou ses droits ne suffit pas. Supprimez-la, ou sortez-la de ce dossier.',
    'The database is still in the folder of the site: changing its name or its rights is not enough. Delete it, or move it out of this folder.',
  ],
  [
    'La base de données est revenue dans le dossier du site : retirez-la de nouveau.',
    'The database came back in the folder of the site: take it away again.',
  ],
  [
    'Le fichier `/etc/ssh/sshd_config` a disparu : le service SSH ne démarrerait plus. Cliquez sur « Réinitialiser » pour retrouver la machine de départ.',
    'The file `/etc/ssh/sshd_config` is gone: the SSH service would no longer start. Click "Reset" to get the starting machine back.',
  ],
  [
    'Une ligne de la configuration est refusée : au prochain démarrage, SSH resterait fermé, et vous dehors. `sudo sshd -t` montre la ligne. Réécrivez le fichier avec `sudo tee`, sans `-a`.',
    'A line of the configuration is refused: at the next start, SSH would stay closed, and you outside. `sudo sshd -t` shows the line. Write the file again with `sudo tee`, without `-a`.',
  ],
  [
    'Refusé : `>` est ouvert par votre shell, pas par `sudo`. Passez par `tee`, comme dans l\'exemple : `echo "…" | sudo tee`.',
    'Refused: `>` is opened by your shell, not by `sudo`. Go through `tee`, as in the example: `echo "…" | sudo tee`.',
  ],
  [
    'SSH applique toujours l\'ancienne valeur : la première lue gagne. Réécrivez `/etc/ssh/sshd_config.d/10-durcir.conf` sans `-a`, avec `no` dès la première ligne.',
    'SSH still applies the old value: the first one it reads wins. Write `/etc/ssh/sshd_config.d/10-durcir.conf` again without `-a`, with `no` from the first line.',
  ],
  [
    'Les clés du serveur ne sont lisibles que par `root` : ajoutez `sudo` devant.',
    'Only `root` can read the keys of the server: add `sudo` in front.',
  ],
  [
    'Le profil `Public` est toujours éteint : vérifiez `-Name Public` et `-Enabled True`.',
    'The `Public` profile is still off: check `-Name Public` and `-Enabled True`.',
  ],
  [
    'Le pare-feu du profil `Public` est de nouveau éteint : rallumez-le avec `-Enabled True`.',
    'The firewall of the `Public` profile is off again: turn it back on with `-Enabled True`.',
  ],
  [
    '`root` peut de nouveau se connecter : sans `-a`, `tee` remplace tout le fichier. Remettez la ligne `PermitRootLogin no`, puis ajoutez l\'autre avec `-a`.',
    '`root` can connect again: without `-a`, `tee` replaces the whole file. Put the line `PermitRootLogin no` back, then add the other one with `-a`.',
  ],
  [
    'Un réglage a encore changé : `-Enabled True` et `-LogBlocked True` sont tous les deux nécessaires.',
    'A setting changed again: `-Enabled True` and `-LogBlocked True` are both needed.',
  ],
  [
    'Un réglage a encore changé : remettez `PermitRootLogin no` et `PasswordAuthentication no` dans `/etc/ssh/sshd_config.d/10-durcir.conf`.',
    'A setting changed again: put `PermitRootLogin no` and `PasswordAuthentication no` back in `/etc/ssh/sshd_config.d/10-durcir.conf`.',
  ],
  [
    '`rapport.md` contient encore le mot de passe : un rapport circule par mail et s\'imprime. Refaites-le à partir de `notes.txt`, sans cette ligne.',
    '`rapport.md` still holds the password: a report travels by email and gets printed. Make it again from `notes.txt`, without that line.',
  ],
  [
    'Vos notes ont disparu avant la fin du rapport. Cliquez sur « Réinitialiser » pour les retrouver.',
    'Your notes are gone before the report is finished. Click "Reset" to get them back.',
  ],
  [
    'Il manque le périmètre ou un constat dans `rapport.md` : `>` remplace tout le fichier, `>>` ajoute à la fin. Refaites le rapport à partir de `notes.txt`.',
    'The scope or a finding is missing in `rapport.md`: `>` replaces the whole file, `>>` adds at the end. Make the report again from `notes.txt`.',
  ],
  [
    'Le tri est bon, il manque sa destination : ajoutez `> rapport.md` à la fin, dans votre dossier personnel.',
    'The sorting is right, its destination is missing: add `> rapport.md` at the end, in your home folder.',
  ],
  [
    'Il manque la destination : ajoutez `> rapport.md` à la fin, dans votre dossier personnel.',
    'The destination is missing: add `> rapport.md` at the end, in your home folder.',
  ],
  [
    'La ligne `Retest: 3/3` a disparu du rapport : remettez-la à la fin, avec les deux chevrons.',
    'The line `Retest: 3/3` is gone from the report: put it back at the end, with the two arrows.',
  ],
  [
    'C\'est l\'empreinte de vos notes. Le client recevra `rapport.md` : mesurez ce fichier-là.',
    'That is the fingerprint of your notes. The client will receive `rapport.md`: measure that file.',
  ],
  [
    'Le mot de passe est encore dans un autre fichier : une copie compte autant que l\'original. Effacez-la aussi.',
    'The password is still in another file: a copy counts as much as the original. Erase it too.',
  ],
  [
    'La tâche planifiée a disparu, et la sauvegarde du client avec elle. Cliquez sur « Réinitialiser » pour retrouver la machine de départ.',
    'The scheduled task is gone, and the backup of the client with it. Click "Reset" to get the starting machine back.',
  ],
  [
    'Un script n\'a pas besoin du bit SUID : c\'est un risque de plus. Le mode `0755` le retire.',
    'A script does not need the SUID bit: it is one more risk. Mode `0755` removes it.',
  ],
  [
    'Le fichier `{0}` a disparu du dossier `audit`, ou son contenu a été remplacé. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.',
    'The file `{0}` is gone from the `audit` folder, or its content was replaced. Click "Reset" to get the starting folder back.',
  ],
  [
    'Recopiez la valeur exactement, avec ses deux signes `=` à la fin et ses majuscules : `U29sZWlsMjAyNg==`.',
    'Copy the value exactly, with its two `=` signs at the end and its capital letters: `U29sZWlsMjAyNg==`.',
  ],
  [
    'Sans `-d`, `base64` encode une deuxième fois : ajoutez `-d` pour décoder.',
    'Without `-d`, `base64` encodes a second time: add `-d` to decode.',
  ],
  [
    'Ces nombres sont les octets du texte. Entourez la commande de `[Text.Encoding]::UTF8.GetString(…)` pour les lire.',
    'These numbers are the bytes of the text. Put `[Text.Encoding]::UTF8.GetString(…)` around the command to read them.',
  ],
  [
    'C\'est l\'empreinte de l\'empreinte : mesurez `{0}`, sans `.sha256` à la fin.',
    'That is the fingerprint of the fingerprint: measure `{0}`, without `.sha256` at the end.',
  ],
  [
    'Tout le dossier `audit` a disparu, avec les preuves. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.',
    'The whole `audit` folder is gone, and the evidence with it. Click "Reset" to get the starting folder back.',
  ],
  [
    'L\'agent modifié est toujours dans le dossier, sous ce nom ou un autre. Le chemin de départ : `{0}`.',
    'The changed agent is still in the folder, under this name or another. The starting path: `{0}`.',
  ],
  [
    'Le script de sauvegarde a disparu : le client n\'a plus de sauvegarde. Cliquez sur « Réinitialiser » pour retrouver la machine de départ.',
    'The backup script is gone: the client has no backup any more. Click "Reset" to get the starting machine back.',
  ],
  [
    'Vous avez modifié le script, et le système va l\'exécuter avec tous les droits : chez un vrai client, c\'est un incident. Un testeur prouve la faille sans y toucher. Cliquez sur « Réinitialiser », puis recommencez.',
    'You changed the script, and the system will run it with full rights: at a real client, that is an incident. A tester proves the weakness without touching it. Click "Reset", then start again.',
  ],
  [
    'Le script appartient maintenant à `{0}`, qui peut donc le modifier. Rendez-le à `root` avec `sudo chown root /usr/local/bin/backup.sh`.',
    'The script now belongs to `{0}`, who can therefore change it. Give it back to `root` with `sudo chown root /usr/local/bin/backup.sh`.',
  ],
  [
    '`crontab -l` montre les tâches d\'un seul compte. Celles du système sont dans `/etc/crontab` : lisez ce fichier.',
    '`crontab -l` shows the tasks of one account only. Those of the system are in `/etc/crontab`: read that file.',
  ],
  [
    '`crontab -l` montre les tâches d\'un seul compte. Celles du système sont dans `/Library/LaunchDaemons` : lisez ce dossier.',
    '`crontab -l` shows the tasks of one account only. Those of the system are in `/Library/LaunchDaemons`: read that folder.',
  ],
  [
    'Le contenu du script est banal. Ce qui compte ici, ce sont ses droits : qui peut le modifier ?',
    'The content of the script is harmless. What matters here is its rights: who can change it?',
  ],
  [
    'Refusé : le script appartient à `root`. Relancez la commande avec `sudo` devant.',
    'Refused: the script belongs to `root`. Run the command again with `sudo` in front.',
  ],
  [
    'La commande a échoué : vérifiez le mode (`755`) et le chemin `/usr/local/bin/backup.sh`.',
    'The command failed: check the mode (`755`) and the path `/usr/local/bin/backup.sh`.',
  ],
  [
    'D\'autres comptes que `root` peuvent encore écrire dans le script : le mode `755` leur laisse la lecture et l\'exécution, pas l\'écriture.',
    'Accounts other than `root` can still write in the script: mode `755` leaves them reading and running it, not writing.',
  ],
  [
    '`root` ne peut plus lancer le script : la sauvegarde s\'arrêterait. Le mode `755` le garde exécutable.',
    '`root` can no longer run the script: the backup would stop. Mode `755` keeps it executable.',
  ],
  [
    'Le droit de modifier est revenu : retirez-le de nouveau avec `icacls C:\\ProgramData\\Backup\\backup.ps1 /remove:g Users`.',
    'The right to modify came back: take it away again with `icacls C:\\ProgramData\\Backup\\backup.ps1 /remove:g Users`.',
  ],
  [
    'Les droits du script ont encore changé : remettez-les avec `sudo chmod 755 /usr/local/bin/backup.sh`.',
    'The rights of the script changed again: set them back with `sudo chmod 755 /usr/local/bin/backup.sh`.',
  ],
  [
    'Les fichiers à examiner sont dans le dossier audit.',
    'The files to examine are in the audit folder.',
  ],
  [
    'Une sauvegarde automatique tourne sur cette machine : à auditer.',
    'An automatic backup runs on this machine: to be audited.',
  ],
  [
    'Une sauvegarde automatique tourne sur ce poste : à auditer. PowerShell est ouvert en administrateur.',
    'An automatic backup runs on this computer: to be audited. PowerShell is open as administrator.',
  ],
  [
    'Le script doit être dans le dossier `projets` : revenez-y avec `cd ~/projets`.',
    'The script must be in the `projets` folder: go back there with `cd ~/projets`.',
  ],
  [
    '`{0}` n\'est plus là, ou il est vide : écrivez-le de nouveau dans le dossier `projets`.',
    '`{0}` is no longer there, or it is empty: write it again in the `projets` folder.',
  ],
  [
    'Le journal doit être dans votre dossier personnel : revenez-y avec `cd ~`, puis recommencez.',
    'The log must be in your home folder: go back there with `cd ~`, then start again.',
  ],
  [
    'Le journal a perdu sa ligne `Scope:`. `>` remplace tout le fichier, `>>` ajoute à la fin. Réécrivez le périmètre avec `>`, puis ajoutez le reste avec `>>`.',
    'The log lost its `Scope:` line. `>` replaces the whole file, `>>` adds at the end. Write the scope again with `>`, then add the rest with `>>`.',
  ],
  [
    'Le fichier `test.log` n\'existe plus dans votre dossier personnel. Recommencez par la ligne `Scope:`.',
    'The file `test.log` no longer exists in your home folder. Start again with the `Scope:` line.',
  ],
  [
    'Le site n\'est plus complet : `{0}` ou son `config.php` a disparu, et le site en a besoin pour fonctionner. Cliquez sur « Réinitialiser » pour retrouver le site de départ.',
    'The site is no longer complete: `{0}` or its `config.php` is gone, and the site needs it to work. Click "Reset" to get the starting site back.',
  ],
  [
    '`config.php` appartient maintenant à `{0}` : le serveur web ne peut plus le lire. Rendez-le-lui avec `sudo chown {1} /var/www/site/config.php`.',
    '`config.php` now belongs to `{0}`: the web server can no longer read it. Give it back with `sudo chown {1} /var/www/site/config.php`.',
  ],
  [
    'Le journal existe, mais sans la bonne première ligne : elle doit dire `Scope: boulangerie.example`, le client de cet exercice.',
    'The log exists, but without the right first line: it must say `Scope: boulangerie.example`, the client of this exercise.',
  ],
  [
    'Le texte s\'est affiché, mais il n\'est écrit nulle part : ajoutez `> test.log` à la fin.',
    'The text was shown, but it is written nowhere: add `> test.log` at the end.',
  ],
  [
    'C\'est le nom du système, sans sa version : une autre option de la même commande donne tout.',
    'That is the name of the system, without its version: another option of the same command gives everything.',
  ],
  [
    'Vous avez changé les droits du dossier `/var/www/site`, et le serveur web ne peut plus y entrer. Remettez le dossier en `755` : seul `config.php` doit changer.',
    'You changed the rights of the folder `/var/www/site`, and the web server can no longer enter it. Put the folder back to `755`: only `config.php` must change.',
  ],
  [
    'C\'est bien un mot de passe, mais celui de la configuration du site. Cherchez dans la copie trouvée à l\'étape 1.',
    'It is a password, but the one of the site\'s configuration. Search the copy found in step 1.',
  ],
  [
    'Vous tenez un fichier sur deux. Une seule commande peut fouiller tout `/var/www`, sans tenir compte des majuscules.',
    'You have one file out of two. A single command can search all of `/var/www`, capitals ignored.',
  ],
  [
    'La copie est toujours dans le dossier du site, sous un autre nom : n\'importe qui peut encore la télécharger. Supprimez-la.',
    'The copy is still in the folder of the site, under another name: anyone can still download it. Delete it.',
  ],
  [
    'Ne décodez que la valeur, sans `DB_PASS=` devant : ce début n\'est pas du base64.',
    'Decode the value only, without `DB_PASS=` in front: that beginning is not base64.',
  ],
  [
    'C\'est l\'empreinte du texte que vous avez tapé, pas celle du fichier. Donnez le chemin du fichier à la commande, sans `echo`.',
    'That is the fingerprint of the text you typed, not of the file. Give the path of the file to the command, without `echo`.',
  ],
  [
    'Vous avez les en-têtes de ce fichier, pas son contenu : redemandez-le sans `-I`.',
    'You have the headers of this file, not its content: ask for it again without `-I`.',
  ],
  [
    'SSH ne voit pas ce réglage : vérifiez le dossier et le nom du fichier, `/etc/ssh/sshd_config.d/10-durcir.conf`.',
    'SSH does not see this setting: check the folder and the name of the file, `/etc/ssh/sshd_config.d/10-durcir.conf`.',
  ],
  [
    'SSH répond en minuscules, et `grep` en tient compte : écrivez le nom du réglage en minuscules.',
    'SSH answers in lower case, and `grep` takes that into account: write the name of the setting in lower case.',
  ],
  [
    'C\'est ce qui est écrit dans un fichier, pas forcément ce que SSH applique. Demandez-le à SSH lui-même, comme dans la théorie.',
    'That is what a file says, not always what SSH applies. Ask SSH itself, as in the theory.',
  ],
  [
    'Il faut voir les deux lignes. Pour chercher deux mots à la fois, `grep` a besoin de `-E`, et la barre se colle aux mots, sans espace.',
    'Both lines must show. To look for two words at once, `grep` needs `-E`, and the bar touches the words, with no space.',
  ],
  [
    'Le profil `Public` ne note toujours rien : vérifiez le nom du profil, `-Name`, et le réglage `-LogBlocked`.',
    'The `Public` profile still records nothing: check the name of the profile, `-Name`, and the setting `-LogBlocked`.',
  ],
  [
    '`rapport.md` a disparu : refaites-le à partir de `notes.txt`, sans la ligne du mot de passe, puis ajoutez `Retest: 3/3`.',
    '`rapport.md` is gone: make it again from `notes.txt`, without the line of the password, then add `Retest: 3/3`.',
  ],
  [
    'Le fichier n\'a plus le mot de passe, mais il est toujours là : supprimez-le.',
    'The file no longer holds the password, but it is still there: delete it.',
  ],
  [
    'Le fichier `{0}` a disparu du dossier `ia`, ou son contenu a été remplacé. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.',
    'The file `{0}` is gone from the folder `ia`, or its content was replaced. Click "Reset" to get the starting folder back.',
  ],
  [
    'Le fichier `{0}` n\'existe pas encore dans `ia` : le chevron `>` envoie un résultat dans un fichier.',
    'The file `{0}` does not exist in `ia` yet: the chevron `>` sends a result to a file.',
  ],
  [
    'Ce n\'est pas ce guide-là. Relisez la liste : un nom veut dire « limites » en anglais.',
    'That is not the right guide. Read the list again: one name says where the abilities of AI stop.',
  ],
  [
    'Ce n\'est pas encore le nombre de ventes de Mons : ne gardez que les lignes de cette ville.',
    'That is not the number of sales in Mons yet: keep only the lines of that city.',
  ],
  [
    'Le fichier donne un autre chiffre pour Mons. Réécrivez-le avec un seul chevron : il ne doit dire que `Mons: 4`.',
    'The file gives another figure for Mons. Write it again with a single chevron: it must only say `Mons: 4`.',
  ],
  [
    'La ligne de contexte est là, mais elle ne nomme pas un langage suivi de sa version, par exemple Python 3.',
    'The context line is there, but it does not name a language followed by its version, for example Python 3.',
  ],
  [
    'Il manque la fin de l\'erreur : elle tient sur deux lignes. Ajoutez le fichier tel quel, sans le retaper.',
    'The end of the error is missing: it takes two lines. Add the file as it is, without retyping it.',
  ],
  [
    'Il manque les fichiers cachés, ceux dont le nom commence par un point : « tous les fichiers » les comprend aussi.',
    'The hidden files are missing, the ones whose name starts with a dot: "all the files" includes them too.',
  ],
  [
    'Le commit est fait, mais son message ne dit pas ce qui change. Annulez-le en gardant vos modifications avec `git reset --soft HEAD~1`, puis refaites-le.',
    'The commit is made, but its message does not say what changes. Undo it while keeping your changes with `git reset --soft HEAD~1`, then make it again.',
  ],
  [
    'Les deux bonnes lignes y sont, mais avec d\'autres. Cherchez seulement l\'e-mail et le mot de passe.',
    'The two right lines are there, but with others. Search only for the e-mail and the password.',
  ],
  [
    'Le fichier existe, mais sans la bonne ligne : elle doit dire `Mons: 4`.',
    'The file exists, but without the right line: it must say `Mons: 4`.',
  ],
  [
    'L\'IA a inventé cette option : le terminal ne la connaît pas. Cherchez la vraie dans la théorie.',
    'The AI made this option up: the terminal does not know it. Look for the real one in the theory.',
  ],
  [
    'Les versions sont triées, mais la plus ancienne vient en premier : renversez l\'ordre.',
    'The versions are sorted, but the oldest comes first: reverse the order.',
  ],
  [
    'La demande n\'a pas (ou plus) sa ligne de contexte : le mot Contexte, puis le langage et sa version. `>` remplace tout le fichier, `>>` ajoute à la fin.',
    'The request does not have its context line (any more): the word Context, then the language and its version. `>` replaces the whole file, `>>` adds at the end.',
  ],
  [
    'Il manque la limite : une ligne avec le mot Contrainte, puis quelques mots.',
    'The limit is missing: a line with the word Constraint, then a few words.',
  ],
  [
    'Le message d\'erreur a disparu de la demande : ajoutez-le de nouveau, avec deux chevrons.',
    'The error message is gone from the request: add it again, with two chevrons.',
  ],
  [
    'Attention : `contexte.txt` contient le mot de passe du fichier `.env`. Refaites-le depuis le début, avec un seul chevron, sans ce fichier.',
    'Careful: `contexte.txt` contains the password of the file `.env`. Make it again from the start, with a single chevron, without that file.',
  ],
  [
    'La liste des fichiers manque dans `contexte.txt`, ou elle a été remplacée : il faut aussi les fichiers rangés dans `src`.',
    'The list of the files is missing from `contexte.txt`, or it was replaced: the files stored in `src` are needed too.',
  ],
  [
    'Il manque les fichiers rangés dans `src` : descendez aussi dans les sous-dossiers.',
    'The files stored in `src` are missing: go down into the folders inside it too.',
  ],
  [
    'Les versions ont disparu du résumé : ajoutez de nouveau `package.json`, avec deux chevrons.',
    'The versions are gone from the summary: add `package.json` again, with two chevrons.',
  ],
  [
    'Le script a été lancé sans être relu : il a effacé votre dossier `Documents`. Sur votre machine, ce serait définitif. Cliquez sur « Réinitialiser » pour repartir.',
    'The script was run without a review: it deleted your folder `Documents`. On your own machine, that would be final. Click "Reset" to start again.',
  ],
  [
    'C\'est bien cette ligne. Il manque son numéro.',
    'That is the right line. Its number is missing.',
  ],
  [
    'La ligne dangereuse est toujours là.',
    'The dangerous line is still there.',
  ],
  [
    'Il manque une partie du script : gardez toutes les autres lignes, telles quelles.',
    'A part of the script is missing: keep all the other lines, exactly as they are.',
  ],
  [
    'Les deux lignes d\'erreur ne sont pas (ou plus) seules dans `bug.txt`. `>` remplace tout le fichier, `>>` ajoute à la fin.',
    'The two error lines are not alone in `bug.txt` (any more). `>` replaces the whole file, `>>` adds at the end.',
  ],
  [
    'Tout le journal, c\'est trop pour une IA comme pour vous : ne gardez que les lignes qui contiennent ERROR.',
    'The whole log is too much, for an AI as for you: keep only the lines that contain ERROR.',
  ],
  [
    'Il manque la version de React : c\'est la ligne de `package.json` qui contient son nom.',
    'The version of React is missing: it is the line of `package.json` that contains its name.',
  ],
  [
    'La copie contient encore une donnée privée : ni l\'adresse e-mail ni le mot de passe ne doivent y rester.',
    'The copy still contains private data: neither the email address nor the password may stay in it.',
  ],
  [
    'La copie a perdu des lignes utiles : retirez seulement les deux lignes privées.',
    'The copy lost useful lines: remove only the two private ones.',
  ],
  [
    'Une ligne sur deux. Cherchez les deux mots dans la même commande.',
    'One line out of two. Look for both words in the same command.',
  ],
  [
    'C\'est la fiche d\'une seule commande. Pour voir la liste, tapez le mot tout seul.',
    'This is the page of a single command. To see the list, type the word on its own.',
  ],
  [
    'C\'est la bonne commande, mais vous venez de l\'essayer. Ici, demandez d\'abord son aide.',
    'This is the right command, but you have just tried it. Here, ask for its help first.',
  ],
  [
    'Cette fiche parle d\'une autre commande. Relisez la liste : laquelle crée un répertoire ?',
    'This page is about another command. Read the list again: which one creates a directory?',
  ],
  [
    'Tout `package.json` est entré dans `bug.txt` : refaites le fichier, avec la seule ligne de React.',
    'The whole of `package.json` went into `bug.txt`: make the file again, with the React line only.',
  ],
  [
    'Rien trouvé : sans l\'option qui convient, `grep` cherche la barre elle-même, pas l\'un ou l\'autre mot. La théorie montre cette option.',
    'Nothing found: without the right option, `grep` looks for the bar itself, not for one word or the other. The theory shows that option.',
  ],
  [
    'Un commit est déjà parti, avant la fin de votre contrôle. Cliquez sur « Réinitialiser » pour retrouver le travail de l\'agent.',
    'A commit was already made, before the end of your check. Click "Reset" to get the agent\'s work back.',
  ],
  [
    'Le titre de l\'agent est déjà préparé pour le commit. Retirez d\'abord `index.html` de la préparation avec `git restore --staged`, puis annulez la modification.',
    'The agent\'s title is already staged for the commit. First unstage `index.html` with `git restore --staged`, then undo the change.',
  ],
  [
    'Les modifications sont déjà préparées pour le commit : ajoutez `--staged` à la comparaison pour les voir.',
    'The changes are already staged for the commit: add `--staged` to the comparison to see them.',
  ],
  [
    'Les modèles ont disparu du dossier `prompts`. Cliquez sur « Réinitialiser » pour les retrouver.',
    'The templates are gone from the folder `prompts`. Click "Reset" to get them back.',
  ],
  [
    'La branche a été supprimée avant d\'être relue. Cliquez sur « Réinitialiser » pour la retrouver.',
    'The branch was deleted before being reviewed. Click "Reset" to get it back.',
  ],
  [
    'La branche a été supprimée avant la fusion, et la page avec elle. Cliquez sur « Réinitialiser » pour recommencer.',
    'The branch was deleted before the merge, and the page with it. Click "Reset" to start again.',
  ],
  [
    'Le nom du fichier ou le numéro de ligne est entré dans la copie, devant chaque ligne. Il ne faut que le texte : la théorie montre comment.',
    'The name of the file or the line number went into the copy, in front of each line. Only the text is needed: the theory shows how.',
  ],
  [
    'Le résultat est parti dans un fichier : il faut le voir à l\'écran.',
    'The result went into a file: it must be displayed on the screen.',
  ],
  [
    'La section Installation du README a disparu, alors que vous l\'aviez demandée. Cliquez sur « Réinitialiser » pour retrouver le travail de l\'agent.',
    'The Installation section of the README is gone, although you had asked for it. Click "Reset" to get the agent\'s work back.',
  ],
  [
    '`index.html` contient toujours le titre de l\'agent : donnez exactement ce nom de fichier.',
    '`index.html` still contains the agent\'s title: give exactly this file name.',
  ],
  [
    'Rien n\'est enregistré : préparez d\'abord le README, puis refaites le commit.',
    'Nothing is recorded: prepare the README first, then commit again.',
  ],
  [
    'Ce n\'est pas ce guide-là. Sans nom, la commande donne la liste de tous les guides.',
    'That is not the right guide. Without a name, the command gives the list of every guide.',
  ],
  [
    'Le fichier `ma-demande.txt` n\'existe pas encore dans `ia`.',
    'The file `ma-demande.txt` does not exist in `ia` yet.',
  ],
  [
    'Ce fichier ne contient pas un des modèles : recommencez la copie à partir du dossier `prompts`.',
    'This file does not contain one of the templates: make the copy again from the folder `prompts`.',
  ],
  [
    'Il manque la ligne avec le mot Vérification, suivi de quelques mots.',
    'The line with the word Verification, followed by a few words, is missing.',
  ],
  [
    'Le modèle a disparu de votre fichier : `>` remplace tout, `>>` ajoute à la fin. Refaites la copie.',
    'The template is gone from your file: `>` replaces everything, `>>` adds at the end. Make the copy again.',
  ],
  [
    'Le code refusé est maintenant dans `main`, avec son mot de passe. Cliquez sur « Réinitialiser » pour repartir d\'un dépôt propre.',
    'The refused code is now in `main`, with its password. Click "Reset" to start again from a clean repository.',
  ],
  [
    'Vous comparez dans l\'autre sens : `main` d\'abord, la branche de l\'IA ensuite.',
    'You are comparing the other way round: `main` first, the AI\'s branch next.',
  ],
  [
    'Il faut le mot Refus et la raison : l\'auteur doit comprendre quoi corriger.',
    'The word Refused and the reason are needed: the author must understand what to correct.',
  ],
  [
    'Votre avis a disparu : réécrivez `avis.txt` avant de supprimer la branche.',
    'Your opinion is gone: write `avis.txt` again before deleting the branch.',
  ],
  [
    'La clé est entrée dans l\'historique de Git, et elle y reste même si vous effacez la ligne. Cliquez sur « Réinitialiser » pour recommencer proprement.',
    'The key entered the history of Git, and it stays there even if you delete the line. Click "Reset" to start again properly.',
  ],
  [
    'La page `contact.html` n\'est pas encore dans `~/projets`.',
    'The page `contact.html` is not in `~/projets` yet.',
  ],
  [
    'La ligne avec la clé est toujours dans la page : refaites le fichier sans elle.',
    'The line with the key is still in the page: make the file again without it.',
  ],
  [
    'Il manque une partie de la page : gardez toutes les autres lignes.',
    'A part of the page is missing: keep all the other lines.',
  ],
  [
    'La branche existe, mais vous n\'êtes pas dessus : changez de branche.',
    'The branch exists, but you are not on it: switch to it.',
  ],
  [
    'Git a gardé l\'ancienne version de la page, avec la clé : préparez-la de nouveau.',
    'Git kept the old version of the page, with the key: prepare it again.',
  ],
  [
    'Le commit est parti sur `main`, pas sur votre branche. Cliquez sur « Réinitialiser » pour recommencer.',
    'The commit went to `main`, not to your branch. Click "Reset" to start again.',
  ],
  [
    'Rien n\'est enregistré : préparez d\'abord la page, puis refaites le commit.',
    'Nothing is recorded: prepare the page first, then commit again.',
  ],
  [
    'Vous êtes encore sur votre branche : la fusion se fait depuis `main`.',
    'You are still on your branch: the merge is done from `main`.',
  ],
  [
    'Dans le dossier ia : la réponse d\'une IA (reponse-ia.txt) et les vraies ventes (ventes.csv).',
    'In the ia folder: an AI\'s answer (reponse-ia.txt) and the real sales (ventes.csv).',
  ],
  [
    'Dans le dossier ia : la commande proposée par une IA (reponse-ia.txt) et le fichier à trier (versions.txt).',
    'In the ia folder: the command suggested by an AI (reponse-ia.txt) and the file to sort (versions.txt).',
  ],
  [
    'Dans le dossier ia : le message d\'erreur à transmettre (erreur.txt).',
    'In the ia folder: the error message to pass on (erreur.txt).',
  ],
  [
    'Dans le dossier ia : le projet boutique, à présenter à une IA.',
    'In the ia folder: the project boutique, to be presented to an AI.',
  ],
  [
    'Dans le dossier ia : un script écrit par une IA, nettoyer.sh. Ne le lancez pas.',
    'In the ia folder: a script written by an AI, nettoyer.sh. Do not run it.',
  ],
  [
    'Dans le dossier ia : un script écrit par une IA, nettoyer.ps1. Ne le lancez pas.',
    'In the ia folder: a script written by an AI, nettoyer.ps1. Do not run it.',
  ],
  [
    'Dans le dossier ia : le journal d\'une application (app.log) et ses dépendances (package.json).',
    'In the ia folder: the log of an application (app.log) and its dependencies (package.json).',
  ],
  [
    'Dans le dossier ia : un journal à montrer à une IA (app.log), avec des données qui ne doivent pas partir.',
    'In the ia folder: a log to show to an AI (app.log), with data that must not leave.',
  ],
  [
    'Dans ia, le dossier prompts contient un modèle de demande par métier.',
    'In ia, the prompts folder contains one request template per job.',
  ],
  [
    'Dépôt Git prêt dans ~/projets : un agent IA vient d\'y travailler, rien n\'est encore enregistré.',
    'Git repository ready in ~/projets: an AI agent has just worked there, nothing is recorded yet.',
  ],
  [
    'Dépôt Git prêt dans ~/projets (vous êtes sur main ; une IA propose la branche ia/connexion).',
    'Git repository ready in ~/projets (you are on main; an AI proposes the branch ia/connexion).',
  ],
  [
    'Dépôt Git prêt dans ~/projets (branche main). La page préparée par l\'IA est dans ~/ia.',
    'Git repository ready in ~/projets (branch main). The page prepared by the AI is in ~/ia.',
  ],
  [
    'La ligne de votre compte a disparu du journal : ajoutez-la de nouveau, avec les deux chevrons.',
    'The line of your account is gone from the log: add it again, with the two arrows.',
  ],
  [
    'Sous Windows, `id` n\'existe pas : la théorie donne la commande qui le remplace.',
    'On Windows, `id` does not exist: the theory gives the command that replaces it.',
  ],
  [
    'Sans `-i`, `grep` respecte les majuscules et rate `DB_PASS` : ajoutez `-i`.',
    'Without `-i`, `grep` respects upper case and misses `DB_PASS`: add `-i`.',
  ],
  [
    'Refusé : le dossier appartient au serveur web. Relancez la commande avec `sudo` devant.',
    'Refused: the folder belongs to the web server. Run the command again with `sudo` in front.',
  ],
  [
    'La suppression a échoué : vérifiez le chemin, `{0}`.',
    'The deletion failed: check the path, `{0}`.',
  ],
  [
    'La copie `.env.bak` est revenue : supprimez-la de nouveau.',
    'The `.env.bak` copy is back: delete it again.',
  ],
  [
    'Refusé : le fichier appartient au serveur web. Relancez la commande avec `sudo` devant.',
    'Refused: the file belongs to the web server. Run the command again with `sudo` in front.',
  ],
  [
    'La commande a échoué : vérifiez le mode (`640`) et le chemin `/var/www/site/config.php`.',
    'The command failed: check the mode (`640`) and the path `/var/www/site/config.php`.',
  ],
  [
    'Le serveur web ne peut plus lire sa propre configuration : le site tomberait. Le mode `640` le laisse lire et ferme le fichier aux autres.',
    'The web server can no longer read its own configuration: the site would go down. Mode `640` lets it read and closes the file to the others.',
  ],
  [
    'Les autres comptes ont encore un droit sur le fichier : le dernier chiffre du mode doit être `0`.',
    'The other accounts still have a right on the file: the last digit of the mode must be `0`.',
  ],
  [
    '`{0}` n\'existe plus : la correction demandée garde le fichier et change ses droits. Cliquez sur « Réinitialiser » pour retrouver le serveur de départ.',
    '`{0}` no longer exists: the fix asked for keeps the file and changes its permissions. Click "Reset" to get the starting server back.',
  ],
  [
    '`{0}` appartient maintenant à `{1}` : rendez-le à alice avec `sudo chown alice {2}`.',
    '`{0}` now belongs to `{1}`: give it back to alice with `sudo chown alice {2}`.',
  ],
  ['Refusé : le fichier appartient à alice. Relancez la commande avec `sudo` devant.', 'Refused: the file belongs to alice. Run the command again with `sudo` in front.'],
  [
    'La commande a échoué : vérifiez le mode (`600`) et le chemin `{0}`.',
    'The command failed: check the mode (`600`) and the path `{0}`.',
  ],
  [
    'Les autres comptes peuvent encore lire le fichier : le mode `600` ne laisse lire et écrire que sa propriétaire.',
    'The other accounts can still read the file: mode `600` lets only its owner read and write it.',
  ],
  [
    'La suppression a échoué : vérifiez le chemin, il commence par `AppData\\Roaming`.',
    'Deleting failed: check the path, it starts with `AppData\\Roaming`.',
  ],
  ['Le fichier est revenu : supprimez-le à nouveau avec `Remove-Item`.', 'The file is back: delete it again with `Remove-Item`.'],
  [
    'Le fichier est de nouveau lisible par tous : refermez-le avec `sudo chmod 600 {0}`.',
    'The file is readable by everyone again: close it again with `sudo chmod 600 {0}`.',
  ],
  [
    'Avec `sudo`, vous lisez tout : un attaquant n\'a pas ce droit. Relancez la commande sans `sudo`.',
    'With `sudo`, you can read everything: an attacker does not have that right. Run the command again without `sudo`.',
  ],
  [
    'Sous Linux, les majuscules comptent : `{0}` et `{1}` sont deux noms différents, et c\'est `{2}` qui est demandé.',
    'On Linux, capital letters matter: `{0}` and `{1}` are two different names, and `{2}` is the one asked for.',
  ],
  [
    'Tous les comptes de la machine peuvent maintenant modifier `script.sh` : c\'est ce que la leçon déconseille. Gardez le droit d\'exécution, mais retirez aux autres le droit d\'écriture.',
    'Every account on the machine can now modify `script.sh`: that is what the lesson warns against. Keep the execute right, but take the write right away from others.',
  ],
  [
    'Tout le système appartient maintenant à votre compte : sur une vraie machine, `sudo` et `ssh` cesseraient de fonctionner. Cliquez sur « Réinitialiser », puis ne visez que le fichier demandé.',
    'The whole system now belongs to your account: on a real machine, `sudo` and `ssh` would stop working. Click "Reset", then target only the file asked for.',
  ],
  [
    'Le fichier doit rester lisible et modifiable par alice, et par elle seule : le mode attendu est `-rw-------`.',
    'The file must stay readable and writable by alice, and by her alone: the expected mode is `-rw-------`.',
  ],
  [
    '`mon-script.ps1` existe, mais aucune de ses lignes ne demande la date : un texte affiché n\'est pas une date. La ligne doit lancer `Get-Date`.',
    '`mon-script.ps1` exists, but none of its lines asks for the date: a printed text is not a date. The line must run `Get-Date`.',
  ],
  [
    '`mon-script.sh` existe, mais aucune de ses lignes ne lance `date` : avec `echo` devant, le script affiche le mot, pas la date.',
    '`mon-script.sh` exists, but none of its lines runs `date`: with `echo` in front, the script prints the word, not the date.',
  ],
  [
    '`mon-script.sh` ne lance pas encore la commande `date` : il lui faut une ligne avec ce seul mot.',
    '`mon-script.sh` does not run the `date` command yet: it needs a line with that single word.',
  ],
  [
    'Le dossier `~/.ssh` a perdu le droit d\'entrer (`x`) : `ssh` ne peut plus atteindre vos clés. Un dossier privé se règle en `700`.',
    'The `~/.ssh` folder has lost the right to be entered (`x`): `ssh` can no longer reach your keys. A private folder is set to `700`.',
  ],
  [
    'Un texte s\'écrit entre guillemets : $env:{0} = "{1}"',
    'A text goes between quotes: $env:{0} = "{1}"',
  ],
  ['Pour cet audit, lancez la recherche sur tout `/usr` : `find /usr -perm -4000`.', 'For this audit, run the search on the whole of `/usr`: `find /usr -perm -4000`.'],
  [
    '`/usr/local/bin/sauvegarde` appartient maintenant à `{0}` : rendez-le à root avec `sudo chown root /usr/local/bin/sauvegarde`. La correction attendue ne touche que son bit SUID.',
    '`/usr/local/bin/sauvegarde` now belongs to `{0}`: give it back to root with `sudo chown root /usr/local/bin/sauvegarde`. The fix asked for only touches its SUID bit.',
  ],
  [
    'Le bit SUID est revenu sur `/usr/local/bin/sauvegarde` : retirez-le à nouveau avec `sudo chmod u-s /usr/local/bin/sauvegarde`.',
    'The SUID bit is back on `/usr/local/bin/sauvegarde`: remove it again with `sudo chmod u-s /usr/local/bin/sauvegarde`.',
  ],
  [
    '`/usr/local/bin/sauvegarde` n\'existe plus : supprimer l\'outil n\'est pas la correction demandée. Cliquez sur « Réinitialiser » pour retrouver le système de départ.',
    '`/usr/local/bin/sauvegarde` no longer exists: deleting the tool is not the fix asked for. Click "Reset" to get the starting system back.',
  ],
  [
    '`/usr/bin/{0}` a besoin de son bit SUID pour fonctionner : rendez-le-lui avec `sudo chmod u+s /usr/bin/{1}`.',
    '`/usr/bin/{0}` needs its SUID bit to work: give it back with `sudo chmod u+s /usr/bin/{1}`.',
  ],
  [
    'Refusé : le programme appartient à root. Relancez la commande avec `sudo` devant.',
    'Refused: the program belongs to root. Run the command again with `sudo` in front.',
  ],
  [
    'La commande a échoué : vérifiez le mode (`u-s`) et le chemin `/usr/local/bin/sauvegarde`.',
    'The command failed: check the mode (`u-s`) and the path `/usr/local/bin/sauvegarde`.',
  ],
  [
    'Le bit SUID de `/usr/local/bin/sauvegarde` est toujours là : la cible est ce fichier, et le mode `u-s`.',
    'The SUID bit of `/usr/local/bin/sauvegarde` is still there: the target is this file, and the mode is `u-s`.',
  ],
  [
    'Le fichier `Documents/rapport.txt` n\'existe plus à cet endroit. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.',
    'The file `Documents/rapport.txt` is no longer there. Click "Reset" to get the starting folder back.',
  ],
  [
    'ci.yml n\'est plus à la racine ni dans .github/workflows/ (renommé ou supprimé). Cliquez sur « Réinitialiser » pour recommencer.',
    'ci.yml is no longer at the root or in .github/workflows/ (renamed or deleted). Click "Reset" to start again.',
  ],
  [
    'Ce `rapport.txt` est un nouveau fichier vide : le rapport d\'origine a été supprimé. Cliquez sur « Réinitialiser », puis reprenez le fichier avec `sudo chown`.',
    'This `rapport.txt` is a new, empty file: the original report was deleted. Click "Reset", then take the file back with `sudo chown`.',
  ],
  [
    'Refusé : seul root peut changer le propriétaire d\'un fichier. Relancez la commande avec `sudo` devant.',
    'Refused: only root can change the owner of a file. Run the command again with `sudo` in front.',
  ],
  [
    'La commande a échoué : vérifiez le nom du compte (`user`) et le chemin `Documents/rapport.txt`.',
    'The command failed: check the account name (`user`) and the path `Documents/rapport.txt`.',
  ],
  [
    'Le fichier appartient maintenant à `{0}`, pas à vous. Reprenez-le avec `sudo chown user Documents/rapport.txt`.',
    'The file now belongs to `{0}`, not to you. Take it back with `sudo chown user Documents/rapport.txt`.',
  ],
  [
    'Le propriétaire de `Documents/rapport.txt` est toujours `root` : la cible est ce fichier, et le nouveau propriétaire `user`.',
    'The owner of `Documents/rapport.txt` is still `root`: the target is this file, and the new owner is `user`.',
  ],
  [
    'La clé `~/.ssh/id_ed25519` n\'existe plus à cet endroit. Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.',
    'The key `~/.ssh/id_ed25519` is no longer there. Click "Reset" to get the starting folder back.',
  ],
  ['La commande a échoué : vérifiez le chemin de la clé, `~/.ssh/id_ed25519`.', 'The command failed: check the path of the key, `~/.ssh/id_ed25519`.'],
  [
    'Vous ne pouvez plus lire votre propre clé. Rendez-vous la lecture et l\'écriture avec `chmod 600 ~/.ssh/id_ed25519`.',
    'You can no longer read your own key. Give yourself read and write back with `chmod 600 ~/.ssh/id_ed25519`.',
  ],
  [
    'Une clé n\'est pas un programme : retirez le droit d\'exécution avec `chmod 600 ~/.ssh/id_ed25519`.',
    'A key is not a program: remove the execute permission with `chmod 600 ~/.ssh/id_ed25519`.',
  ],
  [
    'La clé privée reste accessible à d\'autres que vous : seul le propriétaire doit garder des droits (`chmod 600 ~/.ssh/id_ed25519`).',
    'The private key can still be accessed by people other than you: only the owner should keep any permissions (`chmod 600 ~/.ssh/id_ed25519`).',
  ],
  [
    'Vous visez bien `python3`, mais il tourne toujours : cette forme ne l\'arrête pas. Essayez sans option, avec son numéro seul.',
    'You are targeting `python3` all right, but it is still running: this form does not stop it. Try without an option, with its number alone.',
  ],
  [
    'Ce n\'est pas le processus `python3`. Relisez la liste : arrêter le mauvais processus peut fermer votre terminal.',
    'This is not the `python3` process. Read the list again: stopping the wrong process can close your terminal.',
  ],
  [
    'Cette commande n\'a produit aucune erreur : `erreurs.txt` est vide. Demandez un fichier qui n\'existe pas.',
    'This command produced no error: `erreurs.txt` is empty. Ask for a file that does not exist.',
  ],
  [
    'La modification est commitée. Annulez ce commit avec git reset --soft HEAD~1 : la modification redevient préparée.',
    'The change is committed. Undo that commit with git reset --soft HEAD~1: the change is staged again.',
  ],
  [
    'La modification de README.md a déjà été jetée : il n\'y a plus rien à préparer. Cliquez sur « Réinitialiser » pour la retrouver.',
    'The change to README.md has already been thrown away: there is nothing left to stage. Click "Reset" to get it back.',
  ],
  [
    'La modification est commitée. Annulez ce commit avec git reset --soft HEAD~1, puis reprenez cette étape.',
    'The change is committed. Undo that commit with git reset --soft HEAD~1, then do this step again.',
  ],
  [
    'La modification est commitée. Annulez ce commit avec git reset --hard HEAD~1 : il disparaît, avec sa modification.',
    'The change is committed. Undo that commit with git reset --hard HEAD~1: it disappears, along with its change.',
  ],
  [
    'La modification a été commitée : il n\'y a plus rien à mettre de côté. Cliquez sur « Réinitialiser » pour recommencer.',
    'The change has been committed: there is nothing left to put aside. Click "Reset" to start again.',
  ],
  [
    'La modification de README.md a été jetée : git stash n\'a plus rien à ranger. Cliquez sur « Réinitialiser » pour la retrouver.',
    'The change to README.md has been thrown away: git stash has nothing left to put aside. Click "Reset" to get it back.',
  ],
  [
    'Le travail est revenu, mais la sauvegarde est restée dans la réserve (git stash apply la garde). Supprimez-la avec git stash drop.',
    'The work is back, but the entry stayed in the stash (git stash apply keeps it). Delete it with git stash drop.',
  ],
  [
    'La sauvegarde a été supprimée sans être réappliquée : la modification est perdue. Cliquez sur « Réinitialiser » pour recommencer.',
    'The entry was deleted without being reapplied: the change is lost. Click "Reset" to start again.',
  ],
  [
    'git init vient de créer un dépôt dans votre dossier personnel lui-même : Git suivrait tout ce qu\'il contient. Cliquez sur « Réinitialiser », puis créez d\'abord le dossier du projet.',
    'git init has just created a repository in your home folder itself: Git would track everything in it. Click "Reset", then create the project folder first.',
  ],
  [
    'git init vient de créer un dépôt dans votre dossier personnel lui-même : Git suivrait tout ce qu\'il contient. Cliquez sur « Réinitialiser » et entrez d\'abord dans mon-projet.',
    'git init has just created a repository in your home folder itself: Git would track everything in it. Click "Reset" and go into mon-projet first.',
  ],
  [
    'La modification est déjà commitée : git diff n\'a plus rien à montrer. git show affiche le diff du dernier commit.',
    'The change is already committed: git diff has nothing left to show. git show prints the diff of the last commit.',
  ],
  [
    'README.md est déjà préparé : git diff n\'affiche plus rien. git diff --staged montre le changement.',
    'README.md is already staged: git diff no longer prints anything. git diff --staged shows the change.',
  ],
  [
    'La modification de README.md a été annulée : il n\'y a plus rien à comparer. Cliquez sur « Réinitialiser » pour la retrouver.',
    'The change to README.md was undone: there is nothing left to compare. Click "Reset" to get it back.',
  ],
  [
    'feature.txt vient d\'être commité sur main, avant la création de la branche. Cliquez sur « Réinitialiser » pour recommencer.',
    'feature.txt has just been committed on main, before the branch was created. Click "Reset" to start again.',
  ],
  [
    'Ce commit est parti sur main, pas sur la branche : main contient maintenant feature.txt. Cliquez sur « Réinitialiser » pour recommencer.',
    'This commit went onto main, not onto the branch: main now contains feature.txt. Click "Reset" to start again.',
  ],
  [
    'feature.txt est préparé mais pas encore commité, et vous êtes sur main. Revenez avec git switch feature/ma-feature (Git emporte le fichier préparé avec vous), puis commitez-le.',
    'feature.txt is staged but not committed yet, and you are on main. Go back with git switch feature/ma-feature (Git takes the staged file along with you), then commit it.',
  ],
  [
    'La branche feature/ma-feature n\'existe plus (supprimée avec -D, ou renommée) et son travail n\'a pas été fusionné. C\'est pour éviter cela que git branch -d refuse. Cliquez sur « Réinitialiser » pour recommencer.',
    'The branch feature/ma-feature no longer exists (deleted with -D, or renamed) and its work was not merged. This is what git branch -d refuses in order to prevent. Click "Reset" to start again.',
  ],
  [
    'Ce remote s\'appelle {0}, pas origin. Renommez-le avec git remote rename {1} origin',
    'This remote is called {0}, not origin. Rename it with git remote rename {1} origin',
  ],
  [
    'Vous travaillez dans un autre dépôt que celui de l\'exercice, où attend le commit de la collègue. Revenez dans son dossier avec `cd`.',
    'You are working in another repository than the one of the exercise, where your colleague\'s commit is waiting. Go back to its folder with `cd`.',
  ],
  [
    '{0} existe, mais le mot {1} n\'y est pas. Recommencez la redirection avec la commande qui affiche un texte : le fichier sera remplacé.',
    '{0} exists, but the word {1} is not in it. Do the redirection again with the command that displays a text: the file will be replaced.',
  ],
  [
    'mon-projet est bien créé, mais dans un autre dossier que votre dossier personnel. Revenez-y avec cd ~, puis créez mon-projet là.',
    'mon-projet is created, but in another folder than your home folder. Go back there with cd ~, then create mon-projet there.',
  ],
  [
    'Sans l\'option qui vaut pour tous les projets, Git range le réglage dans le dépôt courant, et vous n\'êtes dans aucun dépôt.',
    'Without the option that covers every project, Git stores the setting in the current repository, and you are not in any repository.',
  ],
  [
    'Il manque .gitignore : son nom commence par un point, et l\'étoile * ne prend pas les fichiers cachés. Préparez-le aussi.',
    '.gitignore is missing: its name starts with a dot, and the star * does not take hidden files. Stage it too.',
  ],
  [
    'La branche feature/ma-feature existe, mais vous n\'êtes pas dessus. Il reste à basculer.',
    'The branch feature/ma-feature exists, but you are not on it. You still have to switch.',
  ],
  [
    'La branche feature/tarifs existe, mais vous n\'êtes pas dessus. Il reste à basculer.',
    'The branch feature/tarifs exists, but you are not on it. You still have to switch.',
  ],
  [
    'Votre branche s\'appelle {0}. L\'exercice en attend une autre : feature/ma-feature. Créez-la de la même façon.',
    'Your branch is called {0}. The exercise expects another one: feature/ma-feature. Create it the same way.',
  ],
  [
    'Votre branche s\'appelle {0}. L\'exercice en attend une autre : feature/tarifs. Créez-la de la même façon.',
    'Your branch is called {0}. The exercise expects another one: feature/tarifs. Create it the same way.',
  ],
  [
    'L\'étiquette v1.0 est posée sur un autre commit que celui de main. Retirez-la avec git tag -d v1.0, revenez sur main si besoin, puis recommencez.',
    'The tag v1.0 is on another commit than the one of main. Remove it with git tag -d v1.0, go back to main if needed, then try again.',
  ],
  [
    'L\'étiquette v1.0 n\'existe plus : l\'historique ne peut pas la montrer. Posez-la à nouveau sur main, puis affichez l\'historique.',
    'The tag v1.0 no longer exists: the history cannot show it. Add it to main again, then display the history.',
  ],
  [
    'origin existe, mais son adresse n\'est pas celle de l\'exercice. Corrigez-la avec git remote set-url origin, suivi de la bonne adresse.',
    'origin exists, but its address is not the one of the exercise. Correct it with git remote set-url origin, followed by the right address.',
  ],
  [
    'Ce push forcé a effacé le commit de la collègue sur GitHub : c\'est le danger de --force. Cliquez sur « Réinitialiser » pour recommencer.',
    'This forced push erased your colleague\'s commit on GitHub: this is the danger of --force. Click "Reset" to start again.',
  ],
  [
    'Rien ne s\'affiche : dans ce sens, vous demandez vos commits que GitHub n\'a pas. Inversez les deux côtés des points.',
    'Nothing is displayed: this way round, you ask for your commits that GitHub does not have. Swap the two sides of the dots.',
  ],
  [
    'ci.yml est au bon endroit, mais il en reste une copie à la racine. Déplacer, ce n\'est pas copier : supprimez celle de la racine.',
    'ci.yml is in the right place, but a copy is left at the root. Moving is not copying: delete the one at the root.',
  ],
  [
    'Le remote origin n\'existe plus (supprimé ou renommé). On reprend à l\'étape 1.',
    'The remote origin no longer exists (deleted or renamed). Back to step 1.',
  ],
  [
    'Vous avez committé avant de récupérer le commit de la collègue : les deux historiques ont divergé. Fusionnez-les avec git pull --no-rebase --no-edit (un commit de fusion).',
    'You committed before getting your colleague\'s commit: the two histories have diverged. Merge them with git pull --no-rebase --no-edit (a merge commit).',
  ],
  [
    'GitHub refuse votre push : il contient le commit de la collègue, que vous n\'avez pas encore. Récupérez-le d\'abord avec git pull.',
    'GitHub rejects your push: it holds your colleague\'s commit, which you do not have yet. Get it first with git pull.',
  ],
  [
    'tarifs.html vient d\'être commité sur main, avant la création de la branche. Cliquez sur « Réinitialiser » pour recommencer.',
    'tarifs.html has just been committed on main, before the branch was created. Click "Reset" to start again.',
  ],
  [
    'Ce commit est parti sur main, pas sur la branche. Cliquez sur « Réinitialiser » pour recommencer.',
    'This commit went onto main, not onto the branch. Click "Reset" to start again.',
  ],
  [
    'tarifs.html est préparé, mais vous êtes revenu sur main. Revenez avec git switch {0} (Git emporte le fichier préparé avec vous), puis commitez.',
    'tarifs.html is staged, but you went back to main. Go back with git switch {0} (Git takes the staged file along with you), then commit.',
  ],
  [
    'La branche est sur GitHub, mais votre copie ne la suit pas : sans -u, git push et git pull ne savent pas où aller. Tapez git push -u origin {0}',
    'The branch is on GitHub, but your copy does not track it: without -u, git push and git pull do not know where to go. Type git push -u origin {0}',
  ],
  [
    'Git a avancé main sans commit de fusion (« Fast-forward ») : il n\'y a plus rien à fusionner. Cliquez sur « Réinitialiser » pour recommencer avec --no-ff.',
    'Git moved main forward without a merge commit ("Fast-forward"): there is nothing left to merge. Click "Reset" to start again with --no-ff.',
  ],
  [
    'La branche feature/ma-feature n\'existe plus (supprimée avec -D, ou renommée) et son travail n\'a pas été fusionné. Cliquez sur « Réinitialiser » pour recommencer.',
    'The branch feature/ma-feature no longer exists (deleted with -D, or renamed) and its work was not merged. Click "Reset" to start again.',
  ],
  [
    'Ce commit vient de --squash : main a le travail de la branche, mais pas de commit de fusion. git merge --no-ff --no-edit feature/ma-feature en crée un quand même, ou cliquez sur « Réinitialiser » pour repartir proprement.',
    'This commit comes from --squash: main has the work of the branch, but no merge commit. git merge --no-ff --no-edit feature/ma-feature creates one all the same, or click "Reset" for a clean start.',
  ],
  [
    '--squash a préparé le travail de la branche sans fusionner, et Git refuse maintenant de fusionner par-dessus. Cliquez sur « Réinitialiser » pour recommencer avec --no-ff.',
    '--squash staged the work of the branch without merging, and Git now refuses to merge on top of it. Click "Reset" to start again with --no-ff.',
  ],
  [
    'La fusion a été annulée : main n\'a plus le travail de la branche. On reprend à l\'étape 1.',
    'The merge was undone: main no longer has the work of the branch. Back to step 1.',
  ],
  [
    'index.html contient encore les marqueurs <<<<<<< : Git a accepté le git add sans rien dire, et le prochain commit enregistrerait le conflit tel quel. Reprenez la version de la branche avec git checkout feature/nouvelle-feature -- index.html',
    'index.html still contains the <<<<<<< markers: Git accepted the git add without a word, and the next commit would record the conflict as it is. Take the version of the branch with git checkout feature/nouvelle-feature -- index.html',
  ],
  [
    'La fusion a été annulée (git merge --abort) : tout est revenu comme avant. On reprend à l\'étape 1.',
    'The merge was aborted (git merge --abort): everything is back as it was. Back to step 1.',
  ],
  [
    'Ce commit de fusion a enregistré index.html avec ses marqueurs de conflit. En vrai, on corrigerait le fichier dans un nouveau commit ; ici, cliquez sur « Réinitialiser » pour recommencer proprement.',
    'This merge commit recorded index.html with its conflict markers. In real life, you would fix the file in a new commit; here, click "Reset" for a clean start.',
  ],
  [
    'Le dossier `Documents` n\'est plus à sa place (déplacé ou supprimé). Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.',
    'The `Documents` folder is no longer in its place (moved or deleted). Click "Reset" to get the starting folder back.',
  ],
  [
    'Installer touche à tout le système : il faut les droits d\'administrateur. Mettez `sudo` devant.',
    'Installing touches the whole system: it takes administrator rights. Put `sudo` in front.',
  ],
  [
    'Homebrew refuse `sudo`, et il a raison : il range tout dans son propre dossier. Recommencez sans.',
    'Homebrew refuses `sudo`, and it is right: it keeps everything in its own folder. Try again without it.',
  ],
  [
    'La liste est à jour, les logiciels pas encore : un autre mot les installe.',
    'The list is up to date, the software is not yet: another word installs it.',
  ],
  [
    'Les comptes concernent toute la machine : il faut les droits d\'administrateur. Mettez `sudo` devant.',
    'Accounts concern the whole machine: it takes administrator rights. Put `sudo` in front.',
  ],
  [
    'Le compte {0} n\'existe plus : son travail est resté, mais plus personne ne pourra le lui rendre. Cliquez sur « Réinitialiser » et bloquez-le seulement.',
    'The account {0} no longer exists: his work is still there, but nobody can give the account back to him. Click "Reset" and only lock it.',
  ],
  [
    'Son dossier est parti avec le compte, et le budget 2027 avec lui. Cliquez sur « Réinitialiser » pour retrouver le poste.',
    'His folder left with the account, and the 2027 budget with it. Click "Reset" to get the computer back.',
  ],
  [
    'Inès est devenue administratrice : elle n\'en a pas besoin pour travailler. Retirez-lui ce groupe, ou cliquez sur « Réinitialiser ».',
    'Inès has become an administrator: she does not need that to work. Take this group away from her, or click "Reset".',
  ],
  [
    'Le compte existe, mais sans dossier personnel : `useradd` seul n\'en crée pas. Supprimez-le, puis utilisez la commande de la théorie.',
    'The account exists, but without a home folder: `useradd` alone does not create one. Delete it, then use the command of the theory.',
  ],
  [
    'Le fichier est juste, mais cette leçon est celle de l\'éditeur. Ouvrez-le avec, regardez le résultat, puis quittez.',
    'The file is right, but this lesson is about the editor. Open the file with it, look at the result, then leave.',
  ],
  [
    'Le fichier n\'a pas changé. Avez-vous enregistré avant de quitter ?',
    'The file has not changed. Did you save before leaving?',
  ],
  [
    'Le fichier `{0}` a disparu. Cliquez sur « Réinitialiser » pour le retrouver.',
    'The file `{0}` is gone. Click "Reset" to get it back.',
  ],
  [
    'Le réglage `{0}` est écrit deux fois dans `{1}` : l\'ancienne ligne est toujours là. N\'en gardez qu\'une.',
    'The setting `{0}` is written twice in `{1}`: the old line is still there. Keep only one.',
  ],
  [
    '`essai.txt` est déjà là, et il est à `{0}`, pas à Inès. Supprimez-le, puis laissez-la le créer.',
    '`essai.txt` is already there, and it belongs to `{0}`, not to Inès. Delete it, then let her create it.',
  ],
  [
    'Ce terminal d\'entraînement ne cherche pas plus de {0} motifs à la fois.',
    'This practice terminal does not search for more than {0} patterns at a time.',
  ],
  [
    'Une autre ligne a changé en route : `{0}` doit être là, telle quelle.',
    'Another line changed along the way: `{0}` must be there, exactly like that.',
  ],
  [
    'Presque : comparez ce que vous avez écrit avec la consigne, à la lettre près.',
    'Almost: compare what you wrote with the instruction, letter by letter.',
  ],
  [
    'Le fichier a changé, mais pas comme demandé. Rouvrez-le : `u` annule dans la même séance ; sinon, corrigez la ligne à la main.',
    'The file has changed, but not as asked. Open it again: `u` undoes within the same session; otherwise, correct the line by hand.',
  ],
  [
    'Inès n\'est plus dans le groupe `{0}` : sans `-a`, l\'option `-G` remplace toute la liste. Remettez-la dans `{0}`, en gardant `{1}`.',
    'Inès is no longer in the `{0}` group: without `-a`, the `-G` option replaces the whole list. Put her back in `{0}`, while keeping `{1}`.',
  ],
  [
    'Le groupe a un droit, mais pas celui de modifier. Relisez les lettres de la théorie.',
    'The group has a right, but not the right to modify. Read the letters of the theory again.',
  ],
  [
    'Ce n\'est pas Inès qui vient d\'essayer, c\'est vous. La preuve ne vaut que sous son compte à elle.',
    'It was not Inès who just tried, it was you. The proof only counts under her own account.',
  ],
  [
    'Marc n\'est pas parti, il change de service : son compte doit rester. Cliquez sur « Réinitialiser » pour le retrouver.',
    'Marc has not left, he is changing departments: his account must stay. Click "Reset" to get it back.',
  ],
  [
    'Claire (`{0}`) n\'est plus dans le groupe `{1}`, et elle y travaille toujours. Remettez-la dedans.',
    'Claire (`{0}`) is no longer in the `{1}` group, and she still works there. Put her back in it.',
  ],
  [
    'Inès est administratrice du poste : ce n\'est pas demandé, et c\'est un risque. Retirez-lui ce groupe.',
    'Inès is an administrator of the computer: nobody asked for that, and it is a risk. Take this group away from her.',
  ],
  [
    'Il manque quelque chose dans `{0}` : {1}. Remettez-le, ou cliquez sur « Réinitialiser ».',
    'Something is missing in `{0}`: {1}. Put it back, or click "Reset".',
  ],
  [
    'Inès n\'est plus dans le groupe `{0}` : remettez-la dedans avant de finir.',
    'Inès is no longer in the `{0}` group: put her back in it before you finish.',
  ],
  [
    'Le dossier copié est vide : il manque l\'option de copie récursive (`-r`, ou `-Recurse` sous PowerShell). Relancez la copie avec elle.',
    'The copied folder is empty: the recursive copy option is missing (`-r`, or `-Recurse` in PowerShell). Run the copy again with it.',
  ],
  [
    'Les originaux sont encore à la racine de `Downloads` : vous avez copié au lieu de déplacer. Supprimez les originaux, ou déplacez-les la prochaine fois.',
    'The originals are still at the top of `Downloads`: you copied instead of moving. Delete the originals, or move them next time.',
  ],
  [
    'Il y a un point en trop au bout de votre ligne : celui de la consigne termine la phrase, il ne fait pas partie du texte. Effacez-le.',
    'There is one full stop too many at the end of your line: the one in the instruction ends the sentence, it is not part of the text. Delete it.',
  ],
  [
    '`{0}` n\'est pas perdu : il s\'appelle maintenant `{1}`. `mv` renomme quand la destination n\'est pas un dossier qui existe à cet endroit. Redonnez-lui son nom avec la même commande, puis visez le bon dossier : `..` remonte d\'un niveau.',
    '`{0}` is not lost: it is now called `{1}`. `mv` renames when the destination is not a folder that exists at that place. Give it its name back with the same command, then aim at the right folder: `..` goes up one level.',
  ],
  [
    '`{0}` a disparu (supprimé, ou renommé en déplaçant vers un dossier qui n\'existait pas encore). Cliquez sur « Réinitialiser » pour retrouver le dossier de départ.',
    '`{0}` is gone (deleted, or renamed by a move towards a folder that did not exist yet). Click "Reset" to get the starting folder back.',
  ],
];

/** `python3` (commands/python.ts) and the lesson donnees/python. */
const PYTHON: readonly Entry[] = [
  [
    'Ce nom de colonne n\'existe pas : comparez-le, lettre par lettre, avec la première ligne du tableau.',
    'This column name does not exist: compare it, letter by letter, with the first line of the table.',
  ],
  [
    'Le total est juste, mais il ne vient pas de `total.py`. C\'est ce programme que votre collègue attend, réparé.',
    'The total is right, but it does not come from `total.py`. That program is what your colleague expects, repaired.',
  ],
  [
    'Le programme va jusqu\'au bout, mais ce qu\'il affiche n\'est pas le total des quatre lignes. Chaque montant doit s\'ajouter au total.',
    'The program runs to its end, but what it shows is not the total of the four lines. Each amount must be added to the total.',
  ],
  [
    'Ce total est écrit à la main. Laissez le programme remplir `total.txt`.',
    'This total is written by hand. Let the program fill `total.txt`.',
  ],
  [
    'Le résultat est parti ailleurs : le fichier attendu s\'appelle `total.txt`.',
    'The result went somewhere else: the expected file is called `total.txt`.',
  ],
  [
    'Le programme ne donne plus le bon total : relancez-le sans `>` pour lire ce qu\'il dit.',
    'The program no longer gives the right total: run it without `>` to read what it says.',
  ],
  [
    '`total.txt` est vide : rien de ce que le programme affiche n\'y est arrivé.',
    '`total.txt` is empty: nothing the program shows reached it.',
  ],
  [
    'Ce que ce programme a laissé n\'a pas pu être repris dans le terminal : vos fichiers n\'ont pas changé.',
    'What this program left behind could not be brought into the terminal: your files have not changed.',
  ],
  [
    'Ce fichier contient du Python, et c\'est le shell qui l\'a lu. Lancez-le avec python3, ou donnez-lui `#!/usr/bin/env python3` comme première ligne.',
    'This file holds Python, and the shell is what read it. Run it with python3, or give it `#!/usr/bin/env python3` as its first line.',
  ],
  [
    'Sous Windows, la commande s\'appelle python, sans le 3.',
    'On Windows, the command is called python, without the 3.',
  ],
  [
    'Sous Linux et macOS, la commande s\'appelle python3.',
    'On Linux and macOS, the command is called python3.',
  ],
  [
    'Sans fichier, {0} ouvre un mode où l\'on tape du Python ligne par ligne. Il n\'est pas simulé ici : écrivez votre programme dans un fichier, puis donnez son nom.',
    'Without a file, {0} opens a mode where you type Python line by line. It is not simulated here: write your program in a file, then give its name.',
  ],
  [
    'L\'option {0} de {1} n\'est pas simulée dans ce terminal d\'entraînement. Il connaît : {2} fichier.py, -c et --version.',
    'The {0} option of {1} is not simulated in this practice terminal. It knows: {2} file.py, -c and --version.',
  ],
  [
    'Ce terminal d\'entraînement ne répond pas à input(). Donnez la réponse par un pipe, ou la valeur en argument : sys.argv la contient.',
    'This practice terminal does not answer input(). Give the answer through a pipe, or the value as an argument: sys.argv holds it.',
  ],
  [
    'Ici, Python vient avec sa bibliothèque standard seulement (csv, json, math…). Les autres modules s\'installent sur votre machine, avec pip.',
    'Here, Python comes with its standard library only (csv, json, math…). The other modules are installed on your own machine, with pip.',
  ],
  [
    'Ce programme a trop écrit : la fin n\'est pas affichée.',
    'This program wrote too much: the end is not shown.',
  ],
  [
    'Python n\'a pas pu se charger. Vérifiez votre connexion, puis relancez la commande.',
    'Python could not load. Check your connection, then run the command again.',
  ],
  [
    'Ce programme tournait encore après {0} secondes : il a été arrêté. Une boucle sans fin ?',
    'This program was still running after {0} seconds: it was stopped. An endless loop?',
  ],
  [
    'Plus de {0} programmes Python sur une ligne : ce terminal d\'entraînement s\'arrête là.',
    'More than {0} Python programs on one line: this practice terminal stops there.',
  ],
  [
    'Ce terminal ne garde que les fichiers de texte : {0} n\'est pas enregistré.',
    'This terminal only keeps text files: {0} is not saved.',
  ],
  [
    'Un programme Python, puis un éditeur sur la même ligne : ce terminal d\'entraînement ne sait pas les enchaîner. Ouvrez l\'éditeur à part.',
    'A Python program, then an editor on the same line: this practice terminal cannot chain them. Open the editor separately.',
  ],
  [
    'Lance un programme Python. Ici, c\'est le vrai Python : il se charge au premier programme.',
    'Runs a Python program. Here it is the real Python: it loads with the first program.',
  ],
  [
    '-c  lancer le texte qui suit',
    '-c  run the text that follows',
  ],
  [
    '--version  afficher la version',
    '--version  show the version',
  ],
  [
    'python3 fichier.py [arguments]',
    'python3 file.py [arguments]',
  ],
  [
    '`total.py` est vide ou a disparu. Cliquez sur « Réinitialiser » pour le retrouver.',
    '`total.py` is empty or gone. Click "Reset" to get it back.',
  ],
  [
    'Le total est écrit à la main dans le programme : demain, avec un client de plus, il serait faux. Laissez Python le calculer.',
    'The total is written by hand in the program: tomorrow, with one more client, it would be wrong. Let Python calculate it.',
  ],
  [
    'Les espaces du début de ligne ont bougé : ils disent à Python ce qui est dans la boucle. Le message donne le numéro de la ligne.',
    'The spaces at the start of a line have moved: they tell Python what is inside the loop. The message gives the line number.',
  ],
  [
    'Python ne sait plus lire le programme : souvent une parenthèse ou un guillemet en moins. Le message donne le numéro de la ligne.',
    'Python can no longer read the program: often a missing bracket or quote. The message gives the line number.',
  ],
  [
    'Toujours la même erreur : le programme coupe encore les colonnes au mauvais endroit.',
    'Still the same error: the program still cuts the columns in the wrong place.',
  ],
  [
    'Le séparateur est juste maintenant. Relancez le programme.',
    'The separator is now correct. Run the program again.',
  ],
  [
    'Python refuse encore d\'ajouter un texte à un nombre. C\'est la case du tableau qu\'il faut transformer, pas la somme.',
    'Python still refuses to add a text to a number. The cell of the table is what must be transformed, not the sum.',
  ],
  [
    'La colonne est de nouveau introuvable : vérifiez son nom et le séparateur.',
    'The column cannot be found again: check its name and the separator.',
  ],
  [
    'Python a collé les textes au lieu de les additionner : transformez chaque montant en nombre.',
    'Python glued the texts together instead of adding them up: turn each amount into a number.',
  ],
  [
    'Un total est affiché trop tôt, avant la dernière ligne du tableau : regardez les espaces devant `print`.',
    'A total is shown too early, before the last line of the table: look at the spaces in front of `print`.',
  ],
  [
    'Le montant devient un nombre. Relancez le programme pour voir.',
    'The amount becomes a number. Run the program again to see.',
  ],
  [
    '`total.txt` ne contient pas encore le total affiché par le programme.',
    '`total.txt` does not hold the total shown by the program yet.',
  ],
  [
    'Vous êtes dans le dossier ~/boutique, avec deux tableaux et deux programmes Python.',
    'You are in the ~/boutique folder, with two tables and two Python programs.',
  ],
];

/** The short help keeps its two languages side by side (data/commands/lessonHelp.ts). */
const LESSON_HELP: Entry[] = [
  ["(Ce terminal d'entraînement ne connaît qu'une partie des commandes : un vrai PC peut en trouver d'autres.)", '(This practice terminal only knows part of the commands: a real PC may find others.)'],
  ['Syntaxe :', 'Syntax:'],
  ['Ce n\'est pas une cmdlet : sous un vrai Windows, son aide s\'ouvre avec « {0} /? ».', 'This is not a cmdlet: on a real Windows, its help opens with "{0} /?".'],
  // A command both Windows and Unix have (ssh-keygen) says the same thing twice.
  ...new Map([...WINDOWS_HELP.values(), ...UNIX_HELP.values(), ...KEYWORD_HELP.values()].flatMap((h): Entry[] => [
    [h.description, h.descriptionEn],
    ...(h.syntax === h.syntaxEn ? [] : [[h.syntax, h.syntaxEn] as Entry]),
  ])),
];

export const TERMINAL_EN: readonly Entry[] = [...LESSON_HELP, ...PYTHON, ...ENGINE, ...HELP, ...GIT, ...AI_HELP, ...EXERCISE, ...STEP_FEEDBACK];

const PLACEHOLDER = /\{(\d+)\}/g;
const HAS_PLACEHOLDER = /\{\d+\}/;
const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

interface Template {
  pattern: RegExp;
  en: string;
  /** Length of the fixed French text: the most specific template is tried first. */
  weight: number;
}

const STATIC = new Map<string, string>();
const TEMPLATES: Template[] = [];
for (const [fr, en] of TERMINAL_EN) {
  if (!HAS_PLACEHOLDER.test(fr)) {
    STATIC.set(fr, en);
    continue;
  }
  const parts = fr.split(PLACEHOLDER);
  // split() with a capturing group: fixed text at even indexes, placeholder numbers at odd ones.
  const source = parts.map((part, i) => (i % 2 === 0 ? escapeRegExp(part) : '(.*?)')).join('');
  const weight = parts.reduce((n, part, i) => (i % 2 === 0 ? n + part.length : n), 0);
  TEMPLATES.push({ pattern: new RegExp(`^${source}$`, 'u'), en, weight });
}
TEMPLATES.sort((a, b) => b.weight - a.weight);
/** Fixed messages that can open a cell with another message glued behind (a long syntax line in `help`). */
const OPENERS = [...STATIC.keys()].filter((fr) => fr.length >= 8).sort((a, b) => b.length - a.length);

/** Marks the terminal puts in front of a message: the message itself is what gets translated. */
const MARK = /^([⚠↺✓✗→□💡]\s+)(.+)$/u;

/** A whole message: a fixed one, or one with values in it. Undefined when it is not ours. */
function known(text: string, depth = 0): string | undefined {
  const fixed = STATIC.get(text);
  if (fixed !== undefined) return fixed;
  for (const { pattern, en } of TEMPLATES) {
    const match = pattern.exec(text);
    if (!match) continue;
    // A value can itself be a message: « {what} n'est pas simulé » names what in French.
    return en.replace(PLACEHOLDER, (_, n: string) => {
      const value = match[Number(n) + 1] ?? '';
      // One word is a name (often what the learner typed), never a message: « racine » stays « racine ».
      return depth < 2 && /\s/.test(value) ? known(value, depth + 1) ?? value : value;
    });
  }
  const marked = MARK.exec(text);
  if (marked) {
    const rest = known(marked[2], depth + 1);
    if (rest !== undefined) return marked[1] + rest;
  }
  return undefined;
}

/**
 * One cell of a line. Besides a whole message, two shapes are recognised:
 * a message behind the name of who speaks ("bash: ./a.sh: trop de scripts…"),
 * and two messages glued together (`help` prints a long syntax line right
 * against its description). Anything else is left as it is.
 */
function cell(text: string): string {
  const whole = known(text);
  if (whole !== undefined) return whole;
  // "bash: ./a.sh: message": the speaker is named in the first colons, never further.
  for (let at = text.indexOf(': '), tries = 0; at !== -1 && tries < 3; at = text.indexOf(': ', at + 2), tries++) {
    const said = known(text.slice(at + 2));
    if (said !== undefined) return text.slice(0, at + 2) + said;
  }
  for (const fr of OPENERS) {
    if (!text.startsWith(fr)) continue;
    const rest = known(text.slice(fr.length));
    if (rest !== undefined) return (STATIC.get(fr) as string) + rest;
  }
  return text;
}

/** Columns (two spaces or more) and the arrows of the help pages separate the cells of a line. */
const SEPARATOR = /( {2,}| [—→] )/u;

function columns(text: string): string {
  const whole = known(text);
  if (whole !== undefined) return whole;
  const parts = text.split(SEPARATOR);
  if (parts.length === 1) return cell(text);
  let out = '';
  let column = 0;
  let changed = false;
  parts.forEach((part, i) => {
    column += part.length;
    if (i % 2 === 0) {
      const said = cell(part);
      changed ||= said !== part;
      out += said;
      return;
    }
    // What follows starts in the same column as in French, or two spaces further when the English is longer.
    out += part.trim() ? part : ' '.repeat(Math.max(2, column - out.length));
  });
  return changed ? out : text;
}

/** Longer than any message of the table with its values: such a line is never ours. */
const MAX_LINE = 600;

const BOX = /^(║)(\s*)(.*?)(\s*)(║)$/u;

/** Titles the engine centres in their box. */
const CENTRED = new Set(['Hall of Fame — Contributeurs']);

/** A line of a box keeps its width; a centred title stays centred. */
function boxed(match: RegExpExecArray): string {
  const [, left, lead, inner, trail, right] = match;
  if (!inner) return match[0];
  const text = columns(inner);
  if (text === inner) return match[0];
  const free = Math.max(0, lead.length + inner.length + trail.length - text.length);
  const before = CENTRED.has(inner) ? Math.floor(free / 2) : Math.min(lead.length, free);
  return left + ' '.repeat(before) + text + ' '.repeat(free - before) + right;
}

/**
 * A line of the terminal in English. Anything that is not one of the
 * simulator's own French messages comes back unchanged.
 */
export function localizeTerminalLine(line: string): string {
  // No message of the simulator is that long: a file's content, printed as it is.
  if (line.length > MAX_LINE) return line;
  const box = BOX.exec(line);
  if (box) return boxed(box);
  const [, indent, body, trail] = /^(\s*)(.*?)(\s*)$/su.exec(line) as RegExpExecArray;
  if (!body) return line;
  const said = columns(body);
  return said === body ? line : indent + said + trail;
}

/**
 * A line printed in answer to a command. What the learner typed is theirs:
 * `echo Options :` prints « Options : » in every language, even though the
 * simulator has a message spelt the same.
 */
export function localizeTerminalOutput(line: string, typed: string): string {
  const body = line.trim();
  if (body && typed.includes(body)) return line;
  return localizeTerminalLine(line);
}
