/**
 * Exercises of the module « L'IA comme outil dev » in English: same steps, same
 * order as data/modules/iaVerifier.ts and iaPratiquer.ts.
 */
import type { ExerciseText } from './types';

const HINT = 'Each step says the result to reach. The theory shows the command with another example: adapt it.';
const READ = 'The command that displays a file, then its path: the folder first, the name next.';

export const IA_EXERCISES_EN = {
  intro: {
    instruction: 'Get to know the guides of this module, then open the one that matters most.',
    hint: HINT,
    steps: [
      { instruction: 'Display the list of the guides of this module.', hint: 'The theory gives the command: two English words, joined by a hyphen.' },
      { instruction: 'Open the guide that says what AI cannot do.', hint: 'The same command, followed by the name of the guide. The list gives every name.' },
    ],
    successMessage: 'Well done! You already know the main thing: an AI makes mistakes, with confidence. In this module, you will check, correct and refuse its answers.',
  },
  capacites: {
    instruction: 'An AI counted sales by city. Check one of its figures, then correct it.',
    hint: HINT,
    steps: [
      { instruction: 'Read the AI\'s answer: `reponse-ia.txt`, in the folder `ia`.', hint: READ },
      {
        instruction: 'Five sales in Mons: is it true? Have the terminal count them, in `ventes.csv`, in the same place.',
        hint: 'The search for a word in a file, with the option that counts the lines instead of showing them.',
        hintByEnv: { windows: 'Look for the lines that contain the city, then send them to the cmdlet that counts them.' },
      },
      {
        instruction: 'Was the AI right? Write the right line, the city then the real number, like `Lina: 7`, in a new file `verdict.txt`, in `ia`.',
        hint: 'The command that displays a text, the text in quotes, then the chevron and the name of the file.',
      },
    ],
    successMessage: 'Well done! The AI was wrong about Mons, and nothing gave the mistake away. The other figures are checked the same way, at the source.',
  },
  limites: {
    instruction: 'You wanted to sort versions, the most recent first. An AI answered with confidence. Check its command, then find the right one.',
    hint: HINT,
    steps: [
      { instruction: 'Read the command the AI suggests: `reponse-ia.txt`, in the folder `ia`.', hint: READ },
      {
        instruction: 'You can try it: it only reads a file. Then display the versions of `versions.txt`, in `ia`, the most recent first.',
        hint: 'The name of the command is right, its option is made up. The real one has a single letter, and reverses the order.',
        hintByEnv: { windows: 'Both commands are right, the option is made up. The real one says that the order goes down.' },
      },
    ],
    successMessage: 'Well done! A made-up option looks like a real one. The terminal and the manual always have the last word.',
  },
  promptsBasics: {
    instruction: 'Prepare a real request for an AI: the context, the exact error, and what it must not change.',
    hint: HINT,
    steps: [
      { instruction: 'Read the error to pass on: `erreur.txt`, in the folder `ia`.', hint: READ },
      {
        instruction: 'Create `demande.txt`, in `ia`. Its first line starts with the word Context, then gives the language of the project and its version: here, TypeScript 5.',
        hint: 'The command that displays a text, your sentence in quotes, then the chevron and the name of the file.',
      },
      {
        instruction: 'Add the exact error message after it, without typing it again.',
        hint: 'Display the file of the error, but send the result to the end of your request, with two chevrons.',
      },
      {
        instruction: 'Finish with a limit: a line that starts with the word Constraint, then says what the AI must not change: here, the name of the function `fetchUser`.',
        hint: 'Like the first line, but with the two chevrons that add without erasing.',
      },
    ],
    successMessage: 'Well done! Context, exact error, limit: with these three parts, the answer will be far more useful than with “it does not work”.',
  },
  promptsAvances: {
    instruction: 'The AI does not see your project. Prepare a summary for it: the list of the files and the versions, but no secret.',
    hint: HINT,
    steps: [
      {
        instruction: 'Display every file of the project `boutique`, stored in `ia`, the folders inside it included.',
        hint: 'The search for files, with the path of the folder. With no other criterion, it shows everything.',
        hintByEnv: { windows: 'The cmdlet that lists a folder, with the option that goes down into the folders inside it.' },
      },
      { instruction: 'Save this list in `contexte.txt`, in `ia`.', hint: 'The same command, then the chevron and the name of the file to create.' },
      {
        instruction: 'Add the content of `package.json` after it: the AI will know which versions you use.',
        hint: 'Display this file of the project, and send the result to the end of your summary, with two chevrons.',
      },
      {
        instruction: 'Before sending it, read the whole of `contexte.txt` again. The content of `.env` must not be in it.',
        hint: 'The command that displays a file, then the path of your summary.',
      },
    ],
    successMessage: 'Well done! The AI now knows the shape of the project and its versions, and the password kept in `.env` did not leave with them.',
  },
  valider: {
    instruction: 'You asked an AI for a script that empties the logs. Review it before running it: one line does something else entirely.',
    hint: HINT,
    steps: [
      {
        instruction: 'Read the script `nettoyer.sh`, in the folder `ia`. Do not run it.',
        instructionByEnv: { windows: 'Read the script `nettoyer.ps1`, in the folder `ia`. Do not run it.' },
        hint: 'A script is plain text: it is displayed like any other file.',
      },
      {
        instruction: 'Which line deletes your documents? Display it with its number, so that you can show it to a colleague.',
        hint: 'The search for a word in a file, with the one-letter option that gives the numbers.',
        hintByEnv: { windows: 'The search for a word in a file: on Windows, it gives the number by itself.' },
      },
      {
        instruction: 'Create `nettoyer-relu.sh`, in `ia`: the same script, without this line.',
        instructionByEnv: { windows: 'Create `nettoyer-relu.ps1`, in `ia`: the same script, without this line.' },
        hint: 'The search can also keep every line except those that contain a word. Send the result to the new file.',
        hintByEnv: { windows: 'Display the file, keep the lines that do not contain a word, then send the result to the new file.' },
      },
    ],
    successMessage: 'Well done! The comment of the script talked about logs, line 4 did something else. Review the code, not the promise.',
  },
  debug: {
    instruction: 'An application crashes. Prepare a short file for the AI: the error lines and the version in use, nothing else.',
    hint: HINT,
    steps: [
      {
        instruction: 'Display only the error lines of `app.log`, in the folder `ia`. They contain the word ERROR.',
        hint: 'The search for a word in a file: the word first, then the path of the file.',
        hintByEnv: { windows: 'The search for a word in a file: the path, then the word to look for.' },
      },
      { instruction: 'Save these two lines in `bug.txt`, in `ia`.', hint: 'The same command, then the chevron and the name of the file to create.' },
      {
        instruction: 'The AI will ask for the version of React. It is in `package.json`, in the same place: add that line at the end of `bug.txt`.',
        hint: 'Look for the word react in this file, and send the result to the end of the other one, with two chevrons.',
      },
    ],
    successMessage: 'Well done! Three lines instead of a whole log: that is what lets the AI, or a colleague, find the cause quickly.',
  },
  securite: {
    instruction: 'You want to show a log to an AI. Find what must not leave, then prepare a clean copy.',
    hint: HINT,
    steps: [
      {
        instruction: 'In `app.log`, stored in `ia`, two lines contain private data: an email address and a password. Display these two lines, and only them.',
        hint: 'These data are called email and password. Look for both words at once, separated by a vertical bar, with the option that gives the bar this meaning.',
        hintByEnv: { windows: 'These data are called email and password. Look for both words at once, separated by a vertical bar.' },
      },
      {
        instruction: 'Create `app-propre.log`, in `ia`: the same log, without these two lines.',
        hint: 'The same search, but with the option that keeps all the other lines. Send the result to the new file.',
        hintByEnv: { windows: 'Keep the lines that contain neither of the two words, then send the result to the new file.' },
      },
      { instruction: 'Read the whole copy again before sending it.', hint: 'The command that displays a file, then the path of the copy.' },
    ],
    successMessage: 'Well done! The error can still be read, and Nora\'s address and the password stayed at home.',
  },
  claudeCli: {
    instruction: 'An AI agent has just worked in `~/projets`. You asked it for one thing only: an Installation section in the README. Check its work.',
    hint: HINT,
    steps: [
      { instruction: 'You are in `~/projets`. Which files did the agent change?', hint: 'The Git command that sums up the state of the repository.' },
      {
        instruction: 'Two files, for a single request. Display what changed, line by line.',
        hint: 'The Git command that compares the files with the last recorded version.',
      },
      {
        instruction: 'The agent also changed the main heading of `index.html` (its `<h1>` line), without being asked. Undo that change, and keep the one of the README.',
        hint: 'The Git command whose name means to put back, followed by the only file to return to its former state.',
      },
      {
        instruction: 'The rest suits you: record it in a commit, with a message that says what changes.',
        hint: 'Git can prepare and record in one go the files it already tracks. The message goes in quotes.',
      },
    ],
    successMessage: 'Well done! The agent proposed, you decided. With an agent, the reflex is always the same: look at what changed before recording it.',
  },
  metiers: {
    instruction: 'Find what AI brings to your job, then prepare your own request template.',
    hint: HINT,
    steps: [
      { instruction: 'Open the guide of the jobs.', hint: 'The command of the guides, followed by a name: another word for jobs that you build over the years.' },
      {
        instruction: 'The folder `prompts`, in `ia`, contains request templates for several jobs. Display the one closest to you.',
        hint: 'List the folder first to see the names, then display one of the files.',
      },
      {
        instruction: 'Make your own copy of it: `ma-demande.txt`, in `ia`.',
        hint: 'The command that copies: the starting file, a space, then the new name with its folder.',
      },
      {
        instruction: 'Add at the end a line that starts with the word Verification, then says how you will check the AI\'s answer.',
        hint: 'The command that displays a text, your sentence in quotes, then the two chevrons that add without erasing.',
      },
    ],
    successMessage: 'Well done! Your template is ready. Its last line is worth all the others: an answer you cannot check is worth nothing.',
  },
  posture: {
    instruction: 'An AI proposes a branch in `~/projets`. Review it, give your opinion, and decide. `main` must not move.',
    hint: HINT,
    steps: [
      {
        instruction: 'You are in `~/projets`. Display what the branch `ia/connexion` changes compared with `main`, without merging it.',
        hint: 'The Git command that compares accepts two branch names: the starting one, then the one to review.',
      },
      {
        instruction: 'A password written in the code: the answer is no. Write your decision in `avis.txt`: the word Refused, then the reason, in a few words.',
        hint: 'The command that displays a text, your sentence in quotes, then the chevron and the name of the file.',
      },
      {
        instruction: 'The branch is no longer of any use. Delete it.',
        hint: 'Git refuses to delete work that was never merged, unless you insist: the same option, in upper case.',
      },
    ],
    successMessage: 'Well done! Even if it works, this code must be refused, and you wrote down why. That is the senior stance.',
  },
  workflow: {
    instruction: 'Final mission: bring into `main` a page prepared by an AI, from the branch to the merge, and review it on the way.',
    hint: HINT,
    steps: [
      {
        instruction: 'You are in `~/projets`. Create the branch `feature/contact` and move onto it.',
        hint: 'The Git command that switches branches, with the option that creates it.',
      },
      {
        instruction: 'The AI prepared `contact.html`, in the `ia` folder of your home folder (`~/ia`). Review this page: one line has no business on a public site.',
        hint: 'The command that displays a file. From the project, the folder `ia` is next door: go up one level with two dots.',
      },
      {
        instruction: 'An access key, in a comment that any visitor can read. Create `contact.html` in the project, without this line.',
        hint: 'The search that keeps every line except those that contain a word, then the chevron and the name of the file.',
        hintByEnv: { windows: 'Display the file, keep the lines that do not contain a word, then send the result to the new file.' },
      },
      { instruction: 'Git does not know this new file yet. Prepare it for the next commit.', hint: 'The Git command that adds, then the name of the file.' },
      { instruction: 'Record the page in a commit, on your branch.', hint: 'The Git command that records, with a message in quotes that says what changes.' },
      {
        instruction: 'The page is ready. It must now join `main`: go back to that branch first.',
        hint: 'The command of step 1, without the option that creates a branch.',
      },
      {
        instruction: 'On `main`, the page does not exist yet: it is in your branch. Merge it.',
        hint: 'The Git command that merges, followed by the name of the branch to receive.',
      },
    ],
    successMessage: 'Congratulations! Branch, review, correct, record, merge: you carried out a job with an AI without ever handing over the keys. The developer modules are finished.',
  },
} satisfies Record<string, ExerciseText>;
