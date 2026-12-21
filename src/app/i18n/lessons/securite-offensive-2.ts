/** Last three lessons of « Sécurité offensive » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const SECURITE_OFFENSIVE_2_EN: ModuleBody['lessons'] = {
  'web-ligne-de-commande': {
    description: 'Read the headers of a site, find the backup it publishes by mistake, take it down, then check from the web',
    blocks: [
      {
        content:
          'A browser shows a page. `curl` shows what the server really answered, and that is where a tester works. Each answer starts with a code.\n• **200**: the file exists, here it is.\n• **301** or **302**: it is somewhere else.\n• **403**: forbidden. So something probably exists at this address.\n• **404**: nothing here.\n• **500**: the server made a mistake, and its error page sometimes says too much.',
      },
      {
        content: '$ curl -I http://boulangerie.example\nHTTP/1.1 200 OK\nServer: nginx/1.24.0 (Ubuntu)\n$ curl http://boulangerie.example/robots.txt\nUser-agent: *\nDisallow: /backup/site.sql',
        contentByEnv: {
          macos: '$ curl -I http://boulangerie.example\nHTTP/1.1 200 OK\nServer: nginx/1.24.0\n$ curl http://boulangerie.example/robots.txt\nUser-agent: *\nDisallow: /backup/site.sql',
          windows: 'PS> curl.exe -I http://boulangerie.example\nHTTP/1.1 200 OK\nServer: nginx/1.24.0\nPS> curl.exe http://boulangerie.example/robots.txt\nUser-agent: *\nDisallow: /backup/site.sql',
        },
        label: 'The headers, then robots.txt',
      },
      {
        content:
          '`-I` asks for the headers only. `Server` gives the software and its version: an attacker looks up the known flaws of that version at once. What is missing speaks too. Without `Content-Security-Policy`, `Strict-Transport-Security` or `X-Content-Type-Options`, the site does without protections that browsers offer.\n\n`robots.txt` asks search engines not to visit some addresses. It is not a lock: everyone can read it. Writing a secret address in it amounts to publishing it.',
      },
      {
        content:
          '**What a tester always asks for.**\n• `/.env` and `/.git/HEAD`: the settings and the history of the code, copied along with the site.\n• `/backup.zip`, `/site.sql`: the backups left there “just for a minute”.\n• `/config.php.bak`: the server runs a `.php` and hides its text. A `.bak`, it hands over as it is, passwords included.\n• `/admin`: the front door, sometimes without a lock.',
      },
      {
        content:
          '**Staying in scope.** Tools such as `ffuf` or `gobuster` try thousands of addresses a minute. On a small server, that looks like an attack and can bring it down. They are only run if the mandate allows it, at an agreed pace. And if you come across personal data, stop at the proof: a screenshot is enough, do not copy the database.',
      },
      {
        content:
          '**The defender\'s side.**\n• The published folder holds only what everyone may read. Backups live elsewhere.\n• In nginx, `server_tokens off;` hides the version. That is discretion: the real protection is updates.\n• Removing the file is not enough. Someone may already have copied it: change every password it held, then look for its address in the logs of the server.',
      },
      {
        content:
          'To continue, the Web Security Academy by PortSwigger is free and offers real, legal labs. The OWASP Top 10 ranking tells you which flaws to start with: a backup published by mistake is a misconfiguration, one of the most common.',
      },
    ],
    exercise: {
      instruction: 'The client gave you their agreement to test `http://boulangerie.example`. Find what their site publishes by mistake, take it down, then prove that it is fixed.',
      hint: 'Type "curl -I http://boulangerie.example", then "curl http://boulangerie.example/robots.txt", then "curl http://boulangerie.example/backup/site.sql", then "sudo rm /var/www/site/backup/site.sql", then "curl -I http://boulangerie.example/backup/site.sql"',
      instructionByEnv: {
        windows: 'The client gave you their agreement to test `http://boulangerie.example`. Find what their site publishes by mistake, take it down, then prove that it is fixed. Type `curl.exe`: it works in every version of PowerShell.',
      },
      hintByEnv: {
        windows: 'Type "curl.exe -I http://boulangerie.example", then "curl.exe http://boulangerie.example/robots.txt", then "curl.exe http://boulangerie.example/backup/site.sql", then "Remove-Item site\\backup\\site.sql", then "curl.exe -I http://boulangerie.example/backup/site.sql"',
      },
      successMessage: 'Well done! You followed the trail of an attacker with a single command, then you checked your fix from the outside. One line is left to write to the client: change the `admin` password, because someone may have read this file before you.',
      steps: [
        {
          instruction: 'What does the server say about itself? Ask for its headers: `curl -I http://boulangerie.example`.',
          instructionByEnv: { windows: 'What does the server say about itself? Ask for its headers: `curl.exe -I http://boulangerie.example`.' },
          hint: 'Type: curl -I http://boulangerie.example',
          hintByEnv: { windows: 'Type: curl.exe -I http://boulangerie.example' },
        },
        {
          instruction: 'nginx, with its version number: write it down. What does it want to hide from search engines? Read `curl http://boulangerie.example/robots.txt`.',
          instructionByEnv: { windows: 'nginx, with its version number: write it down. What does it want to hide from search engines? Read `curl.exe http://boulangerie.example/robots.txt`.' },
          hint: 'Type: curl http://boulangerie.example/robots.txt',
          hintByEnv: { windows: 'Type: curl.exe http://boulangerie.example/robots.txt' },
        },
        {
          instruction: 'A “forbidden” address, given to everyone. Is it really closed? Ask for it: `curl http://boulangerie.example/backup/site.sql`.',
          instructionByEnv: { windows: 'A “forbidden” address, given to everyone. Is it really closed? Ask for it: `curl.exe http://boulangerie.example/backup/site.sql`.' },
          hint: 'Type: curl http://boulangerie.example/backup/site.sql',
          hintByEnv: { windows: 'Type: curl.exe http://boulangerie.example/backup/site.sql' },
        },
        {
          instruction: 'The `admin` account and its password, offered to the whole Internet. You have your proof: remove the file from the site with `sudo rm /var/www/site/backup/site.sql`.',
          instructionByEnv: { windows: 'The `admin` account and its password, offered to the whole Internet. You have your proof: remove the file from the site with `Remove-Item site\\backup\\site.sql`.' },
          hint: 'Type: sudo rm /var/www/site/backup/site.sql',
          hintByEnv: { windows: 'Type: Remove-Item site\\backup\\site.sql' },
        },
        {
          instruction: 'Check like a visitor, from the web: `curl -I http://boulangerie.example/backup/site.sql` must answer 404.',
          instructionByEnv: { windows: 'Check like a visitor, from the web: `curl.exe -I http://boulangerie.example/backup/site.sql` must answer 404.' },
          hint: 'Type: curl -I http://boulangerie.example/backup/site.sql',
          hintByEnv: { windows: 'Type: curl.exe -I http://boulangerie.example/backup/site.sql' },
        },
      ],
    },
  },
  'durcir-une-machine': {
    description: 'Read the setting in force, fix it, check it: SSH access on Linux and macOS, the firewall on Windows',
    blocks: [
      {
        content:
          'Everything an attacker can touch is called the **attack surface**. Hardening a machine means making it smaller. Five habits do most of the work.\n• **Update**: most attacks use flaws that are already fixed.\n• **Close**: a service nobody needs is stopped, a useless port is blocked.\n• **Limit the accounts**: one account per person, as few rights as possible, no forgotten account.\n• **Protect the way in**: keys or a second factor rather than a simple password.\n• **Keep traces**: without a log, nobody will know what happened.',
      },
      {
        content: '$ sudo sshd -T | grep permitrootlogin\npermitrootlogin yes\n$ echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/10-durcir.conf\nPermitRootLogin no\n$ sudo sshd -t\n$ sudo sshd -T | grep permitrootlogin\npermitrootlogin no',
        contentByEnv: {
          windows: 'PS> Get-NetFirewallProfile -Name Public\nPS> Set-NetFirewallProfile -Name Public -Enabled True\nPS> Set-NetFirewallProfile -Name Public -LogBlocked True',
        },
        label: 'Read, fix, check',
        labelByEnv: { windows: 'Read, then fix' },
      },
      {
        content:
          '`sshd -T` shows the settings **in force**, not those you believe you wrote. That is the difference between a fix and an intention. `sshd -t` reads the configuration again and says nothing when all is well.\n\nThe main file stays untouched: you add a small file in `/etc/ssh/sshd_config.d`. SSH reads this folder first, in alphabetical order, and **the first value it reads wins**. Hence the `10-`: it comes before a possible `50-cloud-init.conf` left by the hosting company, the classic trap.\n\n`sudo tee` writes the file for you. With `sudo echo …` followed by `>`, only `echo` would have the rights of `root`, not the writing.',
        contentByEnv: {
          windows:
            'Windows keeps three firewall profiles: `Domain` for the company network, `Private` for home, `Public` for the coffee shop or the station. The last one is the most exposed. `Enabled` must be `True` on all three.\n\n`LogBlocked` writes each refused connection in a log. It is off by default. Turned on, it shows who knocks at the door: that is the first thing people look for after an incident.\n\n`Get-NetFirewallProfile` reads the settings **in force** again, not those you believe you wrote. That is the difference between a fix and an intention.',
        },
      },
      {
        content:
          '**Do not lock yourself out.** Before you cut passwords, check that your SSH key really opens the machine. Keep your session open, apply the setting with `sudo systemctl reload ssh`, then test from a **second** terminal. If the connection fails, the first session still lets you repair it. Same care with a firewall: allow SSH first, turn it on afterwards.',
        contentByEnv: {
          macos:
            '**Do not lock yourself out.** Before you cut passwords, check that your SSH key really opens the machine. Keep your session open, then test from a **second** terminal: on a Mac, each new connection reads the configuration again. If it fails, the first session still lets you repair it. Same care with a firewall: allow SSH first, turn it on afterwards.',
          windows:
            '**Do not lock yourself out.** If you manage the machine remotely, check first that a rule allows your connection. Turning on a firewall without that rule cuts your own session. Keep it open and test from a **second** window before you leave.',
        },
      },
      {
        content:
          '**Hardening gets written down.** Each setting changes someone\'s life: a colleague who used to connect as `root`, an old script that used a password. Write the old value, the new one, the date and the reason. The day something breaks, you will know how to go back in a minute.',
        contentByEnv: {
          windows:
            '**Hardening gets written down.** Each setting changes someone\'s life: a shared printer, an old program that listened on the network. Write the old value, the new one, the date and the reason. The day something breaks, you will know how to go back in a minute.',
        },
      },
      {
        content:
          'To go further: Lynis examines a Linux or macOS machine and lists what is left to harden. The CIS Benchmarks give the recommended settings, system by system, and ANSSI, the French cybersecurity agency, publishes a free guide for Linux. Never apply a whole list at once: one setting, one test, then the next.',
        contentByEnv: {
          windows:
            'To go further: the CIS Benchmarks and the “security baselines” by Microsoft give the recommended settings, version by version. Never apply a whole list at once: one setting, one test, then the next.',
        },
      },
    ],
    exercise: {
      instruction: 'This server lets `root` connect remotely with a simple password. See it for yourself, close both doors, then check the settings in force.',
      instructionByEnv: {
        macos: 'This Mac lets `root` connect remotely with a simple password. See it for yourself, close both doors, then check the settings in force.',
        windows: 'This laptop connects in stations and coffee shops. Inspect its firewall, turn it on, keep a trace of what it blocks, then check the settings in force.',
      },
      hint: 'Type "sudo sshd -T | grep permitrootlogin", then "echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/10-durcir.conf", then "echo "PasswordAuthentication no" | sudo tee -a /etc/ssh/sshd_config.d/10-durcir.conf", then "sudo sshd -T | grep -E "permitrootlogin|passwordauthentication""',
      hintByEnv: {
        macos: 'Type "sudo sshd -T | grep permitrootlogin", then "echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/10-durcir.conf", then "echo "PasswordAuthentication no" | sudo tee -a /etc/ssh/sshd_config.d/10-durcir.conf", then "sudo sshd -T | grep -E "permitrootlogin|passwordauthentication""',
        windows: 'Type "Get-NetFirewallProfile -Name Public", then "Set-NetFirewallProfile -Name Public -Enabled True", then "Set-NetFirewallProfile -Name Public -LogBlocked True", then "Get-NetFirewallProfile -Name Public"',
      },
      successMessage: 'Well done! You read, fixed, then read the setting in force again: that is the method of all hardening. Write down the old value, the new one and the reason: your report will need them.',
      steps: [
        {
          instruction: 'Can `root` connect remotely? Read the setting in force: `sudo sshd -T | grep permitrootlogin`.',
          instructionByEnv: { windows: 'Does the firewall protect this laptop on a public network? Read `Get-NetFirewallProfile -Name Public`, line `Enabled`.' },
          hint: 'Type: sudo sshd -T | grep permitrootlogin',
          hintByEnv: { windows: 'Type: Get-NetFirewallProfile -Name Public' },
        },
        {
          instruction: '`yes`: an attacker already knows the name of the account, only the password is missing. Close it: `echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/10-durcir.conf`.',
          instructionByEnv: { windows: '`Enabled : False`: on this profile, nothing is filtered. Turn the firewall on: `Set-NetFirewallProfile -Name Public -Enabled True`.' },
          hint: 'Type: echo "PermitRootLogin no" | sudo tee /etc/ssh/sshd_config.d/10-durcir.conf',
          hintByEnv: { windows: 'Type: Set-NetFirewallProfile -Name Public -Enabled True' },
        },
        {
          instruction: 'Second door: passwords, which robots guess day and night. Your key is installed, you can cut them. Add the line with `-a`: `echo "PasswordAuthentication no" | sudo tee -a /etc/ssh/sshd_config.d/10-durcir.conf`.',
          instructionByEnv: { windows: 'The firewall filters, but writes nothing down. Keep a trace of refused connections: `Set-NetFirewallProfile -Name Public -LogBlocked True`.' },
          hint: 'Type: echo "PasswordAuthentication no" | sudo tee -a /etc/ssh/sshd_config.d/10-durcir.conf',
          hintByEnv: { windows: 'Type: Set-NetFirewallProfile -Name Public -LogBlocked True' },
        },
        {
          instruction: 'Writing a setting is not applying it. Read again what SSH keeps: `sudo sshd -T | grep -E "permitrootlogin|passwordauthentication"`. Both lines must end with `no`.',
          instructionByEnv: { windows: 'Writing a setting is not applying it. Read `Get-NetFirewallProfile -Name Public` again: `Enabled` and `LogBlocked` must be `True`.' },
          hint: 'Type: sudo sshd -T | grep -E "permitrootlogin|passwordauthentication"',
          hintByEnv: { windows: 'Type: Get-NetFirewallProfile -Name Public' },
        },
      ],
    },
  },
  'rapport-pentest': {
    description: 'Rank your findings, write a report that leaks nothing, record the retest and prove that the document did not change',
    blocks: [
      {
        content:
          'The client does not buy an attack: they buy a list of things to repair, in the right order. A brilliant flaw badly explained stays open. A good report has four parts.\n• **The summary**: one page, without jargon, for the person who signs the budget. What does the company risk, and what should be done first?\n• **The scope**: what was tested, when, with which agreement, and what was not.\n• **The findings**: one sheet per flaw.\n• **The retest**: what is really fixed, checked afterwards.',
      },
      {
        content: 'CRITICAL: the backup script can be changed by everyone\nWhere     /usr/local/bin/backup.sh\nProof     -rwxrwxrwx, run by root in /etc/crontab\nDanger    an ordinary account gets administrator rights\nFix       sudo chmod 755 /usr/local/bin/backup.sh\nRetest    fixed, checked with ls -l',
        contentByEnv: {
          windows: 'CRITICAL: the backup script can be changed by everyone\nWhere     C:\\ProgramData\\Backup\\backup.ps1\nProof     BUILTIN\\Users:(M), run by SYSTEM\nDanger    an ordinary account gets administrator rights\nFix       icacls backup.ps1 /remove:g Users\nRetest    fixed, checked with icacls',
        },
        label: 'A finding sheet',
      },
      {
        content:
          '**Saying how serious it is.** The CVSS score rates a flaw from 0 to 10: low up to 3.9, medium up to 6.9, high up to 8.9, critical from 9. It does not know the company: the same flaw is serious on the payroll server, harmless on an empty machine. Give the score, then say in one sentence what it changes **for this client**.\n\n**Writing without blaming.** “The script can be changed by everyone” helps to repair. “The administrator did a bad job” ends the discussion. Describe the machine, never the person.',
      },
      {
        content:
          '**The report is a weapon.** It lists the open doors of a company.\n• Never write a password you found in it: “password in plain text, sent separately” is enough.\n• Send it encrypted, and the key through another channel, for example by phone.\n• Give its SHA-256 fingerprint: the client can check that nobody changed it.\n• Erase your notes on the date set by the mandate.',
      },
      {
        content:
          '`rm` removes the name of the file, not always its data: they can stay on the disk until the system reuses the space. The real protection is prepared before the test, with an encrypted disk. On an encrypted disk, a deleted file cannot be read by someone who steals the switched-off machine.',
        contentByEnv: {
          windows:
            '`Remove-Item` removes the name of the file, not always its data: they can stay on the disk until the system reuses the space. The real protection is prepared before the test, with an encrypted disk (BitLocker). On an encrypted disk, a deleted file cannot be read by someone who steals the switched-off machine.',
        },
      },
      {
        content:
          'Real, public reports exist: the “public-pentesting-reports” repository gathers hundreds of them on GitHub. Read two or three before you write yours. It is also what speaks best for you: a recruiter reads a report on a training machine with more interest than a list of tools.',
      },
    ],
    exercise: {
      instruction: 'The three findings of this module are in `notes.txt`, with a password that must not leave it. Turn them into a clean report, record the retest, take its fingerprint, then erase your notes.',
      hint: 'Type "cat notes.txt", then "grep -v Soleil2026 notes.txt > rapport.md", then "echo "Retest: 3/3" >> rapport.md", then "sha256sum rapport.md", then "rm notes.txt"',
      instructionByEnv: {
        macos: 'The three findings of this module are in `notes.txt`, with a password that must not leave it. Turn them into a clean report, record the retest, take its fingerprint (with `shasum` on a Mac), then erase your notes.',
        windows: 'The three findings of this module are in `notes.txt`, with a password that must not leave it. Turn them into a clean report, record the retest, take its fingerprint (with `Get-FileHash` on Windows), then erase your notes.',
      },
      hintByEnv: {
        macos: 'Type "cat notes.txt", then "grep -v Soleil2026 notes.txt > rapport.md", then "echo "Retest: 3/3" >> rapport.md", then "shasum -a 256 rapport.md", then "rm notes.txt"',
        windows: 'Type "Get-Content notes.txt", then "Get-Content notes.txt | Where-Object { $_ -notmatch "Soleil2026" } > rapport.md", then "echo "Retest: 3/3" >> rapport.md", then "Get-FileHash rapport.md", then "Remove-Item notes.txt"',
      },
      successMessage: 'Well done, the module is finished! From mandate to report, you carried out a complete test: search, prove without breaking, fix, check, explain. That is exactly the job. The rest happens on legal training machines: Root-Me, TryHackMe or OverTheWire.',
      steps: [
        {
          instruction: 'Read your notes again: `cat notes.txt`. Which line must never reach the client?',
          instructionByEnv: { windows: 'Read your notes again: `Get-Content notes.txt`. Which line must never reach the client?' },
          hint: 'Type: cat notes.txt',
          hintByEnv: { windows: 'Type: Get-Content notes.txt' },
        },
        {
          instruction: 'The password, of course. Keep all the other lines in a new file: `grep -v Soleil2026 notes.txt > rapport.md`. The `-v` option keeps what does **not** contain the word.',
          instructionByEnv: {
            windows: 'The password, of course. Keep all the other lines in a new file: `Get-Content notes.txt | Where-Object { $_ -notmatch "Soleil2026" } > rapport.md`. `-notmatch` keeps what does **not** contain the word.',
          },
          hint: 'Type: grep -v Soleil2026 notes.txt > rapport.md',
          hintByEnv: { windows: 'Type: Get-Content notes.txt | Where-Object { $_ -notmatch "Soleil2026" } > rapport.md' },
        },
        {
          instruction: 'The three flaws are fixed, and you checked it. Add it to the report with `>>`: `echo "Retest: 3/3" >> rapport.md`.',
          hint: 'Type: echo "Retest: 3/3" >> rapport.md',
        },
        {
          instruction: 'The report is finished. Take its fingerprint, to give to the client by phone: `sha256sum rapport.md`.',
          instructionByEnv: {
            macos: 'The report is finished. Take its fingerprint, to give to the client by phone: `shasum -a 256 rapport.md`.',
            windows: 'The report is finished. Take its fingerprint, to give to the client by phone: `Get-FileHash rapport.md`.',
          },
          hint: 'Type: sha256sum rapport.md',
          hintByEnv: { macos: 'Type: shasum -a 256 rapport.md', windows: 'Type: Get-FileHash rapport.md' },
        },
        {
          instruction: 'The report is ready to go. Your notes still hold the client\'s password: erase them with `rm notes.txt`.',
          instructionByEnv: { windows: 'The report is ready to go. Your notes still hold the client\'s password: erase them with `Remove-Item notes.txt`.' },
          hint: 'Type: rm notes.txt',
          hintByEnv: { windows: 'Type: Remove-Item notes.txt' },
        },
      ],
    },
  },
};
