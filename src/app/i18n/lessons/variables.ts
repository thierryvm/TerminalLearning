/** Module « Variables & Scripts » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';
import { MISSION_VARIABLES_EN } from './missions-2';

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
          content:
            'The word `export` passes the variable on to the programs you start next, your scripts included. Without it, `VILLE=Namur` stays in this terminal: a script would not see it.',
          contentByEnv: {
            windows:
              'The `$env:` prefix passes the variable on to the programs you start next, your scripts included. Without it, `$ville = "Namur"` stays in this window: another program would not see it.',
          },
        },
        {
          content: '$ export VILLE=Namur\n$ echo $VILLE\nNamur',
          contentByEnv: {
            windows: 'PS> $env:VILLE = "Namur"\nPS> echo $env:VILLE\nNamur',
          },
          label: 'Create and read a variable',
        },
        {
          content:
            'The `env` command lists all the active environment variables.',
          contentByEnv: {
            windows:
              '`Get-ChildItem Env:` lists all the active environment variables. The colon is part of the name.',
          },
        },
        {
          content:
            'Convention: the names of environment variables are written in UPPERCASE. Lowercase names are reserved for variables local to the script.',
        },
      ],
      exercise: {
        instruction: 'Create an environment variable named `GREETING`, which contains `Hello`.',
        hint: 'A keyword makes the variable visible to programs. Then come the name, the equals sign and the value, with no space between them.',
        hintByEnv: { windows: 'The name of the variable is preceded by `$env:`. The value comes after the equals sign, between quotes.' },
        successMessage: 'Perfect! You have created your first environment variable.',
      },
    },
    'path-variable': {
      description: 'Understand how the shell finds your commands',
      blocks: [
        {
          content:
            '`$PATH` is the most important environment variable. It holds a list of directories, separated by `:`. When you type a command, the shell looks in each of these directories.',
          contentByEnv: {
            windows:
              '`$env:PATH` is the most important environment variable. It holds a list of folders, separated by `;`. When you type a command, PowerShell looks in each of these folders.',
          },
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
            'Changing the PATH with `export` in the terminal is temporary (until you close it). To make it permanent, add the same line to the configuration file of your shell, `~/.bashrc`.',
          contentByEnv: {
            macos:
              'Changing the PATH with `export` in the terminal is temporary (until you close it). To make it permanent, add the same line to the configuration file of your shell, `~/.zshrc`.',
            windows:
              'Changing `$env:PATH` in PowerShell is temporary (until you close the window). To make it permanent, add the same line to your PowerShell profile (the `$PROFILE` file).',
          },
        },
      ],
      exercise: {
        instruction: 'In which directories does the shell look for your commands? Display the variable that contains the list.',
        hint: 'The command that displays a text also displays a variable, as long as you put a `$` in front of its name.',
        hintByEnv: { windows: 'The command that displays a text also displays a variable, as long as you put `$env:` in front of its name.' },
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
            'Your shell is bash. It reads two files, stored in your home folder (`~`):\n• `~/.bashrc`, each time a terminal opens: this is where your settings go.\n• `~/.profile`, when you log in.',
          contentByEnv: {
            macos:
              'Your shell is zsh. It reads two files, stored in your home folder (`~`):\n• `~/.zshrc`, each time a terminal opens: this is where your settings go.\n• `~/.zprofile`, just before, once for each window or tab opened.\nYou will also come across `~/.bashrc` and `~/.profile`, the files of bash, the former shell of Macs.',
            windows:
              'PowerShell reads one file each time it opens: your **profile**. Its path is long, so a variable keeps it for you: `$PROFILE`.',
          },
        },
        {
          content:
            '# In ~/.bashrc:\nexport EDITOR=nano\nexport NODE_ENV=development\nalias ll="ls -la"\nalias gs="git status"',
          contentByEnv: {
            macos: '# In ~/.zshrc:\nexport EDITOR=nano\nexport NODE_ENV=development\nalias ll="ls -la"\nalias gs="git status"',
            windows: '# In $PROFILE:\n$env:EDITOR = "code"\n$env:NODE_ENV = "development"\nSet-Alias ll Get-ChildItem\nfunction gs { git status }',
          },
          labelByEnv: { macos: 'Typical contents of .zshrc', windows: 'Typical contents of $PROFILE' },
          label: 'Typical contents of .bashrc',
        },
        {
          content:
            '$ cat ~/.profile\n# ~/.profile\n# Chargé lors de la connexion\nif [ -f ~/.bashrc ]; then\n  . ~/.bashrc\nfi',
          contentByEnv: {
            windows: '# The path of your profile\n$PROFILE\n\n# Its contents (on a new PC, an error: this file does not exist yet)\nGet-Content $PROFILE',
          },
          labelByEnv: { macos: 'Display one of these files: here, an old one of Bash', windows: 'Display your profile' },
          label: 'Display one of these files',
        },
        {
          content: '$ echo \'alias c="clear"\' >> ~/.bashrc\n# >> adds the line at the end. A single > would replace the whole file.\n$ tail -n 1 ~/.bashrc\nalias c="clear"',
          contentByEnv: {
            macos: '$ echo \'alias c="clear"\' >> ~/.zshrc\n# >> adds the line at the end. A single > would replace the whole file.\n$ tail -n 1 ~/.zshrc\nalias c="clear"',
            windows: '# On a new PC, first, once only: New-Item $PROFILE -Force creates the profile\n# (never if it exists: it empties it), and Set-ExecutionPolicy -Scope CurrentUser RemoteSigned\n# lets PowerShell read it.\nPS> Add-Content $PROFILE \'Set-Alias notes notepad\'\n# Add-Content adds the line at the end. Set-Content would replace the whole file.\nPS> Get-Content $PROFILE -Tail 1\nSet-Alias notes notepad',
          },
          label: 'Add a line to this file',
        },
        {
          content:
            'After changing your config file, reload it without restarting the terminal: `source ~/.bashrc`. A dot does the same: `. ~/.bashrc`.',
          contentByEnv: {
            macos: 'After changing your config file, reload it without restarting the terminal: `source ~/.zshrc`. A dot does the same: `. ~/.zshrc`.',
            windows: 'After changing your profile, reload it without restarting the terminal: `. $PROFILE` (a dot, a space, then the path). No profile yet? `New-Item $PROFILE -Force` creates it, with its folder. Careful: on an existing profile, `-Force` empties it.',
          },
        },
      ],
      exercise: {
        instruction: 'Display the contents of the configuration file of bash, your shell.',
        instructionByEnv: {
          macos: 'Display the contents of the file that zsh, your shell, reads each time a terminal opens: the one with your settings.',
          windows: 'Display the contents of your profile, the configuration file of PowerShell.',
        },
        hint: 'It is a hidden file in your home directory (`~`). You already know the command that displays a file.',
        hintByEnv: { windows: 'A variable already contains the path of this file: give it to the command that reads a file.' },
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
        instruction: 'Put yourself in the shoes of a penetration tester: find the password lying around in alice\'s history, close this file to the other accounts, then check its new permissions.',
        instructionByEnv: { windows: 'Find the password lying around in your own PSReadLine history, delete this file, then display the list of the session.' },
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        steps: [
          {
            instruction: 'Read alice\'s history file, in `/home/alice`. One line contains a password.',
            instructionByEnv: { macos: 'Read alice\'s history file, in `/Users/alice`. One line contains a password.', windows: 'Read the file where PSReadLine keeps your history: `AppData\\Roaming\\Microsoft\\Windows\\PowerShell\\PSReadLine\\ConsoleHost_history.txt`. One line contains a password.' },
            hint: 'It has the same name as your own history file, given in the theory. The dot at the start counts.',
            hintByEnv: { windows: 'The command that reads a file, then this path. The theory also shows a shorter form, with parentheses.' },
          },
          {
            instruction: 'The file can be read by everyone (`-rw-r--r--`). Close it to the other accounts: only alice must be able to read and write it.',
            instructionByEnv: { windows: 'Delete this file. PSReadLine will create a clean one.' },
            hint: 'The mode has three digits: read (4) and write (2) add up for alice, zero for the others. And this file is not yours: you need administrator rights.',
            hintByEnv: { windows: 'The command that deletes, with the same path. The ↑ arrow brings back the previous command.' },
          },
          {
            instruction: 'Check the permissions of the file. The mode must be `-rw-------`: only alice reads and writes this file. Then read it again without `sudo`: the shell answers `Permission denied`.',
            instructionByEnv: { windows: 'The file is gone, but the session keeps its own list until PowerShell closes: display it.' },
            hint: 'The long format of a listing shows the permissions. Give it the path of the file.',
            hintByEnv: { windows: 'A verb (Get) and a noun (History), joined by a hyphen.' },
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
        instruction: 'The `projets` directory contains a hidden file, `.env`. Go there, then display it.',
        hint: 'Two commands you know: one from the Navigation module, one from the Reading Files module.',
        successMessage: 'Perfect! You can see the environment variables of the project. Never commit this file!',
        steps: [
          {
            instruction: 'Go into the `projets` folder.',
            hint: 'The command from the Navigation module that changes directory, followed by the name of the folder.',
          },
          {
            instruction: 'Display the contents of the hidden file `.env`.',
            hint: 'The command that displays a whole file. The dot is part of the name.',
          },
        ],
      },
    },
    scripts: {
      description: 'Create your first executable scripts',
      blocks: [
        {
          content:
            'A bash script is simply a text file containing commands. Its first line, `#!/bin/bash` (the "shebang"), says which program must read it. Always write it: without it, the result depends on the terminal that runs the script.',
          contentByEnv: {
            windows:
              'A script is simply a text file containing commands, one per line. PowerShell runs them from top to bottom, as if you typed them. Its name ends with `.ps1`.',
          },
        },
        {
          content: '#!/bin/bash\n# My first script\necho "Hello $USER!"\ndate\necho "Current directory: $(pwd)"',
          label: 'Structure of a bash script',
          contentByEnv: { windows: '# My first script\nWrite-Output "Hello $env:USERNAME!"\nGet-Date\nWrite-Output "Current folder: $(Get-Location)"' },
          labelByEnv: { windows: 'Structure of a PowerShell script' },
        },
        {
          content:
            '# 1. Create the script: > writes the first line, >> adds another\n$ echo \'#!/bin/bash\' > bonjour.sh\n$ echo \'echo "Hello $USER!"\' >> bonjour.sh\n\n# 2. Make it executable\n$ chmod +x bonjour.sh\n\n# 3. Run it\n$ ./bonjour.sh\nHello user!',
          label: 'Create and run a script',
          contentByEnv: {
            windows:
              '# PowerShell has its own scripts: .ps1 files\n# 1. Create the script\nPS> Set-Content bonjour.ps1 \'Write-Output "Hello"\'\n\n# 2. Add a line to it\nPS> Add-Content bonjour.ps1 \'Get-Date\'\n\n# 3. Allow your scripts (only once)\nPS> Set-ExecutionPolicy -Scope CurrentUser RemoteSigned\n\n# 4. Run it\nPS> .\\bonjour.ps1',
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
            'Before running a script you did not write, read it with `cat`. A script runs everything it contains, with your permissions.',
          contentByEnv: {
            windows: 'PowerShell does not run a bash script (`.sh`) itself: you must give the file to `bash`, the one from WSL or Git Bash. Example: `bash bonjour.sh`. And before running a script you did not write, read it with `Get-Content`.',
          },
        },
      ],
      exercise: {
        instruction: 'In the `projets` directory, run the script that is already there, then write and run your own, `mon-script.sh`.',
        instructionByEnv: { windows: 'In the `projets` directory, run the bash script that is already there, then write and run your own PowerShell script, `mon-script.ps1`.' },
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage: 'Well done! You have just written and run your first script.',
        steps: [
          {
            instruction: 'Go into the `projets` folder.',
            hint: 'The command from the Navigation module that changes directory, followed by the name of the folder.',
          },
          {
            instruction: 'Run the script `script.sh`. It is already executable.',
            instructionByEnv: { windows: 'Run `script.sh`. It is a bash script: PowerShell does not run it itself.' },
            hint: 'The shell does not look in the current directory. Tell it that the script is here, with the dot and the slash.',
            hintByEnv: { windows: 'The program that can read it first, then the file.' },
          },
          {
            instruction: 'Now write a script: create `mon-script.sh`, which runs a single command, `date`. The `#!/bin/bash` line is not a command: you may put it first.',
            instructionByEnv: { windows: 'Now write a PowerShell script: create `mon-script.ps1`, which contains a single command, `Get-Date`.' },
            hint: 'Display the text `date`, but send it into the file instead of the screen.',
            hintByEnv: { windows: 'A verb (Set) and a noun (Content), joined by a hyphen, then the file, then the text between single quotes.' },
          },
          {
            instruction: 'Your script is not executable yet: give it that permission.',
            instructionByEnv: { windows: 'A brand new PC refuses scripts. Allow your own, for your account only.' },
            hint: 'The command that changes permissions, a plus sign, the letter of the execute permission, then the file.',
            hintByEnv: { windows: 'The theory gives the command: it picks the scope (your account), then a policy that only requires a signature for downloaded scripts.' },
          },
          {
            instruction: 'Run your script: it must display the date.',
            hint: 'As for `script.sh`, with the name of yours.',
            hintByEnv: { windows: 'The dot, the backslash, then the name of the file.' },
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
          contentByEnv: {
            windows:
              'The **Task Scheduler** runs your scripts by itself, at the time you choose: a backup every morning, a clean-up every Monday. PowerShell sets it up with a few commands, without opening a single window.',
          },
        },
        {
          content:
            '# Format of a crontab line:\n# minute   hour    day    month  day_of_week    command\n#   *         *      *      *          *          command\n\n# Examples:\n0 9 * * 1-5   /home/user/backup.sh      # Monday to Friday at 9am\n*/15 * * * *   /usr/bin/check-disk.sh    # Every 15 minutes\n0 0 1 * *      /home/user/monthly.sh     # 1st of the month at midnight',
          contentByEnv: {
            macos: '# Format of a crontab line:\n# minute   hour    day    month  day_of_week    command\n#   *         *      *      *          *          command\n\n# Examples:\n0 9 * * 1-5   /Users/user/backup.sh      # Monday to Friday at 9am\n*/15 * * * *   /usr/bin/check-disk.sh    # Every 15 minutes\n0 0 1 * *      /Users/user/monthly.sh     # 1st of the month at midnight',
            windows: '# Every day at 8 am\n$trigger = New-ScheduledTaskTrigger -Daily -At 8am\n\n# Every Monday at 9 am\n$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday -At 9am\n\n# When the machine starts\n$trigger = New-ScheduledTaskTrigger -AtStartup',
          },
          label: 'crontab syntax',
          labelByEnv: { windows: 'Say when: the trigger' },
        },
        {
          content:
            '# The schedules people ask for most\n0 8 * * *       # every day at 8 am\n0 9 * * 1       # every Monday at 9 am\n0 * * * *       # every hour, at minute 0\n*/5 * * * *     # every 5 minutes\n0 9-17 * * 1-5  # every hour of the working day, Monday to Friday\n0 0 * * 0       # every Sunday at midnight (7 works too)\n@daily          # shortcut: every day at midnight\n@reboot         # once, when the machine starts',
          contentByEnv: {
            windows: '# Every day at 8 am, run backup.ps1\n$action = New-ScheduledTaskAction -Execute "powershell.exe" -Argument "-File C:\\Users\\user\\backup.ps1"\n$trigger = New-ScheduledTaskTrigger -Daily -At 8am\nRegister-ScheduledTask -TaskName "Backup" -Action $action -Trigger $trigger',
          },
          label: 'Common schedules',
          labelByEnv: { windows: 'A task every day at 8 am' },
        },
        {
          content:
            'Each star means "every time". `*/5` in the minutes field reads "every 5 minutes", `1-5` in the days field "Monday to Friday", and `1,15` in the day of the month field "the 1st and the 15th". The time is the one of the machine.',
          contentByEnv: {
            windows:
              'The action says what to run, the trigger says when, and `Register-ScheduledTask` records both under a name. To delete the task: `Unregister-ScheduledTask -TaskName "Backup"`.',
          },
        },
        {
          content:
            'A script that works by hand and not in cron? cron does not read your `.bashrc` and its `PATH` is short: write the full paths. And keep a trace of the errors by adding `>> /home/user/cron.log 2>&1` at the end of the line.',
          contentByEnv: {
            macos:
              'A script that works by hand and not in cron? cron does not read your `.zshrc` and its `PATH` is short: write the full paths. And keep a trace of the errors by adding `>> /Users/user/cron.log 2>&1` at the end of the line.',
            windows:
              'A script that works by hand and not as a scheduled task? Write the full paths: the task does not start in the folder you work in. And on a new Windows, scripts are blocked: allow them once with `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.',
          },
        },
        {
          content:
            '$ crontab -l       # List the scheduled jobs\n$ crontab -e       # Edit (opens vi/nano)\n$ crontab -r       # Delete ALL the jobs, without asking',
          contentByEnv: {
            windows: 'PS> Get-ScheduledTask       # List the scheduled tasks',
          },
          label: 'crontab commands',
          labelByEnv: { windows: 'See what is scheduled' },
        },
        {
          content:
            'A scheduled task only runs if the computer is on at the given time. On Windows, the same job is done by the Task Scheduler.',
          contentByEnv: {
            windows:
              'The **Task Scheduler** also has its window: `taskschd.msc`. In PowerShell, `Get-ScheduledTask` lists the tasks, `Register-ScheduledTask` creates one. On Linux and macOS, the tool is called cron.',
          },
        },
        {
          content:
            'Use https://crontab.guru to check the syntax of your cron expressions before using them in production.',
          contentByEnv: {
            windows:
              'Before you rely on a scheduled task, run it once by hand: `Start-ScheduledTask -TaskName "Backup"`. A backup nobody has ever seen run is not a backup.',
          },
        },
      ],
      exercise: {
        instruction: 'Display the list of your scheduled tasks.',
        hint: 'One option per action, a single letter. Take the one that lists, certainly not the one that deletes everything.',
        hintByEnv: { windows: 'A verb (Get) and a noun (ScheduledTask), joined by a hyphen.' },
        successMessage: 'Perfect! You can now list your scheduled jobs.',
      },
    },
    ...MISSION_VARIABLES_EN,
  },
};
