/** Final missions of Navigation, Permissions and Processes in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

type Lessons = ModuleBody['lessons'];

export const MISSION_NAVIGATION_EN: Lessons = {
  'mission-navigation': {
    description: 'No command given: search unknown archives, and come back home safely',
    blocks: [
      { content: 'Last lesson of the module, and this time nobody gives you the command. A colleague left and all that remains is a folder named `archives`. Somewhere inside, there is a `clients` folder, and a note about the Durand case.' },
      { content: 'In an unknown place, you always go through the same round: where am I, what is here, where do I go? Three commands are enough. `..` goes up one floor when you took the wrong door.' },
      { content: 'No need to move one folder at a time: a path can cross several of them at once, like `cd Documents/2019/lettres`.' },
    ],
    exercise: {
      instruction: 'Find the `clients` folder and what it hides, then come back home. No command is given.',
      hint: 'Each step gives a lead, not the command.',
      steps: [
        { instruction: 'Go into the `archives` folder.', hint: 'The verb is “change folder”, and the shell says “directory”: the command keeps only two letters.' },
        { instruction: 'Only one of the three years contains a `clients` folder. Find which one, and go into that folder.', hint: 'Look at what each year contains before you move. A command can list a folder without entering it.' },
        {
          instruction: 'The folder looks empty. It is not: display the name of what it hides.',
          instructionByEnv: { windows: 'Display what this folder contains. A name that starts with a dot is hidden on Linux and macOS, not on Windows.' },
          hint: 'A name that starts with a dot only shows when you ask for it: an option of the command that lists.',
          hintByEnv: { windows: 'The command that lists is enough, with nothing more.' },
        },
        { instruction: 'Your manager asks where this folder is. Display its full path.', hint: 'Three letters, for “print working directory”, the folder you work in. It is the answer to “where am I?”.' },
        { instruction: 'Job done: go back to your home folder.', hint: 'The shortest move of all: the command finds its way home on its own. A sign also stands for that folder.' },
      ],
      successMessage: 'Mission accomplished: you found a folder in unknown archives, saw what it was hiding, and found your way back. This is what people do when they arrive on any server.',
    },
  },
};

export const MISSION_PERMISSIONS_EN: Lessons = {
  'mission-permissions': {
    description: 'No command given: lock a shared folder where everyone can do everything',
    blocks: [
      { content: 'Last lesson of the module, with no command given. The `partage` folder is used by the whole team. Someone “opened everything so that it works”: a password can be read by anyone, a whole folder can be changed by everyone. It is up to you to put the locks back.' },
      { content: 'The rule is always the same: everyone gets **the right they need, and not one more**. You look first, then you fix, one item at a time, and you check.' },
      {
        content: 'To take a right away without touching the others, say who, then minus, then what: `chmod o-r fichier` removes reading for the others. With digits, you set everything at once.',
        contentByEnv: { windows: 'To remove an account or a group from the rights of a file: `icacls notes.txt /remove "bob"`. The group that stands for everybody is called `Everyone`.' },
      },
    ],
    exercise: {
      instruction: 'Lock `partage`: each item must get back the rights it deserves. No command is given.',
      hint: 'Each step gives a lead, not the command.',
      steps: [
        {
          instruction: 'Start by looking: display the rights of everything `partage` contains.',
          instructionByEnv: { windows: 'Start by looking: display who has rights on `acces.txt`.' },
          hint: 'The command that lists has a long version: one more letter.',
          hintByEnv: { windows: 'The Windows tool that reads the rights of a file has a six-letter name, with “acl” in the middle. Get-Acl works too.' },
        },
        {
          instruction: '`acces.txt` contains a password. Only you must be able to read it and change it.',
          instructionByEnv: { windows: '`acces.txt` contains a password, and the `Everyone` group can change it. Take away all the rights of this group on the file.' },
          hint: 'Three digits: read and write for you, nothing for the group, nothing for the others. It is the setting of a private key.',
          hintByEnv: { windows: 'The same tool, with the option that means “take away”, then the name of the group.' },
        },
        {
          instruction: '`relance.sh` is a script, and nobody can run it. Give yourself this right, without letting the others change the file.',
          instructionByEnv: { windows: 'Scripts are blocked on this computer. Allow yours, for your account only.' },
          hint: 'The letter of the right to run, to be added for the owner of the file.',
          hintByEnv: { windows: 'The execution policy is set for a scope: yours is called CurrentUser. The value you choose accepts your local scripts.' },
        },
        {
          instruction: '`comptes.txt` belongs to `root`: you can no longer change it. Become its owner again.',
          instructionByEnv: { windows: 'Take ownership of `comptes.txt`: its former owner left the team.' },
          hint: 'The name of the command is “change owner”, shortened. Only the administrator may give a file away.',
          hintByEnv: { windows: 'A tool whose name means “take possession”, with an option to point at the file.' },
        },
        {
          instruction: 'Last door: anyone can add or delete files in the `factures` folder. Only you must be able to. The others can still open it.',
          instructionByEnv: { windows: 'Last door: the `Everyone` group can delete everything in the `factures` folder. Take its rights away.' },
          hint: 'Only one right is too many, for the group and for the others. Remove it, or write the three usual digits of a folder.',
          hintByEnv: { windows: 'Same move as for `acces.txt`, on a folder.' },
        },
      ],
      successMessage: 'Mission accomplished: the password is protected, the script can run, and nobody can empty the invoices folder any more. “Open everything so that it works” is never the right answer.',
      successMessageByEnv: { windows: 'Mission accomplished: the password is protected, your scripts are allowed, and nobody can empty the invoices folder any more. “Open everything so that it works” is never the right answer.' },
    },
  },
};

export const MISSION_PROCESSUS_EN: Lessons = {
  'mission-processus': {
    description: 'No command given: find the culprits, stop them, and keep the site up',
    blocks: [
      { content: 'Last lesson of the module, with no command given. A colleague calls you: “everything is slow”. Several programs run on their machine, including the server of the site, `node`, which must not be stopped.' },
      { content: 'A slow machine is short of something. Most often, it is **processor**: a program calculates without end. Or **memory**: a program keeps everything for itself. You look for the culprit on each side before stopping anything.' },
      { content: 'A number stands for a single program. A name sometimes stands for several: handy when the same one runs three times, dangerous when you did not check.' },
    ],
    exercise: {
      instruction: 'Give this machine its speed back, without stopping `node`. No command is given.',
      hint: 'Each step gives a lead, not the command.',
      steps: [
        {
          instruction: 'Which program uses the processor most? Display the list with the greediest ones on top.',
          hint: 'The detailed view of processes can be sorted: by the processor column, from largest to smallest. The lesson on `top` shows two ways.',
          hintByEnv: { windows: 'The list of processes goes into the command that sorts, on the processor column, from largest to smallest.' },
        },
        {
          instruction: 'Stop this program, and only this one.',
          hint: 'Its number is in the PID column. A simple request to stop is enough.',
          hintByEnv: { windows: 'Its number is in the Id column. The verb is “Stop”.' },
        },
        { instruction: 'That is better, but the memory is still full. Find the program that takes most of it: display it at the top of the list.', hint: 'The same list, sorted on another column.' },
        {
          instruction: 'That one is your colleague\'s software, in the middle of their work: leave it alone. But `synchro` runs three times. Stop all three, in a single command.',
          hint: 'Three numbers in a row, or a command that aims at a name.',
          hintByEnv: { windows: 'The command that stops accepts a name instead of a number.' },
        },
        { instruction: 'Check before calling your colleague back: display what is still running.', hint: 'The first command of the module.' },
      ],
      successMessage: 'Mission accomplished: the processor breathes, the extra copies are gone, the site and your colleague\'s work are still running. The memory is still taken by that software: it is up to your colleague to decide. Looking before stopping is what the job is all about.',
    },
  },
};
