/** Module « Navigation » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';
import { MISSION_NAVIGATION_EN } from './missions-1';

const PS_HOME_LISTING =
  'PS> Get-ChildItem\n\n    Directory: C:\\Users\\user\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\nd-r--           3/30/2026 10:00 AM                Contacts\nd-r--           3/30/2026 10:00 AM                Desktop\nd-r--           3/30/2026 10:00 AM                Documents\nd-r--           3/30/2026 10:00 AM                Downloads\nd-r--           3/30/2026 10:00 AM                Favorites\nd-r--           3/30/2026 10:00 AM                Links\nd-r--           3/30/2026 10:00 AM                Music\nd-r--           3/30/2026 10:00 AM                Pictures\nd----           3/30/2026 10:00 AM                projets\nd-r--           3/30/2026 10:00 AM                Saved Games\nd-r--           3/30/2026 10:00 AM                Searches\nd-r--           3/30/2026 10:00 AM                Videos';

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
            'To type a command: click (or tap) in the terminal (on a phone, open it with the “Terminal” button), write it, then press the **Enter** key. The answer shows just below. In this course, `<command>` means "put the name of a command here", without the `<` and `>` signs.\n\nIn this simulator, type `help` at any time to see the list of available commands. Type `help <command>` to get the details of a specific command.',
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
              'PS> help\nAvailable commands — PowerShell / Windows:\n  Get-Location   Set-Location   Get-ChildItem ...\n\nPS> help Get-ChildItem\nNAME\n    Get-ChildItem\n\nSYNOPSIS\n    Lists what a folder contains.',
            macos:
              '% help\nAvailable commands — macOS / zsh:\n  pwd   ls   cd   mkdir ...\n\n% help ls\nLS — ls [-la] [path]\nLists the contents of a directory.',
          },
        },
        {
          content:
            'In a **real Linux/macOS terminal**, the built-in help tools are:\n- `man <command>` — full manual (q to quit)\n- `<command> --help` — quick help\n- `whatis <command>` — one-line description\n- `apropos <keyword>` — find a command by its description',
          contentByEnv: {
            macos:
              'In a **real macOS terminal**, the built-in help tools are:\n- `man <command>` — full manual (q to quit)\n- `<command> --help` — often the syntax only: for the details, use `man`\n- `whatis <command>` — one-line description\n- `apropos <keyword>` — find a command by its description',
            windows:
              'In a **real PowerShell**, the built-in help tools are:\n- `Get-Help <command>` — full help\n- `<command> -?` — quick help\n- `Get-Command` — list all the available commands\n- `Get-Member` — explore the properties of an object',
          },
        },
        {
          content:
            'Memorising every command is **not** the goal. Terminal pros use `man` and `--help` all the time. What matters is knowing where to look.',
          contentByEnv: {
            windows:
              'Memorising every command is **not** the goal. Terminal pros use `Get-Help` all the time. What matters is knowing where to look.',
          },
        },
      ],
      exercise: {
        instruction: 'You are in front of an unknown terminal. Find out, without knowing anything by heart, how to create a folder in it.',
        hint: 'Each step says the result to reach. The theory shows the command with another example.',
        steps: [
          {
            instruction: 'Display the list of all the commands this simulator knows.',
            hint: 'A single word, the first one the theory shows. When you are stuck, that is what you ask for.',
          },
          {
            instruction: 'In this list, spot the command that creates a directory, in other words a folder. Display its page of explanations.',
            hint: 'Scroll up the list and look for the line about creating directories. Then the same word as in step 1, a space, and the name you found.',
          },
        ],
        successMessage:
          'Well done! You found a command nobody had given you. That is how professionals work: they search, they do not recite.',
      },
    },
    pwd: {
      description: 'Display your exact position in the file system',
      blocks: [
        {
          content:
            'The `pwd` command (Print Working Directory) displays the absolute path (the full address) of the directory you are in. It is your compass in the terminal.',
          contentByEnv: {
            windows: 'The `pwd` command (Print Working Directory) displays the absolute path (the full address) of the directory you are in. It is your compass in the terminal. In PowerShell, its real name is `Get-Location`; `pwd` and `gl` are shortcuts for it.',
          },
        },
        {
          content:
            'In a Unix/Linux system, files are organised as a tree. Each directory can contain files and other subdirectories.',
          contentByEnv: {
            windows: 'In Windows, files are organised as a tree. Each directory can contain files and other subdirectories.',
          },
        },
        {
          content: '$ pwd\n/home/user',
          contentByEnv: {
            macos: '$ pwd\n/Users/user',
            windows: 'PS> cd projets\nPS> Get-Location\n\nPath\n----\nC:\\Users\\user\\projets',
          },
          label: 'Example',
        },
        {
          content:
            'The path always starts with `/` (the root of the system), followed by the nested directories separated by slashes. `/home/user` means: root → home → user.',
          contentByEnv: {
            macos: 'The path always starts with `/` (the root of the system), followed by the nested directories separated by slashes. `/Users/user` means: root → Users → user.',
            windows: 'The path starts with the letter of the drive, followed by the nested directories separated by backslashes. PowerShell puts it in a small table: `Path` is the title of the column. `C:\\Users\\user` means: drive C: → Users → user.',
          },
        },
        {
          content: 'Use `pwd` whenever you are lost. It is your one sure point of reference!',
        },
      ],
      exercise: {
        instruction: 'You have just opened a terminal. Where are you? Make it display the path of your current directory.',
        hint: 'Three letters: the initials of Print Working Directory.',
        hintByEnv: { windows: 'PowerShell names its commands with a verb and a noun: here, Get and Location, joined by a hyphen.' },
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
          content: '$ ls\nDocuments  Downloads  projets',
          contentByEnv: {
            macos: '$ ls\nDesktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  projets',
            windows: PS_HOME_LISTING,
          },
          label: 'Plain ls',
          labelByEnv: { windows: 'Get-ChildItem (aliases: ls, dir)' },
        },
        {
          content: 'You can also list the contents of another directory by writing its path after the command (this is called an argument):',
        },
        {
          content: '$ ls Documents\nnotes.txt  rapport.md',
          contentByEnv: {
            windows:
              'PS> Get-ChildItem Documents\n\n    Directory: C:\\Users\\user\\Documents\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\n-a---           3/30/2026 10:00 AM            142 notes.txt\n-a---           3/30/2026 10:00 AM            179 rapport.md',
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
        instruction: 'What is in here? List the contents of the current directory.',
        hint: 'The command of the lesson, on its own: without a path, it looks where you are.',
        hintByEnv: { windows: 'The verb Get, a hyphen, then ChildItem. Its shortcuts work too.' },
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
            '$ ls -l\ntotal 12\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Documents\ndrwxr-xr-x 2 user user   4096 Mar 30 10:00 Downloads\ndrwxr-xr-x 3 user user   4096 Mar 30 10:00 projets',
          contentByEnv: {
            macos: '$ ls -l\ntotal 0\ndrwx------ 2 user staff     64 Mar 30 10:00 Desktop\ndrwx------ 4 user staff    128 Mar 30 10:00 Documents\ndrwx------ 2 user staff     64 Mar 30 10:00 Downloads\ndrwx------ 2 user staff     64 Mar 30 10:00 Library\ndrwx------ 2 user staff     64 Mar 30 10:00 Movies\ndrwx------ 2 user staff     64 Mar 30 10:00 Music\ndrwx------ 2 user staff     64 Mar 30 10:00 Pictures\ndrwxr-xr-x 2 user staff     64 Mar 30 10:00 Public\ndrwxr-xr-x 6 user staff    192 Mar 30 10:00 projets',
            windows: PS_HOME_LISTING,
          },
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
          content: '$ ls -a\n.  ..  .bashrc  Documents  Downloads  .profile  projets  .zshrc',
          contentByEnv: {
            macos: '$ ls -a\n.  ..  .bashrc  .profile  .zshrc  Desktop  Documents  Downloads  Library  Movies  Music  Pictures  Public  projets',
            windows:
              'PS> cd projets\n# Without -Force, the .git folder does not appear\nPS> Get-ChildItem -Name\n.env\nREADME.md\nscript.sh\n\n# With -Force, it appears: h (hidden) in the Mode column\nPS> Get-ChildItem -Force\n\n    Directory: C:\\Users\\user\\projets\n\nMode                 LastWriteTime         Length Name\n----                 -------------         ------ ----\nd--h-           3/30/2026 10:00 AM                .git\n-a---           3/30/2026 10:00 AM            223 .env\n-a---           3/30/2026 10:00 AM            116 README.md\n-a---           3/30/2026 10:00 AM             67 script.sh',
          },
          label: 'ls -a (hidden files)',
          labelByEnv: { windows: 'Get-ChildItem -Force (hidden items)' },
        },
        {
          content:
            'Files whose name starts with a `.` are hidden. You can combine the flags: `ls -la` or `ls -al` — both are equivalent. A folder is named after the options: `ls -l Documents`.',
          contentByEnv: {
            windows:
              'On Windows, a name that starts with a `.` is not hidden: `.gitconfig` or `.env` appear without `-Force`. What is hidden is whatever carries the "hidden" attribute (the `h` of the Mode column), like the `.git` folder that Git creates. A folder is named before or after the parameter: `Get-ChildItem Documents -Force`.',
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
        instruction: 'A colleague hands you their `projets` folder. Before sending it further, look at everything it really contains, with one command: the details of each file, and what is hidden.',
        instructionByEnv: { windows: 'A colleague hands you their `projets` folder. Before sending it further, display everything it really contains, hidden items included.' },
        hint: 'Name the folder after the options. One option gives the long format, another shows the hidden files. A single hyphen is enough for both letters.',
        hintByEnv: { windows: 'Name the folder, then add a parameter to the command that lists: the one that forces it to show everything.' },
        successMessage: 'Well done! The hidden `.git` folder keeps the whole history of a project, and `.env` often holds passwords: check before you send a folder to someone.',
      },
    },
    'command-anatomy': {
      description: 'The universal pattern: command, options and arguments',
      blocks: [
        {
          content:
            'You have just used `ls -la`. Behind it lies a universal pattern shared by almost every command in the terminal. Understand it once, and you can read any command.',
          contentByEnv: {
            windows: 'You have just used `Get-ChildItem -Force`. Behind it lies a universal pattern shared by almost every command in the terminal. Understand it once, and you can read any command.',
          },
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
            'Combining short options: `-la` is a shortcut for `-l -a`. The order does not matter — `-la` and `-al` are identical. The case matters: with `ls`, `-s` shows the space used on disk, while `-S` sorts from the largest to the smallest (add `-l` to see the sizes).',
          contentByEnv: {
            windows:
              'In PowerShell, parameters cannot be bundled as single letters: you list them separately, e.g. `Get-ChildItem -Force -Recurse`.',
          },
        },
        {
          content:
            'An option can expect a value. Examples: `--sort=size` (sort by size) or `-u alice` (specify a user). It is no longer a simple yes/no: the value is part of the option.',
          contentByEnv: {
            windows: 'A parameter can expect a value, written after it: `-Filter *.txt` (text files only) or `-Path Documents` (which folder). It is no longer a simple yes/no: the value is part of the parameter.',
          },
        },
        {
          content:
            'To discover the options of a tool, two habits: `man <command>` (the full manual) or `<command> --help` (the quick help) — as seen in the lesson "How to ask for help".',
          contentByEnv: {
            macos: 'To discover the options of a tool on a Mac, the habit is `man <command>` (the full manual), as seen in the lesson "How to ask for help". There, `<command> --help` often gives the syntax only.',
            windows:
              'In PowerShell, the habit to build is `Get-Help <command>` (e.g. `Get-Help Get-ChildItem`). The quick equivalent is `<command> -?`.',
          },
        },
        {
          content: '# The manual of the command that copies\nman cp',
          label: 'Open a manual',
          contentByEnv: { windows: '# The help of the command that copies\nGet-Help Copy-Item' },
        },
        {
          content:
            'Pro tip — the `--` separator. Everything after `--` is treated as an argument, no longer as an option. Handy for a name that starts with a dash: `ls -- -photos` lists the folder named `-photos` instead of reading `-photos` as options.',
          contentByEnv: {
            windows: 'Pro tip — a file whose name starts with a dash would be read as a parameter. Put `.\\` in front of it: `Remove-Item .\\-brouillon.txt` deletes the file named `-brouillon.txt`.',
          },
        },
      ],
      exercise: {
        instruction: 'Your disk is filling up: open the manual you need, then sort files by size.',
        instructionByEnv: { windows: 'A colleague wants a plain list of names: find in the help how to get one, then do it.' },
        hint: 'Each step says the result to reach. The theory shows the help command with another example.',
        successMessage: 'Perfect! You looked for an option in the manual because you needed it: that is how any command is read.',
        successMessageByEnv: { windows: 'Perfect! You looked for a parameter in the help because you needed it: that is how any command is read.' },
        steps: [
          {
            instruction: 'Open the manual of the command that lists a directory: all its options are described there, including sorting by size.',
            instructionByEnv: { windows: 'Open the help of the command that lists a folder, to look for the parameter that shows the names only.' },
            hint: 'The theory shows the command that opens a manual. Add a space, then the name of the command to study.',
            hintByEnv: { windows: 'The theory shows the command that opens a help page. Add a space, then the full name of the command to study.' },
          },
          {
            instruction: 'Display what `Documents` contains, from the largest file to the smallest.',
            instructionByEnv: { windows: 'Display the names of the files in `Documents`, without dates or sizes.' },
            hint: 'In the manual, look for what mentions the size: mind the capital letter. Name the folder too.',
            hintByEnv: { windows: 'In the help, go through the parameters and look for the one about names. Name the folder too.' },
          },
        ],
      },
    },
    cd: {
      description: 'Move between the directories of the file system',
      blocks: [
        {
          content:
            'The `cd` command (Change Directory) changes the current directory. It is how you move around the directory tree of the system.',
          contentByEnv: {
            windows: 'The `cd` command (Change Directory) lets you change the current directory. It is how you move around the system tree. In PowerShell, `cd` is a shortcut for `Set-Location`.',
          },
        },
        {
          content: '$ cd Downloads\n$ pwd\n/home/user/Downloads',
          contentByEnv: {
            macos: '$ cd Downloads\n$ pwd\n/Users/user/Downloads',
            windows: 'PS> cd Downloads\nPS> Get-Location\n\nPath\n----\nC:\\Users\\user\\Downloads',
          },
          label: 'Relative path',
        },
        {
          content: '$ cd /home/user/projets\n$ pwd\n/home/user/projets',
          contentByEnv: {
            macos: '$ cd /Users/user/projets\n$ pwd\n/Users/user/projets',
            windows: 'PS> cd C:\\Users\\user\\projets\nPS> Get-Location\n\nPath\n----\nC:\\Users\\user\\projets',
          },
          label: 'Absolute path',
        },
        {
          content:
            'Relative path: relative to your current position. Absolute path: starts with `/`, from the root of the system.',
          contentByEnv: {
            windows: 'Relative path: relative to your current position. Absolute path: starts with the letter of the drive, such as `C:\\`.',
          },
        },
        {
          content:
            'Capital letters matter on Linux. `cd Downloads` works, `cd downloads` answers `No such file or directory`: for Linux, these are two different names.',
          contentByEnv: {
            macos: 'On a Mac, `cd downloads` opens `Downloads` too: the disk ignores capital letters. Write the exact name all the same, because a Linux server would answer `No such file or directory`.',
            windows: 'Windows ignores capital letters: `cd downloads` opens `Downloads` too. Write the exact name all the same, because a Linux server would answer `No such file or directory`.',
          },
        },
        {
          content: '$ cd ..\n$ pwd\n/home\n\n$ cd ~\n$ pwd\n/home/user\n\n# cd - prints the folder it takes you back to\n$ cd -\n/home\n$ pwd\n/home',
          contentByEnv: {
            macos: '$ cd ..\n$ pwd\n/Users\n\n$ cd ~\n$ pwd\n/Users/user\n\n# cd - prints the folder it takes you back to\n$ cd -\n/Users\n$ pwd\n/Users',
            windows: 'PS> cd ..\nPS> Get-Location\n\nPath\n----\nC:\\Users\n\nPS> cd ~\nPS> Get-Location\n\nPath\n----\nC:\\Users\\user\n\n# cd - goes back to the previous directory, without printing anything\nPS> cd -\nPS> Get-Location\n\nPath\n----\nC:\\Users',
          },
          label: 'Useful shortcuts',
        },
        {
          content:
            '`cd ..` goes up one level. `cd ~` goes to your home folder. `cd -` returns to the previous directory.',
        },
        {
          content:
            'Two keys to type less, and without mistakes:\n• `Tab` finishes the name for you. Type `cd Dow`, then `Tab`: the terminal writes `cd Downloads/`. If several names start the same way, it shows them (on a real machine, press twice): add a letter, then `Tab`.\n• `↑` brings back the command before. Correct it, then `Enter`.\nIf `Tab` writes nothing and shows no name, that is a clue: no name here starts that way. On a phone, `⇥` and `↑` are in the bar of the terminal.',
          contentByEnv: {
            macos: 'Two keys to type less, and without mistakes:\n• `Tab` finishes the name for you. Type `cd Dow`, then `Tab`: the terminal writes `cd Downloads/`. If several names start the same way, it shows them: add a letter, then `Tab`.\n• `↑` brings back the command before. Correct it, then `Enter`.\nIf `Tab` writes nothing and shows no name, that is a clue: no name here starts that way. On a phone, `⇥` and `↑` are in the bar of the terminal.',
            windows: 'Two keys to type less, and without mistakes:\n• `Tab` finishes the name for you. Type `cd Dow`, then `Tab`: the terminal writes the whole name, `Downloads`. If several names start the same way, a real machine offers them one after the other, at each `Tab`; here, the terminal shows them all.\n• `↑` brings back the command before. Correct it, then `Enter`.\nIf `Tab` writes nothing and shows no name, that is a clue: no name here starts that way. On a phone, `⇥` and `↑` are in the bar of the terminal.',
          },
        },
      ],
      exercise: {
        instruction: 'Go into the `Documents` directory.',
        hint: 'The command of the lesson, a space, then the name of the directory to go to. No need for the full path: it is right here.',
        successMessage: 'Perfect! You now know how to move around the file system.',
      },
    },
    ...MISSION_NAVIGATION_EN,
  },
};
