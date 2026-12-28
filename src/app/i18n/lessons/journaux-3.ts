/** Mission « Le lendemain à l'Atelier Verdier » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const JOURNAUX_3_EN: ModuleBody['lessons'] = {
  'mission-atelier-matin': {
    description: 'With no command given: in the traces of the night, tell the tester from the other visitor, keep the evidence, then repair',
    blocks: [
      {
        content:
          'Atelier Verdier makes tableware: seven people, a single server. Last night, from 22:00 to 23:00, a tester examined it with the agreement of the manager, Ms Verdier. The tester found a script that everyone can change, and left her a message. She has just read it, and calls you: “Did anyone else find it before we did?”\n\nYou have the log of the night and the notebook of the tester. Nobody tells you what to type.',
      },
      {
        content:
          '**A trace is not an attack.** Most lines of a log have a good reason to be there. Explain each of them: a planned task? an authorised visit? What is left, once everything else is explained, deserves your attention.\n\nEach line reads in this order: the date, the time, the address, the **account**, the action, the file. `READ`: read. `WRITE`: changed. `RUN`: run. The notebook and the schedule use the same words, with `COPY` for a backup.',
      },
      {
        content: '# Take two accounts already explained out of the log\ngrep -vE "caisse|stock" visites.log > reste.txt\n\n# Keep a copy, then its fingerprint\nmkdir scelles\ncp /srv/devis/tarif.sh scelles/\nsha256sum scelles/tarif.sh > scelles/empreinte.txt\n\n# Close a script: only root can still write it\nsudo chmod 755 /srv/devis/tarif.sh',
        contentByEnv: {
          macos: '# Take two accounts already explained out of the log\ngrep -vE "caisse|stock" visites.log > reste.txt\n\n# Keep a copy, then its fingerprint\nmkdir scelles\ncp /Volumes/devis/tarif.sh scelles/\nshasum -a 256 scelles/tarif.sh > scelles/empreinte.txt\n\n# Close a script: only root can still write it\nsudo chmod 755 /Volumes/devis/tarif.sh',
          windows: '# Take two accounts already explained out of the log\nGet-Content visites.log | Where-Object { $_ -notmatch "caisse|stock" } > reste.txt\n\n# Keep a copy, then its fingerprint\nmkdir scelles\nCopy-Item C:\\Devis\\tarif.ps1 scelles\nGet-FileHash scelles\\tarif.ps1 > scelles\\empreinte.txt\n\n# Close a script: take the right to change it away from the group Users\nicacls C:\\Devis\\tarif.ps1 /remove:g Users',
        },
        label: 'The moves of the morning, in another company',
      },
      {
        content:
          '**Keep before you repair.** Putting the right file back erases the wrong one, and the evidence with it. First copy what you found, with its fingerprint. The police, the insurance company or an expert may ask for it.\n\nIn a real company, the account of the visitor is also blocked at once, even before the repair. Here, it will be your advice at the end.',
      },
      {
        content:
          '**Which backup should you choose?** Not the most recent one: the last one from **before** the change. A backup made afterwards copied the problem with the rest. The fingerprint decides: if it is the same as the one of the healthy file, the copy is healthy.',
      },
      {
        content:
          '**What if the script had already run?** Here, it runs at 23:30, and it was changed later in the night: the added line has not been used yet. A single run with full rights would have changed everything. You no longer repair a file: you isolate the machine, and you reinstall it.',
      },
      {
        content:
          '**Warn.** The manager first. Then the police: a break-in is reported to them, along with your evidence. If personal data may have been seen or stolen, and this creates a risk for people, the company has 72 hours after finding out to warn the authority: the APD in Belgium, the CNIL in France.',
      },
    ],
    exercise: {
      instruction: 'Sort the traces of the night, keep the evidence, put the right script back, close the door, then write to Ms Verdier.',
      hint: 'Start by reading the two files in your folder. The address of the shared folder is in the welcome message.',
      successMessage: 'Case closed, and the module with it! The added line would have copied the pay slips among the photos of the site, tonight at 23:30. The account `stagiaire`, “intern” in French, dated from an old internship: nobody had closed it. Two things are left: keep the 06:00 backup aside, so that it is never put back, and close the old cleaning script too. To see the evening from the side of the tester, play “An evening at Atelier Verdier”, in “Offensive security”.',
      steps: [
        {
          instruction: '**Sort.** The notebook of the tester and `planning.txt`, in the shared folder, explain almost all of the log `acces.log`. Save the two lines that are left in `a-expliquer.txt`, in your home folder.',
          hint: 'Which accounts are explained? The theory takes two names out of another log, and puts the rest in a file.',
        },
        {
          instruction: '**Keep.** Someone changed a script during the night. Before any repair, put in a new folder `preuves`, in your home folder, a copy of this script and a file with its SHA-256 fingerprint.',
          hint: 'Three moves: create the folder, copy into it the script as it is this morning, then send its fingerprint to a file next to it.',
        },
        {
          instruction: '**Restore.** The server keeps two backups of the scripts, in `sauvegardes`. Only one is healthy. Put it back in place of the changed script.',
          hint: 'The notebook of the tester holds the fingerprint of the healthy script. Compare it with the one of each backup before you copy.',
        },
        {
          instruction: '**Close.** The right script is back, but everyone can still change it. Leave this right to `root` only, and keep the script executable.',
          instructionByEnv: { windows: '**Close.** The right script is back, but everyone can still change it. Take this right away from the group `Users`.' },
          hint: 'The theory closes another script. Then check the rights of yours.',
        },
        {
          instruction: '**Tell.** This script is closed, but the visitor still has an account. Write `incident.md` for Ms Verdier, in your home folder: the time of the change, the name of the script, the account that was used, and what to do with this account.',
          hint: 'One or two simple sentences. Everything is already in `a-expliquer.txt`, except the advice: what would you do with an account that nobody watches?',
        },
      ],
    },
  },
};
