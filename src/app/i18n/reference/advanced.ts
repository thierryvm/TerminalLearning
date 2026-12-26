import type { CategoryEn } from './types';

export const variables: CategoryEn = {
  label: 'Variables & Scripts',
  ideas: [
    'Create and read an environment variable',
    'Show the $PATH',
    'Make a script executable and run it',
    'List the scheduled cron jobs',
  ],
  commands: {
    export: {
      syntax: 'export VAR=value',
      summary: 'Set an environment variable (a key/value pair read by programs)',
      errors: [
        'Temporary: lost when the terminal is closed — make it permanent in ~/.bashrc / ~/.zshrc',
        'No spaces around the = in bash (VAR=value, not VAR = value)',
      ],
      examples: [
        'Creates an environment variable, passed on to the programs started from this terminal. No space around the =.',
        'Adds a folder to the PATH, the list of folders where the shell looks for commands. $PATH at the start keeps the folders already there.',
        'Checks the value of the variable.',
        'Creates an environment variable for this PowerShell session. Here, spaces around the = are allowed.',
        'Adds a folder to the PATH. On Windows, the folders are separated by a semicolon (;), not by a colon (:).',
      ],
    },
    env: {
      summary: 'List all the active environment variables',
      errors: [],
      examples: [
        'Lists all the environment variables and their value.',
        'Keeps only the lines that mention HOME.',
        'Lists all the environment variables: PowerShell presents them as a drive named Env:.',
        'Shows a single variable.',
      ],
    },
    source: {
      syntax: 'source config-file',
      summary: 'Reload a shell configuration file without restarting the terminal',
      errors: ['Config file depending on the shell: ~/.bashrc (bash), ~/.zshrc (zsh), $PROFILE (PowerShell)'],
      examples: [
        'Reads your configuration again in the current terminal: an alias or a variable you have just added applies straight away, without reopening the terminal.',
        'The dot followed by a space is a shortcut for source.',
        'The same for zsh, the default shell of macOS.',
        'Tells whether your PowerShell profile exists (True or False). If it does, . $PROFILE reads it again, like source ~/.bashrc.',
      ],
    },
    run_script: {
      summary: 'Make a bash script executable and run it (shebang #!/bin/bash on the 1st line)',
      errors: [
        'Forgetting chmod +x: "Permission denied"',
        'Forgetting the ./: for safety, the shell does not look in the current directory',
      ],
      examples: [
        'The script of the example is in the projets folder.',
        'Gives the script the execute permission. Once is enough.',
        'Runs the script in the current folder. The ./ is required: for safety, the shell does not look for commands in the current folder.',
        'Runs the script with bash, even without the execute permission.',
        'Creates a small PowerShell script: Windows scripts end with .ps1.',
        'A new PC refuses scripts. This command allows yours, once and for all.',
        'Runs the script.',
      ],
    },
    crontab: {
      syntax: 'crontab -l | crontab -e | crontab -r',
      summary: 'Schedule recurring jobs with cron (Windows equivalent: Task Scheduler)',
      errors: [
        'crontab -r deletes ALL the jobs (no confirmation)',
        'Check the syntax on crontab.guru before production',
        'cron does not read your .bashrc and knows only a short PATH: write the full path of the commands and of the files',
      ],
      examples: [
        'Lists your scheduled jobs.',
        'Opens the editor to add a job. A line such as 0 8 * * * ~/sauvegarde.sh runs the script every day at 8 am. The first five fields: minute, hour, day of the month, month, day of the week. */15 in the first one means every 15 minutes.',
        'Copies your jobs into a file before you change them. To put them back: crontab cron-sauvegarde.txt.',
        'Lists the scheduled tasks of Windows, the equivalent of cron.',
      ],
    },
    printenv: {
      syntax: 'printenv [NAME]',
      summary: 'Show the value of one or all of the environment variables',
      errors: ["Windows: use $env:NAME or [Environment]::GetEnvironmentVariable('NAME')"],
      examples: [
        'Lists all the environment variables.',
        'Shows a single variable. Here, no $ in front of the name.',
      ],
    },
  },
};

export const reseau: CategoryEn = {
  label: 'Network & SSH',
  ideas: [
    'Test connectivity to a host',
    'Query an API with curl',
    'Resolve a domain name',
    'Generate an SSH key pair',
  ],
  commands: {
    ping: {
      syntax: 'ping host',
      summary: 'Test whether a host can be reached and measure the latency (ICMP packets)',
      errors: [
        'Linux/macOS ping continuously (Ctrl+C to stop) — use -c N to limit it',
        'Windows: -n N (not -c). Windows sends 4 packets by default',
      ],
      examples: [
        'Sends 4 packets and measures the response time. Without -c, Linux and macOS carry on until Ctrl+C.',
        'You can ping an IP address directly. If the IP answers but not the domain name, the problem comes from DNS.',
        'Windows sends 4 packets by default, then stops.',
        'On Windows, -n chooses the number of packets (and not -c).',
      ],
    },
    curl: {
      summary: 'Send HTTP/HTTPS requests (test APIs, debug endpoints)',
      errors: [
        'Windows PowerShell 5.1: there, curl is an alias for Invoke-WebRequest (type curl.exe for the real curl); PowerShell 7 runs curl.exe directly',
        'Forgetting -L to follow redirects',
      ],
      examples: [
        'Downloads the response of an address and shows it in the terminal.',
        '-I only asks for the headers of the response: status code, content type, size.',
        '-o saves the response in a file and -L follows redirects.',
        'The equivalent PowerShell command, which returns an object with the status code, the headers and the content.',
      ],
    },
    wget: {
      summary: 'Download files from the web (resumes interrupted downloads)',
      errors: ['wget is not preinstalled on macOS (brew install wget) nor on Windows (use Invoke-WebRequest / iwr)'],
      examples: [
        'Downloads the file into the current folder.',
        '-O chooses the name of the saved file.',
        '-c resumes an interrupted download instead of starting all over again.',
        'macOS does not have wget by default: curl -O downloads the file under its original name.',
        '-OutFile saves the file. Without it, the response is only shown.',
      ],
    },
    dns: {
      syntax: 'nslookup domain | dig domain',
      summary: 'Resolve a domain name into an IP address (DNS troubleshooting)',
      errors: ['nslookup everywhere; dig on Linux/macOS (Chocolatey on Windows); Resolve-DnsName native to PowerShell'],
      examples: [
        'Asks your DNS server for the IP address that matches the domain name.',
        'Short answer: only the IP addresses.',
        'Asks a specific DNS server (here Cloudflare\'s), to compare with yours.',
        'The PowerShell equivalent, more detailed than nslookup.',
      ],
    },
    ssh: {
      syntax: 'ssh user@host',
      summary: 'Connect to a remote server over an encrypted link (OpenSSH native on Win10+)',
      errors: [
        'Prefer ed25519 to rsa for new keys',
        'Never share the private key (~/.ssh/id_ed25519) — only the .pub goes onto servers',
      ],
      examples: [
        'Opens a session on a remote machine, as the user named user. Type exit to come back.',
        '-p (lower case) chooses the port, when the server does not listen on the usual port 22.',
        'Creates a key pair. The private key never leaves your machine; the public key (.pub) goes onto the servers.',
        'Puts your public key on the server: you will then connect to it without a password.',
      ],
    },
    scp: {
      syntax: 'scp source user@host:destination',
      summary: 'Copy files between machines over SSH (scp native on Win10+)',
      errors: [
        'Upper-case -P for scp (port), lower-case -p for ssh — a historical asymmetry',
        'For large volumes or recurring transfers, prefer rsync -avz',
      ],
      examples: [
        'Copies a file to a remote machine. The colon (:) separates the name of the server from the path on that server.',
        '-r copies a whole folder.',
        '-P (upper case) chooses the port, whereas ssh uses lower-case -p.',
        'The other way round: fetches a remote file into the current folder (.).',
      ],
    },
    ip: {
      summary: 'Read the addresses of the machine and its gateway',
      errors: [
        'Giving 127.0.0.1 to a colleague: this address always means the machine you are on.',
        'Forgetting the VPN: a machine plugged into two networks has two addresses.',
      ],
      examples: [
        'One line per interface: its name, its state and its address. Without -br, the full detail.',
        'The known paths. The line that starts with default via gives the gateway, often your router.',
        'The macOS equivalent: the address follows the word inet.',
        'The Windows equivalent: address, mask and gateway of each interface.',
      ],
    },
    ssh_keyscan: {
      syntax: 'ssh-keyscan [-t type] server',
      summary: 'Copy the public key that an SSH server shows',
      errors: ['Trusting the key without comparing it: ssh-keyscan brings back what the server claims to be. Compare the fingerprint with one received another way.'],
      examples: [
        'Copies the key of the server into a file, without logging in. The line that starts with # stays on the screen.',
        'Shows the fingerprint of this key, to compare with the one the administrator gave you.',
      ],
    },
    ufw: {
      summary: 'Set the firewall: which ports the outside can reach',
      errors: [
        'Turning on the firewall of a remote server without having allowed SSH: you end up outside.',
        'Opening a port "just to test", then forgetting it.',
        'macOS has no ufw: its firewall is set in System Settings > Network > Firewall.',
      ],
      examples: [
        'Says whether the firewall is on, and with which rules.',
        'Lets SSH in. Do it before turning on the firewall of a remote server.',
        'Turns on the firewall: whatever is not allowed is refused on the way in.',
        'Creates a Windows rule that blocks the inbound connections on port 8080.',
      ],
    },
    nmcli: {
      summary: 'Cut the network of your machine, or turn it back on',
      errors: [
        'Cutting the network of a remote server: you lose control, and someone has to turn it back on at the machine itself.',
        'Turning the Wi-Fi off and forgetting the cable: the machine is still connected. nmcli networking off cuts both.',
        'Thinking it is enough after a break-in: the intruder is still in the machine, waiting for the network to come back.',
      ],
      examples: [
        'Each network card, with its state: connected, disconnected or unmanaged.',
        'Cuts everything, Wi-Fi and cable. With on, everything comes back.',
        'The name of each card is on the Device line. The Wi-Fi is often en0.',
        'Turns the Wi-Fi off. With on, it comes back. A cable is unplugged by hand.',
        'Each network card, with its name and its state: Up when it is on.',
        'Turns this card off, after a confirmation. Enable-NetAdapter turns it back on. It needs an administrator window.',
      ],
    },
    ss: {
      summary: 'See the open ports and the current connections',
      errors: [
        'Reading 0.0.0.0 as an address: it means "every network card", so visible from outside. 127.0.0.1 is visible only from the machine.',
        'Forgetting sudo with -p: the programs of the other accounts are not named.',
        'netstat is the old command: it is no longer installed by default on Linux.',
      ],
      examples: [
        'The TCP ports (-t) waiting for a connection (-l), as numbers (-n).',
        '-p adds the program and its number (pid): who opened this port?',
        'The waiting ports on Windows. OwningProcess is the number of the program.',
        'The classic Windows command: the last number is that of the program using port 3000.',
      ],
    },
    lsof: {
      summary: 'Find the program that uses a port',
      errors: [
        'Running lsof without -i: the list holds thousands of files.',
        'Believing nothing listens when nothing is shown: without sudo, lsof shows only your programs.',
      ],
      examples: [
        'The program using port 3000, with its number (PID). Useful when a server refuses to start.',
        'Every waiting TCP port. -P and -n keep numbers instead of names.',
      ],
    },
  },
};

export const git: CategoryEn = {
  label: 'Git Fundamentals',
  ideas: [
    'Initialise a repository and make a first commit',
    'Configure your Git identity',
    'Check the status and the history',
    'Create a branch and merge it',
  ],
  commands: {
    git_init: {
      syntax: 'git init [path]',
      summary: 'Initialise a new Git repository',
      errors: ['Running git init in the wrong folder (check with pwd)'],
      examples: [
        'Turns the current folder into a Git repository: a hidden .git folder appears to store the history.',
        'Creates the mon-projet folder and initialises it directly.',
      ],
    },
    git_config: {
      syntax: 'git config [--global] key value',
      summary: 'Configure Git (identity, preferences)',
      errors: ['Forgetting --global → config limited to the current repository'],
      examples: [
        'Your name, written in each of your commits. --global: valid for all your repositories.',
        'Your address, written in each commit. On GitHub, it links your commits to your account.',
        'Shows the active configuration.',
      ],
    },
    git_add: {
      syntax: 'git add <files> | git add -A | git add -u | git add -p',
      summary: 'Stage changes for the next commit',
      errors: ['git add . stages EVERYTHING — check git status first'],
      examples: [
        'Puts the file in the staging area: it will be part of the next commit.',
        'Stages all the changes in the current folder. Check with git status first to see what will be included.',
        'Stages the whole repository: modified, new and deleted files, even outside the current folder.',
        'Stages the files Git already tracks, modified or deleted. New files are left aside.',
        'Shows each change and asks which ones to stage: y for yes, n for no, q to stop.',
        'Undoes a git add: the file leaves the staging area, its changes stay.',
      ],
    },
    git_commit: {
      summary: 'Record a snapshot of the staged files',
      errors: ['Commit without a git add beforehand → nothing is recorded', 'Empty or non-descriptive message'],
      examples: [
        'Records the staged changes, with a message that says what changes.',
        '-a first stages the files that are already tracked and modified. New files, however, always need a git add.',
      ],
    },
    git_status: {
      summary: 'Show the state of the repository (modified and staged files)',
      errors: [],
      examples: [
        'Shows your branch and the state of the files: modified, staged for the commit, or not tracked yet.',
        'Short version: one line per file (M modified, A added, ?? not tracked).',
      ],
    },
    git_log: {
      summary: 'Show the commit history',
      errors: ['Long output: type q to quit the pager'],
      examples: [
        'The full history of the commits, from the most recent to the oldest. q to quit.',
        'One commit per line: short hash and message.',
        'Draws all the branches and their merges.',
      ],
    },
    git_diff: {
      summary: 'Compare changes (working dir, index, commits)',
      errors: ['git diff on its own does NOT show the files already staged (use --staged)'],
      examples: [
        'The changes not yet staged with git add.',
        'The staged changes, those that will go into the next commit.',
        'Compares two branches.',
      ],
    },
    gitignore: {
      syntax: '# one pattern per line in the .gitignore file',
      summary: 'Exclude files from Git tracking',
      errors: ['.gitignore does NOT affect files that are already tracked (git rm --cached first)'],
      examples: [
        'Adds a rule to the .gitignore file: Git will ignore the whole node_modules folder.',
        '* stands for any text: all the files that end with .log are ignored.',
        'Shows the rules: one per line.',
        'Shows the rules: one per line.',
      ],
    },
    git_branch: {
      syntax: 'git branch [-a] [-m] [-d] [name]',
      summary: 'List, create or delete branches',
      errors: ['git branch creates the branch but does not switch to it (git switch / checkout)'],
      examples: [
        'Lists the branches; the star marks the one you are on.',
        'Creates the branch, without moving you to it.',
        'Switches to the branch.',
        'Creates the branch and switches to it in a single command.',
        '-a also lists the branches of the remote repository, shown as remotes/origin/…',
        '-m renames a branch: the old name, then the new one. With a single name, the current branch is the one that changes.',
        '-d deletes a branch that is already merged. Git refuses if work would be lost; -D forces the deletion.',
      ],
    },
    git_merge: {
      syntax: 'git merge <branch>',
      summary: 'Merge a branch into the current branch',
      errors: ['Merge conflicts: resolve, git add, then git commit'],
      examples: [
        'Brings the commits of feature/login into your current branch.',
        'Always creates a merge commit, even when Git could simply move your branch forward: the history keeps a trace of the branch.',
      ],
    },
  },
};

export const githubCollaboration: CategoryEn = {
  label: 'GitHub & Collaboration',
  ideas: [
    'Link a local repository to GitHub',
    'Push and pull changes',
    'Clone an existing repository',
    'Rebase a branch onto main',
  ],
  commands: {
    git_remote: {
      syntax: 'git remote [add <name> <url>]',
      summary: 'Manage remote repositories (remotes)',
      errors: ['Mixing up the name of the remote (origin) and the name of the branch (main)'],
      examples: [
        'Lists the remote repositories and their addresses.',
        'Links your repository to another remote repository, under the name upstream. The first one is usually called origin.',
      ],
    },
    git_push: {
      syntax: 'git push [remote] [branch]',
      summary: 'Send the local commits to the remote repository',
      errors: ['First push: use -u to link the local branch to the remote'],
      examples: [
        'First push: publishes the main branch and links it to origin. After that, git push is enough.',
        'Sends your new commits to the linked remote branch.',
      ],
    },
    git_pull: {
      syntax: 'git pull [--rebase] [remote] [branch]',
      summary: 'Fetch AND merge the remote changes',
      errors: ['git pull = git fetch + git merge — can create conflicts'],
      examples: [
        'Fetches the new commits of the remote repository and merges them into your branch.',
        'Specifies the remote repository and the branch to fetch.',
        'Puts your commits after those of the remote repository, instead of creating a merge commit.',
        'Refuses to merge if the two histories have diverged: nothing changes unless you decide it.',
      ],
    },
    git_fetch: {
      summary: 'Fetch the remote changes WITHOUT merging them',
      errors: ['Unlike pull, fetch does not change your working branch'],
      examples: [
        'Downloads what is new in the remote repository without touching your files: you then decide what to merge.',
        'Specifies the remote repository to query.',
      ],
    },
    git_clone: {
      syntax: 'git clone [-b branch] <url> [folder]',
      summary: 'Clone a remote repository locally',
      errors: ['HTTPS vs SSH: cloning over SSH needs a configured key'],
      examples: [
        'Copies the whole repository, with all its history, into a new mon-projet folder.',
        'The same over SSH, here for the site repository: you need an SSH key added to your GitHub account.',
        'The last word chooses the name of the folder that is created.',
        '-b puts you straight on the develop branch.',
        'Downloads the last commit only: much faster for a big repository, but without its history.',
      ],
    },
    git_rebase: {
      syntax: 'git rebase <branch>',
      summary: 'Reapply commits on another base (linear history)',
      errors: ['Never rebase a branch that is already shared or pushed publicly'],
      examples: [
        'Replays your commits on top of the latest version of main, for a linear history.',
        'Interactive mode: reorders, merges or rewords your last 3 commits.',
      ],
    },
    git_cherry_pick: {
      summary: 'Reapply one particular commit on the current branch',
      errors: [
        'Get the hash with git log --oneline',
        'Can create a conflict if the commit touches lines that have already been changed',
      ],
      examples: [
        'Copies a single commit, identified by its hash (git log --oneline), into your current branch.',
        'Copies a series of commits. Careful: the first one of the range (a1b2c3d) is not included.',
      ],
    },
  },
};
