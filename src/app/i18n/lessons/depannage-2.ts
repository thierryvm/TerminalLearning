/** Module « Dépanner un poste » in English, lessons 3 and 4. Guarded by src/test/i18n/lessons.test.ts. */
import type { LessonBody } from './types';

export const DEPANNAGE_2_EN: Record<string, LessonBody> = {
  services: {
    description: 'The printer no longer prints anything: find the background program that stopped, start it again, and prove that it runs',
    blocks: [
      {
        content:
          'A **service** is a program without a window, started by the machine itself. Nobody sees it, until the day it stops: no more printing, no more sound, no more backup. The user says "the printer is broken". The technician starts by looking at the service.',
      },
      {
        content:
          '**A single tool: `systemctl`.** You give it an action, then a service.\n• `systemctl status cron`: how is it, since when, and its last log lines.\n• `systemctl --failed`: all the services that ended in error.\n• `sudo systemctl start cron` starts it, `stop` stops it, `restart` stops it then starts it again.\n• `sudo systemctl enable cron`: it will start by itself with the machine. `enable --now` also starts it right away.\n\nReading is open to everyone. Acting requires `sudo`. Printing, on Linux, is called `cups`.',
        contentByEnv: {
          macos:
            '**A single tool: `launchctl`.** The services of the system are read and started again as an administrator.\n• `sudo launchctl list`: one line per service. First its process number, or a dash `-` if it is not running; then how it ended last time, `0` when all is well; finally its name. The list is long: filter it with `grep`. A dash alone is not a failure: macOS starts some services on demand. A dash followed by a number other than `0` is.\n• `sudo launchctl kickstart -k system/com.openssh.sshd` starts a service again, here the one for SSH connections. `-k` stops the old one if it is still running, and the name is written after `system/`. macOS protects a few services and refuses to touch them.\n\nPrinting is called `cups`, on a Mac as on Linux. Its full name is `org.cups.cupsd`.',
          windows:
            '**A family of commands, `…-Service`.** You give them the name of the service.\n• `Get-Service W32Time`: is it running? `Running` means yes, `Stopped` no.\n• `Start-Service W32Time` starts it, `Stop-Service` stops it, `Restart-Service` does both.\n• `Set-Service W32Time -StartupType Automatic`: it will start by itself with Windows. With `-Status Running` added, it also starts right away. A `Disabled` service refuses to start.\n\nReading is open to everyone. Acting requires a PowerShell opened **as administrator**: that is the case here. Printing, on Windows, is called `Spooler`.',
        },
      },
      {
        content: '$ systemctl is-active cron\nactive\n\n$ systemctl is-enabled cron\nenabled',
        contentByEnv: {
          macos: '$ sudo launchctl list | grep timed\n131\t0\tcom.apple.timed',
          windows: 'PS> Get-Service W32Time\n\nStatus   Name               DisplayName\n------   ----               -----------\nStopped  W32Time            Windows Time\n\nPS> Get-Service W32Time | Select-Object Name, StartType\n\nName    StartType\n----    ---------\nW32Time    Manual',
        },
        label: 'Is it running? Does it start by itself?',
        labelByEnv: { macos: 'A service that runs: number 131, no error' },
      },
      {
        content:
          '**Two different questions.** "Is it running now?" and "will it start the next time the machine is turned on?". A service that was started but not enabled works today, and the same person calls you back tomorrow morning.',
        contentByEnv: {
          macos:
            '**Two different questions.** "Is it running now?" and "why did it stop?". macOS starts most of its services again by itself. When one of them falls every day, starting it again is no longer enough: the Console app shows what it wrote just before it stopped.',
        },
      },
      {
        content:
          '**Running is not answering.** A service can be active and be of no use: a site can run and turn everyone away. So on a server, you ask the question as a visitor would: `curl localhost` asks for the home page of the site of the machine itself, whose name is always `localhost`. The page shows as text: the site answers. `Failed to connect`: nobody is listening, the service is stopped. `403 Forbidden`: it answers, but it is not allowed to read the page.',
        contentByEnv: {
          windows:
            '**Running is not answering.** A service can be active and be of no use: printing runs, but the queue is stuck. After the state of the service, always try what the user would do: print a page, open the site, send the message.',
        },
      },
      {
        content:
          'A service that falls again is not repaired. Always read **why** it stopped: `systemctl status` shows its last lines, `sudo journalctl -u cron` all the others. And never stop a service you do not know: others may depend on it.',
        contentByEnv: {
          macos:
            'Never stop a service you do not know: others may depend on it. And warn the person before you start printing again: the documents being sent will sometimes have to be sent again.',
          windows:
            'A service that falls again is not repaired. Always read **why** it stopped: the `System` log keeps an error from the `Service Control Manager` at the exact time of the failure. And never stop a service you do not know: others may depend on it.',
        },
      },
      {
        content:
          'If printing falls again as soon as it is started, a damaged document often blocks the queue. Empty the queue, then start the service again. It is one of the most common failures in an office.',
      },
    ],
    exercise: {
      instruction: 'At the registry office, nothing has come out of the printer since 8:41. The cable and the paper are fine. Take care of the printing service.',
      hint: 'Look, act, check: three steps, three commands.',
      steps: [
        {
          instruction: 'What state is the printing service in? Show it.',
          hint: 'The theory shows how to read the state of a service, and what the printing one is called.',
        },
        {
          instruction: 'It stopped at 8:41. Get it running again.',
          instructionByEnv: { macos: 'It is stopped, on an error. Get it running again.', windows: 'It is stopped. Get it running again.' },
          hint: 'An action, then the name of the service. Acting requires administrator rights.',
          hintByEnv: { macos: 'The action that starts a service again expects its full name, after `system/`.', windows: 'Same family of commands, another verb at the start.' },
        },
        {
          instruction: 'No message? That is a good sign, but it is not a proof. Show the state of the service again.',
          hint: 'The command of the first step: the up arrow brings it back.',
        },
      ],
      successMessage: 'The printer is back! You looked before acting, then checked after: that is what separates a repair from a stroke of luck. If the service falls again tomorrow, the next question will be: why?',
    },
  },
  'mission-poste': {
    description: 'No command given: three causes to find and repair, then a report that the user understands',
    blocks: [
      {
        content:
          'Nadia, in accounting, calls you: "Everything is slow, I can no longer save my budget, and the printer does nothing." Three complaints, perhaps three causes. The computer is yours. This time, nobody tells you what to type: everything is in the lessons of this module and in those on processes and the disk.',
      },
      {
        content:
          '**The method, in order.**\n• **The processor**: does one program take almost everything? You stop that one, and not the others.\n• **The disk**: is it full? Which file weighs the most? Can you do without it?\n• **The service**: is it running, and will it come back at the next start?\n• **The report**: what you found, what you did.',
          contentByEnv: {
            macos:
              '**The method, in order.**\n• **The processor**: does one program take almost everything? You stop that one, and not the others.\n• **The disk**: is it full? Which file weighs the most? Can you do without it?\n• **The service**: is it running? If not, start it again.\n• **The report**: what you found, what you did.',
          },
      },
      {
        content:
          '**Before deleting, read.** A big file is not a useless file. Look for a note next to it, ask the person, and check that a copy exists elsewhere. Deleting the only copy of a backup is the mistake nobody recovers from.',
      },
      {
        content:
          '**A good report reads without you.** One line per problem: the cause, then what you did. "The photos were filling the disk. Moved to the server." No blame, no jargon: the person must be able to tell it to their manager.',
      },
      {
        content:
          'Before you hang up, ask the person to try in front of you: save, print. A repair is finished when they say so, not when you think so.',
      },
    ],
    exercise: {
      instruction: 'Give Nadia back a computer that works, without touching her work, then write to her what happened.',
      hint: 'One complaint at a time: look, repair, check.',
      steps: [
        {
          instruction: 'Everything is slow: one program takes almost all of the processor. Find it and stop it, and only it.',
          hint: 'List the programs, from the greediest to the lightest. Note its name or its number, then stop it.',
        },
        {
          instruction: 'Impossible to save: the disk is full. Find the file that fills it, check that you can do without it, then delete it, and only it.',
          hint: 'Measure the folders, then look into the heaviest one. A small text file there explains everything.',
        },
        {
          instruction: 'The printer does nothing. Get its service running again, and make sure that it starts by itself tomorrow morning.',
          instructionByEnv: { macos: 'The printer does nothing. Get its service running again.' },
          hint: 'Two questions: is it running? Is it enabled at startup? One option settles both at once.',
          hintByEnv: { macos: 'The full name of the service is in the list, with its state.', windows: 'Look at its startup type. A disabled service refuses to start: in which order should you act?' },
        },
        {
          instruction: 'Write to Nadia, in `compte-rendu.txt`, in your home folder: the three causes, and what you did. Name the program you stopped.',
          hint: 'The program, the disk, the printer: a short sentence for each. `>` creates the file, `>>` adds a line.',
        },
      ],
      successMessage: 'Repair finished! The runaway program is stopped, the disk breathes, the printer is back, and Nadia knows why. One computer, three causes, no data lost: that is exactly what is expected of a support technician.',
    },
  },
};
