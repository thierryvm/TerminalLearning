/** Module « Journaux et détection » in English. Guarded by src/test/i18n/lessons.test.ts. */
import { JOURNAUX_2_EN } from './journaux-2';
import { JOURNAUX_3_EN } from './journaux-3';
import type { ModuleBody } from './types';

export const JOURNAUX_EN: ModuleBody = {
  description: 'The defender\'s side: read a log, spot an intrusion, follow the attacker and lead the investigation, on made-up machines',
  lessons: {
    'lire-un-journal': {
      description: 'Where the logs are, how a line reads, and how to find the right one among thousands',
      blocks: [
        {
          content:
            'A machine writes down everything that happens to it: a service that starts, a person who logs in, a failure. These notes are called **logs**. During an attack, they are often the only witness.\n\nEach line answers the same questions: **when**, **which machine**, **which program**, and **what happened**.',
        },
        {
          content: '$ sudo journalctl -n 2\nDec 14 08:02:13 boulangerie sshd[4146]: Accepted publickey for user from 192.168.1.20 port 51022 ssh2: ED25519 SHA256:pQ2v8yKf\nDec 14 08:02:13 boulangerie systemd-logind[688]: New session 42 of user user.',
          contentByEnv: {
            macos: '$ tail -n 2 journaux/serveur.log\nDec 14 08:02:13 boulangerie sshd[4146]: Accepted publickey for user from 192.168.1.20 port 51022 ssh2: ED25519 SHA256:pQ2v8yKf\nDec 14 08:02:13 boulangerie systemd-logind[688]: New session 42 of user user.',
            windows: 'PS> Get-WinEvent -LogName System -MaxEvents 1\n\n   ProviderName: Service Control Manager\n\nTimeCreated                     Id LevelDisplayName Message\n-----------                     -- ---------------- -------\n12/14/2026 7:58:41 AM         7036 Information      The Print Spooler service entered the running state.',
          },
          label: 'The last lines of the log',
          labelByEnv: { windows: 'The last event of the System log' },
        },
        {
          content:
            '**Where to look on Linux.** `journalctl` reads the log of the system. You need `sudo` to see the lines of other accounts. Without an option, it shows everything: learn to cut.\n• `-n 2`: only the last 2 lines.\n• `-u cron`: only one service, here `cron`. It is the name of the service, not always the one written in the line: the `sshd` lines come from the service `ssh`.\n• `-p warning`: only what is serious, from this level up.\n• `--since "1 hour ago"`: only the last hour.\n\nMany programs also write to files, under `/var/log`. The web site has its folder there, for example `/var/log/nginx`.',
          contentByEnv: {
            macos:
              '**Where to look.** The log of a Mac is read with the Console app, or with `log show`. It holds millions of lines. In security, you will mostly read the logs of **servers**, nearly always on Linux, exported to a file. That is the case here.\n• `tail -n 2`: only the last 2 lines of a file.\n• `grep CRON`: only the lines of one program, here `CRON`.\n• `grep "New session"`: only the lines that contain these words, in this order. The quotes keep the words together.',
            windows:
              '**Where to look on Windows.** Windows sorts its events into several logs: `System` (the system), `Application` (the programs) and `Security` (the logins). `Get-WinEvent` reads them, newest first.\n• `-LogName Application`: picks the log.\n• `-MaxEvents 1`: only the last event.\n• `-FilterHashtable @{ LogName=\'Application\'; Level=3 }`: a filter, between `@{` and `}`, with a semicolon between the conditions.\n\nThe `Security` log requires a PowerShell opened as administrator.',
          },
        },
        {
          content:
            '**The levels of severity**, from the worst to the most ordinary: `emerg`, `alert`, `crit`, `err` (error), `warning`, `notice`, `info`, `debug`. `-p warning` keeps this level **and all the worse ones**. Always start with the errors: they often fit on one screen.',
          contentByEnv: {
            macos:
              '**The words that matter.** In a file, the level of severity is not always written. Look for the words of failures: `error`, `failed`, `denied`, `Failed to start` (a service did not start). `grep -i` ignores capitals and finds them in every form.',
            windows:
              '**The levels of severity** are numbers in a filter: `Level=1` (critical), `Level=2` (error), `Level=3` (warning), `Level=4` (information). Each type of event also has a number, its `Id`: look it up on the Internet, Microsoft documents what it means.',
          },
        },
        {
          content:
            'An attacker who becomes administrator can erase the logs. A two-hour hole in a log is therefore already a clue. The answer: send a copy of each line to **another** machine, at the moment it is written. Check the time of the machines too: if their clocks differ, the investigation mixes everything up.',
        },
        {
          content:
            'A log contains personal data: accounts, addresses, times. The GDPR applies. It is not kept forever “just in case”: the CNIL, the French data protection authority, advises six months to one year in most cases. And it is only read by those whose job it is.',
        },
      ],
      exercise: {
        instruction: 'You arrive at work and the bakery says: “the site has been odd since last night”. Question the log of the server.',
        instructionByEnv: { windows: 'You arrive at work and the bakery says: “the machine has been odd since last night”. Question the logs of Windows.' },
        hint: 'The theory shows each filter with another example: it is up to you to adapt it.',
        steps: [
          {
            instruction: 'Start from the end: show the last 5 lines of the log, no more and no less.',
            instructionByEnv: {
              macos: 'Start from the end: show the last 5 lines of `journaux/serveur.log`, no more and no less.',
              windows: 'Start from the end: show the last 5 events of the `System` log, no more and no less.',
            },
            hint: 'An option gives the number of lines. And this log only shows itself to the administrator.',
            hintByEnv: { macos: 'The command that shows the end of a file takes an option for the number of lines.', windows: 'Two parameters: the name of the log, then the maximum number of events.' },
          },
          {
            instruction: 'Who came in through SSH? Show only the lines of this service, all its lines.',
            instructionByEnv: {
              macos: 'Who came in through SSH? Show only the lines of this program, which is called `sshd` in the log.',
              windows: 'Who came into the machine? Show the whole log that keeps the logins, and only that one.',
            },
            hint: 'An option picks the service. This one is called `ssh`.',
            hintByEnv: { macos: 'Search the file for the name of the program.', windows: 'The theory names three logs. One of them is about logins.' },
          },
          {
            instruction: 'A login at 02:31, when everyone is asleep: write it down, you will come back to it. Something else has failed. Show only the errors of the log: which service did not start?',
            instructionByEnv: {
              macos: 'A login at 02:31, when everyone is asleep: write it down, you will come back to it. Something else has failed. Show the only line that says a service did not start.',
              windows: 'A login at 2:31 am, when everyone is asleep: write it down, you will come back to it. Something else has failed. Show only the errors of the `System` log: which service did not start?',
            },
            hint: 'Filter by severity, from the level of errors up. Its name is in the list of levels.',
            hintByEnv: { macos: 'The theory gives the exact words the system writes in this case.', windows: 'A filter with two conditions: the log, and the number of the “error” level.' },
          },
        ],
        successMessage: 'Well done! The nightly backup failed, and someone came in at 02:31. In three filters, you went from “it is odd” to two precise facts. Next in the investigation: who was it?',
      },
    },
    connexions: {
      description: 'Who is logged in now, who was, from where, and how to keep this proof safe',
      blocks: [
        {
          content:
            'An attacker prefers a real account to a flaw: with the password of an employee, they look like an employee. You spot them by what does not fit: **the time**, **the address of origin**, **the duration**. So you must know the normal life of the account to see what is wrong.',
        },
        {
          content: '$ last user\nuser     pts/0        192.168.1.20     Mon Dec 14 08:02   still logged in\nuser     pts/0        192.168.1.20     Fri Dec 11 08:04 - 17:12  (09:08)\nuser     pts/0        192.168.1.20     Thu Dec 10 08:01 - 17:34  (09:33)\n\nwtmp begins Tue Dec  1 00:00:00 2026',
          contentByEnv: {
            macos: '$ last user\nuser       ttys000  192.168.1.20           Mon Dec 14 08:02   still logged in\nuser       ttys000  192.168.1.20           Fri Dec 11 08:04 - 17:12  (09:08)\nuser       ttys000  192.168.1.20           Thu Dec 10 08:01 - 17:34  (09:33)\n\nwtmp begins Tue Dec  1 00:00:00 2026',
            windows: 'PS> Get-WinEvent -FilterHashtable @{ LogName=\'Security\'; Id=4625 } -MaxEvents 1 | Format-List\n\nTimeCreated  : 12/14/2026 2:30:28 AM\nProviderName : Microsoft-Windows-Security-Auditing\nId           : 4625\nMessage      : An account failed to log on.\n\n               Logon Type:              10\n               Account Name:            Administrator\n               Source Network Address:  203.0.113.66',
          },
          label: 'The history of an account',
          labelByEnv: { windows: 'A failed login, in detail' },
        },
        {
          content:
            '**Two commands, two questions.**\n• `who`: who is here **right now**? In brackets, the address the person comes from.\n• `last`: who **came**, newest first, with the duration. `last user` keeps only one account. `still logged in` means just that: the session is open.\n\nThe addresses in `192.168.` or `10.` come from the internal network. Here, any other address comes from the Internet: is that normal for this account?',
          contentByEnv: {
            windows:
              '**Two commands, two questions.**\n• `query user`: who is here **right now**? `console` means the screen of the machine, `rdp-tcp` the remote desktop.\n• `Get-WinEvent` with a filter on `Id`: who **came**? `4624` is a successful login, `4625` a failure.\n\nThe table cuts the message at its first line. Add `| Format-List` to read it in full, with the address of origin. Here, the messages are shortened: the real ones are about thirty lines long. `Logon Type: 10` means remote desktop.\n\nThe addresses in `192.168.` or `10.` come from the internal network. Here, any other address comes from the Internet: is that normal for this account?',
          },
        },
        {
          content:
            '**First the proof, then the repair.** The reflex is to cut the session at once. Before that, take ten seconds to copy what you see to a file, with `>`, for example `who > sessions.txt`. Once the machine is restarted or reinstalled, these traces are gone. In a real case, copy them to another machine.',
          contentByEnv: {
            windows:
              '**First the proof, then the repair.** The reflex is to cut the session at once. Before that, take ten seconds to copy what you see to a file, with `>`, for example `query user > sessions.txt`. Once the machine is restarted or reinstalled, these traces are gone. In a real case, copy them to another machine.',
          },
        },
        {
          content:
            'An address is not a person. The attacker nearly always goes through the machine of another victim, or through a network that hides them. Never attack “in return”: it is forbidden, and you would probably hit an innocent person. Your role is to protect, to take notes, then to warn your manager and the authorities.',
        },
        {
          content:
            'Windows servers give a number to each event. Five to know: `4624` (login succeeded), `4625` (login failed), `4720` (an account was created), `4672` (a login with administrator rights) and `1102` (the security log was cleared). The last one should always wake someone up.',
          contentByEnv: {
            windows: 'Other numbers worth knowing: `4720` (an account was created), `4672` (a login with administrator rights) and `1102` (the security log was cleared). The last one should always wake someone up.',
          },
        },
      ],
      exercise: {
        instruction: 'Someone came in last night at 02:31. Find which account it was, compare with its habits, then keep the proof safe.',
        hint: 'One command for now, another for the past. The theory explains both.',
        hintByEnv: { windows: 'One command for now, another for the past. The theory shows the second one on a failure.' },
        steps: [
          {
            instruction: 'Which sessions are open right now on the machine?',
            hint: 'The command is the question itself: which person?',
            hintByEnv: { windows: 'Two words: the verb for asking a question, then the word for a person with an account.' },
          },
          {
            instruction: 'The `deploy` account has been logged in since the night. Is that its habit? Show the history of this account, and of no other. Compare the addresses and the times.',
            instructionByEnv: { windows: 'The `deploy` account is logged in. From where, and is that its habit? Show all the **successful** logins, in detail, with the address of origin.' },
            hint: 'The command of the history accepts the name of an account.',
            hintByEnv: { windows: 'Take the example of the failures with the number of the successes, without limiting how many. To see the address, you need the whole message.' },
          },
          {
            instruction: 'Usually: by day, from the internal network. Last night: from the Internet. Keep the proof: save this history to the file `preuves.txt`, in your home folder.',
            hint: 'Recall your last command with the up arrow, then send its result to a file.',
          },
        ],
        successMessage: 'Well done! One account, one time, one address, and a proof kept safe. Next, in this order: cut the session, change the password of `deploy`, remove the SSH keys you do not recognise, then look for what the attacker did.',
      },
    },
    ...JOURNAUX_2_EN,
    ...JOURNAUX_3_EN,
  },
};
