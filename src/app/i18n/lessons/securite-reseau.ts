/** Module « Sécurité réseau » in English. Guarded by src/test/i18n/lessons.test.ts. */
import { SECURITE_RESEAU_2_EN } from './securite-reseau-2';
import { SECURITE_RESEAU_3_EN } from './securite-reseau-3';
import type { ModuleBody } from './types';

export const SECURITE_RESEAU_EN: ModuleBody = {
  description: 'What a machine shows to the network: addresses, open ports, deceptive domains, server fingerprints, firewall, and what to do when a PC is hacked, on made-up machines',
  lessons: {
    'adresses-reseau': {
      description: 'Read the addresses of a machine, recognise a private address, and find which way it goes to reach the Internet',
      blocks: [
        {
          content:
            'Before you protect a machine, you must know **which networks it is plugged into**. Each connection is called an **interface**: the cable, the Wi-Fi, a VPN. Each interface has its own IP address. So one machine often has several addresses, and each one is seen by different people.',
        },
        {
          content:
            '**Three families of addresses.**\n• `127.0.0.1`: the machine talks to itself. Nobody else can use it.\n• **Private** addresses, which start with `10.`, with `192.168.`, or with `172.16.` to `172.31.`: they only work inside a network, at home or at the office.\n• All the others, or nearly: **public** addresses, which can be reached from the Internet.\n\nThe `/24` after an address gives the size of the network. With `/24`, neighbouring machines share the **first three numbers**: `192.168.50.7` and `192.168.50.31` are neighbours, `192.168.51.31` is not.',
        },
        {
          content:
            '**Reading your addresses.** The command `ip a` (for “address”) shows everything, in detail. With `-br` (“brief”), it takes one line per interface: `ip -br a`. You read the name, the state, then the address. `lo` is the internal loop, `eth0` the cable, `wlan0` the Wi-Fi, `tun0` a VPN.\n\n**Finding the way to the Internet.** To talk to the rest of the world, the machine hands everything to a neighbour, the **gateway**: most often, your router. The command `ip route` shows the known paths. The line that starts with `default via` gives the gateway.',
          contentByEnv: {
            macos:
              '**Reading your addresses.** The command `ifconfig` shows every interface. Look for the lines that start with `inet`: the number that follows is the address. `lo0` is the internal loop, `en0` the cable or the Wi-Fi, `utun` followed by a digit a VPN. The mask `0xffffff00` is another way to write `/24`.\n\n**Finding the way to the Internet.** To talk to the rest of the world, the machine hands everything to a neighbour, the **gateway**: most often, your router. `route -n get default` shows this path, and the `gateway` line gives its address.',
            windows:
              '**Reading your addresses.** The command `ipconfig` shows every interface. The `IPv4 Address` line gives the address. `Ethernet` is the cable, `Wi-Fi` the wireless. The mask `255.255.255.0` is another way to write `/24`. On a Windows in another language, the same lines are translated.\n\n**Finding the way to the Internet.** To talk to the rest of the world, the machine hands everything to a neighbour, the **gateway**: most often, your router. The `Default Gateway` line gives its address. A VPN does not always show one.',
          },
        },
        {
          content:
            '**Why an attacker cares.** A machine plugged into two networks is a **bridge**. Once in through one, they can move to the other: this is called “pivoting”. So an audit starts with this question: does this machine really need to be on both sides?',
        },
        {
          content:
            'Your router replaces your private address with its public one when you go out to the Internet: this is network address translation, or **NAT**. It hides you a little, but it is not a firewall.',
        },
      ],
      exercise: {
        instruction: 'Write the network sheet of this server: which address to give to a colleague, and where the traffic goes out.',
        hint: 'Show, compare, then write your answer with `echo` and a redirection.',
        steps: [
          {
            instruction: 'Which networks is this server plugged into? Show all its addresses.',
            hint: 'The theory gives the command of your system. No option is required.',
          },
          {
            instruction: 'Claire works at the shop. Her computer has the address `192.168.1.44`. Which address of this server must she use? Write it in `reseau.txt`, in your home folder.',
            hint: 'In a `/24` network, two neighbours share the first three numbers.',
          },
          {
            instruction: 'Which machine does the traffic to the Internet go through? Add its address to `reseau.txt`, without erasing the first one.',
            hint: 'Look for the gateway, then add with `>>`.',
          },
        ],
        successMessage: 'Well done! You know who sees this server: the shop on one side, the VPN on the other. Next question: which doors do they find open?',
      },
    },
    'ports-exposes': {
      description: 'Tell a service kept for the machine from a service offered to everyone, and find the program behind it',
      blocks: [
        {
          content:
            'A server is a building, and each service waits behind a numbered door: the **port**. The website waits on 443, SSH on 22. An open port is not a flaw. An open port **that nobody meant to open** often is.',
        },
        {
          content:
            '**The address says who can come in.** A program chooses the address it listens on.\n• `127.0.0.1:8080`: only the machine itself. A service kept inside.\n• `0.0.0.0:8080`: every interface. Any connected network can knock on the door. macOS writes it with a star: `*:8080`.\n• `192.168.1.20:8080`: a single interface.\n\nA database on `0.0.0.0` is one of the most common mistakes. It was useful during the installation, then everyone forgot about it.',
        },
        {
          content:
            '**Listing the doors.** `ss` shows the connections, and each letter narrows the list.\n• `-t`: only TCP, the most common way to connect.\n• `-l`: only the ports that wait (“listening”).\n• `-n`: numbers, not translated into names.\n• `-p`: the program behind each port. You need `sudo` to see those of other accounts.\n\nThe letters stick together: `ss -tn` shows the current connections, as numbers. It is up to you to build the right series.',
          contentByEnv: {
            macos:
              '**Listing the doors.** `lsof` lists open files, and for the system a connection is one of them.\n• `-i`: only the network.\n• `-P`: port numbers, not translated into names.\n• `-n`: addresses, not translated either.\n\nYou need `sudo` to see the programs of other accounts. `lsof -i :8080` looks at one port only. The first column gives the program, the last one the address and the port. `(LISTEN)`, at the end of a line, means the program is waiting for someone to connect.',
            windows:
              '**Listing the doors.** `Get-NetTCPConnection` shows the connections. `-State Established` keeps only the current ones; `-State Listen` keeps only the ports that wait. `-LocalPort 8080` looks at one port only.\n\nThe last column, `OwningProcess`, is the number of the program. To know its name, give this number to `Get-Process -Id 1234`.',
          },
        },
        {
          content:
            '**You will also come across `netstat`.** It is the old command: it answers the same questions as `ss`, but many recent Linux systems no longer install it.\n\n**“Has my computer been hacked?”** These commands show who is waiting and who is talking, not whether the machine has been hacked. Dozens of connections are normal (browser, updates, synchronisation), and well-made malware can go unnoticed. They help you spot a program or an address you do not recognise, so that you can then investigate.',
          contentByEnv: {
            macos:
              '**You will also come across `netstat`.** macOS still ships it, to list connections, but `lsof` says more clearly which program is behind each one.\n\n**“Has my computer been hacked?”** These commands show who is waiting and who is talking, not whether the machine has been hacked. Dozens of connections are normal (browser, updates, synchronisation), and well-made malware can go unnoticed. They help you spot a program or an address you do not recognise, so that you can then investigate.',
            windows:
              '**You will also come across `netstat -ano`**, very common in videos. It is the classic command, still there on Windows: `-a` adds the ports that wait, `-n` keeps the numbers, `-o` gives the number of the program (`PID` column). `tasklist` or `Get-Process -Id 1234` then gives its name.\n\n**“Has my computer been hacked?”** These commands show who is waiting and who is talking, not whether the machine has been hacked. Dozens of connections are normal (browser, updates, synchronisation), and well-made malware can go unnoticed. They help you spot a program or an address you do not recognise, so that you can then investigate.',
          },
        },
        {
          content:
            '**A few ports to know.**\n• 22: SSH, the administrators\' door.\n• 80 and 443: websites.\n• 3306 and 5432: the MySQL and PostgreSQL databases.\n• 6379: Redis, a fast memory for websites. As installed, it asks for no password.\n• 3389: Windows remote desktop.',
        },
        {
          content:
            'Looking at the ports of **your own** machine is always allowed. Trying the ports of a machine that is not yours one by one (a “scan”) requires the written agreement of its owner. Without it, a court may see an attempted intrusion.',
        },
        {
          content:
            'The real repair happens in the configuration of the program: make it listen on `127.0.0.1`. The firewall, which you will soon meet, is the second barrier. Keep both.',
        },
      ],
      exercise: {
        instruction: 'One service of this server is offered to every network by mistake. Find it, and write down your finding.',
        hint: 'For each port, ask two questions: who can reach it, and is that intended?',
        steps: [
          {
            instruction: 'Show all the ports waiting for a connection, with their numbers.',
            hint: 'You need three ideas: TCP, waiting, as numbers.',
            hintByEnv: { macos: 'The services belong to other accounts: you need administrator rights to see them.', windows: 'The `-State` parameter picks which connections to show.' },
          },
          {
            instruction: 'Reminder: only the website and SSH should be seen from outside. Which **port number** is open to everyone, and should not be? Write it in `constat.md`, in your home folder.',
            hint: 'Look at the address in front of each port. `127.0.0.1` is safe.',
          },
          {
            instruction: 'Which program hides behind this port? Add its name to `constat.md`, just as the system shows it.',
            hint: 'One option of `ss` names the programs, provided you have administrator rights.',
            hintByEnv: { macos: 'The name is in the first column of your list.', windows: 'Note the number of the program (`OwningProcess`, or `PID`), then ask for the name of that process.' },
          },
        ],
        successMessage: 'Well done! Redis often keeps the sessions of the customers, and it was offered to every network. A port, a program, a sentence: that is a finding the client understands.',
      },
    },
    'dns-domaines-trompeurs': {
      description: 'Query a domain, know who is allowed to send email in its name, and spot a lookalike domain',
      blocks: [
        {
          content:
            'The **DNS** is the directory of the Internet: it turns a name, such as `moulin.example`, into an address. But it holds much more than addresses, and everything in it is public. It is a gold mine for the attacker, and a lie detector for the defender.\n\n**The useful types of records.**\n• `A`: the address of the site.\n• `MX`: the servers that **receive** the email of the domain.\n• `TXT`: free text. Among other things, it says who is allowed to **send** email.',
        },
        {
          content: '$ dig +short moulin.example\n203.0.113.80\n$ dig +short MX moulin.example\n10 mail.moulin.example.\n$ dig +short TXT moulin.example\n"v=spf1 ip4:203.0.113.81 -all"',
          contentByEnv: {
            windows: 'PS> Resolve-DnsName moulin.example -Type MX\nName                           Type TTL  Section NameExchange                   Preference\n----                           ---- ---  ------- ------------                   ----------\nmoulin.example                 MX   299  Answer  mail.moulin.example            10\nPS> Resolve-DnsName moulin.example -Type TXT\nName                           Type TTL  Section Strings\n----                           ---- ---  ------- -------\nmoulin.example                 TXT  299  Answer  {v=spf1 ip4:203.0.113.81 -all}',
          },
          label: 'Three questions to the domain of a mill',
          labelByEnv: { windows: 'Two questions to the domain of a mill' },
        },
        {
          content:
            '**Reading the SPF record.** The text that starts with `v=spf1` is the list of allowed senders.\n• `ip4:203.0.113.81`: this address may write in the name of the domain.\n• `include:…`: the list of a provider counts too.\n• `-all`: refuse all the others. `~all` is softer: accept, but be wary.\n\nIn an email, the `From:` line is written by the sender: it can lie. The topmost `Received:` line is added by **your** server: it gives the real address the message came from. All you have to do is compare this address with the list.',
        },
        {
          content:
            '**Lookalike domains.** For a fake site, the attacker cannot take the real domain: it is not theirs. They buy one that looks like it.\n• A character replaced: the digit `0` for the letter `o`, `rn` for `m`.\n• A word added: `moulin-paiement.example`.\n• The real name in the wrong place: `moulin.example.pirate.example` belongs to `pirate.example`. A name is read **from right to left**.',
        },
        {
          content:
            'The padlock of the browser, or the `https` of the address, does not prove that the site is honest. It only says that the conversation with **this** domain is encrypted. A lookalike domain gets its own for free, in two minutes.',
        },
        {
          content:
            'Two more records complete SPF: **DKIM** signs each message, and **DMARC** ties it all to the `From:` line. SPF alone is not enough: it checks the server that sends, not the name the reader sees. So a domain without DMARC can be imitated. It is a finding that is easy to make, and free to repair.',
        },
      ],
      exercise: {
        instruction: 'Does the message in `courriel.txt` really come from the bakery? Find two proofs, and write them in `verdict.txt`.',
        hint: 'First read the whole message. Two details are wrong: where it comes from, and its link.',
        steps: [
          {
            instruction: 'The message claims to be sent by `fournil.example`. Ask this domain for the list of servers allowed to write in its name.',
            hint: 'This list is free text: pick the right type of record.',
          },
          {
            instruction: 'Compare with the real origin of the message. Is the server that sent it in the list? Write the address of this **server that is not allowed** in `verdict.txt`.',
            hint: 'The real origin is on the `Received:` line of the message.',
          },
          {
            instruction: 'Last proof: the link does not lead to the bakery. Add the deceptive **domain** to `verdict.txt`, exactly as it is written.',
            hint: 'Compare the two domains character by character. Some digits look like letters.',
          },
        ],
        successMessage: 'Well done! A sender that is not allowed and a `1` in place of an `l`: the customer will not pay. The right reflex next: call the bakery on a number you already know, never on the one in the message.',
      },
    },
    ...SECURITE_RESEAU_2_EN,
    ...SECURITE_RESEAU_3_EN,
  },
};
