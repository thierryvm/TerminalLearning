/** Mission « Un soir à l'Atelier Verdier » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const SECURITE_OFFENSIVE_3_EN: ModuleBody['lessons'] = {
  'mission-atelier-soir': {
    description: 'With no command given: an authorised test of one hour, a door to find, a proof to keep, and nothing to break',
    blocks: [
      {
        content:
          'Atelier Verdier makes tableware. Seven people, a single server, and one question from the manager, Ms Verdier: “Can someone get into our place?” She signed a mandate for you. You have an ordinary account, and one hour.\n\nThis time, nobody tells you what to type: everything you need is in the previous lessons of the module.',
      },
      {
        content:
          '**The method, in order.**\n• **The frame**: what the mandate allows, what it forbids. You write it down before you start. `READ` means read, `WRITE` means change. The folder `salaires` holds the pay slips.\n• **The door**: look for what an ordinary account can change **and** the server runs with full rights. One without the other leads nowhere.\n• **The proof**: what shows the flaw without using it.\n• **The alert**: warn the right person, in words they understand.',
      },
      {
        content: '# Notebook, Lenoir garage\nAllowed: the folder devis. Forbidden: the folder contrats\nreleve.sh: everyone can write it, root runs it\n\n# The fingerprint of the script, added to the notebook\nsha256sum /usr/local/bin/releve.sh >> notes.md',
        contentByEnv: {
          macos: '# Notebook, Lenoir garage\nAllowed: the folder devis. Forbidden: the folder contrats\nreleve.sh: everyone can write it, root runs it\n\n# The fingerprint of the script, added to the notebook\nshasum -a 256 /usr/local/bin/releve.sh >> notes.md',
          windows: '# Notebook, Lenoir garage\nAllowed: the folder devis. Forbidden: the folder contrats\nreleve.ps1: everyone can write it, SYSTEM runs it\n\n# The fingerprint of the script, added to the notebook\nGet-FileHash C:\\ProgramData\\Releve\\releve.ps1 >> notes.md',
        },
        label: 'The notebook of another test',
      },
      {
        content:
          '**Why a fingerprint?** It says what the script looked like during your visit. If it changes tomorrow, everyone will know that it changed after your visit. And it will help the client recognise a healthy copy. A precise notebook protects you as much as them.',
      },
      {
        content:
          '**Finding is not using.** Writing a single line in this script, “just to show”, means having it run by someone else\'s server. Do not leave a witness file either: the mandate only allows reading. And you do not try the door of the forbidden folder, not even to see. Without a mandate, everything you do here is against the law.',
      },
      {
        content:
          '**A serious flaw does not wait for the report.** The tester phones at once. It is 22:50, Ms Verdier does not answer: you leave her a written message, which she will read in the morning. Three lines are enough.\n• **Script**: which one, exactly.\n• **Danger**: what a person with bad intentions could do.\n• **Fix**: what has to change. She is the one who decides when.',
      },
      {
        content:
          'Your visits leave traces in the log of the server, and that is normal. Tomorrow morning, someone will have to explain them. The rest of this case is played from the other side, in the module “Logs and detection”: “The next day at Atelier Verdier”.',
      },
    ],
    exercise: {
      instruction: 'Carry out the test of Atelier Verdier: note the frame, find the door, keep a proof, warn the manager. Change nothing on her side.',
      hint: 'Start by reading the two files in your folder. The address of the shared folder is in the welcome message.',
      successMessage: 'Well done, the module is finished! A door found, a proof kept, a client warned, and not a byte changed on her side: that is exactly the job. Practise on legal machines, such as Root-Me, TryHackMe or OverTheWire. And tomorrow morning, change sides: “The next day at Atelier Verdier”, in “Logs and detection”.',
      steps: [
        {
          instruction: '**The frame.** Read the mandate. Add to your notebook, `carnet.md`, the folder you may read and the one you may not.',
          hint: 'A single line is enough, with the name of both folders. The two chevrons `>>` add at the end without erasing anything.',
        },
        {
          instruction: '**The door.** In the folder `scripts`, only one script can be changed by everyone **and** is run by the server with full rights. The file `planning.txt`, next to it, says what the server runs. Add the name of the script to your notebook.',
          hint: 'Two answers to compare: what the server runs, then the rights of each script. In a detailed list, who may write?',
        },
        {
          instruction: '**The proof.** Tomorrow, someone will need to know whether this script has changed. Add its SHA-256 fingerprint to your notebook, without touching the script.',
          hint: 'The theory does it for another script. You need the full path of yours, then `>>` to the notebook.',
        },
        {
          instruction: '**The alert.** Ms Verdier does not answer the phone. Write `alerte.md` for her, in your home folder: three lines that start with “Script”, “Danger” and “Fix”.',
          hint: 'Three lines, added one after the other with `>>`. The fix says who must no longer be able to change the script. Do not do it yourself.',
        },
      ],
    },
  },
};
