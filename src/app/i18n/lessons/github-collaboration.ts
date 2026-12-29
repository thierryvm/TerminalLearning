/** Module « GitHub & Collaboration » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';
import { GIT_EQUIPE_EN } from './git-equipe';
import { GIT_RELECTURE_EN } from './git-relecture';
import { MISSION_GITHUB_EN } from './missions-3';

export const GITHUB_COLLABORATION_EN: ModuleBody = {
  description: 'Sync your work with remote repositories, open Pull Requests and collaborate the way companies do',
  lessons: {
    'git-remote': {
      description: 'Link your local repository to GitHub and manage your remotes',
      blocks: [
        {
          content:
            'A "remote" is a link between your local repository and a hosted repository (GitHub, GitLab, Bitbucket…). It is the bridge between your machine and the world. In a team, the `origin` remote is the reference shared by everyone.',
        },
        {
          content:
            '# Add a remote (the step after git init)\n$ git remote add origin https://github.com/user/repo.git\n\n# List the configured remotes\n$ git remote -v\norigin	https://github.com/user/repo.git (fetch)\norigin	https://github.com/user/repo.git (push)\n\n# Rename a remote (origin becomes upstream)\n$ git remote rename origin upstream\n$ git remote -v\nupstream	https://github.com/user/repo.git (fetch)\nupstream	https://github.com/user/repo.git (push)\n\n# Remove a remote: git remote -v no longer displays anything\n$ git remote remove upstream\n$ git remote -v',
          label: 'Manage remotes (Linux/macOS/Windows)',
        },
        {
          content:
            '# HTTPS vs SSH — two authentication methods\n\n# HTTPS (simple, authentication by token)\nhttps://github.com/user/repo.git\n\n# SSH (recommended, cryptographic key)\ngit@github.com:user/repo.git\n\n# Change the URL of an existing remote (here, moving from HTTPS to SSH)\n$ git remote add origin https://github.com/user/repo.git\n$ git remote set-url origin git@github.com:user/repo.git\n$ git remote -v\norigin\tgit@github.com:user/repo.git (fetch)\norigin\tgit@github.com:user/repo.git (push)',
          label: 'HTTPS vs SSH',
        },
        {
          content:
            'On your real computer, you first need a free account on github.com, then an empty repository created with the “New repository” button, whose address you copy.\n\nGitHub removed password authentication in 2021. For HTTPS, you need a **Personal Access Token (PAT)** or GitHub CLI (`gh auth login`). For SSH, set up your SSH keys in the GitHub settings → SSH and GPG keys.',
          contentByEnv: {
            windows:
              'On your real computer, you first need a free account on github.com, then an empty repository created with the “New repository” button, whose address you copy.\n\nOn Windows, **Git Credential Manager** (included with Git for Windows) stores your HTTPS tokens automatically. For SSH, the keys generated with `ssh-keygen` in PowerShell or Git Bash work identically.',
          },
        },
        {
          content:
            'Convention: the main remote is always called `origin`. When you fork a project to contribute, the original repository is called `upstream` — you can sync with `git pull upstream main`.',
        },
      ],
      exercise: {
        instruction: 'Link your repository to GitHub, check the link, then switch it to SSH.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage:
          'Your repository knows where to send its work: `origin` points to GitHub, over SSH. `git push` and `git pull` will go through this link. On your real computer, SSH first needs a key added on GitHub: without it, the push is refused.',
        steps: [
          {
            instruction: 'Add a remote named `origin`, at the address `https://github.com/user/mon-projet.git`.',
            hint: 'The remote command, the word that adds, the name, then the address.',
          },
          {
            instruction: 'Check the link with its addresses: one line to receive (fetch), one to send (push).',
            hint: 'The remote command, with the one-letter option that shows the details.',
          },
          {
            instruction: 'Replace the address of `origin` with its SSH version: `git@github.com:user/mon-projet.git`.',
            hint: 'The second example of the theory: the word that changes the URL, the name of the remote, then the new address.',
          },
        ],
      },
    },
    'git-push-pull': {
      description: 'Send your commits to GitHub and get the changes made by your team',
      blocks: [
        {
          content:
            '`git push` sends your local commits to the remote repository. `git pull` gets the remote commits and integrates them into your branch. These two commands are the daily rhythm of teamwork.',
        },
        {
          content:
            "# The first push of a branch is done with -u: git push -u origin main\n# -u links main to its copy on GitHub, origin/main (tracking). This repository has already done it:\n$ git status\nOn branch main\nYour branch is up to date with 'origin/main'.\n\nnothing to commit, working tree clean\n\n# \"up to date\" as of the last exchange with GitHub: git status does not contact it.\n# In the meantime, a colleague has pushed a commit. GitHub refuses to overwrite her work:\n$ git push\nTo https://github.com/user/mon-projet.git\n ! [rejected]        main -> main (fetch first)\nerror: failed to push some refs to 'https://github.com/user/mon-projet.git'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally. This is usually caused by another repository pushing to\nhint: the same ref. If you want to integrate the remote changes, use\nhint: 'git pull' before pushing again.\nhint: See the 'Note about fast-forwards' in 'git push --help' for details.",
          label: 'git push (Linux/macOS/Windows)',
        },
        {
          content:
            '# Get your colleague\'s commit AND integrate it\n$ git pull\nFrom https://github.com/user/mon-projet\n   a3f8c12..e5d1a8c  main       -> origin/main\nUpdating a3f8c12..e5d1a8c\nFast-forward\n README.md | 4 ++++\n 1 file changed, 4 insertions(+)\n\n# Work, commit, then push: this time, GitHub accepts\n# (commit -q: Git does not print its summary)\n$ echo "Contact" > contact.html\n$ git add contact.html\n$ git commit -q -m "feat: ajoute la page contact"\n$ git push\nTo https://github.com/user/mon-projet.git\n# (and then e5d1a8c..<hash of your commit>   main -> main)\n# (In a real terminal, Git also displays its progress: Enumerating objects…, Writing objects…)\n\n# Nothing new on GitHub any more\n$ git pull\nAlready up to date.',
          label: 'git pull',
        },
        {
          content:
            "# You committed BEFORE getting your colleague's commit: the histories diverge\n$ echo \"Contact\" > contact.html\n$ git add contact.html\n$ git commit -q -m \"feat: ajoute la page contact\"\n$ git pull\nFrom https://github.com/user/mon-projet\n   a3f8c12..e5d1a8c  main       -> origin/main\nhint: You have divergent branches and need to specify how to reconcile them.\n...\nfatal: Need to specify how to reconcile divergent branches.\n\n# Merge the two histories into a merge commit\n# (--no-edit keeps the suggested message: without it, a real terminal opens an editor)\n$ git pull --no-rebase --no-edit\nMerge made by the 'ort' strategy.\n README.md | 4 ++++\n 1 file changed, 4 insertions(+)\n\n# Another choice: git pull --rebase replays your commit on top of the colleague's\n# (the history stays in a straight line)",
          label: 'When git pull refuses: divergent branches',
        },
        {
          content:
            'The difference between `pull` and `fetch`: `fetch` downloads the changes without integrating them (safe), `pull` = `fetch` + `merge`: it integrates straight away, except when both histories moved on separately (it then asks what to do). In an active team, `fetch` first, then analyse, then `merge` or `rebase`.',
          contentByEnv: {
            windows:
              'All these commands work identically on Windows. If you use GitHub Desktop or Fork (GUI), these apps run the same git commands in the background.',
          },
        },
        {
          content:
            '`git push --force` or `git push -f` rewrites the remote history. **Never do it on a shared branch** (`main`, `develop`) — you would overwrite your colleagues\' work. Use `--force-with-lease` if you have to force-push to your own feature branch.',
        },
        {
          content:
            'Daily workflow in a team: 1) `git pull` when you start, 2) work on your branch, 3) `git push` at the end of the day or after each finished feature. Never leave local commits unpushed for more than a day.',
        },
      ],
      exercise: {
        instruction: 'A colleague pushed a commit to GitHub. Get it, add your page, then send your work.',
        hint: 'Each step says the result to reach. The theory shows the commands, and `git status` tells you where you are.',
        successMessage:
          'This is the rhythm of a team: `git pull` to start from everyone\'s work, commit, then `git push`. When GitHub refuses a push ("fetch first"), it holds work that you do not have yet: `git pull`, then `git push` again.',
        steps: [
          {
            instruction: 'Start from the work of the team: get the commit of your colleague and integrate it.',
            hint: 'A single command does both. Sending is pushing; receiving is the opposite move.',
          },
          {
            instruction: 'Create the page `horaires.html`, which contains the word `Horaires`.',
            hint: 'The command that displays a text, the text, the redirection symbol, then the name of the file. It all comes from the Redirection module.',
          },
          {
            instruction: 'Stage `horaires.html` for the next commit.',
            hint: 'The command that puts a file in the staging area, then its name.',
          },
          {
            instruction: 'Record it, with a message of your choice.',
            hint: 'The command that records, the `-m` option, then your message in quotes.',
          },
          {
            instruction: 'Send your work to GitHub. `main` already follows `origin/main`: nothing to specify.',
            hint: 'The command that pushes, without an option.',
          },
        ],
      },
    },
    'git-fetch-clone': {
      description: 'Clone an existing repository and fetch updates without automatic integration',
      blocks: [
        {
          content:
            '`git clone` is your way into an existing project. `git fetch` is the safe synchronisation tool — it downloads without touching your work. These two commands are essential from your very first day in a company.',
        },
        {
          content:
            "# You clone outside an existing repository: from your home folder, for example\n$ cd ~\n\n# Clone a public repository\n$ git clone https://github.com/org/projet.git\nCloning into 'projet'...\n# (In a real terminal, Git also displays its progress: remote: Enumerating objects…, Receiving objects…)\n\n# Clone into a specific folder\n$ git clone https://github.com/org/projet.git mon-dossier\n\n# Clone a specific branch (here into projet-develop)\n$ git clone -b develop https://github.com/org/projet.git projet-develop\n\n# Clone over SSH (recommended), into a folder that does not exist yet\n$ git clone git@github.com:org/projet.git projet-ssh",
          label: 'git clone (Linux/macOS/Windows)',
        },
        {
          content:
            '# Fetch: download without integrating (here, a colleague has pushed a commit)\n$ git fetch origin\nFrom https://github.com/user/mon-projet\n   a3f8c12..e5d1a8c  main       -> origin/main\n\n# See the commits that have arrived on origin/main, not yet in your branch\n# (A..B: what B has that A does not; HEAD: the commit you are on)\n$ git log HEAD..origin/main --oneline\ne5d1a8c (origin/main, origin/HEAD) docs: ajoute la section Installation au README\n\n# Compare your branch with GitHub\'s copy\n$ git diff main origin/main\ndiff --git a/README.md b/README.md\n...\n+## Installation\n+npm install\n\n# Integrate when you are ready\n$ git merge origin/main\nUpdating a3f8c12..e5d1a8c\nFast-forward\n README.md | 4 ++++\n 1 file changed, 4 insertions(+)\n\n# Fetch all the remotes in one go (nothing new here: no output)\n$ git fetch --all',
          label: 'git fetch',
        },
        {
          content:
            '# Typical contribution workflow in open source\n# 1. Fork on GitHub (through the web interface)\n\n# 2. Clone your fork, from your home folder\n$ cd ~\n$ git clone git@github.com:VOTRE-USER/projet.git\n$ cd projet\n\n# 3. Add the upstream (original project)\n$ git remote add upstream git@github.com:org/projet.git\n\n# 4. Sync regularly\n$ git fetch upstream\n$ git merge upstream/main',
          label: 'Fork & contribution workflow',
        },
        {
          content:
            '`git fetch` is the "safest" command for synchronisation — it never modifies your local work. Use it to see the changes before integrating them with `merge` or `rebase`.',
        },
      ],
      exercise: {
        instruction: 'A colleague pushed a commit. Download it without touching your work, look at it, then integrate it.',
        hint: 'Each step says the result to reach. The theory shows the commands, and `git status` tells you where you are.',
        successMessage:
          '`git fetch` downloads without changing anything in your work; you look, then you integrate with `git merge`. `git pull` does both in one go. To start on an existing project, `git clone` downloads the whole repository.',
        steps: [
          {
            instruction: 'Download what is new on GitHub, without your files moving.',
            hint: 'The safe command of the lesson. The other one, `pull`, would touch your files.',
          },
          {
            instruction: 'Display the commits that arrived on `origin/main` and that your branch does not have yet.',
            hint: 'The history between two places, separated by `..`: your position (`HEAD`) first, the branch of GitHub next.',
          },
          {
            instruction: 'Integrate these commits into your branch.',
            hint: 'The command that merges a branch, with the name of the one from GitHub.',
          },
        ],
      },
    },
    ...GIT_EQUIPE_EN,
    'pull-requests': {
      description: 'Master the Pull Request workflow, a pillar of professional collaboration',
      blocks: [
        {
          content:
            'The Pull Request (PR) — or Merge Request on GitLab — is the central mechanism of collaboration in a team. It lets you propose changes, have them reviewed before the merge, and document technical decisions.',
        },
        {
          content:
            "# Complete workflow for opening a PR\n\n# 1. Create a branch for the topic\n$ git switch -c feature/contact\nSwitched to a new branch 'feature/contact'\n\n# 2. Develop and commit\n$ echo \"Contact\" > contact.html\n$ git add contact.html\n$ git commit -q -m \"feat: ajoute la page contact\"\n\n# 3. Push the branch (-u ties it to its copy on GitHub, “origin”).\n# GitHub replies with the link to open the PR\n$ git push -u origin feature/contact\nremote:\nremote: Create a pull request for 'feature/contact' on GitHub by visiting:\nremote:      https://github.com/user/mon-projet/pull/new/feature/contact\nremote:\nTo https://github.com/user/mon-projet.git\n * [new branch]      feature/contact -> feature/contact\nbranch 'feature/contact' set up to track 'origin/feature/contact'.\n\n# 4. Open the PR: the link above, in the browser,\n# or GitHub CLI (gh), without leaving the terminal\n$ gh pr create --title \"feat: ajoute la page contact\" --body \"Une page avec nos coordonnées.\"\n\nCreating pull request for feature/contact into main in user/mon-projet\n\nhttps://github.com/user/mon-projet/pull/1",
          label: 'Complete PR workflow',
        },
        {
          content:
            '# GitHub CLI (gh): to install on your computer, https://cli.github.com\n# then sign in once: gh auth login\n# In this terminal, gh acts on an invented repository: nothing goes out on the Internet.\n\n#   gh pr create               open a Pull Request\n#   gh pr list                 see the ones that are waiting\n#   gh pr view 42              read the introduction of number 42\n#   gh pr merge 42 --squash    merge it (not simulated here)',
          label: 'GitHub CLI, the Pull Request in the terminal',
        },
        {
          content:
            'Anatomy of a good PR: a **clear title** (same format as the commit message), a **description** with the context + screenshots if it touches the UI, a **checklist** of what has been done and tested, a **link to the issue** in Linear/Jira. A PR with a diff under 400 lines is easier to review.',
          contentByEnv: {
            windows:
              'GitHub CLI (`gh`) is available on Windows via `winget install GitHub.cli` or `scoop install gh`. It integrates with Git Credential Manager for authentication.',
          },
        },
        {
          content:
            'In code review: be constructive, not subjective. "This function is 200 lines long, could we split it up?" is better than "this is too long". Approve what is good, suggest what can be improved, block what is a real mistake.',
        },
      ],
      exercise: {
        instruction: 'Open a Pull Request: your work on a branch, sent to GitHub, then proposed to the team.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage:
          'Your Pull Request is open: the address displayed is the one of its page. On a real project, the "Compare & pull request" button of GitHub does the same. Your colleagues review, comment, then merge.',
        steps: [
          {
            instruction: 'Create a branch named `feature/tarifs` for your topic, and switch to it.',
            hint: 'A single command creates and switches: the first one of the workflow in the theory.',
          },
          {
            instruction: 'Create the page `tarifs.html`, which contains the word `Tarifs`.',
            hint: 'The command that displays a text, the text, the redirection symbol, then the name of the file. It all comes from the Redirection module.',
          },
          {
            instruction: 'Stage `tarifs.html` for the next commit.',
            hint: 'The command that puts a file in the staging area, then its name.',
          },
          {
            instruction: 'Record it on the branch, with a message of your choice.',
            hint: 'The command that records, the `-m` option, then your message in quotes.',
          },
          {
            instruction: 'Send the branch to GitHub, linking it to its remote copy. GitHub answers with the link to open the Pull Request.',
            hint: 'The first push of a branch needs the `-u` option, the name of the remote, then the one of the branch.',
          },
          {
            instruction: 'Open the Pull Request of this branch into `main`, with a title and a description of your choice.',
            hint: 'The last step of the workflow in the theory: the `gh` tool, with two options, one for the title and one for the description.',
          },
        ],
      },
    },
    ...GIT_RELECTURE_EN,
    'merge-strategies': {
      description: 'Choose the right merge strategy for the context (feature, hotfix, clean history)',
      blocks: [
        {
          content:
            'When you merge a Pull Request, GitHub offers you three buttons: **Create a merge commit**, **Squash and merge**, **Rebase and merge**. Each one produces a different history on `main`. This choice is not cosmetic — it determines how readable `git log` is, how easy it is to roll back, and how traceable the features are.',
        },
        {
          content:
            "# Strategy 1: Merge commit (--no-ff)\n# Keeps the branch as an identifiable block in the history\n\n$ git checkout main\nAlready on 'main'\n$ git merge --no-ff --no-edit feature/ma-feature\nMerge made by the 'ort' strategy.\n ma-feature.html | 1 +\n 1 file changed, 1 insertion(+)\n create mode 100644 ma-feature.html\n# (--no-edit keeps the suggested message: without it, a real terminal opens an editor)\n\n# The branch is in main: git branch -d deletes it safely\n$ git branch -d feature/ma-feature\nDeleted branch feature/ma-feature (was b7e2d45).",
          label: '1️⃣ Merge commit (--no-ff)',
        },
        {
          content:
            "*   d8fdc42 Merge branch 'feature/ma-feature'\n|\\\n| * b7e2d45 feat(ma-feature): ajoute la page ma-feature.html\n|/\n* a3f8c12 feat: premier commit du projet",
          label: 'What git log --oneline --graph shows next',
        },
        {
          content:
            "# (instead of strategy 1: the branch is not merged yet)\n# Strategy 2: Squash merge (--squash)\n# Condenses the whole branch into ONE SINGLE commit on main\n\n# (\"Fast-forward\": main had nothing new to combine; \"Squash commit\": the changes\n# are ready, you still have to commit them)\n$ git merge --squash feature/ma-feature\nUpdating a3f8c12..b7e2d45\nFast-forward\nSquash commit -- not updating HEAD\n ma-feature.html | 1 +\n 1 file changed, 1 insertion(+)\n create mode 100644 ma-feature.html\n$ git commit -q -m \"feat: ajoute la page ma-feature (#42)\"\n\n# The commits of the branch are not in main: git branch -d refuses\n$ git branch -d feature/ma-feature\nerror: the branch 'feature/ma-feature' is not fully merged\nhint: If you are sure you want to delete it, run 'git branch -D feature/ma-feature'\nhint: Disable this message with \"git config set advice.forceDeleteBranch false\"\n# -D forces the deletion, even of work that was never merged: check first\n# that the squash is really in main.\n$ git branch -D feature/ma-feature\nDeleted branch feature/ma-feature (was b7e2d45).\n\n# Equivalent via GitHub CLI (not simulated in this terminal):\n$ gh pr merge 42 --squash --delete-branch",
          label: '2️⃣ Squash merge (--squash)',
        },
        {
          content:
            "# (instead of strategy 1: the branch is not merged yet)\n# Strategy 3: Rebase (linear history, no merge commit)\n# Replays the commits of the branch on top of main\n\n$ git checkout feature/ma-feature\nSwitched to branch 'feature/ma-feature'\n$ git rebase main\nCurrent branch feature/ma-feature is up to date.\n# (main has not moved since the branch was created: nothing to replay)\n$ git checkout main\nSwitched to branch 'main'\n$ git merge feature/ma-feature\nUpdating a3f8c12..b7e2d45\nFast-forward\n ma-feature.html | 1 +\n 1 file changed, 1 insertion(+)\n create mode 100644 ma-feature.html\n\n$ git log --oneline\nb7e2d45 (HEAD -> main, feature/ma-feature) feat(ma-feature): ajoute la page ma-feature.html\na3f8c12 feat: premier commit du projet\n\n# Equivalent via GitHub CLI (not simulated in this terminal):\n$ gh pr merge 42 --rebase --delete-branch",
          label: '3️⃣ Rebase merge (--rebase)',
        },
        {
          content:
            '**Decision table — when to choose what?**\n\n• **Merge commit (--no-ff)** → large feature, several commits that tell a useful story (gradual refactor, documented spike). The branch stays visible so that you can revisit it 6 months later.\n\n• **Squash (--squash)** → small fix, short feature, a PR with 12 "wip" / "oops typo" / "fix tests" commits. One single clean commit on main = readable `git log`, reliable `git bisect`.\n\n• **Rebase (--rebase)** → team that keeps a strictly linear history, no merge commits. It takes discipline (never rebase a branch that is already shared) and being comfortable resolving conflicts.',
        },
        {
          content:
            'In the **Settings → General → Pull Requests** of a GitHub repo, you can disable the strategies you do not want to see used. Most professional teams enable **Squash only** for consistency: one commit on main = one PR = one identifiable feature.',
        },
        {
          content:
            '**The absolute rule of rebase**: never rebase a branch that has already been pushed and shared with other developers. Rebasing rewrites history — if someone has pulled your branch, their local repo will be inconsistent with the remote after your force-push.',
        },
      ],
      exercise: {
        instruction: 'Your team wants to be able to find each branch in the history. Merge `feature/ma-feature` with the strategy that fits, then tidy up the branch.',
        hint: 'The theory compares three strategies: only one keeps the branch visible in the history.',
        successMessage:
          'The merge commit keeps the branch visible: `git log --oneline --graph` draws the place where it left and the one where it came back. Try it. On GitHub, this is what the "Create a merge commit" button of a Pull Request does.',
        steps: [
          {
            instruction: 'Merge `feature/ma-feature` into `main` while creating a merge commit, even though Git could simply move forward.',
            hint: 'Strategy 1: one option forbids moving forward simply (“fast-forward”, ff), another keeps the proposed message.',
          },
          {
            instruction: 'Delete the merged branch. The merge commit keeps its trace in the history.',
            hint: 'The branch command, with the option that deletes a branch already merged.',
          },
        ],
      },
    },
    conflicts: {
      description: 'Understand why conflicts appear and learn to resolve them methodically',
      blocks: [
        {
          content:
            'Merge conflicts are inevitable in a team. They occur when two developers modify the same line at around the same time. It is not a Git bug — it is Git refusing to guess which of the two changes is correct. In the file, it frames both versions: under `<<<<<<< HEAD`, yours (`HEAD` means the place where you are); under `=======`, the work that is coming in.',
        },
        {
          content:
            '# Typical conflict scenario\n$ git merge feature/login\nAuto-merging index.html\nCONFLICT (content): Merge conflict in index.html\nAutomatic merge failed; fix conflicts and then commit the result.\n\n# See which files are in conflict\n$ git status\nboth modified:   index.html\n\n# Contents of a file in conflict\n<<<<<<< HEAD (your version)\n<title>Mon App v2</title>\n=======\n<title>Login — Mon App</title>\n>>>>>>> feature/login (incoming version)',
          label: 'Understand a conflict',
        },
        {
          content:
            '**Correct it by hand, in three moves.** Most of the time, neither version is right on its own: you keep a bit of both.\n1. **Open** the file: `nano page.html`.\n2. **Write** the right result. Move with the arrow keys, in all four directions; the Backspace key erases a letter. `Ctrl+K` removes a whole line: the three marker lines must go, and the extra version too. Then change the one that is left.\n3. **Save** with `Ctrl+O`, then `Enter`, and **quit** with `Ctrl+X`.\n\nOn your computer, VS Code opens the same file with “Accept” buttons. The result is the same: a normal file, without markers.',
          contentByEnv: {
            windows:
              '**Correct it by hand, in three moves.** Most of the time, neither version is right on its own: you keep a bit of both.\n1. **Open** the file: `edit page.html`.\n2. **Write** the right result. Move with the arrow keys, in all four directions; the Backspace key erases a letter. `Ctrl+X` removes a whole line: the three marker lines must go, and the extra version too. Then change the one that is left.\n3. **Save** with `Ctrl+S`, and **quit** with `Ctrl+Q`.\n\nOn your computer, VS Code opens the same file with “Accept” buttons. The result is the same: a normal file, without markers.',
          },
        },
        {
          content:
            'Before:\n<<<<<<< HEAD\n<title>Mon App v2</title>\n=======\n<title>Login — Mon App</title>\n>>>>>>> feature/login\n\nAfter, a bit of both:\n<title>Login — Mon App v2</title>\n\n# Tell Git that it is settled, then record the merge\n#   git add page.html        settled\n#   git commit --no-edit     keeps the suggested message',
          label: 'The same place in the file, before and after',
        },
        {
          content:
            '# Graphical tool: git opens the one you chose in its settings\n# (with no setting, it offers vimdiff, hard at first; VS Code is simpler)\n$ git mergetool\n\n# Keep one of the two versions whole (the other one is dropped), without an editor:\n#   git checkout --ours style.css     the version of your branch\n#   git checkout --theirs style.css   the version of the incoming branch\n#   During a rebase (git pull --rebase too), it is the other way round: ours is the\n#   branch you replay onto, theirs your own commits.\n# Then mark the conflict as resolved, and finish with the proposed message:\n#   git add style.css        resolved\n#   git commit --no-edit     keeps the message\n\n# Rewrite the conflicted file with the 3 versions (base, local, remote)\n$ git checkout --conflict=diff3 index.html\n\n# Abandon the merge\n$ git merge --abort\n\n# Prevent conflicts: merge frequently\n$ git pull --rebase origin main  # instead of merge\n\n# Rebase strategy for a linear history\n$ git rebase main',
          label: 'Advanced tools and strategies',
        },
        {
          content:
            'Never commit a file with conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`) still in it. Some CI tools detect these markers automatically and block the build.',
        },
        {
          content:
            'The best way to avoid conflicts: merge/rebase from main often. A branch that diverges for 2 weeks will have many more conflicts than a branch synchronised daily.',
        },
      ],
      exercise: {
        instruction: 'Resolve a real conflict, from start to finish: merge `feature/nouvelle-feature`, look at the conflicted file, write a title that brings the two together, then finish the merge.',
        hint: 'Each step says the result to reach. The theory shows the commands, and `git status` tells you where you are.',
        successMessage:
          'Conflict resolved! You did exactly what a developer does: read both versions, write the one that fits, `git add` to tell Git that it is settled, then `git commit` to conclude the merge. `git log --oneline` now shows the merge commit.',
        steps: [
          {
            instruction: 'Start merging `feature/nouvelle-feature` into `main`. Git is going to stop on a conflict: that is expected.',
            hint: 'The command that merges, then the name of the branch.',
          },
          {
            instruction: 'Display the contents of `index.html`: both titles are there, between `<<<<<<<` and `>>>>>>>`.',
            hint: 'The command that displays a file, seen in the Reading module.',
          },
          {
            instruction: 'Correct `index.html` by hand. Only one title must be left, which brings the two together: `nouvelle-feature — Mon App v2`. No Git marker left, and the rest of the page does not change.',
            hint: 'In the editor, remove the three marker lines and the shorter title. One title is left: add ` v2` at its end, before `</title>`.',
          },
          {
            instruction: 'Tell Git that the conflict in `index.html` is resolved.',
            hint: 'The same command as for staging a file.',
          },
          {
            instruction: 'Finish the merge, keeping the message proposed by Git.',
            hint: 'The command that records, with the option that says no edit.',
          },
        ],
      },
    },
    'github-actions': {
      description: 'Automate your tests, builds and deployments with GitHub Actions',
      blocks: [
        {
          content:
            'GitHub Actions is the CI/CD platform built into GitHub. It lets you automate everything that must happen on every push, PR or merge: tests, linting, build, deployment. In a company, it is the team\'s quality gate.\n\nA few words first. **CI/CD**: check the code, then put it online, automatically. A **workflow** is the list of steps, written in a `.yml` file (text where the spaces at the start of a line matter). The **build** produces the program, **linting** reads the code again looking for clumsy spots.',
        },
        {
          content:
            '# Structure of a GitHub Actions workflow (versions as of October 2026)\n# File: .github/workflows/ci.yml\n\nname: CI\non:\n  push:\n    branches: [main, develop]\n  pull_request:\n    branches: [main]\n\njobs:\n  build:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v7\n      - uses: actions/setup-node@v7\n        with:\n          node-version: 24\n      - run: npm ci\n      - run: npm run lint\n      - run: npm test\n      - run: npm run build',
          label: 'Minimal CI/CD workflow',
        },
        {
          content:
            '# Multi-job workflow with a matrix\njobs:\n  test:\n    runs-on: ${{ matrix.os }}\n    strategy:\n      matrix:\n        os: [ubuntu-latest, windows-latest, macos-latest]\n        node: [22, 24]\n    steps:\n      - uses: actions/checkout@v7\n      - uses: actions/setup-node@v7\n        with:\n          node-version: ${{ matrix.node }}\n      - run: npm test\n\n  deploy:\n    needs: test  # waits for all the tests to pass\n    if: github.ref == \'refs/heads/main\'\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo "Deploying to production"',
          label: 'Matrix + conditional deployment',
        },
        {
          content:
            '# Useful commands with GitHub CLI\n# (to be installed on your computer: https://cli.github.com, not simulated here)\n\n# List the workflows\n$ gh workflow list\n\n# See the recent runs\n$ gh run list\n\n# See the details of a run\n$ gh run view 12345\n\n# Trigger a workflow manually\n$ gh workflow run ci.yml\n\n# Download the artifacts of a run\n$ gh run download 12345',
          label: 'Management via GitHub CLI',
        },
        {
          content:
            '# GitHub reads workflows only in .github/workflows/\n$ mkdir -p .github/workflows\n$ echo "name: Deploy" > .github/workflows/deploy.yml\n$ git add .github\n$ git commit -q -m "ci: ajoute le déploiement"\n$ git push\nTo https://github.com/user/mon-projet.git\n# (and then a3f8c12..<hash of your commit>   main -> main)\n# On GitHub, this push starts the workflow: Actions tab of the repository\n# A file that already exists moves into this folder, like any other file',
          contentByEnv: {
            windows:
              '# GitHub reads workflows only in .github/workflows/\nPS> New-Item -ItemType Directory .github/workflows\n# (A real PowerShell shows the created folder here; this terminal stays silent.)\nPS> Set-Content .github/workflows/deploy.yml "name: Deploy"\nPS> git add .github\nPS> git commit -q -m "ci: ajoute le déploiement"\nPS> git push\nTo https://github.com/user/mon-projet.git\n# (and then a3f8c12..<hash of your commit>   main -> main)\n# On GitHub, this push starts the workflow: Actions tab of the repository\n# A file that already exists moves into this folder, like any other file',
          },
          label: 'Add the workflow to the repository',
        },
        {
          content:
            'The workflow file must be in `.github/workflows/`. GitHub automatically detects all the `.yml` files in this folder. The most common triggers: `push`, `pull_request`, `schedule` (cron), `workflow_dispatch` (manual).',
          contentByEnv: {
            windows:
              'The GitHub Actions runners available include `windows-latest` (Windows Server). You can test on several OSes in parallel with the matrix strategy — useful for cross-platform tools.',
          },
        },
        {
          content:
            'Rule of thumb: if you do it by hand on every PR, automate it with GitHub Actions. Tests, linting, type-check, build, preview deployment, documentation updates — everything can be automated.',
        },
      ],
      exercise: {
        instruction: 'A workflow `ci.yml` is waiting at the root of the repository. Put it where GitHub looks for it, then send it.',
        hint: 'Each step says the result to reach. The theory shows the command with another example: adapt it.',
        successMessage:
          'On GitHub, the Actions tab of the repository would now show the CI workflow running: it checks out the code (`actions/checkout`) then runs `bash script.sh`, as your `ci.yml` says, on every push to main and on every Pull Request. This terminal does not simulate GitHub: your push stops here.',
        steps: [
          {
            instruction: 'Create the folder where GitHub looks for workflows: `workflows`, inside `.github`.',
            hint: '`.github` does not exist yet: the `-p` option creates both folders at once.',
            hintByEnv: { windows: 'The command that creates an item, with the `Directory` type. PowerShell creates `.github` too.' },
          },
          {
            instruction: 'Move `ci.yml` into this folder.',
            hint: 'The command that moves, seen in the Files module: the source, then the destination.',
          },
          {
            instruction: 'Stage the `.github` folder for the next commit.',
            hint: 'The command that stages, with the name of the folder instead of a file.',
          },
          {
            instruction: 'Record it, with a message of your choice.',
            hint: 'The command that records, the `-m` option, then your message in quotes.',
          },
          {
            instruction: 'Send it to GitHub: this sending is what starts the workflow.',
            hint: 'The command that pushes, without an option.',
          },
        ],
      },
    },
    ...MISSION_GITHUB_EN,
  },
};
