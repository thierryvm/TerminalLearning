/** Module « Git Fondamentaux » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';
import { MISSION_GIT_EN } from './missions-3';

/** PowerShell variant of a Git session: same commands and output, PS> prompt. */
const ps = (session: string): string => session.replace(/^\$ /gm, 'PS> ');

const UNDO_RESET =
  '# A commit made too fast (-q: without the summary)\n$ git commit -q -am "docs: précise le README"\n\n# --soft: undoes the commit, the change stays staged\n$ git reset --soft HEAD~1\n$ git status -s\nM  README.md\n\n# --mixed (the default): unstages it too\n$ git reset\nUnstaged changes after reset:\nM\tREADME.md\n\n# --hard: puts everything back as in the last commit, changes included\n$ git reset --hard\nHEAD is now at a3f8c12 feat: premier commit du projet';

const STASH_BASICS =
  '# Work in progress on README.md: put it aside\n$ git stash\nSaved working directory and index state WIP on main: a3f8c12 feat: premier commit du projet\n$ git status\nOn branch main\nnothing to commit, working tree clean\n\n# The stash (the most recent entry is stash@{0})\n$ git stash list\nstash@{0}: WIP on main: a3f8c12 feat: premier commit du projet\n\n# Take the work back and empty the stash\n$ git stash pop\nOn branch main\nChanges not staged for commit:\n\tmodified:   README.md\n# (then "Dropped refs/stash@{0}" and the id of the entry)';

const STASH_MORE =
  '# Name the entry: useful when the stash holds several\n$ git stash -m "wip: section contact"\nSaved working directory and index state On main: wip: section contact\n$ git stash list\nstash@{0}: On main: wip: section contact\n\n# apply: reapply and KEEP the entry\n$ git stash apply\nOn branch main\n\tmodified:   README.md\n\n# drop: delete the entry you no longer need\n$ git stash drop\nDropped refs/stash@{0}';

const HISTORY_SEARCH =
  '# Find a commit by a word of its message, on every branch\n$ git log --oneline --all --grep contact\nb7e2d45 (feature/contact) feat(contact): ajoute la page contact.html\n\n# The files touched and the number of lines, without the full diff\n$ git log --stat -1 feature/contact\ncommit b7e2d451c8f3a90e6d2b47c5f18a3e9d0b6c742e (feature/contact)\n contact.html | 1 +\n 1 file changed, 1 insertion(+)\n\n# -p: each commit with its diff (here, the last one of feature/contact)\n$ git log -p -1 feature/contact\ncommit b7e2d451c8f3a90e6d2b47c5f18a3e9d0b6c742e (feature/contact)\n+<h2>contact</h2>';

export const GIT_EN: ModuleBody = {
  description: 'Master version control with Git — the essential tool of every professional developer',
  lessons: {
    'git-init': {
      description: 'Create your first Git repository and understand its internal structure',
      blocks: [
        {
          content:
            'Git keeps the history of a project. The folder it follows is called a **repository**, and each saved version a **commit**: a photo of your files at a given moment. Every developer has a complete copy of this history. It is the #1 tool in every professional environment — mastering Git is non-negotiable.',
        },
        {
          content:
            '# Create a repository in a new folder\n$ git init essai\nInitialized empty Git repository in /home/user/essai/.git/\n$ cd essai\n\n# Running git init again in an existing repository breaks nothing\n$ git init\nReinitialized existing Git repository in /home/user/essai/.git/',
          label: 'git init',
          contentByEnv: {
            macos: '# Create a repository in a new folder\n$ git init essai\nInitialized empty Git repository in /Users/user/essai/.git/\n$ cd essai\n\n# Running git init again in an existing repository breaks nothing\n$ git init\nReinitialized existing Git repository in /Users/user/essai/.git/',
            windows:
              '# Same command in PowerShell (Git writes paths with /)\nPS> git init essai\nInitialized empty Git repository in C:/Users/user/essai/.git/\nPS> cd essai\n\n# Without a name, git init acts in the folder where you are\nPS> git init\nReinitialized existing Git repository in C:/Users/user/essai/.git/',
          },
        },
        {
          content:
            'The `.git/` folder holds the whole history of the project: commits, branches, configuration. **Never delete this folder** — it is the complete memory of the repository.',
          contentByEnv: {
            windows:
              'On Windows, `.git/` is a hidden folder. In File Explorer, turn on "Hidden items" to see it. In PowerShell: `ls -Force` or `Get-ChildItem -Force`.',
          },
        },
        {
          content:
            'Pro convention: always initialise a git repository right at the start of a project, even when working alone. The history is invaluable for understanding why a decision was made — even months later.',
        },
      ],
      exercise: {
        instruction: 'Start a project like a developer: create its folder, go into it, then turn it into a Git repository.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage:
          'Your first Git repository is ready, in its own folder. Git created the hidden folder `.git` there: it is the repository itself. Deleting it would erase the whole history, never your files.',
        steps: [
          {
            instruction: 'Create a folder named `mon-projet`.',
            hint: 'The command that creates a folder, seen in the Files module.',
          },
          {
            instruction: 'Go into this folder.',
            hint: 'The command that changes folder, seen in the Navigation module.',
          },
          {
            instruction: 'Turn this folder into a repository: Git will create the hidden folder `.git` in it, where it will keep all the history.',
            hint: 'In the theory, the command is followed by the name of a folder. Here, you are already in it: no name is needed.',
          },
        ],
      },
    },
    'git-config': {
      description: 'Set your name and email before your first commit',
      blocks: [
        {
          content:
            'Before you start committing, Git needs to know who you are. This identity is attached to every commit — it is visible in the history and on GitHub. In this terminal, `git config --list` also shows settings already made; on a new computer, the list may be shorter.',
        },
        {
          content:
            '# Global configuration (for all your projects)\n$ git config --global user.name "Votre Nom"\n$ git config --global user.email "vous@example.com"\n\n# Check the configuration\n$ git config --list\nuser.name=Votre Nom\nuser.email=vous@example.com\ncore.editor=nano\ninit.defaultBranch=main',
          label: 'git configuration (Linux/macOS/Windows)',
        },
        {
          content:
            '# Set the default editor\n$ git config --global core.editor "code --wait"   # VS Code\n$ git config --global core.editor "nano"          # Nano\n$ git config --global core.editor "vim"           # Vim\n\n# Set the default branch\n$ git config --global init.defaultBranch main',
          label: 'Advanced configuration',
        },
        {
          content:
            '`--global` configures Git for all your projects (file `~/.gitconfig`). Without this flag, the configuration applies only to the current repository (file `.git/config`). Use `--local` to override it per project.',
          contentByEnv: {
            windows:
              'On Windows, the global configuration file is in `C:\\Users\\VotreNom\\.gitconfig`. You can also use `git config --list --show-origin` to see where each setting comes from.',
          },
        },
        {
          content:
            'At work, you will often use a global configuration for your personal account and a local configuration per project (work email vs personal one). `git config --list --show-origin` shows you exactly which config is active.',
        },
      ],
      exercise: {
        instruction: 'Introduce yourself to Git: give it your name and your email, then check what it has kept.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        steps: [
          {
            instruction: 'Give Git the name that will sign your commits, for all your projects.',
            hint: 'The command of the lesson, the option that applies to all projects, the `user.name` setting, then your name in quotes.',
          },
          {
            instruction: 'Give it your email address too (a made-up address is fine here).',
            hint: 'The same command: only the setting changes, with `user.email`.',
          },
          {
            instruction: 'Check: display all your settings.',
            hint: 'The command of the lesson, with the option that asks for a list.',
          },
        ],
        successMessage:
          'Your Git configuration is visible. Name and email are the two essential settings before the first commit.',
      },
    },
    'git-add-commit': {
      description: 'Understand the staging area and create your first commits',
      blocks: [
        {
          content:
            'Git uses a system of three areas: the **working directory** (your files), the **staging area** (the changes ready to be committed) and the **repository** (the permanent history). This architecture gives precise control over what gets recorded.',
        },
        {
          content:
            '# See the current state\n$ git status\nOn branch main\n\nNo commits yet\n\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n\t.gitignore\n\tREADME.md\n\tindex.html\n\tscript.sh\n\nnothing added to commit but untracked files present (use "git add" to track)\n\n# Add a specific file (git add prints nothing when all goes well)\n$ git add README.md\n\n# Add all the files of the current directory\n$ git add .\n\n# Add interactively (fine-grained selection)\n$ git add -p',
          label: 'Staging (Linux/macOS/Windows)',
        },
        {
          content:
            '# Stage all the files, then create the first commit\n$ git add .\n$ git commit -m "feat: ajouter la page d\'accueil"\n[main (root-commit) a3f8c12] feat: ajouter la page d\'accueil\n 4 files changed, 20 insertions(+)\n create mode 100644 .gitignore\n create mode 100644 README.md\n create mode 100644 index.html\n create mode 100755 script.sh\n\n# Commit with a title + a description\n$ git commit -m "feat: authentification utilisateur" -m "Ajoute login/logout avec JWT et refresh token automatique"',
          label: 'Create a commit',
        },
        {
          content:
            'Commit message convention (Conventional Commits): `type(scope): description`. Common types: `feat` (new feature), `fix` (bug), `refactor`, `test`, `docs`, `chore`. This convention is standard in professional teams — read the commits of open source projects to get a feel for it.',
        },
        {
          content:
            '`git add .` adds EVERYTHING — including `.env` files, API keys and passwords. Always set up a `.gitignore` BEFORE running `git add .` so that you do not expose secrets.',
        },
        {
          content:
            '`git add -p` ("patch mode") lets you select individual hunks inside a single file. Essential for making clean, atomic commits — each commit = one precise topic.',
        },
      ],
      exercise: {
        instruction: 'Make the first commit of the project: look at what Git sees, stage the files, then record them.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage:
          'First commit recorded! Notice that `.env` is not part of it: the `.gitignore` set it aside as soon as you ran `git add .`. `git log --oneline` now shows your commit.',
        steps: [
          {
            instruction: 'Ask Git for the state of the repository: it lists files that it does not track yet (“Untracked files”).',
            hint: 'The first command of the theory. Its second word is the English for the state of something.',
          },
          {
            instruction: 'Stage all the files at once for the next commit.',
            hint: 'The theory stages a single file, then the whole directory. The current directory is written with a dot.',
          },
          {
            instruction: 'Record them in a first commit, with a message of your choice.',
            hint: 'The command that records, the `-m` option, then your message in quotes.',
          },
        ],
      },
    },
    'git-status-log': {
      description: 'Inspect the current state and browse the commit history',
      blocks: [
        {
          content:
            '`git status` and `git log` are your eyes in Git. Status tells you where you are right now; log tells you the story of the project. You will use them dozens of times a day at work.',
        },
        {
          content:
            '# Modify a tracked file, then create a new one\n$ echo "<p>Bienvenue</p>" >> index.html\n$ touch style.css\n\n# State of the working directory\n$ git status\nOn branch main\nChanges not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n\tmodified:   index.html\n\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n\tstyle.css\n\nno changes added to commit (use "git add" and/or "git commit -a")\n\n# Short version: one line per file (M modified, ?? untracked)\n$ git status -s\n M index.html\n?? style.css',
          contentByEnv: {
            windows: '# Modify a tracked file, then create a new one\n$ echo "<p>Bienvenue</p>" >> index.html\n$ New-Item style.css\n\n# State of the working directory\n$ git status\nOn branch main\nChanges not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n  (use "git restore <file>..." to discard changes in working directory)\n\tmodified:   index.html\n\nUntracked files:\n  (use "git add <file>..." to include in what will be committed)\n\tstyle.css\n\nno changes added to commit (use "git add" and/or "git commit -a")\n\n# Short version: one line per file (M modified, ?? untracked)\n$ git status -s\n M index.html\n?? style.css',
          },
          label: 'git status',
        },
        {
          content:
            '# Full history\n$ git log\ncommit a3f8c12 (HEAD -> main)\nAuthor: Vous <vous@example.com>\nDate:   Mon Apr 11 2026\n\n    feat: ajouter la page d\'accueil\n\n# Short format (used a lot in practice)\n$ git log --oneline\na3f8c12 feat: ajouter la page d\'accueil\nb2e9d01 chore: initialisation du projet\n\n# With the graph of branches\n$ git log --oneline --graph --all',
          label: 'git log',
        },
        {
          content:
            '# See a specific commit in detail\n$ git show a3f8c12\n\n# See the commits of one author\n$ git log --author="Votre Nom"\n\n# Search in the commit messages\n$ git log --grep="feat"\n\n# See the files changed by each commit\n$ git log --stat',
          label: 'Advanced git log',
        },
        {
          content:
            '`git log --oneline --graph --all --decorate` is the reference command for viewing the complete state of a repository with all its branches. Create an alias: `git config --global alias.lg "log --oneline --graph --all --decorate"`',
        },
      ],
      exercise: {
        instruction: 'You come back to a project after a few days. Take stock: where does the repository stand, and what does its history tell?',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        steps: [
          {
            instruction: 'Ask Git for the state of the repository: the current branch, and whether changes are left to record.',
            hint: 'The first of the two commands of the lesson: its name is about the state of things.',
          },
          {
            instruction: 'Display the history in its short version: a single line per commit.',
            hint: 'The second command of the lesson, with the option that says one line.',
          },
        ],
        successMessage:
          'You can read the state of your repository. git status will be the command you use most, day to day.',
      },
    },
    'git-diff-gitignore': {
      description: 'View the differences and exclude the files that do not belong',
      blocks: [
        {
          content:
            '`git diff` shows exactly what has changed in your files. `.gitignore` tells Git which files to ignore — environment variables, dependencies, build files. These two tools are essential for clean commits.',
        },
        {
          content:
            '# See the unstaged changes\n$ git diff\ndiff --git a/README.md b/README.md\nindex 7d825c5..6827029 100644\n--- a/README.md\n+++ b/README.md\n@@ -1,6 +1,6 @@\n # Mes Projets\n \n-Bienvenue dans mon répertoire de projets.\n+Bienvenue dans mon répertoire de projets Git.\n \n ## Projets actuels\n - script.sh : Script de démonstration\n\n# See the staged changes (before the commit)\n$ git diff --staged\n\n# Compare two branches (a brand-new branch: no difference, so nothing is displayed)\n$ git branch feature/login\n$ git diff main feature/login',
          label: 'git diff',
        },
        {
          content:
            '# Example of a .gitignore for a Node.js project\nnode_modules/\ndist/\nbuild/\n\n# Sensitive files — NEVER commit\n.env\n.env.local\n.env.*.local\n*.key\n*.pem\n\n# OS & IDE\n.DS_Store\nThumbs.db\n.vscode/settings.json\n.idea/\n\n# Logs\n*.log\nnpm-debug.log*',
          label: '.gitignore — reference file',
        },
        {
          content:
            '# Check whether a file is ignored, and by which line of the .gitignore\n$ git check-ignore -v .env\n.gitignore:2:.env\t.env\n\n# Git refuses to add an ignored file\n$ git add .env\nThe following paths are ignored by one of your .gitignore files:\n.env\nhint: Use -f if you really want to add them.\nhint: Disable this message with "git config set advice.addIgnoredFile false"\n\n# git add --force would override this: to be avoided for a secrets file\n\n# Use github.com/github/gitignore for templates\n# E.g. gitignore for Node, Python, Rust, etc.',
          label: 'Checking and debugging',
        },
        {
          content:
            'A `.gitignore` added after files have already been committed does NOT remove them from the history. And if Git already tracks a file, `.gitignore` changes nothing for it: `git rm --cached config.ini` stops tracking it without erasing it from the disk, then record this change with a commit. To remove secrets that are already committed, use `git filter-repo` or contact GitHub Support — and consider the secrets compromised.',
        },
        {
          content:
            'Always create your `.gitignore` BEFORE the first `git add`. GitHub offers ready-to-use templates for each language at `github.com/github/gitignore`.',
        },
      ],
      exercise: {
        instruction: 'Follow a change to `README.md` up to the commit, looking at the diff at each step.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage:
          'You can read a diff, and you know where it looks: `git diff` compares your files with the staging area, `git diff --staged` compares the staging area with the last commit. After the commit, both are empty.',
        steps: [
          {
            instruction: 'A file has changed since the last commit. Display what changed: in red (-) the line removed, in green (+) the line added.',
            hint: 'The command of the lesson, on its own: it compares your files with the last commit.',
          },
          {
            instruction: 'Stage this file for the next commit.',
            hint: 'The command that stages a file, seen in the lesson on the first commit, then its name.',
          },
          {
            instruction: 'The simple comparison displays nothing any more. Display what the next commit is going to record.',
            hint: 'The same comparison, with the option that looks at the staging area.',
          },
          {
            instruction: 'Record the change, with a message of your choice.',
            hint: 'The command that records, the `-m` option, then your message in quotes.',
          },
        ],
      },
    },
    'git-undo': {
      description: 'Unstage a file, throw away a change or undo a local commit',
      blocks: [
        {
          content:
            'Everyone makes mistakes: a file staged by accident, a botched change, a commit made too fast. Git can undo almost anything, as long as you pick the right tool. `git restore` works on **files**, `git reset` moves the **branch** back to an earlier commit.',
        },
        {
          content: '# You change index.html, and you stage it by mistake\n$ echo "<p>Oups</p>" >> index.html\n$ git add index.html\n$ git status -s\n M README.md\nM  index.html\n\n# Take it out of the staging area: the file keeps its change\n$ git restore --staged index.html\n$ git status -s\n M README.md\n M index.html\n\n# Throw the change away: the file goes back to the last commit\n$ git restore index.html\n$ git status -s\n M README.md',
          label: 'git restore — undo on files',
          contentByEnv: { windows: '# You change index.html, and you stage it by mistake\nPS> echo "<p>Oups</p>" >> index.html\nPS> git add index.html\nPS> git status -s\n M README.md\nM  index.html\n\n# Take it out of the staging area: the file keeps its change\nPS> git restore --staged index.html\nPS> git status -s\n M README.md\n M index.html\n\n# Throw the change away: the file goes back to the last commit\nPS> git restore index.html\nPS> git status -s\n M README.md' },
        },
        {
          content: UNDO_RESET,
          label: 'git reset — go back',
          contentByEnv: { windows: ps(UNDO_RESET) },
        },
        {
          content:
            '`HEAD` is the commit you are on, the last one of your branch. `HEAD~1` means "the commit just before". The three modes of `git reset` all move the branch; they differ in what they do with your changes: `--soft` keeps them staged, `--mixed` keeps them in the files, `--hard` erases them.',
        },
        {
          content:
            '`git restore README.md` and `git reset --hard` erase changes Git never recorded: no command brings them back. And do not rewrite a commit already pushed to GitHub: your colleagues may have fetched it. To undo a shared commit, you create an opposite commit with `git revert`.',
        },
        {
          content:
            'Not sure? Read `git status`: it writes the undo command next to each file itself (`use "git restore --staged <file>..." to unstage`). In an old tutorial you will come across `git checkout -- README.md`: it is the old form of `git restore`, from before Git 2.23.',
        },
      ],
      exercise: {
        instruction: '`README.md` was changed by mistake. Stage it, then undo everything, step by step, until the repository is clean again.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage:
          'Clean repository! `git restore --staged` undoes a `git add`, `git restore` undoes a change, and `git reset` undoes commits. Before erasing anything, always ask yourself: is this work saved somewhere?',
        steps: [
          {
            instruction: 'Stage `README.md` for the next commit: it is the mistake you are going to fix.',
            hint: 'The command that puts a file in the staging area, then its name.',
          },
          {
            instruction: 'Take it out of the staging area, without losing its change.',
            hint: 'The theory does it for `index.html`, with an option that names the staging area.',
          },
          {
            instruction: 'Now throw the change away: the file must go back to the last commit.',
            hint: 'The same command, without the option.',
          },
        ],
      },
    },
    'git-branch': {
      description: 'Create, list and manage branches to isolate your work',
      blocks: [
        {
          content:
            'Branches are one of the great strengths of Git. They let you work on a feature or a bug fix in complete isolation, without disturbing the main branch. At work, you almost never work directly on `main`.',
        },
        {
          content:
            "# List the local branches (* = active branch)\n$ git branch\n* main\n  feature/login\n  fix/typo-header\n\n# Create a new branch\n$ git branch feature/panier\n\n# Create it and switch to it straight away (classic method)\n$ git checkout -b feature/paiement\n\n# Modern method (Git 2.23+)\n$ git switch -c feature/recherche\nSwitched to a new branch 'feature/recherche'\n\n# Go back to a branch that already exists (without -c)\n$ git switch main\nSwitched to branch 'main'",
          label: 'Create and list branches (Linux/macOS/Windows)',
        },
        {
          content:
            '# Rename a branch (old name, then new name)\n$ git branch feature/brouillon\n$ git branch -m feature/brouillon feature/cart\n\n# Delete a merged branch\n$ git branch -d feature/login\n\n# Delete an unmerged branch (force)\n$ git branch -D feature/experimental\n\n# List all the branches (local + remote)\n$ git branch -a\n* main\n  feature/login\n  remotes/origin/main\n  remotes/origin/develop',
          label: 'Manage branches',
        },
        {
          content:
            'Naming convention at work: `feature/THI-28-git-modules` (prefix + issue ID + description), `fix/login-redirect`, `hotfix/cve-2026`, `release/v2.0.0`. Every team has its own conventions — check the CONTRIBUTING.md of the project.',
          contentByEnv: {
            windows:
              'All the git branch commands work identically on Windows, macOS and Linux. Git has been designed to be cross-platform from the start.',
          },
        },
        {
          content:
            'The golden rule: **one branch = one topic**. Do not mix a feature and a bugfix on the same branch. Pull Requests will be easier to review and to revert if necessary.',
        },
      ],
      exercise: {
        instruction: 'See a branch isolate your work: create it, commit a file in it, then go back to `main`.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage:
          'feature.txt has disappeared from your folder: it exists only on the `feature/ma-feature` branch. `git switch feature/ma-feature` brings it back. That is the whole point of a branch: working without touching `main`.',
        steps: [
          {
            instruction: 'Create a branch named `feature/ma-feature` and switch to it.',
            hint: 'The theory shows two ways to create and switch at once: the old one with `-b`, the modern one with `-c`.',
          },
          {
            instruction: 'Create a file `feature.txt` on this branch, with the text of your choice.',
            hint: 'The command that displays a text, the text, the redirection symbol, then the name of the file. It all comes from the Redirection module.',
          },
          {
            instruction: 'Stage `feature.txt` for the next commit.',
            hint: 'The command that puts a file in the staging area, then its name.',
          },
          {
            instruction: 'Record it on the branch, with a message of your choice.',
            hint: 'The command that records, the `-m` option, then your message in quotes.',
          },
          {
            instruction: 'Go back to the main branch, `main`, then look at the files: `feature.txt` is not there.',
            hint: 'The command that switches, without the option that creates, then the name of the branch.',
          },
        ],
      },
    },
    'git-merge': {
      description: 'Bring the work of one branch into another and handle conflicts',
      blocks: [
        {
          content:
            'Once your feature is finished, you have to bring it into the main branch. `git merge` merges the history of two branches. It is the last step of the feature branch workflow — before the Pull Request on GitHub.',
        },
        {
          content:
            '# Go back to the target branch\n$ git switch main\n\n# Merge the feature branch\n$ git merge feature/panier\nUpdating a3f8c12..b7e2d45\nFast-forward\n panier.html | 42 ++++++++++++\n 1 file changed, 42 insertions(+)',
          label: 'Fast-forward merge (Linux/macOS/Windows)',
        },
        {
          content:
            '# In case of a conflict (the “conflicts” lesson, further on, solves them step by step):\n$ git merge feature/login\nAuto-merging index.html\nCONFLICT (content): Merge conflict in index.html\nAutomatic merge failed; fix conflicts and then commit the result.\n\n# Open the conflicting file:\n<<<<<<< HEAD\n<title>Mon App</title>\n=======\n<title>Login — Mon App</title>\n>>>>>>> feature/login\n\n# After resolving it by hand:\n$ git add index.html\n$ git commit -m "merge: resolve conflict in index.html"',
          label: 'Resolve a merge conflict',
        },
        {
          content:
            'Two merge strategies: **fast-forward** (if the target branch has not moved on — linear history) and **merge commit** (if the two branches have diverged — keeps a trace of the merge). `git merge --no-ff` forces a merge commit even when a fast-forward is possible.',
        },
        {
          content:
            'In practice, at work, the merge is often done through a Pull Request on GitHub — not directly on the command line. The PR allows a code review before the merge. Understanding `git merge` remains essential for handling conflicts.',
        },
      ],
      exercise: {
        instruction: 'Bring the work of the `feature/ma-feature` branch into `main`, then tidy up the branch that is no longer useful.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage:
          'Merge successful and branch tidied away! `git branch -d` refuses to delete a branch whose work has not been merged yet: it is a safeguard. This is the heart of a professional Git workflow.',
        steps: [
          {
            instruction: 'You are on `main`. Bring the work of `feature/ma-feature` into it. As `main` has not moved in the meantime, Git simply moves forward (“Fast-forward”).',
            hint: 'The command of the lesson, then the name of the branch to bring in.',
          },
          {
            instruction: 'Delete the merged branch. Its work is already in `main`, nothing is lost.',
            hint: 'The branch command, with the option that deletes (the lowercase one, the careful one), then the name.',
          },
        ],
      },
    },
    'git-stash': {
      description: 'Put a change in progress aside to deal with an emergency, then pick it up where you left it',
      blocks: [
        {
          content:
            'You are in the middle of a change, and someone asks you to fix an urgent bug on another branch. Commit half-finished work? No. `git stash` puts your changes aside in a stash and gives you a clean repository. Once the emergency is dealt with, you take them back.',
        },
        {
          content: STASH_BASICS,
          label: 'Put aside, then take back',
          contentByEnv: { windows: ps(STASH_BASICS) },
        },
        {
          content: STASH_MORE,
          label: 'Name, apply, drop',
          contentByEnv: { windows: ps(STASH_MORE) },
        },
        {
          content:
            'By default, `git stash` only puts aside the files Git already tracks. A brand-new file, never added, stays where it is. On your computer, `git stash -u` puts it aside too (this practice terminal does not simulate that option).',
        },
        {
          content:
            'The stash is not a place to leave work for weeks: it is local (never sent to GitHub) and you quickly forget what is in it. For work that lasts, create a branch and commit instead.',
        },
        {
          content:
            'Classic scenario: `git stash`, then `git switch -c fix/urgent`, the fix, the commit, `git switch` back to your branch, and finally `git stash pop`. Your work comes back exactly where it was.',
        },
      ],
      exercise: {
        instruction: 'An emergency comes up while you are changing `README.md`. Put your work aside, check that it is safely stored, then take it back.',
        hint: 'Each step says the result to reach. The theory shows the commands, and `git status` tells you where you are.',
        successMessage:
          'Work put aside, then taken back! `git stash` lets you switch topics without committing a draft. Remember the difference: `pop` reapplies and deletes the entry, `apply` keeps it.',
        steps: [
          {
            instruction: 'Store the change in Git\'s reserve: the repository must become clean again.',
            hint: 'The command of the lesson, with nothing added.',
          },
          {
            instruction: 'Check that your work is really in the reserve.',
            hint: 'The command of the lesson, followed by the word that asks for a list.',
          },
          {
            instruction: 'Take your work back: the change returns and the reserve empties.',
            hint: 'The command of the lesson, followed by a word of three letters. `apply` would keep the backup.',
          },
        ],
      },
    },
    'git-history': {
      description: 'Draw the branches, open a commit to see what it changed, and mark a version with a tag',
      blocks: [
        {
          content:
            'Git\'s history answers three questions: what changed, when, and why. `git log` lists the commits, `git show` opens one, and `git tag` puts a lasting label on a version (`v1.0`). Knowing how to read the history also means knowing how to find what you thought was lost.',
        },
        {
          content: '# Every branch, one line per commit, with the branches drawn\n$ git log --oneline --graph --all\n* c9f1e34 (HEAD -> main) docs: ajoute les horaires au README\n| * b7e2d45 (feature/contact) feat(contact): ajoute la page contact.html\n|/  \n* a3f8c12 feat: premier commit du projet\n\n# From bottom to top: a common commit, then two paths. Each * is a commit,\n# |/ is the place where the paths part.\n\n# Open a commit by its number: its author, date, message, then the lines added and removed\n$ git show a3f8c12\ncommit a3f8c129e4b7d60c1f25a8e3b9d47f0c6a1e582d\nAuthor: user <user@terminal-lab.local>\nDate:   Thu Jan 15 10:00:00 2026 +0100\n\n    feat: premier commit du projet\n# (then the lines of each file)',
          label: 'git log --graph and git show',
          contentByEnv: { windows: '# Every branch, one line per commit, with the branches drawn\nPS> git log --oneline --graph --all\n* c9f1e34 (HEAD -> main) docs: ajoute les horaires au README\n| * b7e2d45 (feature/contact) feat(contact): ajoute la page contact.html\n|/  \n* a3f8c12 feat: premier commit du projet\n\n# From bottom to top: a common commit, then two paths. Each * is a commit,\n# |/ is the place where the paths part.\n\n# Open a commit by its number: its author, date, message, then the lines added and removed\nPS> git show a3f8c12\ncommit a3f8c129e4b7d60c1f25a8e3b9d47f0c6a1e582d\nAuthor: user <user@terminal-lab.local>\nDate:   Thu Jan 15 10:00:00 2026 +0100\n\n    feat: premier commit du projet\n# (then the lines of each file)' },
        },
        {
          content: HISTORY_SEARCH,
          label: 'Dig through the history',
          contentByEnv: { windows: ps(HISTORY_SEARCH) },
        },
        {
          content: '# Mark the current commit as version 0.9\n$ git tag v0.9\n$ git tag\nv0.9\n$ git log --oneline -1\nc9f1e34 (HEAD -> main, tag: v0.9) docs: ajoute les horaires au README\n\n# An annotated tag keeps a message, an author and a date\n$ git tag -a v0.9.1 -m "Version 0.9.1"',
          label: 'git tag — mark a version',
          contentByEnv: { windows: '# Mark the current commit as version 0.9\nPS> git tag v0.9\nPS> git tag\nv0.9\nPS> git log --oneline -1\nc9f1e34 (HEAD -> main, tag: v0.9) docs: ajoute les horaires au README\n\n# An annotated tag keeps a message, an author and a date\nPS> git tag -a v0.9.1 -m "Version 0.9.1"' },
        },
        {
          content:
            'A branch moves forward with every commit; a tag never moves. That is why published versions (`v2.3.0`) are tags. `git push` does not send tags: on a real repository, you push them with `git push origin v1.0`.',
        },
        {
          content:
            'The history keeps EVERYTHING, including a password committed then erased in the next commit: `git log -p` still shows it. It is the first thing an attacker looks at in a public repository. A committed secret is a secret to change.',
        },
        {
          content:
            'A long `log` locks you in a pager? On your computer, press `q` to get out. Remember `git log --oneline --graph --all`: it is the map of the repository, to look at whenever you are lost.',
        },
      ],
      exercise: {
        instruction: 'Explore the history of the repository: draw the branches, open the commit of the contact page, then mark the current version of `main`.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage:
          'You can read a repository: the map (`git log --oneline --graph --all`), the detail of a commit (`git show`) and the versions (`git tag`). It is also how you find a secret forgotten in the history, before someone else does.',
        steps: [
          {
            instruction: 'Display the map of the repository: the commits of every branch, one per line, with the branches drawn.',
            hint: 'The history command and three options: one line per commit, the drawing, every branch.',
          },
          {
            instruction: 'Open the commit that adds the contact page, to see who made it, when, and the line added.',
            hint: 'The command that opens a commit, then its number: read it on the map from step 1.',
          },
          {
            instruction: 'Mark the current commit of `main` as version `v1.0`.',
            hint: 'The command that adds a tag, seen in the theory, then the name of the version.',
          },
          {
            instruction: 'Check: display the history, where the version appears next to its commit.',
            hint: 'The history command. The short version, limited to a single commit, is enough.',
          },
        ],
      },
    },
    ...MISSION_GIT_EN,
  },
};
