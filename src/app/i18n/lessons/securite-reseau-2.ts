/** Last three lessons of « Sécurité réseau » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const SECURITE_RESEAU_2_EN: ModuleBody['lessons'] = {
  'empreinte-serveur': {
    description: 'Check the key of a server before trusting it with a password, and spot the one posing as another',
    blocks: [
      {
        content:
          'Encrypting a conversation is useless if you are talking to the wrong person. An attacker placed between you and the server can answer in its place, read everything you send, then pass it on: this is the **man-in-the-middle** attack.\n\nTo prevent it, each server has a unique key. Its public part boils down to one short line, its **fingerprint**. Same server, same fingerprint. A single difference, and it is another key.',
      },
      {
        content:
          '**Two ways to check.**\n• **HTTPS**: a recognised authority checked that the domain belongs to whoever asks, and signs a certificate. Your browser checks the signature for you.\n• **SSH**: there is no authority. On the first connection, SSH shows you the fingerprint and asks whether you recognise it. Many people type `yes` without reading. Yet the whole security rests on that question.',
      },
      {
        content: '$ ssh-keyscan -t ed25519 moulin.example > moulin.txt\n# moulin.example:22 SSH-2.0-OpenSSH_9.6p1 Ubuntu-3ubuntu13.20\n$ ssh-keygen -lf moulin.txt\n256 SHA256:urwYIxYjoYeGRx6fM8gzRE2vmHP5G/406ahw1qD1qAw moulin.example (ED25519)',
        contentByEnv: {
          windows: 'PS> ssh-keyscan -t ed25519 moulin.example > moulin.txt\n# moulin.example:22 SSH-2.0-OpenSSH_9.6p1 Ubuntu-3ubuntu13.20\nPS> ssh-keygen -lf moulin.txt\n256 SHA256:urwYIxYjoYeGRx6fM8gzRE2vmHP5G/406ahw1qD1qAw moulin.example (ED25519)',
        },
        label: 'Copy the key of a server, then compute its fingerprint',
      },
      {
        content:
          '`ssh-keyscan` asks the server for its key, without logging in. `-t ed25519` picks the type of key, here the most modern one. You can give **several servers** in a row, separated by a space.\n\n`ssh-keygen -l` shows the fingerprint instead of creating a key, and `-f` names the file to read. The answer gives the size, the fingerprint, the server and the type.',
      },
      {
        content:
          '`ssh-keyscan` brings back what the server **claims** to be. If an attacker is in the middle, you copy their key. The check only exists if you compare with a fingerprint received **another way**: on the phone, on paper, in the console of the hosting provider.',
      },
      {
        content:
          '**A fingerprint changed?** SSH stops you with a big message: `REMOTE HOST IDENTIFICATION HAS CHANGED`. There are two explanations. The server was reinstalled, or someone is posing as it. In both cases, you do not force your way: you call the administrator.',
      },
    ],
    exercise: {
      instruction: 'Before you trust the two servers of the bakery with a password, check that they are the ones in `fiche.txt`. One of the two is lying.',
      hint: 'The sheet gives the names and the right fingerprints. It is up to you to get the ones the servers show.',
      steps: [
        {
          instruction: 'Read the sheet, then fetch the key of the **two** servers it names, into a single file: `cles.txt`.',
          hint: 'The command of the theory accepts several servers. Otherwise, do it in two goes and add with `>>`.',
        },
        {
          instruction: 'A key is too long to compare by eye. Show the **fingerprint** of each key in `cles.txt`.',
          hint: 'It is the tool that creates SSH keys, with the option that shows instead of creating.',
        },
        {
          instruction: 'Compare with `fiche.txt`. In `alerte.txt`, write the full name of the server whose fingerprint does not match.',
          hint: 'Show the sheet right after the fingerprints. The first characters are often enough to see the difference.',
        },
      ],
      successMessage: 'Well done! The backup server does not show the right key. Reinstalled, or impersonated? The administrator will tell you. In the meantime, no password has left.',
    },
  },
  'pare-feu': {
    description: 'Choose what the outside can reach, without locking yourself out',
    blocks: [
      {
        content:
          'A **firewall** stands in front of the ports and decides who gets through. The good rule fits in one sentence: **everything is closed, except what you open on purpose**. Listing the dangers does not work, because you always forget one. The list of what is useful is short, and easy to read again.',
      },
      {
        content:
          '**The firewall of Ubuntu: `ufw`.** It always asks for `sudo`.\n• `sudo ufw status`: is it on, and with which rules?\n• `sudo ufw allow 8080/tcp`: let traffic in on port 8080.\n• `sudo ufw delete allow 8080/tcp`: remove this rule.\n• `enable` turns it on, `disable` turns it off.\n\nOnce on, `ufw` refuses everything that comes in and lets everything out. The rules are prepared **while it is off**. The lines marked `(v6)` repeat each rule for IPv6 addresses.',
        contentByEnv: {
          macos:
            '**The firewall of macOS.** It is set in System Settings > Network > Firewall, or with a command that has no short name. You call it by its full path, and you need `sudo` to change a setting.\n• `/usr/libexec/ApplicationFirewall/socketfilterfw --getglobalstate`: is it on?\n• `--setglobalstate off`: turn it off. With `on`, it turns on.\n• `--getstealthmode`: read the **stealth mode**. `--setstealthmode off` stops it; with `on`, it starts.\n\nThis firewall thinks in programs, not in ports. In stealth mode, the Mac no longer answers unknown machines that probe it.',
          windows:
            '**The firewall of Windows** works with rules. Any software can add its own during its installation, often without anyone reading it again.\n• `Get-NetFirewallRule -DisplayName "Serveur Web*"`: read the rules whose name starts that way. Look at `Enabled` and `Action`.\n• `Disable-NetFirewallRule -DisplayName "Serveur Web 8080"`: switch a rule off, without losing it.\n• `New-NetFirewallRule -DisplayName "Bloquer 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Block`: create one.\n\nA rule that blocks always wins over a rule that allows. On a real computer, you need to open PowerShell as administrator.',
        },
      },
      {
        content:
          '**The classic trap.** You manage a server remotely, over SSH. You turn on the firewall without having allowed port 22: the door closes behind you, and you are outside. **First the rule for SSH, then the switch.** On a real server, `ufw` even asks you to confirm before it turns on.',
        contentByEnv: {
          macos:
            '**A firewall does not protect against everything.** It stops the connections that **come in**. It does not protect you from a booby-trapped link you click: in that case, you are the one who starts the conversation.',
          windows:
            '**The classic trap.** You manage a computer through remote desktop and you block port 3389: the door closes behind you. Before you block a port, always ask yourself whether you are using it right now.',
        },
      },
      {
        content:
          '**Two barriers are better than one.** The program listens on `127.0.0.1`, and the firewall closes the port. If an update undoes the first, the second still holds. This is **defence in depth**. Hosting providers often have a third firewall, in the web console: remember to read it too.',
      },
      { content: 'Read your rules again every three months. For each one, a question: “who needs it, today?” If nobody can answer, remove it.' },
    ],
    exercise: {
      instruction: 'The database of the bakery (port 5432) is visible to everyone. Close it, while keeping the website and SSH open.',
      instructionByEnv: {
        macos: 'Prepare this MacBook for a public Wi-Fi: firewall on and stealth mode.',
        windows: 'The database (port 5432) is open to the whole network. Switch off the faulty rule, then block the port.',
      },
      hint: 'Look, prepare, act, then check. The theory shows each move on another port.',
      hintByEnv: { macos: 'Look, act, then check. The theory shows the options the other way round.' },
      steps: [
        {
          instruction: 'Is the firewall on? Show its state.',
          instructionByEnv: { windows: 'A rule named after PostgreSQL exists. Show it: is it active, and what does it do?' },
          hint: 'It refuses to answer without administrator rights.',
          hintByEnv: { macos: 'The full path of the command is in the theory: the Tab key or a copy and paste avoid typos.', windows: 'You only know the start of the name: think of the wildcard `*`.' },
        },
        {
          instruction: 'Off. Before you turn it on, prepare the rules: let SSH in, then the website over HTTPS.',
          instructionByEnv: { macos: 'Off. Turn it on.', windows: 'Active, and it lets everyone in. Switch it off, without deleting it.' },
          hint: 'One rule per port. Both numbers are in the welcome message.',
          hintByEnv: { macos: 'It is the same command, with the option that changes the general state. You need administrator rights.', windows: 'This command wants the full name of the rule, just as `DisplayName` shows it.' },
        },
        {
          instruction: 'The right doors are planned. Turn on the firewall: the database must end up closed.',
          instructionByEnv: { macos: 'On. On a public Wi-Fi, it is also better not to answer strangers: turn on the stealth mode.', windows: 'An update may switch this rule on again. Add a second barrier: a rule of your own, that **blocks** port 5432 inbound.' },
          hint: 'A single word after `ufw`. No need to write a rule for the database: whatever is not open is closed.',
          hintByEnv: { macos: 'Same command, with the option of the stealth mode.', windows: 'Take the example of the theory: the direction, the protocol, the port and the action.' },
        },
        {
          instruction: 'A setting is only certain once read again. Show the state of the firewall again, with its rules.',
          instructionByEnv: { macos: 'A setting is only certain once read again. Show the state of the stealth mode.', windows: 'A setting is only certain once read again. Show your new rule, and check `Enabled` and `Action`.' },
          hint: 'The same command as in the first step.',
          hintByEnv: { macos: 'The option that reads the stealth mode, not the one that changes it.', windows: 'The same command as in the first step, with the name of your rule.' },
        },
      ],
      successMessage: 'Well done! This machine now shows only what is useful, without cutting anything needed. Look, prepare, act, read again: this order will save you many cold sweats.',
    },
  },
  'mission-reseau': {
    description: 'With no command given: three flaws to find, one to repair, and a report the client can read',
    blocks: [
      {
        content:
          'The harbour bookshop, La Librairie du Port, trusts you with its server for a morning. “Everything works, but we would like to sleep well.” Your mission: find what sticks out, write it down, and close what can be closed right away. Everything you need is in the five previous lessons.',
      },
      {
        content:
          '**The method, in order.**\n• **The machine**: which ports are open, and to whom? Only the website (443) and SSH (22) are intended.\n• **The neighbours**: are the servers it connects to the right ones?\n• **The name**: is someone writing in the place of the bookshop?\n• **The repair**: one thing at a time, then a check.',
      },
      {
        content:
          '**A good finding has three parts**: what you saw, what it allows, what to do. “Port 5900 is open to everyone. Anyone can try to take control of the screen. Close it today.” The client needs nothing more.',
      },
      {
        content:
          'An audit is done **with a written agreement**, which says which machines you may touch and until when. Here, you are trusted with a single server. The two other names on the sheet are there to compare fingerprints, not to get in.',
      },
      {
        content:
          'Real auditors also use tools such as `nmap`, which maps a whole network. To practise without risk, there are online labs made for it, such as TryHackMe, Hack The Box or Root-Me. The reflexes of this module are useful there from the first day.',
      },
    ],
    exercise: {
      instruction: 'Find the three flaws and note them in `audit.md`, in your home folder. Then protect the machine.',
      hint: 'One flaw per lesson: the ports, the fingerprints, the emails. Make the same moves again.',
      steps: [
        {
          instruction: '**The machine.** One service is visible to everyone, although only the website uses it. Write its port number in `audit.md`.',
          hint: 'List the ports that wait, then look at the address in front of each one.',
        },
        {
          instruction: '**The neighbours.** `fiche.txt` gives the fingerprints of two servers. Which one is not what it claims to be? Add its full name to `audit.md`.',
          hint: 'Ask both servers for their key, compute the fingerprints, compare with the sheet.',
        },
        {
          instruction: '**The name.** Two emails claim to be sent by `librairie.example`. One comes from a server that has no right to. Add the address of this server to `audit.md`.',
          hint: 'The domain publishes the list of its senders. Compare it with the origin of each message.',
        },
        {
          instruction: '**The repair.** Close the port of the first flaw with the firewall. The website and SSH must stay open.',
          instructionByEnv: { macos: '**The repair.** The firewall of a Mac does not close one given port: the database will have to listen on `127.0.0.1`. In the meantime, protect the machine: firewall on and stealth mode.', windows: '**The repair.** Add a rule that blocks the port of the first flaw, inbound.' },
          hint: 'First the rules, then the switch.',
          hintByEnv: { macos: 'Two settings, with administrator rights.', windows: 'A rule that blocks wins over the one that allows.' },
        },
      ],
      successMessage: 'Audit complete! A database seen by too many, a server to check, a fraud to report, and a machine better protected. Three clear lines are worth more than thirty pages: the bookshop can act by noon.',
    },
  },
};
