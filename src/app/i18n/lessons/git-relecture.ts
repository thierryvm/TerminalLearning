/** « Relire une Pull Request » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const GIT_RELECTURE_EN: ModuleBody['lessons'] = {
  'relire-pull-request': {
    description: 'A colleague proposes a change: read it, try it on your machine, then say what is wrong',
    blocks: [
      {
        content:
          'A Pull Request is waiting for your opinion. Reviewing is not hunting for spelling mistakes. It is answering one question: **if we add this to the project, does everything stay right?** A machine checks that the code runs. You check that it tells the truth and fits with the rest.',
      },
      {
        content:
          '**On the GitHub website**, everything happens in the “Pull requests” tab of the project. “Files changed” shows the changed lines. The green button “Review changes” (or “Submit review”) sends your opinion. It is the most common way, and there is nothing to install.',
      },
      {
        content:
          '# The same work in the terminal, with the gh tool.\n# The example reviews Pull Request number 42.\n\n#   gh pr list              the open Pull Requests, with their number\n#   gh pr view 42           who proposes what, and why\n#   gh pr diff 42           the lines added (+) and removed (-)\n#   gh pr checkout 42       its branch on your machine, to open the files\n\n# Then your opinion, only one of the three:\n#   gh pr review 42 --approve\n#   gh pr review 42 --comment --body "One question: ..."\n#   gh pr review 42 --request-changes --body "There is no ..."',
        label: 'Review from the terminal: type the line without the # at the start',
      },
      {
        content:
          '**Three possible answers.** “Approve”: it is good, it can be merged. “Comment”: a remark or a question, without blocking. “Request changes”: there is a mistake to correct before merging. This last one always asks for an explanation.',
      },
      {
        content:
          'The diff only shows what **changes**. The mistake often hides in what it does not show: another page that says the opposite. That is why you get the branch, and also open the neighbouring files.',
      },
      {
        content:
          'A good remark is about the work, never about the person. It says **where**, **what** and **why**. “The price on the tarifs page is €5, the one on the home page is €6: which one is right?” helps. “This is wrong” does not.',
      },
    ],
    exercise: {
      instruction: 'Karim proposes a page for the library website, and asks for your opinion before it goes online. A mistake is hiding in it. Find it, and tell him.',
      hint: 'The theory shows each move on Pull Request 42. Yours has another number.',
      successMessage:
        'Karim knows what to correct, and why. No machine would have seen this mistake: the page displayed perfectly, it just said something false. That is what a review is for.',
      steps: [
        {
          instruction: 'Display the list of open Pull Requests, to find the number of Karim\'s.',
          hint: 'The tool of the theory, then `pr`, then the word for a list.',
        },
        {
          instruction: 'Read the lines Karim adds to the project.',
          hint: 'The word “diff” is short for “differences”. It expects the number you read in step 1.',
        },
        {
          instruction: 'Get his branch onto your machine, to open the files.',
          hint: 'The same word as the one that changed branch in the older Git commands: “checkout”.',
        },
        {
          instruction: 'Another page of the site says when the library is open. Display it, and compare it with the day announced by Karim. (In French, “dimanche” is Sunday, and “du mardi au samedi” means from Tuesday to Saturday.)',
          hint: 'List the files: the name of the page says it, “horaires” means opening hours. Then display its contents.',
        },
        {
          instruction: 'Answer Karim: request a correction, and explain in one sentence what is wrong.',
          hint: 'The theory shows three possible answers: here, there is a mistake to correct before merging. The explanation goes between quotes, after `--body`.',
        },
      ],
    },
  },
};
