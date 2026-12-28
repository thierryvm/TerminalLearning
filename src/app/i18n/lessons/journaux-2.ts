/** Last three lessons of « Journaux et détection » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const JOURNAUX_2_EN: ModuleBody['lessons'] = {
  'force-brute': {
    description: 'Hundreds of password attempts: how many, from where, and above all, did one of them succeed?',
    blocks: [
      {
        content:
          'A **brute-force** attack tries passwords, one after the other, until the right one. A program does it, day and night. Every server open to the Internet gets some: that is no reason to panic. The real question is not “am I being attacked?”, but “**did someone get in?**”.',
      },
      {
        content: '$ grep "Accepted" journaux/ssh.log | grep "192.168.1.20"\nDec 14 08:02:13 boulangerie sshd[4146]: Accepted publickey for user from 192.168.1.20 port 51022 ssh2: ED25519 SHA256:pQ2v8yKf\n$ grep -c "Accepted" journaux/ssh.log\n2',
        contentByEnv: {
          windows: 'PS> Select-String "Accepted" journaux/ssh.log | Select-String "192.168.1.20"\njournaux\\ssh.log:24:Dec 14 08:02:13 boulangerie sshd[4146]: Accepted publickey for user from 192.168.1.20 port 51022 ssh2: ED25519 SHA256:pQ2v8yKf\nPS> (Select-String "Accepted" journaux/ssh.log).Count\n2',
        },
        label: 'Filter twice, then count',
      },
      {
        content:
          'SSH writes `Accepted` when the login succeeds, and `Failed password` when it fails. `invalid user` marks an account that does not exist: the attacker guesses the names too.\n\n**Ranking, in four beats.** This is the most useful chain of the whole module.\n• `grep -oE` keeps only the piece that matches, instead of the whole line. Between square brackets, you write the allowed characters, and `+` means “one or more”. `port [0-9]+` keeps the word “port”, then digits. An address mixes digits and dots: `[0-9.]`. In an SSH line, the word written just before the address is `from`.\n• `sort` puts identical lines side by side.\n• `uniq -c` merges identical lines and counts them.\n• `sort -rn` ranks by number, from the largest to the smallest.',
        contentByEnv: {
          windows:
            'SSH writes `Accepted` when the login succeeds, and `Failed password` when it fails. `invalid user` marks an account that does not exist: the attacker guesses the names too.\n\n**Ranking, in three beats.** This is the most useful chain of the whole module.\n• `ForEach-Object { ($_ -split \' \')[-2] }` cuts each line at the spaces and keeps only one word. `[0]` is the first word, `[-1]` the last, `[-2]` the one before the last. On a line of failure, count from the end to find the place of the address. If you see port numbers, it is not the right place.\n• `Group-Object` merges identical values and counts them.\n• `Sort-Object Count -Descending` ranks by number, from the largest to the smallest.',
        },
      },
      {
        content: '$ grep "Accepted" journaux/ssh.log | grep -oE "for [a-z]+" | sort | uniq -c | sort -rn\n      1 for user\n      1 for deploy',
        contentByEnv: {
          windows: 'PS> Select-String "Accepted" journaux/ssh.log | ForEach-Object { ($_ -split \' \')[5] } | Group-Object | Sort-Object Count -Descending\n\nCount Name                      Group\n----- ----                      -----\n    2 Accepted                  {Accepted, Accepted}',
        },
        label: 'The same ranking, on another piece of the line',
      },
      {
        content:
          '**Reading the result.** A single failure followed by a success, from the usual address: someone mistyped their password. Dozens of failures in two minutes, on several accounts: a program. A few attempts an hour, for weeks: a patient attacker, who wants to stay below the alert threshold.',
      },
      {
        content:
          '**What really stops brute force.**\n• SSH keys, and no more passwords: there is nothing left to guess.\n• Two-factor authentication.\n• Automatic blocking of the addresses that insist, for example with `fail2ban`.\n\nChanging the port of SSH lowers the noise in the log. It stops nobody who is determined.',
      },
      {
        content:
          'Professionals give each attack technique a common name, in a public and free catalogue: MITRE ATT&CK. Brute force has the number `T1110` there. Writing it in your report avoids any confusion between two teams.',
      },
      {
        content:
          '**Above a threshold.** To keep only what comes back at least ten times, filter the count after `uniq -c`: `awk \'$1 >= 10 { print $2 }\'`. The first column is the count, the second the value counted. In a script, the apostrophes of `awk` clash with those around the line: write the file with `nano` instead.',
        contentByEnv: {
          windows:
            '**Above a threshold.** Rank with `Sort-Object Count -Descending`: what is over the threshold sits at the top. The `Count` column gives the count, `Name` the value counted.',
        },
      },
    ],
    exercise: {
      instruction: 'The `deploy` account fell during the night. How? Search `journaux/ssh.log`: how many failed attempts, from where, and which one succeeded.',
      hint: 'Filter first, count next. Each piece of the chain is explained in the theory.',
      steps: [
        {
          instruction: 'How many passwords were refused during the night? Show this number.',
          hint: 'Spot the two words SSH writes for a refusal, then count instead of showing.',
        },
        {
          instruction: 'Twenty-two failures. Do they all come from the same place? Rank the addresses by number of failures, the most insistent first.',
          hint: 'Four beats: keep the failures, extract the address, merge while counting, rank by number.',
          hintByEnv: { windows: 'Keep the failures, take the fourth word from the end, merge, then rank by number.' },
        },
        {
          instruction: 'The address `203.0.113.66` is far ahead. The question that matters: did it end up getting in? Show the only line that proves it.',
          hint: 'SSH writes a precise word when it accepts a login. Filter with this word, then with the address.',
        },
      ],
      successMessage: 'Well done! Fourteen failures, then a success at 02:31:08: the password of `deploy` could be guessed. Your report fits on one line, and so does the repair: keys, no more passwords.',
    },
  },
  'journal-web': {
    description: 'Each page asked for leaves a line: find out what the attacker looked for, and what they really took away',
    blocks: [
      {
        content:
          'A web site writes down each request in its **access log**. nginx and Apache, the two most common servers, write nearly the same line: the address of the visitor, the date, the page asked for, the response code, the size sent, and the program used.',
      },
      {
        content: '$ tail -n 1 journaux/access.log\n192.0.2.15 - - [14/Dec/2026:07:52:30 +0100] "GET /horaires.html HTTP/1.1" 200 890 "-" "Mozilla/5.0"',
        contentByEnv: {
          windows: 'PS> Get-Content journaux/access.log -Tail 1\n192.0.2.15 - - [14/Dec/2026:07:52:30 +0100] "GET /horaires.html HTTP/1.1" 200 890 "-" "Mozilla/5.0"',
        },
        label: 'One visit, one line',
      },
      {
        content:
          '**The response code tells the story.**\n• **200**: the page was sent. This is where the damage is.\n• **403**: access is refused.\n• **404**: the page does not exist.\n\nA long series of 404 in a few seconds is the signature of a **scanner**: a program tries well-known addresses, such as `/.env`, `/.git/HEAD` or `/wp-login.php`. Nobody types that by hand.\n\nThe code stands right after a quotation mark and a space. To avoid mistaking it for a size or a time, look for it with its quotation mark, between single quotes: `\'" 404 \'`.',
      },
      {
        content: '$ grep \'" 403 \' journaux/access.log\n203.0.113.66 - - [14/Dec/2026:02:12:58 +0100] "GET /admin/ HTTP/1.1" 403 162 "-" "curl/8.5.0"\n$ cut -d \' \' -f 9 journaux/access.log | sort | uniq -c | sort -rn\n      8 200\n      4 404\n      1 403',
        contentByEnv: {
          windows: 'PS> Select-String \'" 403 \' journaux/access.log\njournaux\\access.log:9:203.0.113.66 - - [14/Dec/2026:02:12:58 +0100] "GET /admin/ HTTP/1.1" 403 162 "-" "curl/8.5.0"\nPS> Get-Content journaux/access.log | ForEach-Object { ($_ -split \' \')[8] } | Group-Object | Sort-Object Count -Descending\n\nCount Name                      Group\n----- ----                      -----\n    8 200                       {200, 200, 200, 200…}\n    4 404                       {404, 404, 404, 404}\n    1 403                       {403}',
        },
        label: 'The refusals, then the ranking of the codes',
      },
      {
        content:
          '`cut -d \' \' -f 9` cuts the line at each space and keeps the ninth piece: here, the code. The first piece (`-f 1`) is the address of the visitor. The rest of the chain is the same as for SSH: sort, count, rank.',
        contentByEnv: {
          windows:
            '`($_ -split \' \')[8]` cuts the line at each space and keeps the ninth word, because counting starts at zero: here, the code. The first word, `[0]`, is the address of the visitor. The rest of the chain is the same as for SSH: merge, then rank.',
        },
      },
      {
        content:
          'The program announced at the end of the line (`curl/8.5.0`, `Mozilla/5.0`) is written by the visitor: it can lie. A scanner often pretends to be a browser. Trust the behaviour: the pace, the addresses asked for, the codes.',
      },
      {
        content:
          'When a file has leaked, find out **who else** took it, and since when. In Europe, a leak of personal data that puts people at risk is reported to the data protection authority within 72 hours of discovering it: the APD in Belgium, the CNIL in France. The access log answers their first question: how many times?',
      },
    ],
    exercise: {
      instruction: 'The attacker went through the site before trying the passwords. Rebuild their visit in `journaux/access.log`.',
      hint: 'Rank, filter, then widen. The theory shows each move on another example.',
      steps: [
        {
          instruction: 'Which address asked for the most pages? Rank the visitors, the most active first.',
          hint: 'The address is the first piece of each line. Extract it, then take the ranking chain again.',
        },
        {
          instruction: '`203.0.113.66` again. Many of its attempts failed. Show only what the site really **sent** it.',
          hint: 'Two filters: its address, and the code that means “here it is”.',
        },
        {
          instruction: '`robots.txt` showed it the way, and it left with `/backup/site.sql`: the database. Is it the only one? Show all the requests for this file, whoever the visitor is.',
          hint: 'A single filter is enough: the name of the file.',
        },
      ],
      successMessage: 'Well done! The file had already left the day before, to another address. Without this last question, the client would have believed in a single leak. That is why an investigation always widens before it concludes.',
    },
  },
  'mission-enquete': {
    description: 'With no command given: find who came in, with which account and at what time, then seal the evidence',
    blocks: [
      {
        content:
          'A new client calls you: a bike shop. “Someone changed our prices last night.” You are given two logs, the one of SSH and the one of the site. This time, nobody tells you what to type: everything you need is in the four previous lessons.',
      },
      {
        content:
          '**The method, in order.**\n• **Widen**: which addresses come back, and how many times?\n• **Narrow down**: which one succeeded at something? The one that makes the most noise is not always the right one.\n• **Date**: at what exact time?\n• **Cross-check**: does the other log tell the same story?\n• **Write**: facts, not impressions. “Successful login at this time”, and not “the hacker got in”.',
      },
      {
        content:
          '**Sealing evidence.** A log is a plain text file: anyone can claim that it was changed. Take its SHA-256 fingerprint as soon as you receive it, with `sha256sum notes.txt` for example, and keep it in a separate file. If the fingerprint is the same in six months, not a comma of the log has moved. The command accepts several files in a row.',
        contentByEnv: {
          macos:
            '**Sealing evidence.** A log is a plain text file: anyone can claim that it was changed. Take its SHA-256 fingerprint as soon as you receive it, with `shasum -a 256 notes.txt` for example, and keep it in a separate file. If the fingerprint is the same in six months, not a comma of the log has moved. The command accepts several files in a row.',
          windows:
            '**Sealing evidence.** A log is a plain text file: anyone can claim that it was changed. Take its SHA-256 fingerprint as soon as you receive it, with `Get-FileHash notes.txt` for example, and keep it in a separate file. If the fingerprint is the same in six months, not a comma of the log has moved. A wildcard takes several files at once, such as `Get-FileHash *.txt`.',
        },
      },
      {
        content:
          'A company that was hit must warn quickly. In Belgium, the organisations covered by the NIS2 law report a significant incident to the CCB (Centre for Cybersecurity Belgium) within 24 hours of discovering it. In France, ANSSI plays this role. Your three lines of facts, ready the same morning, are worth more than a fine report in a month.',
      },
      {
        content:
          'This job exists: SOC analyst (Security Operations Center), the person who watches the logs of a company and decides whether an alert is real. Their tools, called SIEM, gather millions of lines. The questions they ask are the ones you ask here.',
      },
    ],
    exercise: {
      instruction: 'Investigate in the `journaux` folder, then write your three findings in `incident.md`, in your home folder: the address of the intruder, the account used, the time of entry.',
      hint: 'An address that insists is not an address that gets in. Look for the accepted logins first, then compare with the failures.',
      steps: [
        {
          instruction: 'Which address forced its way in? When you are sure, write it in `incident.md`.',
          hint: 'Show the successful logins of the night. One follows a burst of failures on the same account, from the Internet. Then write with `echo` and a redirection.',
        },
        {
          instruction: 'With which account? Add its name to `incident.md`, without erasing the address.',
          hint: 'The name of the account is on the same line as the accepted login. `>` replaces, `>>` adds.',
        },
        {
          instruction: 'At what time? Add the hour and the minutes of the successful login, for example `14:15`.',
          hint: 'The time of the accepted login, and not the one of the first failure.',
        },
        {
          instruction: 'Seal the evidence: save the SHA-256 fingerprint of **both** logs to `empreintes.txt`, in your home folder.',
          hint: 'A single command can measure both files. Send its result to the file asked for.',
        },
      ],
      successMessage: 'Case closed! The noisiest address was only a robot. The intruder read the team page, found the first name of Claire there, then guessed her password in seven attempts. You have the facts, the time and sealed evidence: that is the work of an analyst.',
    },
  },
};
