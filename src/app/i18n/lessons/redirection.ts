/** Module « Redirection & Pipes » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const REDIRECTION_EN: ModuleBody = {
  description: 'Chain commands together and redirect data streams',
  lessons: {
    'redirection-sortie': {
      description: 'Redirect the output of a command to a file',
      blocks: [
        {
          content:
            'By default, commands display their result in the terminal. You can redirect this output to a file with `>` (overwrite) or `>>` (append).',
        },
        {
          content: '$ echo "Bonjour" > salutation.txt\n$ cat salutation.txt\nBonjour',
          label: '> Write to a file',
        },
        {
          content:
            '$ echo "Première ligne" > fichier.txt\n$ echo "Deuxième ligne" >> fichier.txt\n$ cat fichier.txt\nPremière ligne\nDeuxième ligne',
          label: '>> Append to a file',
        },
        {
          content:
            '`>` overwrites the existing file! Use `>>` to add content without losing what is already there.',
        },
        {
          content: '$ ls -la > liste-fichiers.txt\n$ cat liste-fichiers.txt\n[list of all the files]',
          label: 'Save the result of a command',
        },
      ],
      exercise: {
        instruction: 'Create a file `bonjour.txt` containing "Bonjour le monde!" with echo and `>`.',
        instructionByEnv: {
          windows:
            'Create `bonjour.txt` with `Write-Output "Bonjour le monde!" > bonjour.txt` or `echo "Bonjour le monde!" > bonjour.txt`.',
        },
        hint: 'Type: echo "Bonjour le monde!" > bonjour.txt',
        hintByEnv: {
          windows: 'Type: echo "Bonjour le monde!" > bonjour.txt (also works in PowerShell)',
        },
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
          content: '$ ls | wc -l\n3',
          contentByEnv: {
            windows: 'PS> (Get-ChildItem -Directory | Measure-Object).Count\n3',
          },
          labelByEnv: { windows: 'Count the folders' },
          label: 'Count the files',
        },
        {
          content: '$ cat documents/notes.txt | grep "Tâche"\nTâches du jour:',
          contentByEnv: {
            windows: 'PS> Get-Content documents/notes.txt | Select-String "Tâche"\nTâches du jour:',
          },
          label: 'Filter the contents',
        },
        {
          content:
            '$ ls -la | grep "^d"\ndrwxr-xr-x 2 user user 4096 documents\ndrwxr-xr-x 2 user user 4096 downloads\ndrwxr-xr-x 2 user user 4096 projets',
          contentByEnv: {
            windows: 'PS> Get-ChildItem -Name | Select-String "^d"\ndocuments\ndownloads',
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
        instruction: 'Use a pipe to count the files in the current directory: `ls | wc -l`.',
        instructionByEnv: {
          windows: 'Count the files with a PowerShell pipe: `Get-ChildItem | Measure-Object`.',
        },
        hint: 'Type "ls | wc -l"',
        hintByEnv: {
          windows: 'Type "Get-ChildItem | Measure-Object" (the PowerShell equivalent of ls | wc -l)',
        },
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
            "$ ls fichier-inexistant\nls: cannot access 'fichier-inexistant': No such file or directory\n\n$ ls fichier-inexistant 2> erreurs.log\n# The error goes into the file, nothing is displayed\n\n$ ls documents/ 2> erreurs.log\nnotes.txt  rapport.md\n# stdout is displayed, stderr goes into the file",
          label: '2> — redirect stderr alone',
          contentByEnv: {
            windows:
              'PS> Get-Item fichier-inexistant\nGet-Item : Cannot find path...\n\nPS> Get-Item fichier-inexistant 2> erreurs.txt\n# The error goes into the file\n\nPS> Get-Item documents 2> erreurs.txt\ndirectory: C:\\Users\\user\\documents',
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
        },
      ],
      exercise: {
        instruction:
          'List a file that does not exist while sending the error message to a file: `ls fichier-inexistant 2> erreurs.txt`. Then read back what the file captured with `cat erreurs.txt`.',
        instructionByEnv: {
          windows:
            'Ask for a file that does not exist while sending the error to a file: `Get-Item fichier-inexistant 2> erreurs.txt`. Then read it back with `Get-Content erreurs.txt`.',
        },
        hint: 'Type "ls fichier-inexistant 2> erreurs.txt", then "cat erreurs.txt"',
        hintByEnv: {
          windows: 'Type "Get-Item fichier-inexistant 2> erreurs.txt", then "Get-Content erreurs.txt"',
        },
        successMessage: 'Perfect! You can now handle stdout and stderr separately.',
        steps: [
          {
            instruction: 'Trigger an error and capture it: `ls fichier-inexistant 2> erreurs.txt`.',
            instructionByEnv: {
              windows: 'Trigger an error and capture it: `Get-Item fichier-inexistant 2> erreurs.txt`.',
            },
            hint: 'Type: ls fichier-inexistant 2> erreurs.txt',
            hintByEnv: { windows: 'Type: Get-Item fichier-inexistant 2> erreurs.txt' },
          },
          {
            instruction: 'Nothing was displayed: the error is in the file. Read it with `cat erreurs.txt`.',
            instructionByEnv: {
              windows: 'Nothing was displayed: the error is in the file. Read it with `Get-Content erreurs.txt`.',
            },
            hint: 'Type: cat erreurs.txt',
            hintByEnv: { windows: 'Type: Get-Content erreurs.txt' },
          },
        ],
      },
    },
    tee: {
      description: 'Split the output to display it and save it at the same time',
      blocks: [
        {
          content:
            '`tee` reads from stdin and writes to stdout AND to a file at the same time. Its name comes from the T-shaped fitting used in plumbing. Very useful for build logs or long operations that you want to follow AND keep.',
          contentByEnv: {
            windows:
              '`Tee-Object` is the PowerShell equivalent of `tee`. It can send the output to a file or a variable while letting it carry on down the pipeline.',
          },
        },
        {
          content:
            '$ ls -la | tee liste.txt\n[displays the list in the terminal]\n[and saves it to liste.txt]\n\n$ npm run build 2>&1 | tee build.log\n# Watch the build live + keep the log\n\n$ tee -a fichier.txt\n# -a: append instead of overwriting',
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
            'Typical use cases for `tee`:\n• `npm run build 2>&1 | tee build.log` — build log\n• `make install | tee install.log` — installation log\n• `ansible-playbook deploy.yml | tee deploy-$(date +%Y%m%d).log` — dated log',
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
        instruction: 'Use `tee` to display and save the list of your files: `ls | tee ma-liste.txt`.',
        instructionByEnv: {
          windows: 'Use `Tee-Object` to display and save: `Get-ChildItem | Tee-Object -FilePath ma-liste.txt`.',
        },
        hint: 'Type: ls | tee ma-liste.txt',
        hintByEnv: {
          windows: 'Type: Get-ChildItem | Tee-Object -FilePath ma-liste.txt',
        },
        successMessage: 'Excellent! tee is an essential tool for deployment scripts and logs.',
      },
    },
  },
};
