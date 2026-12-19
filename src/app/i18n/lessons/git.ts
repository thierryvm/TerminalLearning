/** Module « Git Fondamentaux » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

const FOLLOW_THE_STEPS = 'Follow the steps one by one: each gives its command.';

export const GIT_EN: ModuleBody = {
  description: 'Master version control with Git — the essential tool of every professional developer',
  lessons: {
    'git-init': {
      description: 'Create your first Git repository and understand its internal structure',
      blocks: [
        {
          content:
            'Git is a distributed version control system. Every developer has a complete copy of the history of the project. It is the #1 tool in every professional environment — mastering Git is non-negotiable.',
        },
        {
          content:
            '# Create a repository in a new folder\n$ git init mon-projet\nInitialized empty Git repository in /home/user/mon-projet/.git/\n$ cd mon-projet\n\n# Running git init again in an existing repository breaks nothing\n$ git init\nReinitialized existing Git repository in /home/user/mon-projet/.git/',
          label: 'git init',
          contentByEnv: {
            windows:
              '# Same command in PowerShell (Git writes paths with /)\nPS> git init mon-projet\nInitialized empty Git repository in C:/Users/user/mon-projet/.git/\nPS> cd mon-projet\n\nPS> git init\nReinitialized existing Git repository in C:/Users/user/mon-projet/.git/',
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
        instruction:
          'Start a project the way a developer does: create its folder, go into it, then initialise a Git repository there.',
        hint: FOLLOW_THE_STEPS,
        successMessage:
          'Your first Git repository is ready, in its own folder. Git created the hidden folder `.git` there: it is the repository itself. Deleting it would erase the whole history, never your files.',
        steps: [
          {
            instruction: 'Create the project folder with `mkdir mon-projet`.',
            hint: 'Type: mkdir mon-projet',
          },
          {
            instruction: 'Go into the folder with `cd mon-projet`.',
            hint: 'Type: cd mon-projet',
          },
          {
            instruction:
              'Initialise the repository with `git init`. Git creates the hidden folder `.git`, where it will keep the whole history.',
            hint: 'Type: git init',
          },
        ],
      },
    },
    'git-config': {
      description: 'Set your name and email before your first commit',
      blocks: [
        {
          content:
            'Before you start committing, Git needs to know who you are. This identity is attached to every commit — it is visible in the history and on GitHub.',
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
        instruction: 'Check your Git configuration with `git config --list`.',
        hint: 'Type: git config --list',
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
        hint: FOLLOW_THE_STEPS,
        successMessage:
          'First commit recorded! Notice that `.env` is not part of it: the `.gitignore` set it aside as soon as you ran `git add .`. `git log --oneline` now shows your commit.',
        steps: [
          {
            instruction: 'Look at what Git sees with `git status`: files it does not track yet ("Untracked files").',
            hint: 'Type: git status',
          },
          {
            instruction: 'Add all the files to the staging area with `git add .`.',
            hint: 'Type: git add .',
          },
          {
            instruction: 'Record them in a commit with `git commit -m "feat: premier commit"`.',
            hint: 'Type: git commit -m "feat: premier commit"',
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
        instruction: 'Display the status of your repository with `git status`.',
        hint: 'Type: git status',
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
            'A `.gitignore` added after files have already been committed does NOT remove them from the history. To remove secrets that are already committed, use `git filter-repo` or contact GitHub Support — and consider the secrets compromised.',
        },
        {
          content:
            'Always create your `.gitignore` BEFORE the first `git add`. GitHub offers ready-to-use templates for each language at `github.com/github/gitignore`.',
        },
      ],
      exercise: {
        instruction: 'Follow a change to `README.md` all the way to the commit, looking at the diff at each step.',
        hint: FOLLOW_THE_STEPS,
        successMessage:
          'You can read a diff, and you know where it looks: `git diff` compares your files with the staging area, `git diff --staged` compares the staging area with the last commit. After the commit, both are empty.',
        steps: [
          {
            instruction: 'See what has changed with `git diff`: in red (-) the line removed, in green (+) the line added.',
            hint: 'Type: git diff',
          },
          {
            instruction:
              'Stage the change with `git add README.md`. Type `git diff` afterwards if you like: it no longer displays anything.',
            hint: 'Type: git add README.md',
          },
          {
            instruction: 'See what the next commit will record with `git diff --staged`.',
            hint: 'Type: git diff --staged',
          },
          {
            instruction: 'Record the change with `git commit -m "docs: précise le README"`.',
            hint: 'Type: git commit -m "docs: précise le README"',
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
            "# List the local branches (* = active branch)\n$ git branch\n* main\n  feature/login\n  fix/typo-header\n\n# Create a new branch\n$ git branch feature/panier\n\n# Create it and switch to it straight away (classic method)\n$ git checkout -b feature/panier\n\n# Modern method (Git 2.23+)\n$ git switch -c feature/panier\nSwitched to a new branch 'feature/panier'",
          label: 'Create and list branches (Linux/macOS/Windows)',
        },
        {
          content:
            '# Rename a branch (old name, then new name)\n$ git branch feature/panier\n$ git branch -m feature/panier feature/cart\n\n# Delete a merged branch\n$ git branch -d feature/login\n\n# Delete an unmerged branch (force)\n$ git branch -D feature/experimental\n\n# List all the branches (local + remote)\n$ git branch -a\n* main\n  feature/login\n  remotes/origin/main\n  remotes/origin/develop',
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
        instruction: 'Watch a branch isolate your work: create it, commit a file on it, then switch back to `main`.',
        hint: FOLLOW_THE_STEPS,
        successMessage:
          'feature.txt has disappeared from your folder: it exists only on the `feature/ma-feature` branch. `git switch feature/ma-feature` brings it back. That is the whole point of a branch: working without touching `main`.',
        steps: [
          {
            instruction:
              'Create the branch `feature/ma-feature` and switch to it with `git checkout -b feature/ma-feature`.',
            hint: 'Type: git checkout -b feature/ma-feature',
          },
          {
            instruction: 'Create a file on this branch with `echo "Nouvelle fonctionnalité" > feature.txt`.',
            instructionByEnv: {
              windows: 'Create a file on this branch with `Set-Content feature.txt "Nouvelle fonctionnalité"`.',
            },
            hint: 'Type: echo "Nouvelle fonctionnalité" > feature.txt',
            hintByEnv: { windows: 'Type: Set-Content feature.txt "Nouvelle fonctionnalité"' },
          },
          {
            instruction: 'Stage it with `git add feature.txt`.',
            hint: 'Type: git add feature.txt',
          },
          {
            instruction: 'Record it on the branch with `git commit -m "feat: ajoute feature.txt"`.',
            hint: 'Type: git commit -m "feat: ajoute feature.txt"',
          },
          {
            instruction:
              'Switch back to the main branch with `git switch main`, then look at the files: `feature.txt` is not there.',
            hint: 'Type: git switch main',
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
            '# Go back to the target branch\n$ git checkout main\n\n# Merge the feature branch\n$ git merge feature/panier\nUpdating a3f8c12..b7e2d45\nFast-forward\n panier.html | 42 ++++++++++++\n 1 file changed, 42 insertions(+)',
          label: 'Fast-forward merge (Linux/macOS/Windows)',
        },
        {
          content:
            '# In case of a conflict:\n$ git merge feature/login\nAuto-merging index.html\nCONFLICT (content): Merge conflict in index.html\nAutomatic merge failed; fix conflicts and then commit the result.\n\n# Open the conflicting file:\n<<<<<<< HEAD\n<title>Mon App</title>\n=======\n<title>Login — Mon App</title>\n>>>>>>> feature/login\n\n# After resolving it by hand:\n$ git add index.html\n$ git commit -m "merge: resolve conflict in index.html"',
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
        instruction:
          'Bring the work of the `feature/ma-feature` branch into `main`, then tidy away the branch that is no longer needed.',
        hint: FOLLOW_THE_STEPS,
        successMessage:
          'Merge successful and branch tidied away! `git branch -d` refuses to delete a branch whose work has not been merged yet: it is a safeguard. This is the heart of a professional Git workflow.',
        steps: [
          {
            instruction:
              'Merge the branch into `main` with `git merge feature/ma-feature`. As `main` has not moved in the meantime, Git simply moves it forward ("Fast-forward").',
            hint: 'Type: git merge feature/ma-feature',
          },
          {
            instruction:
              'Delete the merged branch with `git branch -d feature/ma-feature`. Its work is already in `main`, nothing is lost.',
            hint: 'Type: git branch -d feature/ma-feature',
          },
        ],
      },
    },
  },
};
