/** Lessons arguments and renommer of « Scripts & automatisation » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const SCRIPTS_2_EN: ModuleBody['lessons'] = {
  arguments: {
    description: 'Give a file name to your script, refuse mistakes, and say whether all went well',
    blocks: [
      {
        content:
          'A script that knows only one file is used only once. Real commands receive what you write after their name: in `cat notes.txt`, `notes.txt` is an **argument**. Your scripts can do the same.',
        contentByEnv: {
          windows:
            'A script that knows only one file is used only once. Real commands receive what you write after their name: in `Get-Content notes.txt`, `notes.txt` is an **argument**. Your scripts can do the same.',
        },
      },
      {
        content: '$ echo \'if [ -z "$1" ]; then echo "A name is missing"; exit 1; fi\' > salut.sh\n$ echo \'echo "Hello $1"\' >> salut.sh\n$ bash salut.sh Lina\nHello Lina\n$ bash salut.sh\nA name is missing',
        contentByEnv: {
          windows: 'PS> Set-Content salut.ps1 \'if (-not $args[0]) { "A name is missing"; exit 1 }\'\nPS> Add-Content salut.ps1 \'"Hello $($args[0])"\'\nPS> .\\salut.ps1 Lina\nHello Lina\nPS> .\\salut.ps1\nA name is missing',
        },
        label: 'A guard line, then the work',
      },
      {
        content:
          '• `$1` is the first argument, `$2` the second. `$#` says how many there are, `"$@"` gives them all.\n• `[ -z "$1" ]` asks: is it empty? This is the **guard**: it stops everything before any damage.\n• `exit 1` ends the script on the spot. The lines after it are not read.\n• `>` creates the file with the first line, `>>` adds the next ones.',
        contentByEnv: {
          windows:
            '• `$args[0]` is the first argument, `$args[1]` the second: counting starts from zero. `$args.Count` says how many there are.\n• `-not $args[0]` asks: is it empty? This is the **guard**: it stops everything before any damage.\n• `exit 1` ends the script on the spot. The lines after it are not read.\n• `Set-Content` creates the file with the first line, `Add-Content` adds the next ones.',
        },
      },
      {
        content:
          '**Single quotes, not double quotes, around the line.** Between double quotes, the shell replaces `$1` right away, with nothing, and your script is written with a hole. Between single quotes, `$1` reaches the file intact. Any doubt? Read it again with `cat`.',
        contentByEnv: {
          windows:
            '**Single quotes, not double quotes, around the line.** Between double quotes, PowerShell replaces `$args` right away, and your script is written with a hole. Between single quotes, it reaches the file intact. Any doubt? Read it again with `Get-Content`.',
        },
      },
      {
        content: '$ bash salut.sh\nA name is missing\n$ echo $?\n1\n$ bash salut.sh Lina && echo "OK"\nHello Lina\nOK',
        contentByEnv: {
          windows: 'PS> .\\salut.ps1\nA name is missing\nPS> $LASTEXITCODE\n1',
        },
        label: 'The exit code',
      },
      {
        content:
          'Every command returns an **exit code**, a number that nobody sees. **Zero means that all is well**, anything else reports a problem. A script chooses its own with `exit` followed by the number: `exit 0` if all is well, `exit 1` if not. `$?` gives the one of the **last** command: read it right away, because the next command replaces it.\n\nOther programs use it. `&&` goes on only if the code is zero, `||` only if it is not. A scheduled task or a test chain on GitHub does not read your messages: it reads this number.',
        contentByEnv: {
          windows:
            'Every script can return an **exit code**, a number that nobody sees. **Zero means that all is well**, anything else reports a problem. `$LASTEXITCODE` keeps the last code returned by `exit`. A script without `exit` does not touch it: the old number stays. So end an important script with `exit 0`.\n\nOther programs use it. A scheduled task or a test chain on GitHub does not read your messages: it reads this number.',
        },
      },
      {
        content:
          '**When the script grows: the function.** You give a name to a group of commands, then you call it like a command. Its arguments are also `$1`, `$2`: `saluer() { echo "Bonjour $1"; }`, then `saluer Lina`.',
        contentByEnv: {
          windows:
            '**Giving arguments a real name.** `param($Prenom)`, on the first line of the script, replaces `$args[0]` with `$Prenom`. You can then write `.\\salut.ps1 -Prenom Lina`, as for a real command. A function does the same: `function Saluer($Prenom) { "Bonjour $Prenom" }`, then `Saluer Lina`.',
        },
      },
      {
        content: 'Write the guard first, before the work. You think of mistakes while your head is cool, and your script never exists, even for a minute, without protection.',
      },
    ],
    exercise: {
      instruction: 'The office files each signed contract in `archives`. Write a script that copies the file it is given, and that refuses a file it cannot find.',
      hint: 'Two lines in the script: the guard, then the copy. The theory builds `salut` in the same way.',
      steps: [
        {
          instruction: 'Start `archiver.sh` with its guard: if the file received as an argument does not exist, the script shows `STOP` and ends with code 1.',
          instructionByEnv: { windows: 'Start `archiver.ps1` with its guard: if the file received as an argument does not exist, the script shows `STOP` and ends with code 1.' },
          hint: 'The guard of the theory asks “is it empty?”. Yours asks “is this file missing?”, as in the lesson on conditions.',
        },
        {
          instruction: 'Add the second line, without erasing the first: it copies the file received to the `archives` folder.',
          hint: 'Same method, but the line is added to the file instead of replacing it. Think of the quotes around the argument.',
          hintByEnv: { windows: 'Same method, with the verb Add: the line is added to the file instead of replacing it.' },
        },
        {
          instruction: 'First try, the normal case: archive `contrat.txt` with your script.',
          hint: 'Run the script, and write the name of the file right after it.',
        },
        {
          instruction: 'Second try, the mistake: ask it to archive `fantome.txt`, which does not exist. It must refuse.',
          hint: 'Same command, with the other name.',
        },
        {
          instruction: 'Another program must be able to see this refusal. Show the exit code the script has just returned: it must be 1.',
          hint: 'A special variable keeps this number. If you typed something else in between, run the script with `fantome.txt` again first.',
        },
      ],
      successMessage: 'This is a professional script: it works for any file, it refuses mistakes, and it says so with a number that other programs understand.',
    },
  },
  renommer: {
    description: 'Add a prefix, change an extension: a whole folder renamed in one line, without losing a file',
    blocks: [
      {
        content:
          'A camera gives names such as `IMG_0412`. A customer wants names that make sense. By hand, two hundred photos take a morning, with typing mistakes on top. It is the dream job for a loop: renaming is `mv` with a new name worked out by the shell.',
        contentByEnv: {
          windows:
            'A camera gives names such as `IMG_0412`. A customer wants names that make sense. By hand, two hundred photos take a morning, with typing mistakes on top. PowerShell has a command for that, `Rename-Item`, which works out the new name of each file.',
        },
      },
      {
        content: '$ for f in *.txt; do echo mv "$f" "2026-$f"; done\nmv note-1.txt 2026-note-1.txt\nmv note-2.txt 2026-note-2.txt',
        contentByEnv: {
          windows: 'PS> Get-ChildItem *.txt | Rename-Item -NewName { "2026-$($_.Name)" } -WhatIf\nWhat if: Performing the operation "Rename File" on target "Item: C:\\Users\\user\\atelier\\note-1.txt Destination: C:\\Users\\user\\atelier\\2026-note-1.txt".\nWhat if: Performing the operation "Rename File" on target "Item: C:\\Users\\user\\atelier\\note-2.txt Destination: C:\\Users\\user\\atelier\\2026-note-2.txt".',
        },
        label: 'The dry run: nothing is renamed',
      },
      {
        content:
          '**The dry run.** `echo` in front of `mv` shows the command instead of running it. Read each line: the old name on the left, the new one on the right. Is everything right? Bring the line back with the up arrow, and remove `echo`.\n\n**The prefix** sticks in front of the variable: `"2026-$f"`.',
        contentByEnv: {
          windows:
            '**The dry run.** With `-WhatIf`, PowerShell tells what it would do, and does nothing. Read each line: the old name after `Item`, the new one after `Destination`. Is everything right? Bring the line back with the up arrow, and remove `-WhatIf`.\n\n**The new name is worked out between curly braces.** `$_` is the current file, `$_.Name` its name. The prefix sticks in front: `"2026-$($_.Name)"`.',
        },
      },
      {
        content: '$ f=note-1.txt\n$ echo "${f%.txt}"\nnote-1\n$ for f in *.txt; do mv "$f" "${f%.txt}.md"; done\n$ ls *.md\nnote-1.md  note-2.md',
        contentByEnv: {
          windows: 'PS> "note-1.txt" -replace \'\\.txt$\', \'.md\'\nnote-1.md\nPS> Get-ChildItem *.txt | Rename-Item -NewName { $_.Name -replace \'\\.txt$\', \'.md\' }\nPS> (Get-ChildItem *.md).Name\nnote-1.md\nnote-2.md',
        },
        label: 'Changing the extension',
      },
      {
        content:
          '`${f%.txt}` reads the variable **without** its `.txt` ending. You only have to stick the new one: `"${f%.txt}.md"`. The `%` cuts at the end of the name. Its twin, `#`, cuts at the start: `${f#2026-}` removes the prefix.',
        contentByEnv: {
          windows:
            '`-replace` takes two texts: what you look for, then what you put in its place. The first one is a pattern. `\\.` means “a real dot”, and `$` “at the end of the name”. Without them, `mon.txt.zip` would be damaged in the middle.',
        },
      },
      {
        content:
          '**Two files for a single name: the second overwrites the first, without a word.** That is how photos get lost. With `mv -n`, the command refuses to overwrite: the file keeps its old name. Make it a habit for all batch renaming.',
        contentByEnv: {
          windows:
            '**Two files for a single name?** `Rename-Item` refuses to overwrite: it shows an error, and the file keeps its old name. Always read the red errors: they say which files were not renamed.',
        },
      },
      {
        content: 'A two-digit number (`01`, `02`… `10`) keeps files in the right order. With `1`, `2`, `10`, many programs put 10 before 2.',
      },
    ],
    exercise: {
      instruction: 'Four wedding photos are waiting to be delivered. The customer\'s site wants `mariage-` at the start of each name, and `.jpg` at the end.',
      hint: 'Three beats: do a dry run, add the prefix, change the extension.',
      steps: [
        {
          instruction: 'Do a dry run: show the old and the new name of each `.jpeg` photo, with `mariage-` in front. Nothing must be renamed.',
          hint: 'It is the first example of the theory. Only the list of files and the prefix change.',
        },
        {
          instruction: 'Everything is right: add `mariage-` for real in front of the name of the four photos.',
          hint: 'Bring the line back with the up arrow, and remove what made it a dry run.',
        },
        {
          instruction: 'Last request: the four photos must end in `.jpg`, and no longer in `.jpeg`.',
          hint: 'Remove the end of the name, then stick the new one. The theory does it from `.txt` to `.md`.',
          hintByEnv: { windows: 'Replace the end of the name with the new one. The theory does it from `.txt` to `.md`.' },
        },
      ],
      successMessage: 'Delivered, on time, and without losing one. For two hundred photos, it would be the same three lines. You have just saved a morning.',
    },
  },
};
