/**
 * English text of the competency frameworks of data/referentials/, by id.
 * Merged into COMPETENCIES_EN and BEYOND_EN by i18n/competencies.ts and guarded
 * by the same tests.
 */
import type { CompetencyText } from './competencies';

export const REFERENTIALS_EN: Record<string, CompetencyText> = {
  // System administration and DevOps
  'administrer-a-distance': {
    statement: 'Connect to a server with an SSH key and copy files to it.',
  },
  'regler-droits-et-proprietaires': {
    statement: 'Give each file the right owner, the right group and the narrowest permissions that do the job.',
  },
  'elever-ses-droits-avec-mesure': {
    statement: 'Run a single command as administrator, and on Linux or macOS, read what sudo allows an account to do and spot SUID programs.',
  },
  'surveiller-les-processus': {
    statement: 'See what is running, find what uses the most resources, stop a process and follow a task in the background.',
  },
  'garder-une-trace': {
    statement: 'Separate results from errors and keep a record of every operation in a file.',
  },
  'relire-un-fichier-de-serveur': {
    statement: 'Read back a long server file: count what comes up the most, and find what changed between two versions of a configuration.',
  },
  'corriger-une-configuration': {
    statement: 'Correct a value everywhere in a configuration file without opening it, keeping the old version.',
  },
  'chiffrer-un-long-rapport': {
    statement: 'Keep the useful columns of a long report and get a total or an average out of it.',
  },
  'configurer-son-shell': {
    statement: 'Set up your shell for good: PATH, variables and aliases in the right configuration file.',
  },
  'verifier-un-service-reseau': {
    statement: 'Tell where a connection stops: does the machine answer, is its name resolved, does the web service answer?',
  },
  'planifier-une-tache': {
    statement: 'Write a small script, then the crontab line that runs it at a set time.',
  },
  'lire-les-journaux-du-serveur': {
    statement: 'Find the time and the cause of an outage in the logs of a server, then the unusual logins.',
  },
  'liberer-un-disque-plein': {
    statement: 'Find what is filling a disk, then archive or delete without breaking anything.',
    practice: 'A full disk stops services without warning: it is a classic outage, and an avoidable one.',
  },
  'securiser-un-serveur': {
    statement: 'Close what is not needed on a server: read the SSH or firewall setting in force, fix it, check it, without cutting off your own access.',
  },
  'ecrire-un-script-fiable': {
    statement: 'Write a script that refuses a bad request, handles a whole list and returns an exit code.',
  },
  'remettre-un-service-en-route': {
    statement: 'Take the state of a machine (system, time without a restart, memory), start a stopped service again and enable it at startup.',
    practice: 'A service that was started but not enabled falls again at the next restart, often at night.',
  },
  'gerer-services-et-paquets': {
    statement: 'Install and update a piece of software, then start, stop and check a service.',
  },
  'gerer-comptes-et-groupes': {
    statement: 'Open an account for a new colleague, lock that of someone who leaves without losing their work, and keep a folder for one team.',
    practice: 'An account forgotten after a departure is an open door that nobody watches.',
  },
  'modifier-un-reglage-a-distance': {
    statement: 'Change one line of a configuration file with nano or vim, without touching the rest, and leave the editor.',
  },
  'mission-serveur-sature': {
    statement: 'Get an overloaded fictional server running again on your own: find what is filling the disk, the service that stopped last night and why, then note what was done.',
    practice: "It is an administrator's typical on-call shift: diagnose, repair, leave a record.",
  },
  // Cybersecurity (defensive)
  'inventorier-une-machine': {
    statement: 'Take stock of an unknown machine: system, accounts, hidden files, running programs.',
    practice: 'You only protect well what you know: the inventory comes before the alert.',
  },
  'auditer-les-droits': {
    statement: 'Spot a file that is too open, say what it exposes, then cut its permissions down to what is strictly needed.',
  },
  'controler-les-privileges': {
    statement: 'Check who can become administrator on Linux and macOS: the sudo rules of an account and the SUID programs.',
  },
  'isoler-un-processus-suspect': {
    statement: "Spot an unexpected process, note its number (and its account on Linux and macOS), then stop it.",
    practice: 'On a machine under attack, the network comes first: once it is cut, the intruder can no longer react while you look for them.',
  },
  'filtrer-un-journal': {
    statement: 'Isolate the suspicious lines of a long log, count them and keep them in a file.',
  },
  'compter-par-adresse': {
    statement: 'Extract the useful columns of an export and count the lines by address or by account.',
  },
  'retrouver-un-secret-expose': {
    statement: 'Find a password in plain text (backup, configuration, shell history), put it out of reach and ask for it to be replaced.',
    practice: 'A leaked secret never becomes secret again: close the access, then change it.',
  },
  'verifier-une-empreinte': {
    statement: 'Check with its fingerprint that a file has not been modified, and do not confuse encoding with encryption.',
    practice: 'Comparing a fingerprint is the simplest way to spot a program that was replaced.',
  },
  'comprendre-une-connexion': {
    statement: 'Explain an SSH connection (key, account, server) and find the address behind a domain name.',
  },
  'surveiller-les-ports': {
    statement: 'List the open ports of a machine and the program behind each one.',
    practice: 'An open port that nobody expects is often the first sign of a problem.',
  },
  'verifier-a-qui-on-parle': {
    statement: 'Check who is at the other end: compare the fingerprint of a server, recognise a sender that is not allowed and a lookalike domain.',
    practice: 'Most intrusions start with a message posing as someone else.',
  },
  'automatiser-un-controle': {
    statement: 'Read an unknown script and say what it does, then write one that repeats a check over a whole list.',
  },
  'fermer-ce-qui-ne-sert-pas': {
    statement: 'Harden a machine and prove it: record the SSH or firewall setting, fix it, then show that it is in force.',
  },
  'reconstituer-une-intrusion': {
    statement: 'Piece together the stages of an intrusion from the logs: who, when, from where, and what was touched.',
  },
  'mission-connexions-de-la-nuit': {
    statement: 'Run the "Who logged in last night?" investigation on your own: suspicious attempts, account affected, measures taken, written summary.',
    practice: 'Triaging an alert and explaining it clearly is the daily work of a junior analyst.',
  },
  // IT support
  'se-debrouiller-sur-tout-poste': {
    statement: "Find a command's help and read its options, even on an unfamiliar computer.",
  },
  'retrouver-un-fichier-egare': {
    statement: "Find a user's misplaced file from a fragment of its name.",
  },
  'copier-avant-d-agir': {
    statement: "Copy a user's files and check the copy before moving or tidying anything.",
  },
  'lire-une-configuration': {
    statement: 'Read a configuration file or a log, find the line that causes the problem and see what changed between two versions.',
  },
  'lire-un-inventaire': {
    statement: 'Read an inventory exported as CSV and keep only the useful lines and columns.',
  },
  'trouver-ce-qui-ralentit': {
    statement: 'Find the program that slows a computer down and stop it without taking the rest with it.',
  },
  'agir-en-administrateur': {
    statement: 'Become administrator only when needed, and work with a normal account the rest of the time.',
    practice: 'Working as administrator for convenience turns a typo into an outage.',
  },
  'tester-une-connexion': {
    statement: 'Say where a connection is cut: the computer, the gateway, the Internet or the translation of names.',
  },
  'joindre-un-diagnostic': {
    statement: 'Save the result of a diagnosis in a file to attach to the ticket.',
    practice: 'A ticket that carries the proof can be handed over without starting again.',
  },
  'faire-de-la-place': {
    statement: 'Find what is filling a disk and put a folder into an archive.',
  },
  'scripter-un-controle': {
    statement: 'Write a script that runs the same check on several files and says what is missing.',
  },
  'relancer-un-service': {
    statement: 'Find the stopped service, start it again, prove that it runs and that it will come back at the next start.',
    practice: 'Blocked printing is one of the most frequent calls in support.',
  },
  'examiner-un-poste-windows': {
    statement: 'Write the sheet of a computer, Windows included: system, time without a restart, memory, stopped services, latest events.',
    practice: 'Most office computers run Windows: these commands are useful every day.',
  },
  'preparer-un-poste': {
    statement: 'Prepare a computer for a new colleague: install the software, update everything, create the account.',
    practice: 'Ten computers to prepare take the same list of commands, with nothing forgotten.',
  },
  'mission-pc-de-la-compta': {
    statement: 'Fix a slow fictional computer on your own: processes, disk, service, then a clear report for the user.',
    practice: 'A repair is finished when the user has understood what happened.',
  },
  // Creatives and office work
  'ranger-par-type': {
    statement: 'Tidy a messy folder: create the subfolders, then move all the files of the same type there in one go.',
  },
  'retrouver-une-version': {
    statement: 'Find a photo or a document across dozens of folders, by its name or its type.',
  },
  'dupliquer-un-projet': {
    statement: 'Copy a whole project before editing it and check that nothing is missing.',
  },
  'supprimer-sans-regret': {
    statement: 'Look at what is about to go, then delete only that.',
    practice: 'There is no recycle bin in a terminal: a deleted photo is lost.',
  },
  'dresser-une-liste': {
    statement: 'Create the list of files delivered to a client, read it back, sort it and count its lines.',
  },
  'tirer-un-total-d-un-export': {
    statement: 'Correct a list exported from another program, keep its useful columns and add up one of them.',
  },
  'livrer-une-archive': {
    statement: 'Put a project into a single archive to send, open the ones you receive, and make room when the disk fills up.',
  },
  'renommer-en-serie': {
    statement: 'Rename hundreds of files by a rule (date, client, number), after a dry run.',
    practice: 'It is the chore that takes an hour with the mouse and a minute in the terminal.',
  },
  'mission-200-photos': {
    statement: 'Process a folder of fictional photos on your own: safety copy, renaming, tidying, delivery list.',
    practice: 'A clean delivery, repeated on every project without a second thought.',
  },
  // Starting your computing studies
  'aborder-un-terminal': {
    statement: 'Explain the parts of a command and show how to find help without leaving the terminal.',
  },
  'expliquer-l-arborescence': {
    statement: 'Describe a folder tree, then move around it with an absolute path and a relative path.',
  },
  'expliquer-les-droits': {
    statement: "Read a file's permissions out loud: who can read it, modify it, run it.",
  },
  'expliquer-un-processus': {
    statement: 'Show what is running on a machine and explain what a process is.',
  },
  'assembler-de-petites-commandes': {
    statement: 'Solve a problem by putting small commands together with a pipe, and justify each step.',
  },
  'passer-d-un-systeme-a-l-autre': {
    statement: 'Give the equivalent of a basic command on Linux, macOS and Windows.',
    practice: 'In a classroom, not everyone has the same computer.',
  },
  'ecrire-un-premier-script': {
    statement: 'Write and run a first script of a few lines, with a choice (if) and a repetition (for).',
  },
  'resoudre-sans-indice': {
    statement: 'Solve an exercise where no command is given, checking each step.',
  },
  'mission-defi-de-la-semaine': {
    statement: 'Complete a short challenge on your own, the same for the whole class, then explain your solution to the others.',
    practice: 'Being able to explain it is the best proof that you have understood.',
    availableWhen: 'the challenge of the week for classes',
  },
};

/** Same order as `beyond` in data/referentials/: reorder both lists together. */
export const REFERENTIALS_BEYOND_EN: Record<string, string[]> = {
  'admin-systeme-devops': [
    'A real Linux server to administer, even a small one: user accounts, backups, updates',
    'Networking in depth: TCP/IP, routing, firewall',
    'Containers and automation: Docker, Ansible, Terraform',
  ],
  cybersecurite: [
    'Networking: TCP/IP, ports, protocols and reading a capture with Wireshark',
    'Detection tools (SIEM) and incident response in a company',
    'Windows computers and domains: event logs, Active Directory',
  ],
  'support-informatique': [
    'Hardware: components, printers, phones',
    'Company accounts: Active Directory, Microsoft 365',
    'Looking after users, and a ticketing tool',
  ],
  'creatifs-bureautique': [
    'Converting images, sounds and videos: ImageMagick and FFmpeg',
    'A real backup strategy: several copies, one of them away from home',
    'The software of your trade, which the terminal complements without replacing it',
  ],
  'enseignants-etudiants': [
    'A first programming language, for example Python',
    'A real system to install and break without risk, in a virtual machine',
    "The official syllabus of your school or training course, which this path doesn't replace",
  ],
};
