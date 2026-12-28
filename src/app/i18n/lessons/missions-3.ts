/** Final missions of Git and GitHub in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

type Lessons = ModuleBody['lessons'];

export const MISSION_GIT_EN: Lessons = {
  'mission-git': {
    description: 'No command given: repair, ignore, record on a branch, merge',
    blocks: [
      { content: 'Last lesson of the module, with no command given. Someone worked too fast in this repository: `README.md` is damaged, a log is lying around, and a new page is waiting to be recorded. You are going to clean everything up, without losing anything useful.' },
      { content: 'The habit that saves you: ask for the state of the repository before and after each move. Git tells you what changed, what is ready to be recorded, and often suggests the next command itself.' },
      { content: 'Going back to the recorded version erases for good what was not recorded. So you always look at the difference first.' },
    ],
    exercise: {
      instruction: 'Clean up the `projets` repository and add the team page to it. No command is given.',
      hint: 'Each step gives a lead, not the command.',
      steps: [
        { instruction: '`README.md` changed since the last commit. Display what changed, line by line.', hint: 'Git has a command that shows the difference, and its name is short for that word.' },
        { instruction: 'The whole text was replaced by a slip of the keyboard. Put `README.md` back as it was in the last commit.', hint: 'Bring it back to its former state: the verb, then the name of the file.' },
        { instruction: '`essai.log` has no business in Git. Make Git stop offering it, without deleting it and without losing the existing rules.', hint: 'The list of files to ignore is a file of the repository. Read it, then add a line at the end.' },
        { instruction: 'Nobody works directly on `main`. Create the branch `feature/equipe` and move to it.', hint: 'A single command creates the branch and moves to it, with an option.' },
        { instruction: 'Record `equipe.html` and `.gitignore` in a commit of this branch.', hint: 'Two moves: prepare the files, then record them with a short message.' },
        { instruction: 'The page was reviewed and accepted. Bring it into `main`, then delete the branch, now useless.', hint: 'You merge from the branch that receives: move to it first. A branch is deleted with a one-letter option.' },
      ],
      successMessage: 'Mission accomplished: the text is repaired, the log stays on your machine, and the team page is in `main` with a clean history. You can take over a repository that someone else left in a mess.',
    },
  },
};

export const MISSION_GITHUB_EN: Lessons = {
  'mission-github': {
    description: 'No command given: fetch, compare, settle the conflict, publish',
    blocks: [
      { content: 'Last lesson of the module, with no command given. Alice and you changed the title of the same page, each on your own side. She published first. Your push will be refused until you bring her work in.' },
      { content: 'Receiving is not merging. You can first **receive** the commits of others without changing anything on your side, read them calmly, and decide afterwards to bring them in.' },
      { content: 'When GitHub refuses a push, it is tempting to force it. On a shared branch, forcing erases the work of others. The right answer is always to fetch, merge, then push again.' },
    ],
    exercise: {
      instruction: 'Bring Alice\'s work in, keep her title, and publish it all. No command is given.',
      hint: 'Each step gives a lead, not the command.',
      steps: [
        { instruction: 'Get what was published on GitHub, without changing any of your files.', hint: 'Two commands can receive: one merges at once, the other does not. Take the second.' },
        { instruction: 'Before bringing anything in, read: display the message of Alice\'s commit.', hint: 'The history can be displayed for another branch than yours: the one on the server is called `origin/main`.' },
        { instruction: 'Bring Alice\'s work into your `main` branch. Git will stop on a conflict: that is expected.', hint: 'The verb is “merge”, followed by the name of the branch on the server.' },
        { instruction: 'Show `index.html`: both titles are there. Keep Alice\'s (the work coming in), without Git\'s marks, and finish the merge.', hint: 'Three moves: fix the file (by hand in an editor, or by asking for her whole version), tell Git that it is settled, then record.' },
        { instruction: 'Publish the result on GitHub.', hint: 'The same command would have been refused at the start. This time, you have everything the server has.' },
      ],
      successMessage: 'Mission accomplished: both commits are in the history, the right title is online, and nobody lost their work. This is the daily life of a team, and you have just settled it without forcing.',
    },
  },
};
