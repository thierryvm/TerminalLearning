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
        content: '# Without -I, curl shows the content of the page: curl address\n# An ordinary robots.txt, always at the root of the site: https://example.com/robots.txt\nUser-agent: *\nDisallow: /panier/\n\n# The headers of another site\n$ curl -I https://example.com\nHTTP/2 200\ncontent-type: application/json; charset=utf-8\nserver: example.com\nx-content-type-options: nosniff',
        contentByEnv: {
          macos: '# Without -I, curl shows the content of the page: curl address\n# An ordinary robots.txt, always at the root of the site: https://example.com/robots.txt\nUser-agent: *\nDisallow: /panier/\n\n# The headers of another site\n$ curl -I https://example.com\nHTTP/2 200\ncontent-type: application/json; charset=utf-8\nserver: example.com\nx-content-type-options: nosniff',
          windows: '# Without -I, curl shows the content of the page: curl address\n# An ordinary robots.txt, always at the root of the site: https://example.com/robots.txt\nUser-agent: *\nDisallow: /panier/\n\n# The headers of another site (curl.exe works in every version of PowerShell)\nPS> curl.exe -I https://example.com\nHTTP/2 200\ncontent-type: application/json; charset=utf-8\nserver: example.com\nx-content-type-options: nosniff',
        },
        label: 'The headers, then robots.txt',
      },
      {
        content:
          '`-I` asks for the headers only. `Server` gives the software, and sometimes its version: an attacker looks up the known flaws of that version at once. What is missing speaks too. Without `Content-Security-Policy`, `Strict-Transport-Security` or `X-Content-Type-Options`, the site does without protections that browsers offer.\n\n`robots.txt` asks search engines not to visit some addresses. It is not a lock: everyone can read it. Writing a secret address in it amounts to publishing it.',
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
      instruction: 'The client gave you permission to test `http://boulangerie.example`. Find what this site publishes by mistake, take it down, then prove that it is fixed.',
      hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
      successMessage: 'Well done! You followed the trail of an attacker with a single command, then you checked your fix from the outside. One line is left to write to the client: change the `admin` password, because someone may have read this file before you.',
      steps: [
        {
          instruction: 'What does the server say about itself? Display only the headers of `http://boulangerie.example`.',
          hint: 'The command of the web, with the option that asks only for the headers: a capital i.',
        },
        {
          instruction: 'nginx, sometimes with its version number: worth noting. What does it want to hide from search engines? Display the file made for them.',
          hint: 'Without an option this time: the address of the site, a slash `/`, then the name of the file given by the theory.',
        },
        {
          instruction: 'A “forbidden” address, given to everyone. Is it really closed? Ask the server for it, like a visitor.',
          hint: 'The address of the site, followed by the path written after `Disallow:`.',
        },
        {
          instruction: 'The account `admin` and its password, offered to the whole Internet. You have your proof: delete this file. On the server, the site is kept in `/var/www/site`, which belongs to the web server.',
          instructionByEnv: { windows: 'The account `admin` and its password, offered to the whole Internet. You have your proof: delete this file. The site is kept in the folder `site`.' },
          hint: 'The command that deletes, with the administrator rights. The path: the folder of the site, then what follows the name of the site in the address.',
          hintByEnv: { windows: 'The cmdlet that deletes. The path: the folder of the site, then what follows the name of the site in the address, with `\\`.' },
        },
        {
          instruction: 'Check like a visitor, from the web: at the same address, the server must now answer 404.',
          hint: 'The headers are enough: the code is on the first line. Use the address of step 3 again.',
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
        content: '# Another setting: how many password attempts per connection?\n$ sudo sshd -T | grep maxauthtries\nmaxauthtries 6\n\n# tee creates the file, tee -a adds a line at the end\n$ echo "MaxAuthTries 3" | sudo tee /etc/ssh/sshd_config.d/10-durcir.conf\nMaxAuthTries 3\n$ echo "X11Forwarding no" | sudo tee -a /etc/ssh/sshd_config.d/10-durcir.conf\nX11Forwarding no\n\n# Read two settings at once\n$ sudo sshd -T | grep -E "maxauthtries|x11forwarding"\nmaxauthtries 3\nx11forwarding no',
        contentByEnv: {
          windows: '# Read a profile: here, the one for home\nPS> Get-NetFirewallProfile -Name Private\n\n# Change two of its settings\nPS> Set-NetFirewallProfile -Name Private -Enabled True\nPS> Set-NetFirewallProfile -Name Private -LogBlocked True',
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
      instruction: 'This server lets `root` log in remotely with a simple password. See it for yourself, close both doors, then check the settings in force.',
      instructionByEnv: {
        macos: 'This Mac lets `root` log in remotely with a simple password. See it for yourself, close both doors, then check the settings in force.',
        windows: 'This laptop connects in stations and coffee shops. Check its firewall, turn it on, keep a trace of what it blocks, then check the settings in force.',
      },
      hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
      successMessage: 'Well done! You read, fixed, then read again: that is the method of all hardening. On a real server, one step is left: apply it with `sudo systemctl reload ssh`, then try from a second terminal. Write down the old value, the new one and the reason.',
      successMessageByEnv: {
        macos: 'Well done! You read, fixed, then read again: that is the method of all hardening. On a real Mac, the next connection reads the setting again: try from a second terminal. Write down the old value, the new one and the reason.',
        windows: 'Well done! You read, fixed, then read the setting in force again: that is the method of all hardening. Write down the old value, the new one and the reason: your report will need them.',
      },
      steps: [
        {
          instruction: 'Can `root` log in remotely? Display the value in force of the setting `PermitRootLogin`.',
          instructionByEnv: { windows: 'Does the firewall protect this laptop on a public network? Display the profile concerned, and look for the line `Enabled`.' },
          hint: 'The theory does it for another setting. SSH answers in lower case: write its name the same way.',
          hintByEnv: { windows: 'The theory reads the profile for home. The one for the coffee shop or the station has another name.' },
        },
        {
          instruction: '`yes`: an attacker already knows the name of the account, only the password is missing. Forbid it: write the line `PermitRootLogin no` in a new file `/etc/ssh/sshd_config.d/10-durcir.conf`.',
          instructionByEnv: { windows: '`Enabled : False`: on this profile, nothing is filtered. Turn the firewall on.' },
          hint: 'A simple `>` would be refused. Send the text through a pipe to the command that writes with the rights of `root`.',
          hintByEnv: { windows: 'The cmdlet that changes a profile starts with `Set-`. Keep the name of the profile, and give the value `True` to the right setting.' },
        },
        {
          instruction: 'Second door: the passwords, which robots guess day and night. Your key is installed, you can turn them off. Add the line `PasswordAuthentication no` to this file, without erasing the first one.',
          instructionByEnv: { windows: 'The firewall filters, but writes nothing down. Keep a trace of the refused connections.' },
          hint: 'The same command, with the one-letter option that adds at the end instead of replacing.',
          hintByEnv: { windows: 'The same cmdlet, with the setting that the theory calls `LogBlocked`.' },
        },
        {
          instruction: 'Writing a line proves nothing. Display what SSH reads for these two settings: both lines must end with `no`.',
          instructionByEnv: { windows: 'Do not trust what you typed. Read the profile again: `Enabled` and `LogBlocked` must be `True`.' },
          hint: 'The command of step 1. The theory shows how to look for two words at once, separated by a vertical bar.',
          hintByEnv: { windows: 'Exactly the command of step 1.' },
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
          '**The report is a weapon.** It lists the open doors of a company.\n• Do not write any password you found in it: “password in clear text, sent separately” is enough. To remove a line, `grep -v brouillon idees.txt` displays everything that does **not** contain the word; a redirection turns it into a new file.\n• Send it encrypted, and the key by another channel, for example by telephone.\n• Give its SHA-256 fingerprint: the client can check that nobody changed it.\n• Erase your notes on the date set by the mandate.',
        contentByEnv: {
          windows: '**The report is a weapon.** It lists the open doors of a company.\n• Do not write any password you found in it: “password in clear text, sent separately” is enough. To remove a line, `Get-Content idees.txt | Where-Object { $_ -notmatch "brouillon" }` displays everything that does **not** contain the word; a redirection turns it into a new file.\n• Send it encrypted, and the key by another channel, for example by telephone.\n• Give its SHA-256 fingerprint: the client can check that nobody changed it.\n• Erase your notes on the date set by the mandate.',
        },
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
      instruction: 'Your three findings of the module are in `notes.txt`, with a password that must not leave it. Turn them into a clean report, record the retest, take its fingerprint, then erase your notes.',
      hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
      successMessage: 'Well done, the module is finished! From mandate to report, you carried out a complete test: search, prove without breaking, fix, check, explain. That is exactly the job. The rest happens on legal training machines: Root-Me, TryHackMe or OverTheWire.',
      steps: [
        {
          instruction: 'Read your notes again, `notes.txt`. Which line must never reach the client?',
          hint: 'The command that displays a file, then its name.',
        },
        {
          instruction: 'The password, of course. Create `rapport.md` with every line of your notes, except that one.',
          hint: 'The theory removes the lines that contain a word. Take a word of the line to hide, then redirect the result to the new file.',
        },
        {
          instruction: 'The three holes are fixed, and you checked it. Add at the end of the report the line `Retest: 3/3`.',
          hint: 'The command that displays a text, the text in quotes, then the two chevrons that add without erasing.',
        },
        {
          instruction: 'The report is finished. Compute its SHA-256 fingerprint, to give the client by telephone.',
          hint: 'The command seen in the lesson on fingerprints, then the name of the report.',
        },
        {
          instruction: 'The report is ready to go. Your notes still contain the client\'s password: delete them.',
          hint: 'The command that deletes a file, then its name.',
        },
      ],
    },
  },
};
