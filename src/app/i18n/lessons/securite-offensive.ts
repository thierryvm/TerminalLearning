/** Module « Sécurité offensive » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const SECURITE_OFFENSIVE_EN: ModuleBody = {
  description: 'Attack to defend better: the method, reconnaissance and the hunt for secrets, on made-up machines',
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
  },
};
