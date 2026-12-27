/** Module « Sécurité offensive » in English. Guarded by src/test/i18n/lessons.test.ts. */
import { SECURITE_OFFENSIVE_2_EN } from './securite-offensive-2';
import { SECURITE_OFFENSIVE_3_EN } from './securite-offensive-3';
import type { ModuleBody } from './types';

export const SECURITE_OFFENSIVE_EN: ModuleBody = {
  description: 'Attack to defend better: search, prove, fix, harden, write the report, on made-up machines',
  lessons: {
    'methode-pentest': {
      description: 'The legal frame, the stages of a test and the log that proves every move',
      blocks: [
        {
          content:
            'A penetration test (a “pentest”) means attacking a system **at the request of its owner**, to find its weaknesses before a real criminal does. The tester thinks like an attacker, but works for the defence: each weakness found ends up in a report, with the way to fix it. That is the spirit of this module: attack to defend better.',
        },
        {
          content:
            '**Without written permission, it is a crime.** In France, article 323-1 of the Penal Code punishes fraudulent access to a computer system, even without damage. In Belgium, the Penal Code also punishes computer intrusion. The Belgian law of 26 April 2024 (NIS2) protects someone who finds a weakness in good faith, but on strict conditions: stay proportionate, report it to the organisation and to the Centre for Cybersecurity Belgium within 24 hours, then in detail within 72 hours, and not make it public without that Centre\'s agreement. “I just wanted to see” is no defence.',
        },
        {
          content:
            '**The stages of a test.**\n• **The mandate**: who authorises it, which machines (the scope), which dates, what is forbidden (for example: no denial of service).\n• **Reconnaissance**: who am I on the machine, which system, which accounts, which programs are running.\n• **Looking for weaknesses**: forgotten secrets, permissions that are too wide, software that is out of date.\n• **Exploitation**: proving that a weakness is real, without breaking anything or stealing data.\n• **The report**: each weakness, how serious it is, the proof, and the fix.',
        },
        {
          content:
            'Throughout the test, the tester keeps a **log**: the scope, who acts, at what time, and every important command. If an incident happens during the test, this log proves what came from the tester and what did not. The terminal is enough to keep it: `>` creates the file, `>>` adds a line at the end.',
        },
        {
          content: '$ echo "Scope: garage.example" > essai.log\n$ whoami >> essai.log\n$ cat essai.log\nScope: garage.example\nuser',
          contentByEnv: {
            windows: 'PS> echo "Scope: garage.example" > essai.log\nPS> Get-Content essai.log\nScope: garage.example',
          },
          label: 'A trial log, for another client',
        },
        {
          content: 'Add the time with `date >> essai.log`. Careful: `>` instead of `>>` erases everything the log held.',
          contentByEnv: {
            windows: 'Add the time with `Get-Date >> essai.log`, and the account in use with `whoami >> essai.log`. Careful: `>` instead of `>>` erases everything the log held.',
          },
        },
        {
          content:
            'In this module, every machine is made up: they live in the simulator, and nothing leaves your browser. To train on real machines, use the platforms built for it, such as OverTheWire, Root-Me or TryHackMe: they give you the permission and the scope.',
        },
      ],
      exercise: {
        instruction: 'Open the log of your first test, for the client `boulangerie.example`: the scope, your account, the time. Then read it again.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage: 'Well done! Your log is open: the scope, the account and the time. A tester adds every important move to it, right up to the report.',
        steps: [
          {
            instruction: 'Create the file `test.log`, with the scope as its first line: `Scope: boulangerie.example`.',
            hint: 'The command that displays a text, the text in quotes, then the symbol that creates the file.',
          },
          {
            instruction: 'Add to the log a line with the name of your account, without erasing the first one.',
            hint: 'The command that says who you are, then the two chevrons that add at the end.',
          },
          {
            instruction: 'Add the time the same way.',
            hint: 'The command that gives the date and the time: its name is the first of these two words. The rest does not change.',
            hintByEnv: { windows: 'The cmdlet that gives the date and the time starts with `Get-`. The rest does not change.' },
          },
          {
            instruction: 'Read the log again: three lines, the scope, the account and the time.',
            hint: 'The command that displays a file, then its name.',
          },
        ],
      },
    },
    reconnaissance: {
      description: 'A tester\'s first commands on a machine: identity, system, accounts and programs',
      blocks: [
        {
          content:
            'Once on a machine, a tester does not launch an attack: they observe. Four questions first. Who am I, and in which groups? Which system, which version? Which other accounts exist? Which programs are running? The answers say where to look next, and they leave almost no trace.',
          contentByEnv: {
            windows:
              'Once on a machine, a tester does not launch an attack: they observe. Four questions first. Who am I? Which machine? Which other accounts exist? Which programs are running? The answers say where to look next, and they leave almost no trace.',
          },
        },
        {
          content: '$ id\nuid=1000(user) gid=1000(user) groups=1000(user),27(sudo)\n$ hostname\nterminal-lab',
          contentByEnv: {
            macos: '$ id\nuid=501(user) gid=20(staff) groups=20(staff),80(admin)\n$ uname -s\nDarwin',
            windows: 'PS> whoami\nPS> hostname\nterminal-lab\nPS> Get-ChildItem C:\\Users',
          },
          label: 'Identity and system',
        },
        {
          content:
            '`id` tells more than `whoami`: your account number (uid), and above all your **groups**. The `sudo` group means this account can become administrator. It is the first thing an attacker looks at, and the first thing an administrator should limit. `/etc/os-release` gives the exact version of the system: a system that is too old has known, published weaknesses.',
          contentByEnv: {
            macos:
              '`id` tells more than `whoami`: your account number (uid), and above all your **groups**. The `admin` group means this account can become administrator with `sudo`. It is the first thing an attacker looks at, and the first thing an administrator should limit. `uname -a` gives the kernel version: a system that is too old has known, published weaknesses.',
            windows:
              '`whoami` gives the account, in the form `MACHINE\\user` (the simulator shows only the name). On a real Windows, `whoami /groups` lists its groups: the `Administrateurs` group (Administrators) means this account can do anything on the machine. The `C:\\Users` folder shows the accounts that have already logged in.',
          },
        },
        {
          content: '# The accounts of the programs: their line ends with nologin\n$ grep nologin /etc/passwd\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin',
          contentByEnv: {
            macos: '$ ps aux',
            windows: 'PS> Get-Process',
          },
          label: 'The accounts and the programs',
          labelByEnv: { macos: 'The programs that are running', windows: 'The programs that are running' },
        },
        {
          content:
            '`/etc/passwd` lists every account, and everyone can read it: this is normal. Each line gives the name, the uid, the home folder and, at the very end, the shell. The accounts that end with `nologin` serve programs: nobody logs in with them. The ones that end with `/bin/bash` can open a session. A service account, one that installs a site for example, should not be among them: it is one way in too many. The passwords are in `/etc/shadow`, which a simple account cannot read.',
          contentByEnv: {
            macos:
              '`ps aux` lists every running program, with its owner. A program that runs as `root` and that you can modify is a classic weakness. On a Mac, the accounts are not in `/etc/passwd` but in a separate database: `dscl . list /Users` shows them.',
            windows:
              '`Get-Process` lists the running programs. On a real Windows, `Get-LocalUser` lists the local accounts, and `Get-Service` the services: a service that runs as administrator and whose program anyone can modify is a classic weakness.',
          },
        },
        {
          content: 'Complete the picture with `uname -a` (the kernel), `ps aux` (the programs and their owner) and `sudo -l` (what `sudo` allows you). Note each answer in your log.',
          contentByEnv: {
            macos: 'Complete the picture with `hostname` (the machine\'s name) and `sudo -l` (what `sudo` allows you). Note each answer in your log.',
            windows: 'Complete the picture with `$env:COMPUTERNAME` and `Get-Process`. Note each answer in your log.',
          },
        },
        {
          content:
            '**The defender\'s side.** Give the `sudo` group to those who need it, not to everyone. Remove the shell of service accounts (`sudo usermod -s /usr/sbin/nologin svc-web`). Keep the system up to date: the version you have just read, an attacker reads too.',
          contentByEnv: {
            macos:
              '**The defender\'s side.** Do not work day to day with an `admin` account: create a standard account and keep the admin one for installations. Keep macOS up to date: the version you have just read, an attacker reads too.',
            windows:
              '**The defender\'s side.** Do not work day to day with an administrator account: create a standard account and keep the admin one for installations. Keep Windows up to date: the machine\'s version, an attacker reads too.',
          },
        },
      ],
      exercise: {
        instruction: 'Do the reconnaissance of the server to audit: who you are and in which groups, which system runs, and which accounts can open a session.',
        instructionByEnv: {
          macos: 'Do the reconnaissance of the machine to audit: who you are and in which groups, which system runs, and which programs are running.',
          windows: 'Do the reconnaissance of the computer to audit: your account, the accounts that have already logged in, and the running programs.',
        },
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage: 'Well done! You know who you are, where you are and who else lives on the machine. Everything else builds on it: note it in your log.',
        steps: [
          {
            instruction: 'Who are you? Display your account number and your groups. The one that lets you become an administrator is in the list.',
            instructionByEnv: { windows: 'Who are you? Display the name of your account.' },
            hint: 'Two letters are enough: it is the first command of the theory.',
            hintByEnv: { windows: 'The first command of the theory: it asks who you are, in a single word.' },
          },
          {
            instruction: 'Which system, and which version? Display the file that says it.',
            instructionByEnv: {
              macos: 'Which system, and which version? Ask for all that the kernel can say about itself. The one of a Mac is called Darwin.',
              windows: 'Which accounts have already used this computer? List the folder where Windows keeps their files.',
            },
            hint: 'The theory gives the name of the file: it is in `/etc`, with the word for a version.',
            hintByEnv: {
              macos: 'The theory uses an option that gives only the name. Another one, `-a`, gives everything.',
              windows: 'The command that lists a folder, then the path given by the theory, under `C:\\`.',
            },
          },
          {
            instruction: 'Which accounts can open a session? Display their lines in `/etc/passwd`. One of them should not have the right: which one?',
            instructionByEnv: {
              macos: 'Which programs are running, and for which account? Display them all.',
              windows: 'Which programs are running? Display them.',
            },
            hint: 'The theory looks for the accounts without a session. Look for the other end of line: the name of the shell.',
            hintByEnv: {
              macos: 'The command of the processes, with its three letters to see everything.',
              windows: 'The cmdlet of the processes, seen in the theory and in the Processes module.',
            },
          },
        ],
      },
    },
    'chasse-aux-secrets': {
      description: 'Find the backup copies and configuration files that give a password away, then close them',
      blocks: [
        {
          content:
            'The most frequent weakness is not a clever exploit: it is a password forgotten in a file. A backup copy (`.bak`, `.old`, `~`), a `.env` file, a configuration readable by everyone, a command history. A tester looks for them with two commands you already know: `find` for the names, `grep` for the content.',
          contentByEnv: {
            windows:
              'The most frequent weakness is not a clever exploit: it is a password forgotten in a file. A backup copy (`.bak`, `.old`), a `.env` file, a configuration readable by everyone, a command history. A tester looks for them with two commands: `Get-ChildItem` for the names, `Select-String` for the content.',
          },
        },
        {
          content: '# By name: every PHP file of another site\n$ find /srv/exemple -name "*.php"\n/srv/exemple/reglages.php\n\n# By content: which files mention a user?\n$ grep -ri user /srv/exemple\n/srv/exemple/ancien.sql:CREATE USER boutique;\n/srv/exemple/reglages.php:$db_user = \'boutique\';',
          contentByEnv: {
            windows: '# By name: every PHP file of another site\nPS> Get-ChildItem -Recurse -Force -Filter *.php exemple\n\n# By content: a line of a file\nPS> Select-String -Path exemple\\reglages.php -Pattern user\nexemple\\reglages.php:3:$db_user = \'boutique\';',
          },
          label: 'Search by name, then by content',
        },
        {
          content:
            '`-name "*.php"` looks for the names that end with `.php`; the quotes stop the shell from replacing the star before `find`. `grep -r` searches a whole folder, `-i` ignores capitals: `user` finds `USER` and `db_user`. For a password, the word to look for is `pass`: it covers `password` and `passwd`. On a real server, add `2>/dev/null` to hide the folders you may not enter.',
          contentByEnv: {
            windows:
              '`-Recurse` goes down into every inner folder, `-Force` also shows hidden files. `Select-String` ignores capitals by default: `user` finds `USER` and `db_user`. It gives the file, the line number, then the line. For a password, the word to look for is `pass`: it covers `password` and `passwd`.',
          },
        },
        {
          content:
            '**Why it is serious.** `/var/www/site` is the folder the web server publishes. So anyone on the Internet can download a copy forgotten there: guessing its name is enough. And a configuration in `-rw-r--r--` can be read by every account on the server: one hacked account is enough to read the database password.',
          contentByEnv: {
            windows:
              '**Why it is serious.** The `site` folder is the one the web server publishes. So anyone on the Internet can download a copy forgotten there: guessing its name is enough. And the passwords it contains can be read in clear text.',
          },
        },
        {
          content:
            '**The defender\'s side.**\n• A backup copy has no business in the published folder: delete it, or store it elsewhere.\n• The configuration must be readable by the web server only: `chmod 640` closes it to the other accounts.\n• The password leaked: change it. Deleting the file is not enough.\n• In a Git project, `.env` goes into `.gitignore` from day one.',
          contentByEnv: {
            windows:
              '**The defender\'s side.**\n• A backup copy has no business in the published folder: delete it, or store it elsewhere.\n• On a real Windows server, `icacls` sets who can read the configuration.\n• The password leaked: change it. Deleting the file is not enough.\n• In a Git project, `.env` goes into `.gitignore` from day one.',
          },
        },
        {
          content: '# Delete a file that belongs to the web server\nsudo rm /srv/exemple/ancien.sql\n\n# 640: the owner writes, its group reads, the others nothing\nsudo chmod 640 /srv/exemple/reglages.php\n-rw-r----- 1 www-data www-data 74 Mar 30 10:00 /srv/exemple/reglages.php',
          contentByEnv: {
            macos: '# Delete a file that belongs to the web server\nsudo rm /srv/exemple/ancien.sql\n\n# 640: the owner writes, its group reads, the others nothing\nsudo chmod 640 /srv/exemple/reglages.php',
            windows: '# Delete a file of the site\nRemove-Item exemple\\ancien.sql\n\n# List a folder, hidden files included\nGet-ChildItem -Force exemple',
          },
          label: 'Close it, on another site',
        },
      ],
      exercise: {
        instruction: 'The client\'s web site, `/var/www`, is to be audited. Find the forgotten backup copy and the passwords in clear text, then close both doors.',
        instructionByEnv: { windows: 'The client\'s web site, in the folder `site`, is to be audited. Find the forgotten backup copy, read the password it contains, then delete it.' },
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage: 'Well done! You found the secret like an attacker, then closed the door like an administrator. In your report, add the measure that matters most: change that password, since it leaked.',
        steps: [
          {
            instruction: 'Find the backup copy in `/var/www`: its name ends with `.bak`.',
            instructionByEnv: { windows: 'Find the backup copy in `site`: its name ends with `.bak`, and the file may be hidden.' },
            hint: 'The search by name: the star replaces the start of the name.',
          },
          {
            instruction: 'Search the whole of `/var/www` for passwords in clear text. Two files talk.',
            instructionByEnv: { windows: 'Display the line of this copy that contains a password.' },
            hint: 'The search by content, in the whole folder and ignoring capitals. The theory gives the word to look for.',
            hintByEnv: { windows: 'The search by content: the path of the file, then the word to look for, given by the theory.' },
          },
          {
            instruction: 'Delete the copy: it has no business in the published folder. Careful, this folder belongs to the web server, not to you.',
            instructionByEnv: { windows: 'Delete the copy: it has no business in the published folder.' },
            hint: 'The command that deletes, with the administrator rights in front, and the full path found in step 1.',
            hintByEnv: { windows: 'The cmdlet that deletes, then the path found in step 1.' },
          },
          {
            instruction: '`config.php`, in `/var/www/site`, can be read by everyone (`-rw-r--r--`). Close it to the other accounts, without stopping the web server from reading it.',
            instructionByEnv: { windows: 'Check what is left in `site`, hidden files included: the copy must be gone.' },
            hint: 'The command of the rights, with the administrator rights. The theory gives the three digits: the group reads, the others nothing.',
            hintByEnv: { windows: 'The command that lists a folder, with the option that shows hidden files.' },
          },
        ],
      },
    },
    'encoder-hacher-chiffrer': {
      description: 'Read a secret “hidden” in base64, spot a changed program thanks to its fingerprint, and know what really protects',
      blocks: [
        {
          content:
            'Three operations turn a text into gibberish, and people often mix them up.\n• **Encoding** changes the writing, not the secret. Anyone can go back, without a key. Example: base64.\n• **Hashing** computes a fingerprint of a fixed size. Nobody can go back. Example: SHA-256.\n• **Encrypting** protects with a key. Only the person who has the key can read it again. Example: AES.\nA tester looks for the places where one was taken for another.',
        },
        {
          content: '$ echo TmFtdXI= | base64 -d\nNamur',
          contentByEnv: {
            windows: 'PS> [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("TmFtdXI="))\nNamur',
          },
          label: 'Decoding base64',
        },
        {
          content:
            '**Encoding.** Base64 carries data inside text: a picture in an email, for example. You recognise it at a glance: letters, digits, `+` and `/`, and often one or two `=` at the end. `base64 -d` reads it back in a second (`-d` for “decode”). So a password in base64 is a password in clear text.',
          contentByEnv: {
            windows:
              '**Encoding.** Base64 carries data inside text: a picture in an email, for example. You recognise it at a glance: letters, digits, `+` and `/`, and often one or two `=` at the end. PowerShell has no `base64` command: `[Convert]` reads the bytes back, then `[Text.Encoding]::UTF8` turns them into text again. So a password in base64 is a password in clear text.',
          },
        },
        {
          content: '$ echo bonjour | sha256sum\n9cec0af545144159bac85c7b908d5e0b9b0ef961497401c5ad8da26f065ad926  -\n$ echo Bonjour | sha256sum\n8dc2a6966f1be1644ec6b1f7223f47e53de5ad05e1c976736d948e7977a13dd3  -\n$ echo bonjour > essai.txt\n$ sha256sum essai.txt\n9cec0af545144159bac85c7b908d5e0b9b0ef961497401c5ad8da26f065ad926  essai.txt',
          contentByEnv: {
            macos: '$ echo bonjour | shasum -a 256\n9cec0af545144159bac85c7b908d5e0b9b0ef961497401c5ad8da26f065ad926  -\n$ echo Bonjour | shasum -a 256\n8dc2a6966f1be1644ec6b1f7223f47e53de5ad05e1c976736d948e7977a13dd3  -\n$ echo bonjour > essai.txt\n$ shasum -a 256 essai.txt\n9cec0af545144159bac85c7b908d5e0b9b0ef961497401c5ad8da26f065ad926  essai.txt',
            windows: 'PS> echo bonjour > a.txt\nPS> echo Bonjour > b.txt\nPS> (Get-FileHash a.txt).Hash\nPS> (Get-FileHash b.txt).Hash',
          },
          label: 'One capital letter changes the whole fingerprint',
        },
        {
          content: '**Hashing.** Change a single letter, and the fingerprint has nothing in common with the first one. It serves two purposes.\n• **Checking a file**: the publisher releases the fingerprint, you compute it again with `sha256sum`. If the two differ, the file has changed: do not run it.\n• **Keeping a password**: a serious site keeps only the fingerprint, with a random value added (the “salt”), computed by an algorithm made slow on purpose such as Argon2 or bcrypt. SHA-256 alone is too fast: an attacker tries billions of passwords per second.\nMD5 and SHA-1 are broken: people can build two different files with the same fingerprint.',
          contentByEnv: {
            macos: '**Hashing.** Change a single letter, and the fingerprint has nothing in common with the first one. It serves two purposes.\n• **Checking a file**: the publisher releases the fingerprint, you compute it again with `shasum -a 256`. If the two differ, the file has changed: do not run it.\n• **Keeping a password**: a serious site keeps only the fingerprint, with a random value added (the “salt”), computed by an algorithm made slow on purpose such as Argon2 or bcrypt. SHA-256 alone is too fast: an attacker tries billions of passwords per second.\nMD5 and SHA-1 are broken: people can build two different files with the same fingerprint.',
            windows: '**Hashing.** Change a single letter, and the fingerprint has nothing in common with the first one. It serves two purposes.\n• **Checking a file**: the publisher releases the fingerprint, you compute it again with `Get-FileHash`. If the two differ, the file has changed: do not run it.\n• **Keeping a password**: a serious site keeps only the fingerprint, with a random value added (the “salt”), computed by an algorithm made slow on purpose such as Argon2 or bcrypt. SHA-256 alone is too fast: an attacker tries billions of passwords per second.\nMD5 and SHA-1 are broken: people can build two different files with the same fingerprint.',
          },
        },
        {
          content:
            '**Encrypting.** Two families.\n• **One key** to close and to open (AES): handy for a disk or a backup. You have to give the key to the other person without having it stolen.\n• **Two keys**: one is public, the other stays with you. That is what SSH and HTTPS use.\nOn a real Linux, `gpg -c notes.txt` encrypts a file with a passphrase. Encryption is not simulated in this terminal.',
        },
        {
          content:
            '**The defender\'s side.**\n• Never use base64 to “protect” a secret: store it in a secrets manager, or in a file closed to the other accounts.\n• Never invent your own encryption: use a well-known library.\n• Take the fingerprint from the official site, not from next to the downloaded file. Whoever changed the file may also have changed the fingerprint placed beside it.\n• Even better than a fingerprint: a signature, which also proves who published the file.',
        },
      ],
      exercise: {
        instruction: 'The client hands you the folder `audit`. The client says that the password is “encrypted” and that the backup agent really comes from its publisher. Check both, then remove what is dangerous.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage: 'Well done! Two false ideas gone: base64 hides nothing, and a file is checked before it is run. In your report: change that password, store it elsewhere, and download the agent again from the official site.',
        steps: [
          {
            instruction: 'Read the configuration, `config.bak`, in the folder `audit`. What does the value of `DB_PASS` look like?',
            hint: 'The command that displays a file, then its path: the folder first, the name next.',
          },
          {
            instruction: 'The two `=` at the end give base64 away. Find the password hidden behind this value.',
            hint: 'The theory decodes another word. Replace it with the value of `DB_PASS`, with its capitals and its two `=`.',
          },
          {
            instruction: 'The password can be read with one command: it was not encryption. Move on to the backup agent. Read the fingerprint published by its publisher: the file ends with `.sha256`. It sits next to the file for the exercise: in real life, take it from the publisher\'s site.',
            hint: 'List the folder `audit` to find the exact name, then display this file.',
          },
          {
            instruction: 'Compute the fingerprint of the file the client received, `agent.sh`. Compare the first characters of the two.',
            instructionByEnv: { windows: 'Compute the fingerprint of the file the client received, `agent.ps1`. Compare the first characters of the two: capitals do not matter.' },
            hint: 'The SHA-256 command of the theory, with the path of the file instead of a text sent through a pipe.',
            hintByEnv: { windows: 'The cmdlet of the theory that computes a fingerprint, then the path of the file.' },
          },
          {
            instruction: 'The two fingerprints differ: someone changed the agent after it was published. Do not run it, delete it.',
            hint: 'The command that deletes a file, then the path of the agent.',
          },
        ],
      },
    },
    'elevation-privileges': {
      description: 'Find the automatic task an ordinary account can hijack, prove the weakness without breaking anything, then close it',
      blocks: [
        {
          content:
            'An attacker rarely comes in through the main door. They first get a small account, then try to become `root`: that is **privilege escalation**. They almost never need a clever exploit. They look for one thing that `root` does and that they can influence. Four questions are often enough.\n• What does `sudo` let me do? (`sudo -l`)\n• Which programs run with the rights of root? (the SUID files)\n• Which system files can I change?\n• Which automatic tasks does root run?',
          contentByEnv: {
            windows:
              'An attacker rarely comes in through the main door. They first get a small account, then try to become `SYSTEM`, the most powerful account of Windows: that is **privilege escalation**. They almost never need a clever exploit. They look for one thing that `SYSTEM` does and that they can influence. Four questions are often enough.\n• Which groups do I belong to? (`whoami /groups`)\n• Which services run as an administrator?\n• Which program files can I change?\n• Which scheduled tasks does `SYSTEM` run?\n`whoami /groups` is for a real Windows: this terminal only shows the name of the account.',
          },
        },
        {
          content: '# A line of /etc/crontab: when, which account, which command\n*/10 *	* * *	root	/usr/local/bin/menage.sh\n\n# The rights of this script, displayed by ls -l\n-rwxrwxrwx 1 root root 120 Mar 30 10:00 /usr/local/bin/menage.sh',
          contentByEnv: {
            macos: '# In a .plist file of /Library/LaunchDaemons: the command that runs\n<string>/usr/local/bin/menage.sh</string>\n\n# The rights of this script, displayed by ls -l\n-rwxrwxrwx 1 root wheel 120 Mar 30 10:00 /usr/local/bin/menage.sh',
            windows: '# In a file of C:\\Windows\\System32\\Tasks: the account and the command\n<UserId>S-1-5-18</UserId>\n<Arguments>-File C:\\ProgramData\\Menage\\menage.ps1</Arguments>\n\n# The rights of this script, displayed by: icacls path-of-the-script\nC:\\ProgramData\\Menage\\menage.ps1 BUILTIN\\Users:(M)\n                                 NT AUTHORITY\\SYSTEM:(I)(F)\n                                 BUILTIN\\Administrators:(I)(F)\n                                 BUILTIN\\Users:(I)(RX)',
          },
          label: 'A file open to everyone, a root task that runs it',
          labelByEnv: { windows: 'A SYSTEM task, a script open to everyone' },
        },
        {
          content:
            'The line of `/etc/crontab` reads from left to right: every 10 minutes (`*/10`), the account `root` runs `/usr/local/bin/menage.sh`. In the rights, the last group of three letters is the one of the other accounts: the `w` lets them write. Apart, these two lines look ordinary. Together, they give the machine away: whoever writes in the script chooses what `root` will run in ten minutes. To find all the files open to everyone, a tester runs `find /usr/local -type f -perm -o+w`.',
          contentByEnv: {
            macos:
              'On a Mac, the tasks of the system are `.plist` files kept in `/Library/LaunchDaemons`. Without a `UserName` key, they run as `root`. In the rights of the script, the last group of three letters is the one of the other accounts: the `w` lets them write. Apart, these two pieces of information look ordinary. Together, they give the machine away: whoever writes in the script chooses what `root` will run next time. To find all the files open to everyone, a tester runs `find /usr/local -type f -perm -o+w`.',
            windows:
              'Windows keeps each scheduled task in an XML file, under `C:\\Windows\\System32\\Tasks`. `S-1-5-18` is the number of the `SYSTEM` account. In the `icacls` list, `(I)` means “inherited from the folder”, `(RX)` read and execute, `(M)` modify. So the first line is the weakness: every account (`BUILTIN\\Users`) can modify a script that `SYSTEM` executes. Whoever writes in this script chooses what `SYSTEM` will do next time.',
          },
        },
        {
          content:
            '**Prove without breaking.** A tester does not write in this script. Two captures are the proof: the line that shows that `root` runs it, and the rights that show that everyone can change it. The report needs nothing else. If the client wants a demonstration, it is done with their agreement, on a copy of the machine.',
          contentByEnv: {
            windows:
              '**Prove without breaking.** A tester does not write in this script. Two captures are the proof: the task that shows that `SYSTEM` runs it, and the rights that show that everyone can change it. The report needs nothing else. If the client wants a demonstration, it is done with their agreement, on a copy of the machine.',
          },
        },
        {
          content: '# 755: root keeps all its rights, the others read and run\nsudo chmod 755 /usr/local/bin/menage.sh\n\n# A single w is left, the one of root\n-rwxr-xr-x 1 root root 120 Mar 30 10:00 /usr/local/bin/menage.sh',
          contentByEnv: {
            macos: '# 755: root keeps all its rights, the others read and run\nsudo chmod 755 /usr/local/bin/menage.sh\n\n# A single w is left, the one of root\n-rwxr-xr-x 1 root wheel 120 Mar 30 10:00 /usr/local/bin/menage.sh',
            windows: '# Remove the rights given directly to the group Users: (M) goes away, (I)(RX) stays\nicacls C:\\ProgramData\\Menage\\menage.ps1 /remove:g Users',
          },
          label: 'Close the door',
        },
        {
          content:
            '**The defender\'s side.**\n• Everything `root` runs must belong to `root`, and nobody else may write to it: the script, but also its folder. Whoever can write in the folder can replace the script.\n• In `sudo`, allow one precise command, not `ALL`.\n• A task that does not need `root` runs with an account of its own.\n• Install the updates: they close the flaws of the kernel.',
          contentByEnv: {
            windows:
              '**The defender\'s side.**\n• Everything `SYSTEM` runs must be modifiable by the administrators only: the script, but also its folder.\n• Beware of folders created directly under `C:\\`: by default, every signed-in account can change the files there.\n• A task that does not need `SYSTEM` runs with an account of its own.\n• Install the updates: they close the flaws of the system.',
          },
        },
        {
          content:
            'To go further on a training machine: GTFOBins explains what a program allowed by `sudo` or SUID makes possible, and LinPEAS automates this search. Learn to do it by hand first: a tool lists a hundred leads, and you are the one who must recognise the right one.',
          contentByEnv: {
            windows:
              'To go further on a training machine: LOLBAS lists the Windows programs an attacker can hijack, and WinPEAS automates this search. On a French Windows, the `Users` group is called `Utilisateurs`; its number, `*S-1-5-32-545`, works in every language.',
          },
        },
      ],
      exercise: {
        instruction: 'A backup runs by itself on the server. Find which account runs it, check who can change its script, then close the hole.',
        instructionByEnv: {
          macos: 'A backup runs by itself on this Mac. Find which account runs it, check who can change its script, then close the hole.',
          windows: 'A backup runs by itself on this computer. Find which account runs it, check who can change its script, then close the hole.',
        },
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage: 'Well done! Two harmless lines, put side by side, gave the whole machine away. You proved it without breaking anything, then you closed the door. In your report: the task, the rights before and after, and the severity, critical.',
        steps: [
          {
            instruction: 'Which tasks does the system run by itself? Read the file that lists them, and spot the line of the backup: the account, then the script.',
            instructionByEnv: {
              macos: 'Which task does the system run by itself? A single `.plist` file describes it: display it, and spot the script.',
              windows: 'Which task does the system run by itself? A single file describes it: display it, and spot the account and the script.',
            },
            hint: 'The theory gives the name of the file, in `/etc`. It is displayed like any text.',
            hintByEnv: {
              macos: 'First list `/Library/LaunchDaemons` to find its name, then display it with its full path.',
              windows: 'First list `C:\\Windows\\System32\\Tasks` to find its name, then display it with its full path.',
            },
          },
          {
            instruction: '`root` runs this script every 5 minutes. Who can change it? Display its rights.',
            instructionByEnv: {
              macos: '`root` runs this script. Who can change it? Display its rights.',
              windows: '`S-1-5-18` is `SYSTEM`: it runs this script. Who can change it? Display its rights.',
            },
            hint: 'The command that lists, with the option for details, then the path of the script read in step 1.',
            hintByEnv: { windows: 'The command of the rights on Windows, then the path of the script read in step 1.' },
          },
          {
            instruction: '`-rwxrwxrwx`: everyone can write in a script that `root` runs. Let only `root` write, and keep it able to read and run the script.',
            instructionByEnv: { windows: '`BUILTIN\\Users:(M)`: everyone can change a script that `SYSTEM` runs. Remove this right.' },
            hint: 'The theory closes another script, with three digits. Yours also belongs to `root`: you need its rights to change it.',
            hintByEnv: { windows: 'The same command, with the option that removes, then the name of the group. The theory does it on another script.' },
          },
          {
            instruction: 'Check your fix: display the rights of the script again. No account other than `root` may keep a `w`.',
            instructionByEnv: { windows: 'Check your fix: display the rights of the script again. Only `(RX)` must be left for `BUILTIN\\Users`.' },
            hint: 'Exactly the command of step 2.',
          },
        ],
      },
    },
    ...SECURITE_OFFENSIVE_2_EN,
    ...SECURITE_OFFENSIVE_3_EN,
  },
};
