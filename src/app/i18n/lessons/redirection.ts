/** Module « Redirection & Pipes » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';
import { MISSION_REDIRECTION_EN } from './missions-2';

export const REDIRECTION_EN: ModuleBody = {
  description: 'Chain commands together and redirect data streams',
  lessons: {
    'redirection-sortie': {
      description: 'Redirect the output of a command to a file',
      blocks: [
        {
          content:
            'By default, commands display their result in the terminal. You can redirect this output to a file with `>` (overwrite) or `>>` (append).',
          contentByEnv: {
            windows: 'By default, commands display their result in the terminal. You can redirect this output to a file with `>` (overwrite) or `>>` (append).\n\nWith `Write-Output`, put a sentence between quotes: without them, each word goes on its own line.',
          },
        },
        {
          content: '$ echo "Bonjour" > salutation.txt\n$ cat salutation.txt\nBonjour',
          contentByEnv: {
            windows: 'PS> Write-Output "Bonjour" > salutation.txt\nPS> Get-Content salutation.txt\nBonjour',
          },
          label: '> Write to a file',
        },
        {
          content:
            '$ echo "Première ligne" > fichier.txt\n$ echo "Deuxième ligne" >> fichier.txt\n$ cat fichier.txt\nPremière ligne\nDeuxième ligne',
          contentByEnv: {
            windows: 'PS> Write-Output "Première ligne" > fichier.txt\nPS> Write-Output "Deuxième ligne" >> fichier.txt\nPS> Get-Content fichier.txt\nPremière ligne\nDeuxième ligne',
          },
          label: '>> Append to a file',
        },
        {
          content:
            '`>` overwrites the existing file! Use `>>` to add content without losing what is already there.',
        },
        {
          content: '$ ls -la > liste-fichiers.txt\n$ cat liste-fichiers.txt\n[list of all the files]',
          contentByEnv: {
            windows: 'PS> Get-ChildItem -Name > liste-fichiers.txt\nPS> Get-Content liste-fichiers.txt\nContacts\nDesktop\nDocuments\nDownloads\nFavorites\nLinks\nMusic\nPictures\nprojets\nSaved Games\nSearches\nVideos',
          },
          label: 'Save the result of a command',
        },
      ],
      exercise: {
        instruction: 'Create a file `bonjour.txt` that contains the sentence `Bonjour le monde!`.',
        hint: 'Have the sentence displayed, in quotes, then send it to the file instead of the screen.',
        successMessage: 'Excellent! You can now create files by redirection.',
      },
    },
    pipes: {
      description: 'Chain several commands together to build powerful pipelines',
      blocks: [
        {
          content:
            'The pipe `|` connects the output of one command to the input of the next. It is one of the most powerful features of the Unix terminal.',
        },
        {
          content: '$ ls Documents | wc -l\n2',
          contentByEnv: {
            windows: 'PS> Get-ChildItem Documents | Measure-Object\n\nCount             : 2\nAverage           : \nSum               : \nMaximum           : \nMinimum           : \nStandardDeviation : \nProperty          : \n',
          },
          labelByEnv: { windows: 'Count the files' },
          label: 'Count the files',
        },
        {
          content: '$ cat Documents/notes.txt | grep "Tâche"\nTâches du jour:',
          contentByEnv: {
            windows: 'PS> Get-Content Documents/notes.txt | Select-String "Tâche"\nTâches du jour:',
          },
          label: 'Filter the contents',
        },
        {
          content:
            '$ ls -la | grep "^d"\ndrwxr-xr-x 5 user user   4096 Mar 30 10:00 .\ndrwxr-xr-x 5 user user   4096 Mar 30 10:00 ..\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Documents\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Downloads\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 projets',
          contentByEnv: {
            macos: '$ ls -la | grep "^d"\ndrwxr-xr-x 14 user staff    448 Mar 30 10:00 .\ndrwxr-xr-x 14 user staff    448 Mar 30 10:00 ..\ndrwx------ 2 user staff     64 Mar 30 10:00 Desktop\ndrwx------ 4 user staff    128 Mar 30 10:00 Documents\ndrwx------ 2 user staff     64 Mar 30 10:00 Downloads\ndrwx------ 2 user staff     64 Mar 30 10:00 Library\ndrwx------ 2 user staff     64 Mar 30 10:00 Movies\ndrwx------ 2 user staff     64 Mar 30 10:00 Music\ndrwx------ 2 user staff     64 Mar 30 10:00 Pictures\ndrwxr-xr-x 2 user staff     64 Mar 30 10:00 Public\ndrwxr-xr-x 5 user staff    160 Mar 30 10:00 projets',
            windows: 'PS> Get-ChildItem -Name | Select-String "^d"\nDesktop\nDocuments\nDownloads',
          },
          labelByEnv: { windows: 'Filter the names that start with d' },
          label: 'Filter the directories',
        },
        {
          content:
            'You can chain as many pipes as you like: `cat fichier | grep motif | wc -l` counts the lines that contain a pattern.',
          contentByEnv: {
            windows: 'You can chain as many pipes as you like: `Get-Content fichier | Select-String motif | Measure-Object` counts the lines that contain a pattern.',
          },
        },
        {
          content:
            'The Unix philosophy: do one thing, do it well, and work together with other programs. Pipes let you combine simple tools into powerful pipelines.',
        },
      ],
      exercise: {
        instruction: 'How many items are there in the current directory? Have the terminal count them, in a single line.',
        hint: 'List the directory, then send the list, with a pipe, to the command that counts lines.',
        hintByEnv: { windows: 'List the directory, then send the list, with a pipe, to the command that measures (Measure).' },
        successMessage: 'Well done! You have now mastered pipes — the essence of the command line.',
      },
    },
    stderr: {
      description: 'Handle stdout and stderr separately for clean logs',
      blocks: [
        {
          content:
            'Every Unix command has two output channels: **stdout** (standard output, fd=1) and **stderr** (standard error, fd=2). By default, both are displayed in the terminal, but they can be redirected separately.',
          contentByEnv: {
            windows:
              'PowerShell uses the same concept: stdout is the success stream (stream 1), stderr is the error stream (stream 2). The syntax is slightly different from bash.',
          },
        },
        {
          content:
            '$ ls absent.pdf\nls: cannot access \'absent.pdf\': No such file or directory\n\n$ ls absent.pdf 2> erreurs.log\n# The error goes into the file, nothing is displayed\n\n$ ls Documents/ 2> erreurs.log\nnotes.txt  rapport.md\n# stdout is displayed, stderr goes into the file',
          label: '2> — redirect stderr alone',
          contentByEnv: {
            macos: '$ ls absent.pdf\nls: absent.pdf: No such file or directory\n\n$ ls absent.pdf 2> erreurs.log\n# The error goes into the file, nothing is displayed\n\n$ ls Documents/ 2> erreurs.log\nnotes.txt  rapport.md\n# stdout is displayed, stderr goes into the file',
            windows:
              'PS> Get-Item absent.pdf 2> erreurs.log\n# The error goes into the file, nothing is displayed\n\nPS> Get-ChildItem Documents -Name 2> erreurs.log\nnotes.txt\nrapport.md\n# The result is displayed, the errors go into the file',
          },
          labelByEnv: {
            windows: '2> — redirect errors (PowerShell)',
          },
        },
        {
          content:
            '$ command > output.log 2>&1\n# stdout AND stderr → output.log\n\n$ command > output.log 2>/dev/null\n# stdout → output.log, stderr → discarded\n\n$ command 2>&1 | grep "Error"\n# Search for "Error" in stdout + stderr',
          label: '2>&1 and /dev/null',
          contentByEnv: {
            windows:
              'PS> command > output.log 2>&1\n# Same syntax — it works in PowerShell!\n\nPS> command > output.log 2>$null\n# stderr → discarded ($null = the Windows /dev/null)\n\nPS> command *>&1 | Select-String "Error"\n# All the streams → stdout → grep',
          },
          labelByEnv: {
            windows: '2>&1 and $null (PowerShell)',
          },
        },
        {
          content:
            '`/dev/null` is a special Unix file that swallows everything written to it. It is the "rubbish bin" of the terminal. `2>/dev/null` is very common in scripts to ignore non-critical errors.',
          contentByEnv: {
            windows:
              '`$null` is the PowerShell equivalent of `/dev/null`. `Out-Null` is also used: `command | Out-Null` discards all the output. `2>$null` discards stderr only.',
          },
        },
        {
          content:
            'Do not add `2>/dev/null` as a matter of course to "avoid error messages". You would be hiding real problems. Use it only for errors that you have analysed and decided to ignore.',
          contentByEnv: {
            windows: 'Do not add `2>$null` as a matter of course to "avoid error messages". You would be hiding real problems. Use it only for errors that you have analysed and decided to ignore.',
          },
        },
      ],
      exercise: {
        instruction: 'Ask for a file that does not exist, but keep the error message in a file instead of displaying it. Then read what that file captured.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage: 'Perfect! You can now handle stdout and stderr separately.',
        steps: [
          {
            instruction: 'List `fichier-inexistant`, which does not exist, and send the error to `erreurs.txt`. Nothing must be displayed.',
            instructionByEnv: { windows: 'Ask for the item `fichier-inexistant`, which does not exist, and send the error to `erreurs.txt`. Nothing must be displayed.' },
            hint: 'The error channel has a number: stick it in front of the redirection symbol.',
          },
          {
            instruction: 'Nothing was displayed: the error is in `erreurs.txt`. Read it.',
            hint: 'The command that displays the contents of a file, seen in the Reading module.',
          },
        ],
      },
    },
    tee: {
      description: 'Split the output to display it and save it at the same time',
      blocks: [
        {
          content:
            '`tee` receives what the pipe sends it, displays it on screen AND writes it to a file. Its name comes from the T-shaped fitting used in plumbing. Very useful for long operations that you want to follow AND keep.',
          contentByEnv: {
            windows:
              '`Tee-Object` is the PowerShell equivalent of `tee`. It can send the output to a file or a variable while letting it carry on down the pipeline.',
          },
        },
        {
          content:
            '$ ls -la | tee liste.txt\n[displays the list in the terminal]\n[and saves it to liste.txt]\n\n$ npm run build 2>&1 | tee build.log\n# Watch the build live + keep the log (2>&1: errors too)\n\n$ tee -a fichier.txt\n# -a: append instead of overwriting',
          label: 'tee — examples',
          contentByEnv: {
            windows:
              'PS> Get-ChildItem | Tee-Object -FilePath liste.txt\n[displays the list]\n[saves it to liste.txt]\n\nPS> npm run build 2>&1 | Tee-Object -FilePath build.log\n# Build visible + log saved\n\nPS> Get-Process | Tee-Object -Variable procs\n# Displays AND stores in $procs',
          },
          labelByEnv: {
            windows: 'Tee-Object — PowerShell examples',
          },
        },
        {
          content:
            'Typical use cases for `tee`:\n• `df -h | tee disque.txt`: see the free space and keep a record of it\n• `ping -c 4 example.com | tee reseau.txt`: follow a network test, then send it to support\n• `make install | tee install.log`: keep the log of an installation',
          contentByEnv: {
            windows:
              'Typical use cases for `Tee-Object`:\n• `Get-Process | Tee-Object -FilePath processus.txt`: see what is running and keep a record of it\n• `ping example.com | Tee-Object -FilePath reseau.txt`: follow a network test, then send it to support',
          },
        },
        {
          content:
            'Combined with `2>&1`, `tee` captures all the output of a long command without blocking the real-time display. It is far more convenient than redirecting to a file and waiting until it finishes to read the log.',
          contentByEnv: {
            windows:
              'In a PowerShell pipeline, `Tee-Object` can also store the output in a variable: `Get-Process | Tee-Object -Variable result | Where-Object CPU -gt 10`. You get the filtered output AND all the processes in `$result`.',
          },
        },
      ],
      exercise: {
        instruction: 'Display the list of your files and keep a copy of it in `ma-liste.txt`, in a single command.',
        hint: 'The command that lists, a pipe, then the one of the lesson and the name of the file.',
        hintByEnv: { windows: 'The command that lists, a pipe, then the one of the lesson with its `-FilePath` parameter and the name of the file.' },
        successMessage: 'Excellent! tee is an essential tool for deployment scripts and logs.',
      },
    },
    ...MISSION_REDIRECTION_EN,
  },
};
