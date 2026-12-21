/** Module « Variables & Scripts » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const VARIABLES_EN: ModuleBody = {
  description: 'Master environment variables, config files and automation',
  lessons: {
    'env-vars': {
      description: 'Store and access global values in your shell',
      blocks: [
        {
          content:
            'An environment variable is a key/value pair stored in your shell. Any program can read it. For example, `PATH` holds the list of directories where the shell looks for commands.',
        },
        {
          content: '$ export GREETING=Hello\n$ echo $GREETING\nHello',
          contentByEnv: {
            windows: 'PS> $env:GREETING = "Hello"\nPS> echo $env:GREETING\nHello',
          },
          label: 'Create and read a variable',
        },
        {
          content:
            'The `env` command (Linux/macOS) or `Get-ChildItem Env:` (Windows) lists all the active environment variables.',
        },
        {
          content:
            'Convention: the names of environment variables are written in UPPERCASE. Lowercase names are reserved for variables local to the script.',
        },
      ],
      exercise: {
        instruction: 'Create a variable `GREETING` with the value `Hello` using `export GREETING=Hello`.',
        instructionByEnv: {
          windows: 'Create a variable with `$env:GREETING = "Hello"` (PowerShell).',
        },
        hint: 'Type: export GREETING=Hello',
        hintByEnv: {
          windows: 'Type: $env:GREETING = "Hello"',
        },
        successMessage: 'Perfect! You have created your first environment variable.',
      },
    },
    'path-variable': {
      description: 'Understand how the shell finds your commands',
      blocks: [
        {
          content:
            '`$PATH` is the most important environment variable. It holds a list of directories separated by `:` (Linux/macOS) or `;` (Windows). When you type a command, the shell looks in each of these directories.',
        },
        {
          content: '$ echo $PATH\n/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin',
          label: 'Display the PATH',
          contentByEnv: {
            windows: 'PS> echo $env:PATH\nC:\\Windows\\System32;C:\\Windows;C:\\Program Files\\Git\\bin',
          },
        },
        {
          content:
            '$ export PATH=$PATH:/opt/myapp/bin\n$ echo $PATH\n/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:/opt/myapp/bin',
          label: 'Add a directory to the PATH',
          contentByEnv: {
            windows:
              'PS> $env:PATH = "$env:PATH;C:\\outils"\nPS> $env:PATH\nC:\\Windows\\System32;C:\\Windows;C:\\Program Files\\Git\\bin;C:\\outils',
          },
        },
        {
          content:
            'Changing the PATH with `export` in the terminal is temporary (until you close it). To make it permanent, add it to your shell config file (`.bashrc`, `.zshrc`).',
          contentByEnv: {
            windows:
              'Changing `$env:PATH` in PowerShell is temporary (until you close the window). To make it permanent, add the same line to your PowerShell profile (the `$PROFILE` file).',
          },
        },
      ],
      exercise: {
        instruction: 'Display the value of your $PATH with `echo $PATH`.',
        instructionByEnv: {
          windows: 'Display your PATH with `echo $env:PATH`.',
        },
        hint: 'Type: echo $PATH',
        hintByEnv: {
          windows: 'Type: echo $env:PATH',
        },
        successMessage: 'Excellent! You can now see the directories where the shell looks for your commands.',
      },
    },
    'shell-config': {
      description: 'Customise your shell at startup with .bashrc and .zshrc',
      blocks: [
        {
          content:
            'Every shell automatically loads configuration files at startup. This is where you define your permanent variables, aliases and functions.',
        },
        {
          content:
            'Important files:\n• Linux (bash): `~/.bashrc` (interactive shell), `~/.profile` (login shell)\n• macOS (zsh): `~/.zshrc`\n• Windows (PowerShell): `$PROFILE`',
        },
        {
          content:
            '# In ~/.bashrc or ~/.zshrc:\nexport EDITOR=nano\nexport NODE_ENV=development\nalias ll="ls -la"\nalias gs="git status"',
          contentByEnv: {
            windows: '# In $PROFILE:\n$env:EDITOR = "code"\n$env:NODE_ENV = "development"\nSet-Alias ll Get-ChildItem\nfunction gs { git status }',
          },
          labelByEnv: { windows: 'Typical contents of $PROFILE' },
          label: 'Typical contents of .bashrc/.zshrc',
        },
        {
          content:
            '$ cat ~/.bashrc\n# Configuration Bash\nalias ll="ls -la"\nexport PATH=$PATH:/usr/local/bin\nexport EDITOR=nano',
          contentByEnv: {
            windows: '# The path of your profile\n$PROFILE\n\n# Its contents (an error here: it does not exist yet)\nGet-Content $PROFILE',
          },
          labelByEnv: { windows: 'Display your profile' },
          label: 'Display your .bashrc',
        },
        {
          content:
            'After changing your config file, reload it without restarting the terminal: `source ~/.bashrc` (or `. ~/.zshrc` on macOS).',
          contentByEnv: {
            windows: 'After changing your profile, reload it without restarting the terminal: `. $PROFILE` (a dot, a space, then the path). No profile yet? `New-Item $PROFILE -Force` creates it, with its folder. Careful: on an existing profile, `-Force` empties it.',
          },
        },
      ],
      exercise: {
        instruction: 'Display the contents of your `~/.bashrc` file with `cat ~/.bashrc`.',
        instructionByEnv: {
          macos: 'Display your zsh configuration with `cat ~/.zshrc`.',
          windows:
            'Display your PowerShell configuration with `cat $PROFILE` (or note that $PROFILE may not exist yet).',
        },
        hint: 'Type: cat ~/.bashrc',
        hintByEnv: {
          macos: 'Type: cat ~/.zshrc',
          windows: 'Type: cat $PROFILE',
        },
        successMessage: 'Well done! Here is your current shell configuration.',
      },
    },
    'shell-history': {
      description: 'Read back your commands and protect the secrets lying around in them',
      blocks: [
        {
          content:
            'The shell keeps the list of the commands you type. The ↑ arrow brings back the previous one, and `history` shows the whole list, numbered. Bash keeps it in memory during the session, then writes it to the file `~/.bash_history` when you close the terminal.',
          contentByEnv: {
            macos:
              'The shell keeps the list of the commands you type. The ↑ arrow brings back the previous one, and `history` shows the list, numbered (zsh shows the last 16). zsh saves it in the file `~/.zsh_history`. With Oh My Zsh, each line there starts with its time: `: 1766217600:0;commande`.',
            windows:
              'PowerShell keeps two lists. `Get-History` shows the commands of the current session. The PSReadLine module (the one behind the ↑ arrow) also writes each line to a file, `ConsoleHost_history.txt`, which survives closing the window.',
          },
        },
        {
          content: '$ echo bonjour\nbonjour\n$ whoami\nuser\n$ history\n    1  echo bonjour\n    2  whoami\n    3  history',
          contentByEnv: {
            macos: '$ echo bonjour\nbonjour\n$ whoami\nuser\n$ history\n    1  echo bonjour\n    2  whoami',
            windows: '# The commands of the current session\nGet-History\n\n# The file written by PSReadLine\nGet-Content (Get-PSReadLineOption).HistorySavePath',
          },
          label: 'Show the history',
        },
        {
          content: 'Find an old command with `history | grep ssh`, or show only the last 20 with `history 20`.',
          contentByEnv: {
            macos: 'Find an old command with `history | grep ssh`, or show only the last 20 with `history -20`.',
            windows: 'Find an old command with `Get-History | Select-String ssh`, or show only the last 20 with `Get-History -Count 20`.',
          },
        },
        {
          content:
            '**The attacker\'s side.** A password typed in a command, like `mysql -u admin -pSoleil2026`, stays written in clear text in the history. Reading history files is one of the first reflexes of a penetration tester who lands on a machine (technique T1552.003 of the MITRE ATT&CK framework). Bash creates `~/.bash_history` as `-rw-------`: if a copy or a script makes it readable by everyone, any account on the server can read it.',
          contentByEnv: {
            macos:
              '**The attacker\'s side.** A password typed in a command, like `mysql -u admin -pSoleil2026`, stays written in clear text in the history. Reading history files is one of the first reflexes of a penetration tester who lands on a machine (technique T1552.003 of the MITRE ATT&CK framework). zsh creates `~/.zsh_history` as `-rw-------`: if a copy or a script makes it readable by everyone, any account on the machine can read it.',
            windows:
              '**The attacker\'s side.** A password typed in a command, like `mysql -u admin -pSoleil2026`, stays written in clear text in the history. Reading history files is one of the first reflexes of a penetration tester who lands on a machine (technique T1552.003 of the MITRE ATT&CK framework). PSReadLine does not write to its file the lines that contain `password`, `token`, `apikey`, `secret` or `asplaintext`. But `-pSoleil2026` contains none of these words: the line stays.',
          },
        },
        {
          content:
            '**The defender\'s side.**\n• Never put a secret in the command. With `mysql -u admin -p` and no value, the program asks for the password without showing it.\n• A command that starts with a space does not go into the history: Ubuntu\'s `~/.bashrc` sets `HISTCONTROL=ignoreboth`.\n• `history -d 12` deletes line 12, `history -c` empties the session\'s list. The file keeps what is already written in it: `history -w` replaces it with the session\'s list. After a `history -c`, it therefore becomes empty.\n• A secret that leaked gets changed. Deleting the line is not enough.',
          contentByEnv: {
            macos:
              '**The defender\'s side.**\n• Never put a secret in the command. With `mysql -u admin -p` and no value, the program asks for the password without showing it.\n• A command that starts with a space does not go into the history if the option `setopt hist_ignore_space` is on. Oh My Zsh turns it on; the stock zsh of macOS does not: add it to your `~/.zshrc`.\n• zsh has no option to delete a line: delete it in `~/.zsh_history` with an editor, then open a new terminal.\n• A secret that leaked gets changed. Deleting the line is not enough.',
            windows:
              '**The defender\'s side.**\n• Never put a secret in the command: let the program ask you for it.\n• `Clear-History` empties the session\'s list, not PSReadLine\'s file.\n• To delete that file: `Remove-Item (Get-PSReadLineOption).HistorySavePath`.\n• A secret that leaked gets changed. Deleting the line is not enough.',
          },
        },
        {
          content: '$  export JETON=abc123\n$ echo $JETON\nabc123\n$ history\n    1  echo $JETON\n    2  history',
          contentByEnv: {
            macos: '$  export JETON=abc123\n$ echo $JETON\nabc123\n$ history\n    1  echo $JETON',
            windows: '# PowerShell also keeps the lines that start with a space\n# Empty the session\'s list\nClear-History',
          },
          label: 'A space in front: the command is not kept',
        },
      ],
      exercise: {
        instruction: 'Put yourself in a penetration tester\'s shoes: read alice\'s history with `cat /home/alice/.bash_history`, spot the password lying around in it, close the file to the other accounts with `sudo chmod 600 /home/alice/.bash_history`, then check its new permissions.',
        instructionByEnv: {
          macos: 'Put yourself in a penetration tester\'s shoes: read alice\'s history with `cat /home/alice/.zsh_history`, spot the password lying around in it, close the file to the other accounts with `sudo chmod 600 /home/alice/.zsh_history`, then check its new permissions.',
          windows: 'Read your own PSReadLine history with `Get-Content AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt`, spot the password lying around in it, delete the file with `Remove-Item`, then show the session\'s list with `Get-History`.',
        },
        hint: 'Type "cat /home/alice/.bash_history", then "sudo chmod 600 /home/alice/.bash_history", then "ls -l /home/alice/.bash_history"',
        hintByEnv: {
          macos: 'Type "cat /home/alice/.zsh_history", then "sudo chmod 600 /home/alice/.zsh_history", then "ls -l /home/alice/.zsh_history"',
          windows: 'Type "Get-Content AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt", then "Remove-Item AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt", then "Get-History"',
        },
        steps: [
          {
            instruction: 'Read alice\'s history with `cat /home/alice/.bash_history`. One line contains a password.',
            instructionByEnv: {
              macos: 'Read alice\'s history with `cat /home/alice/.zsh_history`. One line contains a password.',
              windows: 'Read your PSReadLine history with `Get-Content AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt`. One line contains a password.',
            },
            hint: 'Type: cat /home/alice/.bash_history',
            hintByEnv: {
              macos: 'Type: cat /home/alice/.zsh_history',
              windows: 'Type: Get-Content AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt',
            },
          },
          {
            instruction: 'The file is readable by everyone (`-rw-r--r--`). Close it to the other accounts with `sudo chmod 600 /home/alice/.bash_history`: it must belong to and serve alice only.',
            instructionByEnv: {
              macos: 'The file is readable by everyone (`-rw-r--r--`). Close it to the other accounts with `sudo chmod 600 /home/alice/.zsh_history`: it must serve alice only.',
              windows: 'Delete this file with `Remove-Item AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt`. PSReadLine will create a clean one.',
            },
            hint: 'Type: sudo chmod 600 /home/alice/.bash_history',
            hintByEnv: {
              macos: 'Type: sudo chmod 600 /home/alice/.zsh_history',
              windows: 'Type: Remove-Item AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt',
            },
          },
          {
            instruction: 'Check the permissions with `ls -l /home/alice/.bash_history`. The mode must be `-rw-------`: only alice reads and writes this file. Then read it again without `sudo`: the shell answers `Permission denied`.',
            instructionByEnv: {
              macos: 'Check the permissions with `ls -l /home/alice/.zsh_history`. The mode must be `-rw-------`: only alice reads and writes this file. Then read it again without `sudo`: the shell answers `Permission denied`.',
              windows: 'The file is gone, but the session keeps its own list until PowerShell closes: show it with `Get-History`.',
            },
            hint: 'Type: ls -l /home/alice/.bash_history',
            hintByEnv: {
              macos: 'Type: ls -l /home/alice/.zsh_history',
              windows: 'Type: Get-History',
            },
          },
        ],
        successMessage: 'Well done! You found the secret like an attacker, then put it out of reach like an administrator. In real life, this password also gets changed: it leaked.',
      },
    },
    dotenv: {
      description: 'Manage the sensitive variables of your projects without committing them',
      blocks: [
        {
          content:
            'In development projects, secrets (API keys, database passwords) must **never** be in the source code. The convention is to store them in a `.env` file at the root of the project.',
        },
        {
          content:
            '# .env — DO NOT COMMIT\nDB_HOST=localhost\nDB_PORT=5432\nDB_NAME=myapp\nDB_USER=admin\nDB_PASSWORD=EXAMPLE_PASSWORD_NOT_REAL\nAPI_KEY=EXAMPLE_API_KEY_NOT_REAL\nNODE_ENV=development',
          label: 'Example of a .env file',
        },
        {
          content:
            'ALWAYS add `.env` to your `.gitignore`! If you commit a `.env` file with real secrets, immediately change every password and key affected.',
        },
        {
          content:
            'In Node.js development, `dotenv` automatically loads the variables of the `.env` file into `process.env`. In Python, use `python-dotenv`. Your framework often does this automatically (Next.js, Vite, etc.).',
        },
        {
          content:
            'Good practice: provide a `.env.example` file with dummy values in the repo. Each developer creates their local `.env` from this template.',
        },
      ],
      exercise: {
        instruction:
          'In the `projets` directory, there is a `.env` file. Go there with `cd projets`, then display its contents with `cat .env`.',
        instructionByEnv: {
          windows: 'In the `projets` directory, display the `.env` file with `Get-Content .env` (or `cat .env`).',
        },
        hint: 'First do "cd projets", then "cat .env"',
        hintByEnv: {
          windows: 'Do "cd projets" then "Get-Content .env"',
        },
        successMessage: 'Perfect! You can see the environment variables of the project. Never commit this file!',
        steps: [
          {
            instruction: 'Go into the project folder with `cd projets`.',
            hint: 'Type: cd projets',
          },
          {
            instruction: 'Display the hidden file `.env` with `cat .env`.',
            instructionByEnv: {
              windows: 'Display the hidden file `.env` with `Get-Content .env` (or `cat .env`).',
            },
            hint: 'Type: cat .env',
            hintByEnv: { windows: 'Type: Get-Content .env' },
          },
        ],
      },
    },
    scripts: {
      description: 'Create your first executable scripts',
      blocks: [
        {
          content:
            'A bash script is simply a text file containing commands. It starts with a line `#!/bin/bash` (the "shebang") that tells the system which interpreter to use.',
        },
        {
          content: '#!/bin/bash\n# My first script\necho "Hello $USER!"\ndate\necho "Current directory: $(pwd)"',
          label: 'Structure of a bash script',
        },
        {
          content:
            '# 1. Create the script\n$ echo \'echo "Hello $USER!"\' > mon-script.sh\n$ echo \'date\' >> mon-script.sh\n\n# 2. Make it executable\n$ chmod +x mon-script.sh\n\n# 3. Run it\n$ ./mon-script.sh\nHello user!\nWed Apr  8 17:00:00 UTC 2026',
          label: 'Create and run a script',
          contentByEnv: {
            windows:
              '# PowerShell has its own scripts: .ps1 files\n# 1. Create the script\nPS> Set-Content bonjour.ps1 \'Write-Output "Hello"\'\n\n# 2. Add a line to it\nPS> Add-Content bonjour.ps1 \'Get-Date\'\n\n# 3. Run it\nPS> .\\bonjour.ps1',
          },
        },
        {
          content:
            'The `./` is required to run a script in the current directory — for security reasons, the shell does not look in `.`. The script must have the executable bit (`chmod +x`).',
          contentByEnv: {
            windows:
              'The `.\\` is required to run a script of the current folder. On a new PC, Windows refuses scripts: allow yours once and for all with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.',
          },
        },
        {
          content:
            'In the `projets` directory, there is already an executable `script.sh`. Try `./script.sh` to run it!',
        },
      ],
      exercise: {
        instruction: 'In the `projets` directory, run the existing script with `./script.sh`, then write and run your own, `mon-script.sh`.',
        instructionByEnv: {
          windows:
            'In the `projets` directory, run the script with `bash script.sh`: a bash script needs bash (the one from WSL or from Git Bash), PowerShell does not run it itself. Then write your own PowerShell script, `mon-script.ps1`, and run it.',
        },
        hint: 'Do "cd projets", then "./script.sh". For your own: write it with "echo", make it executable with "chmod +x", run it with "./"',
        hintByEnv: {
          windows: 'Do "cd projets", then "bash script.sh". For your own: write it with "Set-Content", run it with ".\\"',
        },
        successMessage: 'Well done! You have just written and run your first script.',
        steps: [
          {
            instruction: 'Go into the project folder with `cd projets`.',
            hint: 'Type: cd projets',
          },
          {
            instruction: 'Run the script with `./script.sh`.',
            instructionByEnv: {
              windows: 'Run the script with `bash script.sh`.',
            },
            hint: 'Type: ./script.sh',
            hintByEnv: { windows: 'Type: bash script.sh' },
          },
          {
            instruction: 'Your turn to write a script: put the command `date` in a new file with `echo \'date\' > mon-script.sh`.',
            instructionByEnv: {
              windows: 'Your turn to write a PowerShell script: put the command `Get-Date` in a new file with `Set-Content mon-script.ps1 \'Get-Date\'`.',
            },
            hint: 'Type: echo \'date\' > mon-script.sh',
            hintByEnv: { windows: 'Type: Set-Content mon-script.ps1 \'Get-Date\'' },
          },
          {
            instruction: 'A new file is not executable. Give it that right with `chmod +x mon-script.sh`.',
            instructionByEnv: {
              windows: 'A new PC refuses scripts. Allow yours with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.',
            },
            hint: 'Type: chmod +x mon-script.sh',
            hintByEnv: { windows: 'Type: Set-ExecutionPolicy -Scope CurrentUser RemoteSigned' },
          },
          {
            instruction: 'Run your script with `./mon-script.sh`.',
            instructionByEnv: { windows: 'Run your script with `.\\mon-script.ps1`.' },
            hint: 'Type: ./mon-script.sh',
            hintByEnv: { windows: 'Type: .\\mon-script.ps1' },
          },
        ],
      },
    },
    cron: {
      description: 'Run scripts automatically at regular intervals',
      blocks: [
        {
          content:
            '`cron` is the job scheduler of Unix/Linux. It lets you run scripts automatically according to a schedule defined in a file called a "crontab".',
        },
        {
          content:
            '# Format of a crontab line:\n# minute   hour    day    month  day_of_week    command\n#   *         *      *      *          *          command\n\n# Examples:\n0 9 * * 1-5   /home/user/backup.sh      # Monday to Friday at 9am\n*/15 * * * *   /usr/bin/check-disk.sh    # Every 15 minutes\n0 0 1 * *      /home/user/monthly.sh     # 1st of the month at midnight',
          label: 'crontab syntax',
        },
        {
          content:
            '$ crontab -l       # List the scheduled jobs\n$ crontab -e       # Edit (opens vi/nano)\n$ crontab -r       # Delete ALL the jobs, without asking',
          contentByEnv: {
            windows: 'PS> Get-ScheduledTask       # List the scheduled tasks',
          },
          label: 'crontab commands',
        },
        {
          content:
            'On Windows, the equivalent of cron is the "Task Scheduler", available via `taskschd.msc`, or in PowerShell: `Get-ScheduledTask` lists the tasks, `Register-ScheduledTask` creates one.',
        },
        {
          content:
            'Use https://crontab.guru to check the syntax of your cron expressions before using them in production.',
        },
      ],
      exercise: {
        instruction: 'List the scheduled jobs with `crontab -l`.',
        instructionByEnv: {
          windows: 'List the Windows scheduled tasks with `Get-ScheduledTask`.',
        },
        hint: 'Type: crontab -l',
        hintByEnv: {
          windows: 'Type: Get-ScheduledTask',
        },
        successMessage: 'Perfect! You can now list your scheduled jobs.',
      },
    },
  },
};
