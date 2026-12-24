import type { CategoryEn } from './types';

export const systeme: CategoryEn = {
  label: 'System',
  ideas: [
    'Show text and variables',
    'Check the system date',
    'Read the command history',
    'Look up the manual of a command',
  ],
  commands: {
    echo: {
      syntax: 'echo [text]',
      summary: 'Show text in the terminal (supports $VAR interpolation)',
      errors: [
        'Windows: echo works too, but $HOME becomes $env:USERPROFILE',
        'Write-Output writes to the pipeline; Write-Host writes straight to the console (no pipeline)',
      ],
      examples: [
        'Shows the text. The quotes keep the spaces as they are.',
        'Shows the value of a variable: the $ asks the shell to replace it with its value.',
        'Inside double quotes, variables are replaced. Inside single quotes, they stay written as they are.',
        'In PowerShell, environment variables are written $env:NAME.',
      ],
    },
    date: {
      summary: 'Show the current date and time',
      errors: ['Windows: Get-Date -Format "yyyy-MM-dd HH:mm" for formatting'],
      examples: [
        'Shows the current date and time.',
        'Chooses the format: year-month-day hour:minute, handy for naming a backup file.',
        'Shows the current date and time.',
        'Chooses the format. Mind the case: MM for months, mm for minutes.',
      ],
    },
    uname: {
      summary: 'Show information about the system (kernel, architecture)',
      errors: ['Windows: no native uname — use $PSVersionTable.OS or (Get-ComputerInfo)'],
      examples: [
        'Shows the name of the system: Linux, or Darwin on macOS.',
        'All the information: system, machine name, kernel version, architecture.',
      ],
    },
    df: {
      syntax: 'df [-h] [folder]',
      summary: 'Show the free room on the disk',
      errors: ['Forgetting -h: sizes are then shown in blocks, hard to read'],
      examples: [
        'The room taken and the room left on the disk you are on. -h writes sizes in M and G.',
        'All the disks and volumes of the system.',
        'The room taken and the room left on disk C, in gigabytes.',
      ],
    },
    du: {
      syntax: 'du [-h] [-s] [folder]',
      summary: 'Measure the room a folder takes',
      errors: ['Forgetting -s: du then shows one line per inner folder'],
      examples: [
        'The total size of the folder, on a single line (-s) and easy to read (-h).',
        'The size of each item of the current folder, the heaviest last.',
        'Adds up the size of all the files of the folder, in bytes. Add / 1MB for megabytes.',
      ],
    },
    uptime: {
      summary: 'Know since when the machine has been running without a restart',
      errors: [
        'Reading the load as a percentage: 1.00 means that one core of the processor is busy all the time.',
        'Thinking that "Shut down" resets the counter on Windows: with fast startup, only "Restart" does.',
        'Get-Uptime only exists in PowerShell 7. In Windows PowerShell 5.1, read (Get-ComputerInfo).OsUptime.',
      ],
      examples: [
        'The duration follows the word up. The end of the line gives the load of the processor over 1, 5 and 15 minutes.',
        'The duration alone, in words.',
        'The duration detailed in days, hours and minutes. Requires PowerShell 7.',
        'The date and time of the last start.',
      ],
    },
    free: {
      summary: 'Know the memory of the machine and what is left of it',
      errors: [
        'Worrying about an almost empty free column: Linux fills the free memory with copies of files. Look at available.',
        'Forgetting -h: the figures are then in kibibytes.',
        'Reading hw.memsize as gigabytes: macOS and Windows give the memory in bytes.',
      ],
      examples: [
        'The memory in readable units: total is installed, available can still be used.',
        'macOS has no free: this setting gives the installed memory, in bytes.',
        'The installed memory, in bytes. Divide by 1GB for gigabytes.',
      ],
    },
    getcomputerinfo: {
      summary: 'Show detailed information about the Windows system',
      errors: [],
      examples: [
        'Lists hundreds of pieces of information about Windows and the machine. Can take a few seconds.',
        'The parentheses run the command first, then the dot reads a single property: here, the edition of Windows.',
        'Shows the version of PowerShell.',
      ],
    },
    history: {
      summary: 'Show the command history',
      errors: [],
      examples: [
        'Shows the commands typed earlier, numbered.',
        'Finds an old command again by filtering the history.',
        'Shows the commands typed in this PowerShell session (history is a shortcut).',
      ],
    },
    man: {
      syntax: 'man command',
      summary: 'Show the detailed manual of a command',
      errors: ['Windows: Get-Help <command> (and Get-Help -Examples for examples)'],
      examples: [
        'Opens the manual of ls: arrows to scroll, / to search, q to quit.',
        'Every command has its manual: the OPTIONS section lists everything that can be added.',
        'Help for a PowerShell command.',
        'Only ready-to-use examples: often the most useful.',
      ],
    },
    alias: {
      syntax: "alias name='command'",
      summary: 'Create a shortcut for a command',
      errors: ['Temporary: put it in ~/.bashrc / ~/.zshrc to make it permanent'],
      examples: [
        'Creates a shortcut: typing ll will run ls -la. It disappears when the terminal is closed, unless you add it to ~/.bashrc or ~/.zshrc.',
        'Lists the shortcuts defined.',
        'Creates a PowerShell shortcut. It cannot contain options: for the equivalent of ls -la, you have to write a function.',
        'Lists the shortcuts: you discover there that ls, cat or cd are shortcuts for PowerShell commands.',
      ],
    },
    open: {
      syntax: 'open file|folder|URL',
      summary: 'Open a file, folder or URL with the default application (macOS)',
      errors: ['Linux: the equivalent is xdg-open · Windows: start'],
      examples: [
        'Opens the file with the default application, like a double-click in the Finder.',
        'Opens the current folder in the Finder.',
        'Opens the address in the default browser.',
      ],
    },
    pbcopy_pbpaste: {
      syntax: 'command | pbcopy  /  pbpaste',
      summary: 'Copy to / paste from the system clipboard (macOS)',
      errors: ['Linux: xclip or xsel · Windows: Set-Clipboard / Get-Clipboard'],
      examples: [
        'Copies the contents of the file to the clipboard, ready to be pasted elsewhere.',
        'Pastes the contents of the clipboard into a new file.',
      ],
    },
    apt: {
      syntax: 'apt update|install|upgrade|remove|search [package]',
      summary: 'Install, update or remove a piece of software',
      errors: [
        'Installing without running apt update first: the list is out of date, the package is not found or too old.',
        'Mixing up update and upgrade: the first one refreshes the list, the second one installs the new versions.',
        'Forgetting sudo: everyone may search and read, not install.',
      ],
      examples: [
        'Refreshes the list of software and versions. Run it before any installation.',
        'Searches for a piece of software by name or description.',
        'Installs the software and everything it needs.',
        'Installs the new versions of everything that is installed.',
        'Removes the software but keeps its settings. purge deletes them too.',
        'The manager of macOS is Homebrew: it does not ask for sudo.',
        'On Windows, winget installs a piece of software by its exact identifier.',
      ],
    },
    brew: {
      syntax: 'brew install|update|list [package]',
      summary: 'Homebrew — macOS package manager',
      errors: ['Linux: brew works too (brew.sh), but apt / dnf / pacman are the native managers'],
      examples: [
        'Installs a program: Homebrew downloads it and makes it available in the terminal. For an application with a window, add --cask: brew install --cask firefox.',
        'Updates the list of available programs. Then brew upgrade updates the ones that are installed, or just one if you give its name.',
        'Lists the programs installed with Homebrew. To look for one: brew search followed by a word. To remove one: brew uninstall followed by its name.',
      ],
    },
    winget: {
      syntax: 'winget install|list [package]',
      summary: 'Windows Package Manager — the package manager for Windows',
      errors: [],
      examples: [
        'Searches for a piece of software in the catalogue and shows its identifier.',
        'Installs a piece of software from its exact identifier.',
        'Lists the software installed on the machine.',
      ],
    },
    journalctl: {
      syntax: 'journalctl [-u service] [-p level] [--since moment] [-n lines]',
      summary: 'Read the logs of the system',
      errors: [
        'Forgetting sudo: without it, you only see the lines of your own programs.',
        'Reading the whole log at once: filter by service (-u), by severity (-p err) or by date (--since "1 hour ago").',
        'macOS has no journalctl: its log is read with log show.',
      ],
      examples: [
        'The last 5 lines of the log: the date, the machine, the program and its message.',
        '-u keeps only the lines of one service.',
        '--since chooses the starting date, -g looks for a word in the messages.',
        'The last 10 events of the Windows System log. The other logs: Application and Security.',
      ],
    },
  },
};

export const permissions: CategoryEn = {
  label: 'Permissions & Users',
  ideas: [
    'Make a script executable',
    'Understand 755 and 644',
    'See who owns a file',
    'Fix wrong permissions',
  ],
  commands: {
    chmod: {
      syntax: 'chmod mode file',
      summary: 'Change the permissions of a file',
      errors: ['Mixing up octal and symbolic', 'Forgetting -R for a folder'],
      examples: [
        'Makes the script executable. Without this permission, ./script.sh answers "Permission denied".',
        'Octal notation: 6 (read + write) for you, 4 (read only) for the group and for the others.',
        'Removes read access from the group (g) and from the others (o). Useful for a file that contains passwords.',
        'Shows the permissions of the file. Windows does not manage permissions with rwx but with access control lists (ACLs).',
      ],
    },
    chown: {
      syntax: 'chown user:group file',
      summary: 'Change the owner of a file',
      errors: ['Forgetting sudo', 'Wrong user:group format'],
      examples: [
        'Changes the owner and the group of the file (owner:group). sudo is almost always needed.',
        '-R applies the change to the folder and to all its contents.',
        '$USER is replaced with the name of your account. Handy to take back a folder created with sudo by mistake.',
        'With the colon in front, only the group changes.',
        'Checks the result: the owner, then the group, are written after the permissions.',
        'Changes the owner of the file on Windows (in an administrator terminal).',
      ],
    },
    adduser: {
      syntax: 'adduser account',
      summary: 'Create an account on the machine',
      errors: [
        'Mixing it up with useradd: without options, useradd creates neither a home folder nor a password.',
        'Sharing one account between several people: the logs no longer say who did what.',
        'Writing the password in the command: it stays readable in the history. Let the command ask for it.',
      ],
      examples: [
        'Creates the account and its home folder, then asks for a password.',
        'Shows the record of the account: number, home folder, shell. Nothing: the account does not exist.',
        'Deletes the account. Its home folder stays, unless you add --remove-home.',
        'Creates an account on a Mac. The dash after -password makes it ask for the password.',
        'Creates the account and asks for a password, in a PowerShell opened as administrator.',
        'Lists the accounts of the machine, with their state.',
      ],
    },
    usermod: {
      syntax: 'usermod -aG group account',
      summary: 'Put an account in a group, or take it out',
      errors: [
        'Writing -G without -a: the account loses all its other groups, sudo included. Always -aG.',
        'Being surprised that nothing changes: the new group counts from the next login of the person.',
        'Adding someone to the sudo or Administrators group "so that it works": they become master of the machine.',
      ],
      examples: [
        'Creates a group.',
        'Adds the account to the group, without touching its other groups.',
        'Lists the groups of the account.',
        'Lists the members of the group, after the last colon.',
        'Takes the account out of the group.',
        'Adds the account to the group on a Mac. -d instead of -a takes it out.',
        'Adds the account to the group. Remove-LocalGroupMember takes it out.',
        'Lists the members of the group.',
      ],
    },
    passwd: {
      syntax: 'passwd [-l | -u] [account]',
      summary: 'Change a password, lock an account',
      errors: [
        'Thinking that passwd -l closes everything: an SSH key still opens the door. Add sudo usermod -e 1 to make the account expire.',
        'Worrying about seeing nothing while typing: the password never appears, not even as stars.',
        'Deleting the account of someone who leaves on the same day: lock it first, their files may still be useful.',
      ],
      examples: [
        'Changes your own password: the old one, then the new one twice.',
        'Locks the password of the account. -u unlocks it.',
        'Shows the state: P for active, L for locked.',
        'Locks the whole account. Enable-LocalUser opens it again.',
      ],
    },
    whoami: {
      summary: 'Show the current user',
      errors: [],
      examples: ['Shows the name of the logged-in user. Useful before a sensitive command, or after sudo.'],
    },
    id: {
      syntax: 'id [user]',
      summary: 'Show the identity and the groups',
      errors: [],
      examples: [
        'Shows your identifier (uid), your main group and all the groups you belong to.',
        'Only the names of your groups.',
        'Lists the groups of your Windows account.',
      ],
    },
    sudo: {
      syntax: 'sudo command [args]',
      summary: 'Run a command with administrator (root) permissions',
      errors: ['Windows: no native sudo — restart the terminal as Administrator (Start-Process -Verb RunAs)'],
      examples: [
        'Runs the command as administrator (root). The terminal asks for your password, which is not shown while you type it.',
        'Answers root: the command does run as administrator.',
        'Opens a new PowerShell as administrator, after a confirmation from Windows. Windows 11 also offers a sudo command, to be turned on in the settings.',
      ],
    },
    umask: {
      summary: 'Show or set the default permissions mask of new files',
      errors: ['No direct equivalent on Windows — the permissions of new files are inherited from the parent folder'],
      examples: [
        'Shows the current mask: the permissions automatically removed from new files. 022 is the most common value.',
        'New files will no longer be readable by the other users. Valid until the terminal is closed.',
      ],
    },
    getacl: {
      syntax: 'Get-Acl file',
      summary: 'Show the permissions (ACL) of a file or directory on Windows',
      errors: [],
      examples: [
        'Shows the owner and the access permissions of the file.',
        'Format-List shows each property on its own line: easier to read.',
      ],
    },
    who: {
      summary: 'See who is logged in on the machine right now',
      errors: [
        'Mixing up who and whoami: whoami gives your account, who lists every open session.',
        'Windows: query user exists on the Pro and Server editions, not on the Home edition.',
      ],
      examples: [
        'One line per session: the account, the terminal, the time of arrival and, in brackets, the machine it came from (or the terminal, for a session opened on the spot).',
        '-b gives the time of the last start of the machine.',
        'The list of Windows sessions. The > sign marks yours.',
      ],
    },
    last: {
      syntax: 'last [-n number] [account]',
      summary: 'Read the history of logins again',
      errors: [
        'Believing that no trace proves there was no intrusion: an attacker who became root can erase this file (/var/log/wtmp).',
        'Windows: the Security log needs a terminal opened as administrator.',
      ],
      examples: [
        'The logins, from the most recent to the oldest: account, terminal, origin, start, end and duration.',
        'Only the last 3 lines.',
        'Windows records each successful login under the number 4624, and each failure under 4625.',
      ],
    },
  },
};

export const processus: CategoryEn = {
  label: 'Processes & Jobs',
  ideas: [
    'List the processes',
    'Follow CPU activity',
    'Stop a stuck process',
    'Manage a job in the background',
  ],
  commands: {
    ps: {
      summary: 'List the running processes',
      errors: [],
      examples: [
        'Lists the processes started from this terminal.',
        'All the processes of the machine, with their owner, their number (PID) and their use of the processor and of memory.',
        'Lists the running processes, with their number (Id) and their memory.',
        'The classic Windows command, which also works in PowerShell.',
      ],
    },
    kill: {
      summary: 'Stop a process',
      errors: ['Wrong PID', 'Forgetting sudo for a system process'],
      examples: [
        'Asks process no. 2048 to stop cleanly (TERM signal). Its number is found with ps. Nothing is shown once the signal has been sent.',
        'Lists the signals. Number 9 (KILL) forces an immediate stop, without letting the program save: kill -9 followed by the PID, as a last resort.',
        'Stops all the programs called node, without looking for their number.',
        'Finds a program by its name, with its number (Id).',
        'Stops process no. 2048. By its name: Stop-Process -Name node.',
      ],
    },
    top_htop: {
      summary: 'Monitor system activity in real time',
      errors: [],
      examples: [
        'Live dashboard of the processes, sorted by processor use. q to quit.',
        'A more readable and colourful version of top, which often has to be installed (apt install htop, brew install htop).',
        'Lists the processes. For a live view, open the Task Manager (Ctrl+Shift+Esc).',
      ],
    },
    systemctl: {
      syntax: 'systemctl action service',
      summary: 'See the state of a service, start it again, enable it at startup',
      errors: [
        'Starting a service without enabling it: it will not come back the next time the machine starts.',
        'Forgetting sudo, or a PowerShell opened as administrator: everyone may read, not act.',
        'Starting it again without reading why it stopped: the same failure comes back the next day.',
        'Trying to start a disabled Windows service: first change its startup type with Set-Service.',
      ],
      examples: [
        'The state of the service, since when, and its last log lines.',
        'The services that stopped on an error.',
        'Stops then starts the service again. No message: all is well.',
        'The service will start with the machine (enable), and it also starts right away (--now).',
        'The services of macOS: the process number, the last error, the name.',
        'Starts a macOS service again, here the one for SSH connections.',
        'The state of the Windows printing service: Running or Stopped.',
        'Stops then starts the service again, in a PowerShell opened as administrator.',
        'The service will start by itself with Windows.',
      ],
    },
    jobs: {
      summary: 'Show the background jobs of the current shell',
      errors: [],
      examples: [
        'The & runs the command in the background: the terminal hands control back to you straight away.',
        'Lists the background jobs of this terminal, with their number.',
        'Runs the block of commands between braces in the background.',
        'Lists the background jobs and their state.',
      ],
    },
    bg: {
      summary: 'Resume a suspended job in the background (after Ctrl+Z)',
      errors: [],
      examples: [
        'Resumes job no. 1 in the background, for example after pausing it with Ctrl+Z.',
        'PowerShell has no bg: you start the job in the background directly.',
      ],
    },
    fg: {
      summary: 'Bring a job back to the foreground',
      errors: [],
      examples: [
        'Brings job no. 1 back to the foreground: it takes control of the terminal again.',
        'Without a number, brings back the last job started.',
        'Waits for job no. 1 to finish and shows its result.',
      ],
    },
  },
};

export const redirection: CategoryEn = {
  label: 'Pipes & Redirections',
  ideas: [
    'Redirect the output of a command to a file',
    'Chain several commands',
    'Separate the errors',
    'Produce a small text report',
  ],
  commands: {
    redirect_output: {
      name: '> and >>',
      syntax: 'command > file | command >> file',
      summary: 'Redirect the output to a file',
      errors: ['Mixing up > (overwrites) and >> (appends)'],
      examples: [
        '> sends the output to a file instead of the screen. The file is created, or overwritten if it existed.',
        '>> appends to the end of the file without erasing what it contains.',
        'Saves the list of files in liste.txt.',
        'Out-File is the long form of > in PowerShell.',
      ],
    },
    pipes: {
      syntax: 'command1 | command2',
      summary: 'Chain commands together',
      errors: ['Mixing up | and >'],
      examples: [
        'The | sends the output of ls to wc, which counts the lines.',
        'Filters the contents of the file to keep only the line that contains "Pratiquer".',
        'Looks for a particular program in the long list of processes.',
        'In PowerShell, the pipe carries objects: here, the lines of the file, filtered by Select-String.',
      ],
    },
    tee: {
      syntax: 'command | tee file',
      summary: 'Write to a file AND show on screen',
      errors: [],
      examples: [
        'Shows the output on screen AND writes it to liste.txt, like a T-shaped pipe fitting in plumbing.',
        '-a appends to the file instead of overwriting it.',
        'The PowerShell equivalent of tee.',
      ],
    },
    redirect_stderr: {
      syntax: 'command 2> file',
      summary: 'Redirect the error output (stderr) to a file',
      errors: ['Windows: $null replaces /dev/null (command 2>$null)'],
      examples: [
        '2> sends the error messages to a file. The normal results, however, stay on screen.',
        '/dev/null is a black hole: the error message disappears.',
        'In PowerShell, $null plays the role of /dev/null.',
      ],
    },
    redirect_stderr_stdout: {
      syntax: 'command > file 2>&1',
      summary: 'Merge stderr into stdout — capture everything in a single file',
      errors: ['PowerShell: *>&1 redirects all the streams to stdout'],
      examples: [
        'Sends the normal output AND the errors to the same file. The order matters: > first, 2>&1 next.',
        'Passes the errors through the pipe, so that they can be filtered like normal text.',
        '*> redirects all the streams of PowerShell (output, errors, warnings) to the file.',
      ],
    },
  },
};

export const archives: CategoryEn = {
  label: 'Archives & Compression',
  ideas: ['Create an archive', 'Extract an archive', 'Compare zip and tar.gz'],
  commands: {
    tar: {
      syntax: 'tar [options] archive.tar.gz files',
      summary: 'Create or extract a tar archive',
      errors: ['Mixing up -c (create) and -x (extract)', 'Forgetting -z for gzip'],
      examples: [
        'Creates (c) a compressed (z) archive in the file (f) sauvegarde.tar.gz, with the Documents folder.',
        'Lists (t) the contents of the archive without extracting it.',
        'Extracts (x) the archive into the current folder. Windows 10 and 11 include tar too.',
      ],
    },
    zip_unzip: {
      syntax: 'zip archive.zip files | zip -r archive.zip folder | unzip archive.zip',
      summary: 'Create or extract a zip archive',
      errors: ['Forgetting -r for a folder'],
      examples: [
        '-r includes the folder and all its contents in the archive.',
        'For a single file, no need for -r.',
        '-l shows what the archive contains, without extracting anything.',
        '-d chooses the folder to extract into. It is created if it does not exist.',
        'Extracts the archive into the current folder.',
        'Creates a .zip archive with the Documents folder.',
        'Extracts the archive into the extrait folder.',
      ],
    },
  },
};
