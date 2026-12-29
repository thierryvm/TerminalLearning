/** « Rejoindre un projet » and « Envoi refusé » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

const ps = (session: string): string => session.replace(/^\$ /gm, 'PS> ');

const CLONE = '# From the place where you keep your projects\n$ git clone https://github.com/org/projet.git\nCloning into \'projet\'...\n\n# Git created a folder named after the project: go into it\n$ cd projet\n\n# And it remembers where the copy comes from\n$ git remote -v\norigin\thttps://github.com/org/projet.git (fetch)\norigin\thttps://github.com/org/projet.git (push)';
const REMOTE_BRANCHES = '# -a: your branches, then those of the server (remotes/origin/…)\n$ git branch -a\n* main\n  remotes/origin/HEAD -> origin/main\n  remotes/origin/develop\n  remotes/origin/main\n\n# Move to a colleague\'s branch: its name is enough, without “origin/”\n$ git switch develop\nbranch \'develop\' set up to track \'origin/develop\'.\nSwitched to a new branch \'develop\'\n\n# Start your own from main: go back there first\n$ git switch main\nSwitched to branch \'main\'\nYour branch is up to date with \'origin/main\'.\n$ git switch -c feature/photos\nSwitched to a new branch \'feature/photos\'';

export const GIT_EQUIPE_EN: ModuleBody['lessons'] = {
  'cloner-projet': {
    description: 'Your first day in a team: get the project, understand where it stands, create your branch',
    blocks: [
      {
        content:
          'First day in a team. The project already exists, other people work on it, and you are given an address. Everything starts with the same moves: **get** a copy, **look** at where the work stands, then **create your branch** so that you are in nobody\'s way.',
      },
      { content: CLONE, contentByEnv: { windows: ps(CLONE) }, label: '1. Get the project' },
      {
        content:
          'A clone is not a simple download of files. You receive **the whole past** of the project: every commit, its author, its date. That is why `git log` works right away, even without the Internet.',
      },
      {
        content:
          '**2. Look at where the work stands.** The map seen in “Read the history” (`git log --oneline --graph --all`: one line per commit, the drawing, every branch) makes full sense here. A `*` line is a commit. When two lines part, two people worked at the same time. When they meet again, a branch was merged. The names in brackets say where each branch stops: `origin/…` is a branch of the server.',
      },
      {
        content: '* 9d1c4e7 (HEAD -> main, origin/main) fix: corrige le menu\n| * 4b8a2f0 (origin/develop) feat: ajoute les photos\n|/\n* 2e6f9a3 feat: première version',
        label: 'A map is read from bottom to top: here, two pieces of work that started from the same commit',
      },
      { content: REMOTE_BRANCHES, contentByEnv: { windows: ps(REMOTE_BRANCHES) }, label: '3. See a branch of the server, then create yours' },
      {
        content:
          'A new branch starts from **the place where you are**. Created from a colleague\'s branch, it carries their unfinished work along. Before you create yours, go back to `main`.',
      },
      {
        content:
          'Then open the `README.md`: a team writes there how to install and run the project. And if the project asks for a key or a password, they are **not** in the repository: ask the team for them.',
      },
    ],
    exercise: {
      instruction: 'You are joining the team of Alice and Karim, who make the website of a library. Get the project, look around, then prepare your branch.',
      hint: 'Each step says the result to reach. The theory shows the same moves on another project.',
      successMessage:
        'You are ready to work: the project is on your machine with its whole past, you know who does what, and your branch starts from `main`. These five moves open the first day on any project.',
      steps: [
        {
          instruction: 'Get the project onto your machine, with its whole past. Its address: `https://github.com/org/bibliotheque.git`.',
          hint: 'The verb of the lesson means “make an identical copy”. It expects the address, nothing else.',
        },
        {
          instruction: 'Go into the folder of the project.',
          hint: 'Git gave the folder the name of the project, without `.git`. Display the list of files if you have forgotten it.',
        },
        {
          instruction: 'Look at the map of the project: every commit, on every branch, with the drawing.',
          hint: 'The history command, with three options: one line per commit, the drawing, every branch. See the lesson “Read the history”.',
        },
        {
          instruction: 'Karim is preparing a page on his branch `feature/agenda`. Move to it, to have his files on your machine.',
          hint: 'The command that changes branch, then the name of the branch as Karim calls it, without `origin/`.',
        },
        {
          instruction: 'Your turn: create your branch `feature/contact`, starting from `main`, and stay on it.',
          hint: 'Two moves: go back to `main`, then create the branch and switch to it.',
        },
      ],
    },
  },
  'envoi-refuse': {
    description: 'Read GitHub\'s refusal, understand what is missing, bring the two pieces of work together and send again',
    blocks: [
      {
        content:
          'You worked, you recorded, and GitHub refuses your push, in red. Nothing is broken and you did nothing wrong. A colleague published just before you. So GitHub holds a commit that you do not have, and it refuses to overwrite it. It **protects** her work.',
      },
      {
        content: ' ! [rejected]        main -> main (fetch first)\nerror: failed to push some refs to \'https://github.com/org/projet.git\'\nhint: Updates were rejected because the remote contains work that you do not\nhint: have locally.',
        label: 'Read the refusal: “rejected” = turned down, “fetch first” = get what is there first',
      },
      {
        content:
          '**Four moves to get out of it.**\n1. **Get** what is there without changing anything on your side: `git fetch`.\n2. **Look** at the map of every branch. The two histories part: yours on one side, `origin/main` on the other.\n3. **Bring** the two together.\n4. **Send** again with `git push`: this time, you have everything GitHub has, and it accepts.',
      },
      {
        content: '# After a fetch: two histories\n* 7a1b2c3 (HEAD -> main) your commit\n| * 3f9d8e7 (origin/main) hers\n|/\n* 1d0a5b6 starting point\n\n# git merge: one more commit joins the two\n*   c4e9f01 (HEAD -> main) Merge…\n|\\\n| * 3f9d8e7 (origin/main) hers\n* | 7a1b2c3 your commit\n|/\n* 1d0a5b6 starting point\n\n# git rebase: your commit is put back after hers, with a new number\n* 8b2c4d6 (HEAD -> main) your commit\n* 3f9d8e7 (origin/main) hers\n* 1d0a5b6 starting point',
        label: 'Two ways to bring them together, the same content in the end',
      },
      {
        content:
          '**Which one to choose?** `git merge origin/main` keeps both histories and adds a commit that joins them. `git rebase origin/main` puts your commit back **after** the one of your colleague: the history stays in a straight line, but your commit changes number. Both are right: follow the habit of the team. `git pull --no-rebase` and `git pull --rebase` get and join in one go.\n\nOn your computer, `git merge` may open an editor for the message of the commit: it is already filled in, save and close. The `--no-edit` option avoids it.',
      },
      {
        content:
          'When a push is refused, many pages recommend `git push --force`. On a shared branch, it **erases the work of the others** from the server, without asking them. Never do it on `main`.',
      },
      {
        content:
          'A `git pull` on its own stops here on `Need to specify how to reconcile divergent branches`: Git asks you to choose between the two ways. If it merges without asking, the choice is already made in your settings: the installer of Git for Windows offers it. To have it always merge without asking: `git config --global pull.rebase false`.',
      },
    ],
    exercise: {
      instruction: 'Your contact page is recorded, all that is left is to send it. Except that Alice published a change five minutes ago.',
      hint: 'Each step says the result to reach. Read Git\'s messages: they often say what comes next.',
      successMessage:
        'Both pieces of work are online, and nobody lost anything. A refusal is not an error: it is GitHub telling you “get what is there first”. Get, look, bring together, send again: you will do this every week.',
      steps: [
        {
          instruction: 'Send your work to GitHub. It is going to be refused: that is expected. Read its answer.',
          hint: 'The command that “pushes”, with no option.',
        },
        {
          instruction: 'Get what GitHub has and you do not, without changing anything in your files.',
          hint: 'The refusal gives the word itself, in brackets.',
        },
        {
          instruction: 'Look at the map of every branch: your commit and Alice\'s start from the same point.',
          hint: 'The history command, with three options: one line per commit, the drawing, every branch.',
        },
        {
          instruction: 'Bring the two pieces of work together in your `main` branch, whichever way you like.',
          hint: 'Merge or replay: the theory shows both. The name to give is the one of the server\'s branch.',
        },
        {
          instruction: 'Send again. This time, GitHub accepts.',
          hint: 'The same command as in the first step. Nothing to force.',
        },
      ],
    },
  },
};
