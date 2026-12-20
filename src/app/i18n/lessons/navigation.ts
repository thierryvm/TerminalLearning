/** Module « Navigation » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

const PS_HOME_LISTING =
  'PS> Get-ChildItem\n\n    Directory: C:\\Users\\user\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\nd----           3/30/2026 10:00 AM                documents\nd----           3/30/2026 10:00 AM                downloads\nd----           3/30/2026 10:00 AM                projets\n-a---           3/30/2026 10:00 AM            107 .bashrc\n-a---           3/30/2026 10:00 AM             86 .profile\n-a---           3/30/2026 10:00 AM            177 .zshrc';

export const NAVIGATION_EN: ModuleBody = {
  description: 'Learn to move around the file system with confidence',
  lessons: {
    orientation: {
      description: 'Learn to find your bearings in any unfamiliar terminal',
      blocks: [
        {
          content:
            'The first skill of the terminal is not memorising commands — it is knowing **how to find help** when you are stuck. This lesson gives you the tools to manage on your own in any environment.',
        },
        {
          content:
            'In this simulator, type `help` at any time to see the list of available commands. Type `help <command>` to get the details of a specific command.',
        },
        {
          content: '$ help\nAvailable commands — Linux / bash:\n  pwd   ls   cd   mkdir ...\n\n$ help ls\nLS — ls [-la] [path]\nLists the contents of a directory.',
          label: 'In this simulator',
          labelByEnv: {
            windows: 'In this simulator (PowerShell)',
            macos: 'In this simulator (zsh)',
          },
          contentByEnv: {
            windows:
              'PS> help\nAvailable commands — PowerShell / Windows:\n  Get-Location   Set-Location   Get-ChildItem ...\n\nPS> help Get-ChildItem\nLS — ls [-la] [path]\nLists the contents of a directory.',
            macos:
              '% help\nAvailable commands — macOS / zsh:\n  pwd   ls   cd   mkdir ...\n\n% help ls\nLS — ls [-la] [path]\nLists the contents of a directory.',
          },
        },
        {
          content:
            'In a **real Linux/macOS terminal**, the built-in help tools are:\n- `man <command>` — full manual (q to quit)\n- `<command> --help` — quick help\n- `whatis <command>` — one-line description\n- `apropos <keyword>` — find a command by its description',
          contentByEnv: {
            windows:
              'In a **real PowerShell**, the built-in help tools are:\n- `Get-Help <command>` — full help\n- `<command> -?` — quick help\n- `Get-Command` — list all the available commands\n- `Get-Member` — explore the properties of an object',
          },
        },
        {
          content:
            'Memorising every command is **not** the goal. Terminal pros use `man` and `--help` all the time. What matters is knowing where to look.',
        },
      ],
      exercise: {
        instruction: 'Type `help` to display the list of commands available in this simulator.',
        instructionByEnv: {
          windows: 'Type `help` to display the list of commands available in PowerShell.',
        },
        hint: 'Just type "help" and press Enter',
        hintByEnv: {
          windows: 'Just type "help" and press Enter',
        },
        successMessage:
          'Perfect! You now know how to explore an unfamiliar terminal. This command will be your best ally throughout the course.',
      },
    },
    pwd: {
      description: 'Display your exact position in the file system',
      blocks: [
        {
          content:
            'The `pwd` command (Print Working Directory) displays the absolute path of the directory you are in. It is your compass in the terminal.',
        },
        {
          content:
            'In a Unix/Linux system, files are organised as a tree. Each directory can contain files and other subdirectories.',
        },
        {
          content: '$ pwd\n/home/user',
          label: 'Example',
        },
        {
          content:
            'The path always starts with `/` (the root of the system), followed by the nested directories separated by slashes. `/home/user` means: root → home → user.',
        },
        {
          content: 'Use `pwd` whenever you are lost. It is your one sure point of reference!',
        },
      ],
      exercise: {
        instruction: 'Type the `pwd` command to display your current directory.',
        instructionByEnv: {
          windows: 'Type `Get-Location` (or its alias `gl`) to display your current directory.',
        },
        hint: 'Just enter "pwd" and press Enter',
        hintByEnv: {
          windows: 'Type "Get-Location" or its alias "gl"',
        },
        successMessage: 'Perfect! You now know how to display your current directory.',
      },
    },
    ls: {
      description: 'Display the contents of a directory',
      blocks: [
        {
          content:
            'The `ls` command (list) displays the files and folders in the current directory. It is probably the command you will use most often.',
        },
        {
          content: '$ ls\ndocuments  downloads  projets',
          contentByEnv: { windows: PS_HOME_LISTING },
          label: 'Plain ls',
          labelByEnv: { windows: 'Get-ChildItem (aliases: ls, dir)' },
        },
        {
          content: 'You can also list the contents of a directory by passing its path as an argument:',
        },
        {
          content: '$ ls documents\nnotes.txt  rapport.md',
          contentByEnv: {
            windows:
              'PS> Get-ChildItem documents\n\n    Directory: C:\\Users\\user\\documents\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\n-a---           3/30/2026 10:00 AM            142 notes.txt\n-a---           3/30/2026 10:00 AM            179 rapport.md',
          },
          label: 'ls with a path',
          labelByEnv: { windows: 'Get-ChildItem with a path' },
        },
        {
          content:
            'On most systems, `ls` colours directories blue and executable files green to tell them apart at a glance. This terminal does the same: a name in bold blue is a folder. Without colours, `ls -F` adds a `/` after each folder.',
          contentByEnv: {
            windows:
              'PowerShell displays a table: the mode (`d` for a folder, `a` for a file), the modification date, the size in bytes (`Length`) and the name. Folders come first, their name on a blue background. `ls` and `dir` are aliases of `Get-ChildItem`: they display the same table.',
          },
        },
      ],
      exercise: {
        instruction: 'List the files in the current directory with `ls`.',
        instructionByEnv: {
          windows: 'List the files with `Get-ChildItem` (or its alias `dir`).',
        },
        hint: 'Type "ls" and press Enter',
        hintByEnv: {
          windows: 'Type "Get-ChildItem" or its alias "dir"',
        },
        successMessage: 'Excellent! You can now see the contents of your directory.',
      },
    },
    'ls-la': {
      description: 'Display every detail of a directory, including hidden files',
      blocks: [
        {
          content:
            '`ls` accepts options (or "flags") that change its behaviour. The two most important ones are `-l` (long format) and `-a` (show hidden entries).',
          contentByEnv: {
            windows:
              '`Get-ChildItem` accepts parameters that change its behaviour. It already shows the details (a table); the important parameter here is `-Force`, which also displays hidden items.',
          },
        },
        {
          content:
            '$ ls -l\ntotal 3\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 documents\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 downloads\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 projets',
          contentByEnv: { windows: PS_HOME_LISTING },
          label: 'ls -l (long format)',
          labelByEnv: { windows: 'Get-ChildItem (already detailed)' },
        },
        {
          content:
            'The long format shows: the permissions, the number of links, the owner, the group, the size, the modification date and the name.',
          contentByEnv: {
            windows:
              'The table shows: the mode (`d` folder, `a` file, `h` hidden), the modification date, the size in bytes (`Length`) and the name.',
          },
        },
        {
          content: '$ ls -a\n.  ..  .bashrc  .profile  .zshrc  documents  downloads  projets',
          contentByEnv: {
            windows:
              'PS> cd projets\nPS> git init\nInitialized empty Git repository in C:/Users/user/projets/.git/\n\n# Without -Force, the .git folder does not appear\nPS> Get-ChildItem -Name\n.env\nREADME.md\nscript.sh\n\n# With -Force, it appears: h (hidden) in the Mode column\nPS> Get-ChildItem -Force\n\n    Directory: C:\\Users\\user\\projets\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\nd--h-           3/30/2026 10:00 AM                .git\n-a---           3/30/2026 10:00 AM            223 .env\n-a---           3/30/2026 10:00 AM            116 README.md\n-a---           3/30/2026 10:00 AM             67 script.sh',
          },
          label: 'ls -a (hidden files)',
          labelByEnv: { windows: 'Get-ChildItem -Force (hidden items)' },
        },
        {
          content:
            'Files whose name starts with a `.` are hidden. You can combine the flags: `ls -la` or `ls -al` — both are equivalent.',
          contentByEnv: {
            windows:
              'On Windows, a name that starts with a `.` is not hidden: `.bashrc` or `.env` appear without `-Force`. What is hidden is whatever carries the "hidden" attribute (the `h` of the Mode column), like the `.git` folder that Git creates.',
          },
        },
        {
          content:
            'The entries `.` (current directory) and `..` (parent directory) always appear with `ls -a`. That is normal!',
          contentByEnv: {
            windows:
              "`ls -la` does not exist in PowerShell: there, `ls` is an alias for `Get-ChildItem`, which answers \"A parameter cannot be found that matches parameter name 'la'\". Type `Get-ChildItem -Force`.",
          },
        },
      ],
      exercise: {
        instruction: 'Use `ls -la` to see all the files with their details.',
        instructionByEnv: {
          windows: 'Use `Get-ChildItem -Force` to display the hidden files as well.',
        },
        hint: 'Type "ls -la" to combine the two options',
        hintByEnv: {
          windows: 'Type "Get-ChildItem -Force" or its alias "dir -Force"',
        },
        successMessage: 'Well done! You have now mastered the advanced listing options.',
      },
    },
    'command-anatomy': {
      description: 'The universal pattern: command, options and arguments',
      blocks: [
        {
          content:
            'You have just used `ls -la`. Behind it lies a universal pattern shared by almost every command in the terminal. Understand it once, and you can read any command.',
        },
        {
          content: 'ls        -la           Documents\n│          │                │\ncommand    options       argument (what to act on)',
          label: 'command [options] [arguments]',
          contentByEnv: {
            windows:
              'Get-ChildItem   -Force        Documents\n│                 │              │\ncommand           parameter     argument (what to act on)',
          },
        },
        {
          content:
            'Options change the behaviour of the command. They can be written in two ways: the short form — one dash + one letter, like `-l` or `-a` — and the long form — two dashes + a word, like `--all` or `--format=long`. Many tools accept both: `-a` and `--all` do the same thing. The long form is easier to read (useful in scripts), the short one quicker to type.',
          contentByEnv: {
            windows:
              'In PowerShell, options are called parameters and are written out in full with a single dash: `-Force`, `-Recurse`, `-Name`. There is no one-letter short form like `-l` on Linux/macOS.',
          },
        },
        {
          content:
            'Combining short options: `-la` is a shortcut for `-l -a`. The order does not matter — `-la` and `-al` are identical.',
          contentByEnv: {
            windows:
              'In PowerShell, parameters cannot be bundled as single letters: you list them separately, e.g. `Get-ChildItem -Force -Recurse`.',
          },
        },
        {
          content:
            'An option can expect a value. Examples: `--sort=size` (sort by size) or `-u alice` (specify a user). It is no longer a simple yes/no: the value is part of the option.',
        },
        {
          content:
            'To discover the options of a tool, two habits: `man <command>` (the full manual) or `<command> --help` (the quick help) — as seen in the lesson "How to ask for help".',
          contentByEnv: {
            windows:
              'In PowerShell, the habit to build is `Get-Help <command>` (e.g. `Get-Help Get-ChildItem`). The quick equivalent is `<command> -?`.',
          },
        },
        {
          content:
            'Pro tip — the `--` separator. Everything after `--` is treated as an argument, no longer as an option. Handy for acting on a file whose name starts with a dash: `rm -- -rf` deletes the file named `-rf` instead of reading `-rf` as options.',
        },
      ],
      exercise: {
        instruction: 'Display the manual for `ls` to explore all its options: type `man ls`.',
        instructionByEnv: {
          windows:
            'In PowerShell, the equivalent of the manual is `Get-Help`. Display the help for the command that lists a folder: type `Get-Help Get-ChildItem`.',
        },
        hint: 'Type "man ls" — `man` (manual) followed by the name of the command.',
        hintByEnv: {
          windows: 'Type "Get-Help Get-ChildItem" (or "Get-Help ls": ls is a shortcut for Get-ChildItem).',
        },
        successMessage:
          'Perfect! You now know how to read and explore any command: name, options (short or long), arguments.',
      },
    },
    cd: {
      description: 'Move between the directories of the file system',
      blocks: [
        {
          content:
            'The `cd` command (Change Directory) changes the current directory. It is how you move around the directory tree of the system.',
        },
        {
          content: '$ cd documents\n$ pwd\n/home/user/documents',
          label: 'Relative path',
        },
        {
          content: '$ cd /home/user/projets\n$ pwd\n/home/user/projets',
          label: 'Absolute path',
        },
        {
          content:
            'Relative path: relative to your current position. Absolute path: starts with `/`, from the root of the system.',
        },
        {
          content: '$ cd ..\n$ pwd\n/home\n\n$ cd ~\n$ pwd\n/home/user\n\n# cd - prints the folder it takes you back to\n$ cd -\n/home\n$ pwd\n/home',
          label: 'Useful shortcuts',
        },
        {
          content:
            '`cd ..` goes up one level. `cd ~` goes to your home folder. `cd -` returns to the previous directory.',
        },
      ],
      exercise: {
        instruction: 'Go into the `documents` directory with `cd documents`.',
        instructionByEnv: {
          windows: 'Go into the `documents` directory with `Set-Location documents` (or `cd documents`).',
        },
        hint: 'Type "cd documents" to enter this directory',
        hintByEnv: {
          windows: 'Type "Set-Location documents" or simply "cd documents"',
        },
        successMessage: 'Perfect! You now know how to move around the file system.',
      },
    },
  },
};
