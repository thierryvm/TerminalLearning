/** Module « Sécurité offensive » in English. Guarded by src/test/i18n/lessons.test.ts. */
import { SECURITE_OFFENSIVE_2_EN } from './securite-offensive-2';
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
          content: '$ echo "Scope: boulangerie.example" > test.log\n$ whoami >> test.log\n$ cat test.log\nScope: boulangerie.example\nuser',
          contentByEnv: {
            windows: 'PS> echo "Scope: boulangerie.example" > test.log\nPS> Get-Content test.log\nScope: boulangerie.example',
          },
          label: 'Open the test log',
        },
        {
          content: 'Add the time with `date >> test.log`. Careful: `>` instead of `>>` wipes everything the log held.',
          contentByEnv: {
            windows: 'Add the time with `Get-Date >> test.log`, and the account in use with `whoami >> test.log`. Careful: `>` instead of `>>` wipes everything the log held.',
          },
        },
        {
          content:
            'In this module, every machine is made up: they live in the simulator, and nothing leaves your browser. To train on real machines, use the platforms built for it, such as OverTheWire, Root-Me or TryHackMe: they give you the permission and the scope.',
        },
      ],
      exercise: {
        instruction: 'Open the log of your first test: write the scope into `test.log`, add who you are, then the time, and read it all back.',
        instructionByEnv: {
          windows: 'Open the log of your first test: write the scope into `test.log`, add who you are, then the time with `Get-Date`, and read it all back.',
        },
        hint: 'Type "echo "Scope: boulangerie.example" > test.log", then "whoami >> test.log", then "date >> test.log", then "cat test.log"',
        hintByEnv: {
          windows: 'Type "echo "Scope: boulangerie.example" > test.log", then "whoami >> test.log", then "Get-Date >> test.log", then "Get-Content test.log"',
        },
        successMessage: 'Well done! Your log is open: the scope, the account and the time. A tester adds every important move to it, right up to the report.',
        steps: [
          {
            instruction: 'Write the scope of the test into a new file: `echo "Scope: boulangerie.example" > test.log`.',
            hint: 'Type: echo "Scope: boulangerie.example" > test.log',
          },
          {
            instruction: 'Add the account you work with: `whoami >> test.log`. The two chevrons add at the end, without wiping anything.',
            hint: 'Type: whoami >> test.log',
          },
          {
            instruction: 'Add the time: `date >> test.log`.',
            instructionByEnv: { windows: 'Add the time: `Get-Date >> test.log`.' },
            hint: 'Type: date >> test.log',
            hintByEnv: { windows: 'Type: Get-Date >> test.log' },
          },
          {
            instruction: 'Read the log back with `cat test.log`: three lines, the scope, the account and the time.',
            instructionByEnv: { windows: 'Read the log back with `Get-Content test.log`: three lines, the scope, the account and the time.' },
            hint: 'Type: cat test.log',
            hintByEnv: { windows: 'Type: Get-Content test.log' },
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
          content: '$ id\nuid=1000(user) gid=1000(user) groups=1000(user),27(sudo)\n$ cat /etc/os-release\nPRETTY_NAME="Ubuntu 24.04.5 LTS"\nNAME="Ubuntu"',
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
              '`whoami` gives the account, in the form `MACHINE\\nom` (the simulator shows only the name). On a real Windows, `whoami /groups` lists its groups: the `Administrateurs` group (Administrators) means this account can do anything on the machine. The `C:\\Users` folder shows the accounts that have already logged in.',
          },
        },
        {
          content: '$ grep bash /etc/passwd\nroot:x:0:0:root:/root:/bin/bash\nuser:x:1000:1000:user:/home/user:/bin/bash\nalice:x:1001:1001:Alice:/home/alice:/bin/bash\ndeploy:x:1002:1002::/home/deploy:/bin/bash',
          contentByEnv: {
            macos: '$ ps aux',
            windows: 'PS> Get-Process',
          },
          label: 'The accounts and the programs',
          labelByEnv: { macos: 'The programs that are running', windows: 'The programs that are running' },
        },
        {
          content:
            '`/etc/passwd` lists every account, and everyone can read it: that is normal. Each line gives the name, the uid, the home folder and the shell. The accounts with `/bin/bash` can open a session; the others (`nologin`) are there for programs. Here, `deploy`, the account that installs the site, has a shell although it is a service account: one door too many. The passwords themselves are in `/etc/shadow`, which an ordinary account cannot read.',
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
            '**The defender\'s side.** Give the `sudo` group to those who need it, not to everyone. Remove the shell of service accounts (`sudo usermod -s /usr/sbin/nologin deploy`). Keep the system up to date: the version you have just read, an attacker reads too.',
          contentByEnv: {
            macos:
              '**The defender\'s side.** Do not work day to day with an `admin` account: create a standard account and keep the admin one for installations. Keep macOS up to date: the version you have just read, an attacker reads too.',
            windows:
              '**The defender\'s side.** Do not work day to day with an administrator account: create a standard account and keep the admin one for installations. Keep Windows up to date: the machine\'s version, an attacker reads too.',
          },
        },
      ],
      exercise: {
        instruction: 'Do the reconnaissance of the server under audit: your identity and your groups with `id`, the system version with `cat /etc/os-release`, then the accounts that can open a session with `grep bash /etc/passwd`.',
        instructionByEnv: {
          macos: 'Do the reconnaissance of the machine under audit: your identity and your groups with `id`, the system with `uname -a`, then the running programs with `ps aux`.',
          windows: 'Do the reconnaissance of the computer under audit: your account with `whoami`, the computer\'s accounts with `Get-ChildItem C:\\Users`, then the running programs with `Get-Process`.',
        },
        hint: 'Type "id", then "cat /etc/os-release", then "grep bash /etc/passwd"',
        hintByEnv: {
          macos: 'Type "id", then "uname -a", then "ps aux"',
          windows: 'Type "whoami", then "Get-ChildItem C:\\Users", then "Get-Process"',
        },
        successMessage: 'Well done! You know who you are, where you are and who else lives on the machine. Everything else builds on it: note it in your log.',
        steps: [
          {
            instruction: 'Who are you? Type `id` and spot the `27(sudo)` group: this account can become administrator.',
            instructionByEnv: {
              macos: 'Who are you? Type `id` and spot the `80(admin)` group: this account can become administrator.',
              windows: 'Who are you? Type `whoami`.',
            },
            hint: 'Type: id',
            hintByEnv: { windows: 'Type: whoami' },
          },
          {
            instruction: 'Which system? Read `/etc/os-release` with `cat /etc/os-release`.',
            instructionByEnv: {
              macos: 'Which system? Type `uname -a`: a Mac\'s kernel is called Darwin.',
              windows: 'Which accounts have already used this computer? List `C:\\Users` with `Get-ChildItem C:\\Users`.',
            },
            hint: 'Type: cat /etc/os-release',
            hintByEnv: { macos: 'Type: uname -a', windows: 'Type: Get-ChildItem C:\\Users' },
          },
          {
            instruction: 'Which accounts can open a session? Type `grep bash /etc/passwd`. One of these accounts should not have that right: which one?',
            instructionByEnv: {
              macos: 'Which programs are running, and for whom? Type `ps aux`.',
              windows: 'Which programs are running? Type `Get-Process`.',
            },
            hint: 'Type: grep bash /etc/passwd',
            hintByEnv: { macos: 'Type: ps aux', windows: 'Type: Get-Process' },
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
          content: '$ find /var/www -name "*.bak"\n/var/www/site/.env.bak\n$ grep -ri pass /var/www\n/var/www/site/.env.bak:DB_PASS=Soleil2026\n/var/www/site/config.php:$db_pass = \'Soleil2026\';',
          contentByEnv: {
            windows: 'PS> Get-ChildItem -Recurse -Force -Filter *.bak site\nPS> Select-String -Path site\\.env.bak -Pattern pass\nsite\\.env.bak:2:DB_PASS=Soleil2026',
          },
          label: 'Search by name, then by content',
        },
        {
          content:
            '`-name "*.bak"` looks for the names that end in `.bak`; the quotes stop the shell from replacing the star before `find` sees it. `grep -r` searches a whole folder, `-i` ignores upper case: `pass` finds `DB_PASS`, `db_pass` and `Password`. On a real server, add `2>/dev/null` to hide the folders you are not allowed into.',
          contentByEnv: {
            windows:
              '`-Recurse` goes down into every sub-folder, `-Force` also shows hidden files. `Select-String` ignores upper case by default: `pass` finds `DB_PASS`, `db_pass` and `Password`. It gives the file, the line number, then the line.',
          },
        },
        {
          content:
            '**Why it is serious.** `/var/www/site` is the folder the web server publishes. So anyone on the Internet can download the `.env.bak` file, at the site\'s address followed by `/.env.bak`. And `config.php` can be read by every account on the server (`-rw-r--r--`): one hacked account is enough to read the database password.',
          contentByEnv: {
            windows:
              '**Why it is serious.** The `site` folder is the one the web server publishes. So anyone on the Internet can download the `.env.bak` file, at the site\'s address followed by `/.env.bak`. And the database password can be read there in clear text.',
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
          content: '$ sudo rm /var/www/site/.env.bak\n$ sudo chmod 640 /var/www/site/config.php\n$ ls -l /var/www/site/config.php\n-rw-r----- 1 www-data www-data 74 Mar 30 10:00 /var/www/site/config.php',
          contentByEnv: {
            macos: '$ sudo rm /var/www/site/.env.bak\n$ sudo chmod 640 /var/www/site/config.php',
            windows: 'PS> Remove-Item site\\.env.bak',
          },
          label: 'Close it',
        },
      ],
      exercise: {
        instruction: 'The client\'s web site is under audit. Find the forgotten backup copy, find the passwords in clear text, delete the copy, then close `config.php` to the other accounts.',
        instructionByEnv: {
          windows: 'The client\'s web site is under audit. Find the forgotten backup copy, read the password it holds, delete it, then check what is left in the site.',
        },
        hint: 'Type "find /var/www -name "*.bak"", then "grep -ri pass /var/www", then "sudo rm /var/www/site/.env.bak", then "sudo chmod 640 /var/www/site/config.php"',
        hintByEnv: {
          windows: 'Type "Get-ChildItem -Recurse -Force -Filter *.bak site", then "Select-String -Path site\\.env.bak -Pattern pass", then "Remove-Item site\\.env.bak", then "Get-ChildItem -Force site"',
        },
        successMessage: 'Well done! You found the secret like an attacker, then closed the door like an administrator. In your report, add the measure that matters most: change that password, since it leaked.',
        steps: [
          {
            instruction: 'Look for backup copies in the site: `find /var/www -name "*.bak"`.',
            instructionByEnv: { windows: 'Look for backup copies in the site: `Get-ChildItem -Recurse -Force -Filter *.bak site`.' },
            hint: 'Type: find /var/www -name "*.bak"',
            hintByEnv: { windows: 'Type: Get-ChildItem -Recurse -Force -Filter *.bak site' },
          },
          {
            instruction: 'Look for passwords in clear text: `grep -ri pass /var/www`. Two files talk.',
            instructionByEnv: { windows: 'Read what the copy holds: `Select-String -Path site\\.env.bak -Pattern pass`.' },
            hint: 'Type: grep -ri pass /var/www',
            hintByEnv: { windows: 'Type: Select-String -Path site\\.env.bak -Pattern pass' },
          },
          {
            instruction: 'Delete the copy, which has no business in the published folder: `sudo rm /var/www/site/.env.bak`. The folder belongs to the web server, hence `sudo`.',
            instructionByEnv: { windows: 'Delete the copy, which has no business in the published folder: `Remove-Item site\\.env.bak`.' },
            hint: 'Type: sudo rm /var/www/site/.env.bak',
            hintByEnv: { windows: 'Type: Remove-Item site\\.env.bak' },
          },
          {
            instruction: '`config.php` can be read by everyone (`-rw-r--r--`). Close it to the other accounts: `sudo chmod 640 /var/www/site/config.php`.',
            instructionByEnv: { windows: 'Check what is left in the site with `Get-ChildItem -Force site`: the copy must no longer be there.' },
            hint: 'Type: sudo chmod 640 /var/www/site/config.php',
            hintByEnv: { windows: 'Type: Get-ChildItem -Force site' },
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
          content: '$ echo U29sZWlsMjAyNg== | base64 -d\nSoleil2026',
          contentByEnv: {
            windows: 'PS> [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("U29sZWlsMjAyNg=="))\nSoleil2026',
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
          content: '$ echo bonjour | sha256sum\n9cec0af545144159bac85c7b908d5e0b9b0ef961497401c5ad8da26f065ad926  -\n$ echo Bonjour | sha256sum\n8dc2a6966f1be1644ec6b1f7223f47e53de5ad05e1c976736d948e7977a13dd3  -',
          contentByEnv: {
            macos: '$ echo bonjour | shasum -a 256\n9cec0af545144159bac85c7b908d5e0b9b0ef961497401c5ad8da26f065ad926  -\n$ echo Bonjour | shasum -a 256\n8dc2a6966f1be1644ec6b1f7223f47e53de5ad05e1c976736d948e7977a13dd3  -',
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
        instruction: 'The client gives you their `audit` folder. They claim that their password is “encrypted” and that their backup agent really comes from its publisher. Check both, then remove what is dangerous.',
        instructionByEnv: {
          macos: 'The client gives you their `audit` folder. They claim that their password is “encrypted” and that their backup agent really comes from its publisher. Check both (on a Mac, the fingerprint is computed with `shasum`), then remove what is dangerous.',
          windows: 'The client gives you their `audit` folder. They claim that their password is “encrypted” and that their backup agent really comes from its publisher. Check both (on Windows, the fingerprint is computed with `Get-FileHash`), then remove what is dangerous.',
        },
        hint: 'Type "cat audit/config.bak", then "echo U29sZWlsMjAyNg== | base64 -d", then "cat audit/agent.sh.sha256", then "sha256sum audit/agent.sh", then "rm audit/agent.sh"',
        hintByEnv: {
          macos: 'Type "cat audit/config.bak", then "echo U29sZWlsMjAyNg== | base64 -d", then "cat audit/agent.sh.sha256", then "shasum -a 256 audit/agent.sh", then "rm audit/agent.sh"',
          windows: 'Type "Get-Content audit\\config.bak", then "[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("U29sZWlsMjAyNg=="))", then "Get-Content audit\\agent.ps1.sha256", then "Get-FileHash audit\\agent.ps1", then "Remove-Item audit\\agent.ps1"',
        },
        successMessage: 'Well done! Two false ideas gone: base64 hides nothing, and a file is checked before it is run. In your report: change that password, store it elsewhere, and download the agent again from the official site.',
        steps: [
          {
            instruction: 'Read the configuration: `cat audit/config.bak`. What does the value of `DB_PASS` look like?',
            instructionByEnv: { windows: 'Read the configuration: `Get-Content audit\\config.bak`. What does the value of `DB_PASS` look like?' },
            hint: 'Type: cat audit/config.bak',
            hintByEnv: { windows: 'Type: Get-Content audit\\config.bak' },
          },
          {
            instruction: 'The two `=` at the end give base64 away. Decode the value: `echo U29sZWlsMjAyNg== | base64 -d`.',
            instructionByEnv: {
              windows: 'The two `=` at the end give base64 away. Decode the value: `[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("U29sZWlsMjAyNg=="))`.',
            },
            hint: 'Type: echo U29sZWlsMjAyNg== | base64 -d',
            hintByEnv: { windows: 'Type: [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String("U29sZWlsMjAyNg=="))' },
          },
          {
            instruction: 'The password can be read with one command: it was not encryption. Move on to the backup agent. Read the fingerprint its publisher released: `cat audit/agent.sh.sha256`.',
            instructionByEnv: {
              windows: 'The password can be read with one command: it was not encryption. Move on to the backup agent. Read the fingerprint its publisher released: `Get-Content audit\\agent.ps1.sha256`.',
            },
            hint: 'Type: cat audit/agent.sh.sha256',
            hintByEnv: { windows: 'Type: Get-Content audit\\agent.ps1.sha256' },
          },
          {
            instruction: 'Compute the fingerprint of the file the client received: `sha256sum audit/agent.sh`. Compare the first characters of the two.',
            instructionByEnv: {
              macos: 'Compute the fingerprint of the file the client received: `shasum -a 256 audit/agent.sh`. Compare the first characters of the two.',
              windows: 'Compute the fingerprint of the file the client received: `Get-FileHash audit\\agent.ps1`. Compare the first characters of the two: capital letters do not matter.',
            },
            hint: 'Type: sha256sum audit/agent.sh',
            hintByEnv: { macos: 'Type: shasum -a 256 audit/agent.sh', windows: 'Type: Get-FileHash audit\\agent.ps1' },
          },
          {
            instruction: 'The two fingerprints differ: someone changed the agent after it was published. Do not run it, delete it: `rm audit/agent.sh`.',
            instructionByEnv: {
              windows: 'The two fingerprints differ: someone changed the agent after it was published. Do not run it, delete it: `Remove-Item audit\\agent.ps1`.',
            },
            hint: 'Type: rm audit/agent.sh',
            hintByEnv: { windows: 'Type: Remove-Item audit\\agent.ps1' },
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
          content: '$ find /usr/local /etc -type f -perm -o+w\n/usr/local/bin/backup.sh\n$ grep backup /etc/crontab\n*/5 *\t* * *\troot\t/usr/local/bin/backup.sh',
          contentByEnv: {
            macos: '$ find /usr/local /Library -type f -perm -o+w\n/usr/local/bin/backup.sh\n$ grep backup.sh /Library/LaunchDaemons/example.boulangerie.backup.plist\n    <string>/usr/local/bin/backup.sh</string>',
            windows: 'PS> Select-String -Path C:\\Windows\\System32\\Tasks\\Backup -Pattern UserId\nPS> icacls C:\\ProgramData\\Backup\\backup.ps1\nC:\\ProgramData\\Backup\\backup.ps1 BUILTIN\\Users:(M)\n                                  NT AUTHORITY\\SYSTEM:(I)(F)\n                                  BUILTIN\\Administrators:(I)(F)\n                                  BUILTIN\\Users:(I)(RX)\n\nSuccessfully processed 1 files; Failed processing 0 files',
          },
          label: 'A file open to everyone, a root task that runs it',
          labelByEnv: { windows: 'A SYSTEM task, a script open to everyone' },
        },
        {
          content:
            '`-perm -o+w` keeps the files where the others (`o`) may write (`w`). The line of `/etc/crontab` reads from left to right: every 5 minutes (`*/5`), the `root` account runs `/usr/local/bin/backup.sh`. Apart, these two lines look harmless. Together, they give the machine away: whoever writes in the script chooses what `root` will run in five minutes.',
          contentByEnv: {
            macos:
              '`-perm -o+w` keeps the files where the others (`o`) may write (`w`). On a Mac, the system tasks are `.plist` files stored in `/Library/LaunchDaemons`. Without a `UserName` key, they run as `root`. Apart, these two pieces of information look harmless. Together, they give the machine away: whoever writes in the script chooses what `root` will run next time.',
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
          content: '$ sudo chmod 755 /usr/local/bin/backup.sh\n$ ls -l /usr/local/bin/backup.sh\n-rwxr-xr-x 1 root root 79 Mar 30 10:00 /usr/local/bin/backup.sh',
          contentByEnv: {
            macos: '$ sudo chmod 755 /usr/local/bin/backup.sh\n$ ls -l /usr/local/bin/backup.sh\n-rwxr-xr-x 1 root wheel 79 Mar 30 10:00 /usr/local/bin/backup.sh',
            windows: 'PS> icacls C:\\ProgramData\\Backup\\backup.ps1 /remove:g Users\nprocessed file: C:\\ProgramData\\Backup\\backup.ps1\nSuccessfully processed 1 files; Failed processing 0 files',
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
        instruction: 'A backup runs by itself on the server. Find which account runs it, check who can change its script, then close the weakness.',
        instructionByEnv: {
          macos: 'A backup runs by itself on this Mac. Find which account runs it, check who can change its script, then close the weakness.',
          windows: 'A backup runs by itself on this computer. Find which account runs it, check who can change its script, then close the weakness.',
        },
        hint: 'Type "cat /etc/crontab", then "ls -l /usr/local/bin/backup.sh", then "sudo chmod 755 /usr/local/bin/backup.sh", then "ls -l /usr/local/bin/backup.sh"',
        hintByEnv: {
          macos: 'Type "cat /Library/LaunchDaemons/example.boulangerie.backup.plist", then "ls -l /usr/local/bin/backup.sh", then "sudo chmod 755 /usr/local/bin/backup.sh", then "ls -l /usr/local/bin/backup.sh"',
          windows: 'Type "Get-Content C:\\Windows\\System32\\Tasks\\Backup", then "icacls C:\\ProgramData\\Backup\\backup.ps1", then "icacls C:\\ProgramData\\Backup\\backup.ps1 /remove:g Users", then "icacls C:\\ProgramData\\Backup\\backup.ps1"',
        },
        successMessage: 'Well done! Two harmless lines, put side by side, gave the whole machine away. You proved it without breaking anything, then you closed the door. In your report: the task, the rights before and after, and the severity, critical.',
        steps: [
          {
            instruction: 'Which tasks does the system run by itself? Read `/etc/crontab` with `cat /etc/crontab`, and spot the line of the backup.',
            instructionByEnv: {
              macos: 'Which task does the system run by itself? Read it with `cat /Library/LaunchDaemons/example.boulangerie.backup.plist`, and spot the script.',
              windows: 'Which task does the system run by itself? Read it with `Get-Content C:\\Windows\\System32\\Tasks\\Backup`, and spot the account and the script.',
            },
            hint: 'Type: cat /etc/crontab',
            hintByEnv: {
              macos: 'Type: cat /Library/LaunchDaemons/example.boulangerie.backup.plist',
              windows: 'Type: Get-Content C:\\Windows\\System32\\Tasks\\Backup',
            },
          },
          {
            instruction: '`root` runs this script every 5 minutes. Who can change it? Read its rights: `ls -l /usr/local/bin/backup.sh`.',
            instructionByEnv: {
              windows: '`S-1-5-18` is `SYSTEM`: it runs this script. Who can change it? Read its rights: `icacls C:\\ProgramData\\Backup\\backup.ps1`.',
            },
            hint: 'Type: ls -l /usr/local/bin/backup.sh',
            hintByEnv: { windows: 'Type: icacls C:\\ProgramData\\Backup\\backup.ps1' },
          },
          {
            instruction: '`-rwxrwxrwx`: everyone can write in a script that `root` executes. Close it: `sudo chmod 755 /usr/local/bin/backup.sh`.',
            instructionByEnv: {
              windows: '`BUILTIN\\Users:(M)`: everyone can modify a script that `SYSTEM` executes. Take this right away: `icacls C:\\ProgramData\\Backup\\backup.ps1 /remove:g Users`.',
            },
            hint: 'Type: sudo chmod 755 /usr/local/bin/backup.sh',
            hintByEnv: { windows: 'Type: icacls C:\\ProgramData\\Backup\\backup.ps1 /remove:g Users' },
          },
          {
            instruction: 'Check your fix: run `ls -l /usr/local/bin/backup.sh` again. Only one `w` must be left, the one of `root`.',
            instructionByEnv: {
              windows: 'Check your fix: run `icacls C:\\ProgramData\\Backup\\backup.ps1` again. Only `(RX)` must be left for `BUILTIN\\Users`.',
            },
            hint: 'Type: ls -l /usr/local/bin/backup.sh',
            hintByEnv: { windows: 'Type: icacls C:\\ProgramData\\Backup\\backup.ps1' },
          },
        ],
      },
    },
    ...SECURITE_OFFENSIVE_2_EN,
  },
};
