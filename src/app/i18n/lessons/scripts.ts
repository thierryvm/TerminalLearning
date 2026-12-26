/** « Scripts & automatisation » in English: first two lessons, the others in scripts-2.ts and scripts-3.ts. Guarded by src/test/i18n/lessons.test.ts. */
import { SCRIPTS_2_EN } from './scripts-2';
import { SCRIPTS_3_EN } from './scripts-3';
import type { ModuleBody } from './types';

export const SCRIPTS_EN: ModuleBody = {
  description: 'Conditions, loops, arguments, batch renaming: let the computer work for you',
  lessons: {
    conditions: {
      description: 'A file exists or not, a text is there or not: the script looks, then chooses what to do',
      blocks: [
        {
          content:
            'So far, your scripts run their lines from top to bottom, without thinking. A useful script **looks before it acts**: if the backup exists, go on; otherwise, give a warning. This choice is written with `if`.',
        },
        {
          content: '$ if [ -f journal.txt ]; then echo "Found"; else echo "Nothing here"; fi\nFound\n$ if [ -f agenda.txt ]; then echo "Found"; else echo "Nothing here"; fi\nNothing here',
          contentByEnv: {
            windows: 'PS> if (Test-Path journal.txt) { "Found" } else { "Nothing here" }\nFound\nPS> if (Test-Path agenda.txt) { "Found" } else { "Nothing here" }\nNothing here',
          },
          label: 'The same question, two answers',
        },
        {
          content:
            '**Read it aloud.** “If (`if`) the file exists, then (`then`) show Found, otherwise (`else`) show Nothing here, end (`fi`).” `fi` is `if` backwards. The `else` part is optional.\n\n**The question goes between square brackets.**\n• `[ -f nom ]`: does this file exist?\n• `[ -d nom ]`: does this folder exist?\n• `[ ! -f nom ]`: is this file missing? The `!` reverses the answer.\n• `[ "$a" = "oui" ]`: are these two texts the same?\n• `[ "$n" -gt 10 ]`: is this number greater than 10? `-lt`: smaller. `-eq`: equal.',
          contentByEnv: {
            windows:
              '**Read it aloud.** “If (`if`) this path exists, show Found, otherwise (`else`) show Nothing here.” The question goes between parentheses, each answer between curly braces. The `else` part is optional.\n\n**The question can be:**\n• `(Test-Path nom)`: does this file or folder exist?\n• `(-not (Test-Path nom))`: is it missing? `-not` reverses the answer.\n• `($a -eq "oui")`: are these two texts the same?\n• `($n -gt 10)`: is this number greater than 10? `-lt`: smaller.',
          },
        },
        {
          content:
            '**Spaces matter.** `[` is a real command: it needs a space after it, and another one before the `]`. Without them, the shell complains about `[-f` or `]`, and never mentions a space. It is the most common mistake of all beginners.',
          contentByEnv: {
            windows:
              '**No `=` in a question.** In PowerShell, `=` puts a value in a variable. To compare, you write `-eq`. `if ($a = "oui")` asks no question: it changes `$a`, then always answers yes.',
          },
        },
        {
          content: '$ if grep -q "erreur" journal.txt; then echo "Read it this morning"; fi\nRead it this morning',
          contentByEnv: { windows: 'PS> if (Select-String "erreur" journal.txt) { "Read it this morning" }\nRead it this morning' },
          label: 'A command can be the question',
        },
        {
          content:
            'The square brackets are not required: `if` accepts any command, and looks at whether it **succeeded**. `grep -q` searches without showing anything: found means yes, not found means no.',
          contentByEnv: {
            windows: 'Any command can be the question. If it returns a line or an object, the answer is yes; nothing, `False` or `0` means no. Here, `Select-String` found a line.',
          },
        },
        {
          content: '$ echo \'if [ -d photos ]; then echo "Folder ready"; else echo "Folder to create"; fi\' > dossier.sh\n$ bash dossier.sh\nFolder to create\n$ mkdir photos\n$ bash dossier.sh\nFolder ready',
          contentByEnv: {
            windows: 'PS> Set-Content dossier.ps1 \'if (Test-Path photos) { "Folder ready" } else { "Folder to create" }\'\nPS> .\\dossier.ps1\nFolder to create\nPS> New-Item -ItemType Directory photos\nPS> .\\dossier.ps1\nFolder ready',
          },
          label: 'In a script, tested in both cases',
        },
        {
          content:
            'The whole script is between single quotes: they keep the text as it is, double quotes included, and `>` writes it to the file. `bash dossier.sh` runs it without needing the execute permission. In a text editor, you would write `then`, `else` and `fi` each on its own line: the result is the same.',
          contentByEnv: {
            windows:
              'The whole script is between single quotes: they keep the text as it is, double quotes included. In a text editor, you would put each curly brace on its own line: the result is the same. On this terminal, your scripts are already allowed. On a new PC, do it once, as in the lesson on scripts.',
          },
        },
        {
          content: 'An `if` has two paths, so it needs two tries. A script tested only when all goes well is not tested: cause the other case too, on purpose.',
        },
      ],
      exercise: {
        instruction: 'Every morning, someone opens a folder to see whether the backup is there. Write the script that does it for them, then test it in both cases.',
        hint: 'The theory writes and tests an almost identical script, for a folder. Yours looks for a file.',
        steps: [
          {
            instruction: 'First ask the terminal the question, with no file: it shows `OK` if `sauvegarde.zip` exists, `ABSENT` otherwise.',
            hint: 'The question between square brackets, the one that looks for a file, then the two answers. It all fits on one line.',
            hintByEnv: { windows: 'The question between parentheses, then each answer between curly braces. It all fits on one line.' },
          },
          {
            instruction: 'Write the script `verifier.sh`. If the file `sauvegarde.zip` exists, it shows `OK`. Otherwise, it shows `ABSENT`.',
            instructionByEnv: { windows: 'Write the script `verifier.ps1`. If the file `sauvegarde.zip` exists, it shows `OK`. Otherwise, it shows `ABSENT`.' },
            hint: 'The line you just tried, or nearly: put it between single quotes, and send it to the file.',
          },
          {
            instruction: 'Run your script. The backup is not there: it must answer `ABSENT`.',
            hint: 'The program that reads scripts, then the name of yours.',
            hintByEnv: { windows: 'The dot, the backslash, then the name of the script.' },
          },
          {
            instruction: 'Move on to the other case: create an empty file named `sauvegarde.zip`.',
            hint: 'The command that creates an empty file, seen in the Files module.',
          },
          {
            instruction: 'Run the script again: its answer must change by itself.',
            hint: 'The up arrow brings back your previous commands.',
          },
        ],
        successMessage: 'Well done! You changed nothing in the script, and its answer changed: it really looks. Started every morning by a scheduled task, it does the check for you.',
      },
    },
    boucles: {
      description: 'Repeat the same action on every file of a folder, without typing it again',
      blocks: [
        {
          content:
            'Copying one file takes one command. Copying two hundred, each under a new name, takes a wasted morning, or a **loop**. You write the action once, the computer repeats it for each item of a list.',
        },
        {
          content: '$ for f in *.txt; do echo "Memo: $f"; done\nMemo: lundi.txt\nMemo: mardi.txt',
          contentByEnv: { windows: 'PS> foreach ($f in Get-ChildItem *.txt) { "Memo: $($f.Name)" }\nMemo: lundi.txt\nMemo: mardi.txt' },
          label: 'One turn per file',
        },
        {
          content:
            '**Read it aloud.** “For (`for`) each `f` in (`in`) the list of `.txt` files, do (`do`) this, done (`done`).”\n• `*.txt` becomes the list of the files that end in `.txt`.\n• `f` is a variable, with a name of your choice. At each turn, it holds the next file.\n• `$f` reads it. `"$f.old"` sticks a piece at the end of the name: `lundi.txt` becomes `lundi.txt.old`.',
          contentByEnv: {
            windows:
              '**Read it aloud.** “For each (`foreach`) `$f` in (`in`) the list of `.txt` files, do what is between the curly braces.”\n• `Get-ChildItem *.txt` gives the list of the files that end in `.txt`.\n• `$f` is a variable, with a name of your choice. At each turn, it holds the next file.\n• `$f.Name` is its name. Inside a text, you wrap it: `"$($f.Name).old"` gives `lundi.txt.old`.',
          },
        },
        {
          content:
            '**Always put double quotes around `"$f"`.** A file named `mon texte.txt` holds a space. Without quotes, bash sees two files there, `mon` and `texte.txt`, and the action fails or touches the wrong one. With the quotes, the name stays whole.',
          contentByEnv: {
            macos:
              '**Always put double quotes around `"$f"`.** A file named `mon texte.txt` holds a space. The shell of your Mac, zsh, keeps the name whole even without quotes. But bash, which runs most scripts, sees two files there, `mon` and `texte.txt`. With the quotes, your loop works everywhere.',
            windows:
              '**Inside a text, `$f.Name` is not enough.** PowerShell would replace `$f`, then write `.Name` as it is. The `$( )` tells it to work out everything inside first: `"$($f.Name).old"`.',
          },
        },
        {
          content: '$ for i in 1 2 3; do echo "Table $i"; done\nTable 1\nTable 2\nTable 3\n$ for i in {1..3}; do mkdir "lot-$i"; done\n$ ls -d lot-*\nlot-1  lot-2  lot-3',
          contentByEnv: {
            windows: 'PS> foreach ($i in 1..3) { "Table $i" }\nTable 1\nTable 2\nTable 3\nPS> foreach ($i in 1..3) { mkdir "lot-$i" }\nPS> (Get-ChildItem lot-*).Name\nlot-1\nlot-2\nlot-3',
          },
          label: 'Counting, instead of listing',
        },
        {
          content:
            '`{1..3}` is written without spaces and gives `1 2 3`. The list can also be made by hand: `for ville in Liège Namur Mons`. Another loop, `while`, repeats as long as a condition is true: you will see it with the lists. A loop that does not stop is cut with Ctrl + C.',
          contentByEnv: {
            windows:
              '`1..3` gives `1`, `2`, `3`. The list can also be made by hand: `foreach ($ville in "Liège", "Namur", "Mons")`. You already know a cousin, `ForEach-Object`, which also repeats, but at the end of a `|`. A loop that does not stop is cut with Ctrl + C.',
          },
        },
        {
          content:
            '**The reflex of professionals: show first, act next.** Write the loop with `echo`, read the list, then replace `echo` with the real command. A mistake on screen costs nothing. Two hundred damaged files do.',
          contentByEnv: {
            windows:
              '**The reflex of professionals: show first, act next.** Write the loop with a plain text between double quotes, read the list, then replace it with the real command. A mistake on screen costs nothing. Two hundred damaged files do.',
          },
        },
      ],
      exercise: {
        instruction: 'Before touching the settings of a site, you keep a copy of them. This folder holds three `.conf` files: copy them all, in a single line.',
        hint: 'One loop at each step. First it shows, next it acts.',
        steps: [
          {
            instruction: 'First show what you are about to copy: one line per `.conf` file, with the word `Backup` followed by its name.',
            hint: 'Take the first loop of the theory again. Change the list of files, and the text shown.',
          },
          {
            instruction: 'The list is right: act. Make a copy of each `.conf` file, with the same name followed by `.bak`. For example, `site.conf` gives `site.conf.bak`.',
            hint: 'Same loop. In place of the display, the command that copies: the file, then its new name.',
          },
          {
            instruction: 'One last loop, with numbers: create the four folders `semaine-1` to `semaine-4`.',
            hint: 'The theory creates three folders by counting. Change the name and the last number.',
          },
        ],
        successMessage: 'Three copies, then four folders, in two lines. With three hundred files, you would have typed exactly the same thing.',
      },
    },
    ...SCRIPTS_2_EN,
    ...SCRIPTS_3_EN,
  },
};
