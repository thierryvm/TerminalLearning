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
          label: 'Typical contents of .bashrc/.zshrc',
        },
        {
          content:
            '$ cat ~/.bashrc\n# Configuration Bash\nalias ll="ls -la"\nexport PATH=$PATH:/usr/local/bin\nexport EDITOR=nano',
          label: 'Display your .bashrc',
        },
        {
          content:
            'After changing your config file, reload it without restarting the terminal: `source ~/.bashrc` (or `. ~/.zshrc` on macOS).',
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
            '# 1. Create the script\n$ touch mon-script.sh\n\n# 2. Make it executable\n$ chmod +x mon-script.sh\n\n# 3. Run it\n$ ./mon-script.sh\nHello user!\nWed Apr  8 17:00:00 UTC 2026',
          label: 'Create and run a script',
        },
        {
          content:
            'The `./` is required to run a script in the current directory — for security reasons, the shell does not look in `.`. The script must have the executable bit (`chmod +x`).',
        },
        {
          content:
            'In the `projets` directory, there is already an executable `script.sh`. Try `./script.sh` to run it!',
        },
      ],
      exercise: {
        instruction: 'In the `projets` directory, run the existing script with `./script.sh`.',
        instructionByEnv: {
          windows:
            'In the `projets` directory, run the script with `bash script.sh`: a bash script needs bash (the one from WSL or from Git Bash), PowerShell does not run it itself.',
        },
        hint: 'First do "cd projets" if you have not already, then "./script.sh"',
        hintByEnv: {
          windows: 'First do "cd projets", then "bash script.sh"',
        },
        successMessage: 'Well done! You have just run your first bash script.',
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
            '$ crontab -l       # List the scheduled jobs\n$ crontab -e       # Edit (opens vi/nano)\n$ crontab -r       # Delete all the jobs',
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
