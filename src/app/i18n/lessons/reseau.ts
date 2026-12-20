/** Module « Réseau & SSH » in English. Guarded by src/test/i18n/lessons.test.ts. */
import type { ModuleBody } from './types';

export const RESEAU_EN: ModuleBody = {
  description: 'Test connectivity, make HTTP requests and connect to remote servers',
  lessons: {
    ping: {
      description: 'Check whether a host can be reached on the network',
      blocks: [
        {
          content:
            '`ping` sends ICMP packets to a host to test whether it can be reached and to measure the response time (latency). It is the first thing to try when diagnosing a network problem.',
        },
        {
          content:
            '$ ping google.com\nPING google.com: 56 data bytes\n64 bytes from google.com: icmp_seq=0 ttl=54 time=12.3 ms\n64 bytes from google.com: icmp_seq=1 ttl=54 time=11.8 ms\n\n--- google.com ping statistics ---\n3 packets transmitted, 3 received, 0% packet loss',
          label: 'Example (Linux/macOS)',
          labelByEnv: {
            windows: 'Example (Windows)',
          },
          contentByEnv: {
            windows:
              'PS> ping google.com\nPinging google.com [142.250.74.46] with 32 bytes of data:\nReply from 142.250.74.46: bytes=32 time=12ms TTL=117\nReply from 142.250.74.46: bytes=32 time=11ms TTL=117\n\nPing statistics for 142.250.74.46:\n    Packets: Sent = 4, Received = 4, Lost = 0 (0% loss)',
          },
        },
        {
          content:
            'On Linux/macOS, `ping` sends packets continuously (Ctrl+C to stop). Use `-c 4` to limit it to 4 packets. On Windows, `ping` stops automatically after 4 packets.',
          contentByEnv: {
            windows:
              'On Windows, `ping` sends 4 packets by default and stops automatically. On Linux/macOS, add `-c 4` for the same behaviour.',
          },
        },
        {
          content:
            '# Limit the number of packets\n$ ping -c 4 google.com\n\n# Test an IP address directly\n$ ping 8.8.8.8\n\n# Fast ping (0.2s interval)\n$ ping -i 0.2 google.com',
          label: 'Useful options (Linux/macOS)',
          labelByEnv: {
            windows: 'Useful options (Windows)',
          },
          contentByEnv: {
            windows:
              '# Limit the number of packets\nPS> ping -n 4 google.com\n\n# Test an IP address directly\nPS> ping 8.8.8.8\n\n# Continuous ping (as on Unix)\nPS> ping -t google.com',
          },
        },
        {
          content:
            'If `ping` fails, test `ping 8.8.8.8` (Google DNS). If that works but `ping google.com` fails, it is a DNS problem, not a network one.',
        },
      ],
      exercise: {
        instruction: 'Test connectivity to `google.com` with the command `ping google.com`.',
        instructionByEnv: {
          windows:
            'Test connectivity to `google.com` with `ping google.com` — the command is identical on Windows (where `ping` sends 4 packets then stops automatically).',
        },
        hint: 'Type: ping google.com',
        hintByEnv: {
          windows:
            'Type: ping google.com (on Windows: `-n 4` limits the number of packets, where Linux/macOS use `-c 4`)',
        },
        successMessage: 'Excellent! You can now test network connectivity.',
      },
    },
    curl: {
      description: 'Make HTTP/HTTPS requests straight from the terminal',
      blocks: [
        {
          content:
            '`curl` (Client URL) lets you send HTTP requests from the terminal. It is an essential tool for testing APIs, downloading files and debugging web endpoints.',
        },
        {
          content:
            '# Simple GET request\n$ curl https://api.github.com\n\n# Display the HTTP headers\n$ curl -I https://example.com\n\n# Send JSON (POST)\n$ curl -X POST https://api.example.com/data \\\n  -H "Content-Type: application/json" \\\n  -d \'{"key": "value"}\'',
          label: 'Common uses (Linux/macOS)',
          labelByEnv: {
            windows: 'Common uses (Windows)',
          },
          contentByEnv: {
            windows:
              '# curl.exe ships with Windows 10+ (curl.exe works in both PowerShells)\nPS> curl.exe https://api.github.com\n\n# Display the HTTP headers\nPS> curl.exe -I https://example.com\n\n# Native PowerShell alternative\nPS> Invoke-WebRequest -Uri https://api.github.com',
          },
        },
        {
          content:
            '`curl` is available natively on Linux, macOS and Windows 10+. In Windows PowerShell 5.1, `curl` is an alias for `Invoke-WebRequest` — use `curl.exe` to force the real curl.',
          contentByEnv: {
            windows:
              'In Windows PowerShell 5.1 (the one shipped with Windows), `curl` is an alias for `Invoke-WebRequest`, which does not know curl’s options: `curl -I` fails there. PowerShell 7 removed that alias. Type `curl.exe`: it is the real curl in both.',
          },
        },
        {
          content:
            '# Save the response to a file\n$ curl -o fichier.json https://api.example.com\n\n# Follow redirects\n$ curl -L https://example.com\n\n# Authentication\n$ curl -u user:password https://api.example.com',
          label: 'Advanced options',
        },
        {
          content:
            'Add `-s` (silent) to hide the progress bar, and `| jq .` to format the JSON: `curl -s https://api.github.com | jq .`',
        },
      ],
      exercise: {
        instruction: 'Make a GET request to the GitHub API with `curl https://api.github.com`.',
        instructionByEnv: {
          windows:
            'Make a GET request to the GitHub API with `curl https://api.github.com` or `Invoke-WebRequest -Uri https://api.github.com`.',
        },
        hint: 'Type: curl https://api.github.com',
        hintByEnv: {
          windows: 'Type: curl https://api.github.com (or Invoke-WebRequest -Uri https://api.github.com)',
        },
        successMessage: 'Perfect! You can now query APIs from the terminal.',
      },
    },
    wget: {
      description: 'Download files from the web on the command line',
      blocks: [
        {
          content:
            '`wget` (Web Get) is a non-interactive download utility. Unlike `curl`, it is optimised for downloading files and can resume interrupted downloads.',
        },
        {
          content:
            '# Download a file\n$ wget https://example.com/fichier.zip\n\n# Name the output file\n$ wget -O mon-fichier.zip https://example.com/fichier.zip\n\n# Resume an interrupted download\n$ wget -c https://example.com/gros-fichier.iso',
          label: 'Common uses (Linux/macOS)',
          labelByEnv: {
            windows: 'Common uses (Windows)',
          },
          contentByEnv: {
            windows:
              '# wget via winget (if installed)\nPS> wget https://example.com/fichier.zip\n\n# Native PowerShell alternative\nPS> Invoke-WebRequest -Uri https://example.com/fichier.zip -OutFile fichier.zip\n\n# Short alias\nPS> iwr https://example.com/fichier.zip -OutFile fichier.zip',
          },
        },
        {
          content:
            '`wget` is preinstalled on most Linux distributions and available via Homebrew on macOS. On Windows, you have to install it or use `Invoke-WebRequest` from PowerShell.',
          contentByEnv: {
            windows:
              'On Windows, the native equivalent of `wget` is `Invoke-WebRequest` (alias `iwr`). The syntax is different but the result is the same: downloading a file from a URL.',
          },
        },
        {
          content:
            '# Download in the background\n$ wget -b https://example.com/gros-fichier.iso\n\n# Download several files from a list (one URL per line)\n$ echo "https://example.com/a.zip" > liste-urls.txt\n$ wget -i liste-urls.txt\n\n# Limit the speed (useful to avoid saturating the connection)\n$ wget --limit-rate=1m https://example.com/fichier.iso',
          label: 'Advanced options (Linux/macOS)',
        },
        {
          content:
            'To download a whole site locally (mirror): `wget --mirror --convert-links https://example.com`. Useful for archiving or reading offline.',
        },
      ],
      exercise: {
        instruction: 'Download a file with `wget https://example.com/fichier.zip`.',
        instructionByEnv: {
          windows:
            'Download a file with `Invoke-WebRequest -Uri https://example.com/fichier.zip -OutFile fichier.zip` or `wget https://example.com/fichier.zip`.',
        },
        hint: 'Type: wget https://example.com/fichier.zip',
        hintByEnv: {
          windows: 'Type: Invoke-WebRequest -Uri https://example.com/fichier.zip -OutFile fichier.zip',
        },
        successMessage: 'Well done! You can now download files from the terminal.',
      },
    },
    dns: {
      description: 'Understand DNS and diagnose name resolution problems',
      blocks: [
        {
          content:
            'DNS (Domain Name System) translates domain names (`google.com`) into IP addresses (`142.250.74.46`). When a web page does not load, the problem often comes from DNS.',
        },
        {
          content:
            '# Simple resolution\n$ nslookup google.com\nServer:  8.8.8.8\nAddress: 8.8.8.8#53\n\nNon-authoritative answer:\nName: google.com\nAddress: 142.250.74.46\n\n# Query a specific DNS server\n$ nslookup google.com 1.1.1.1',
          label: 'nslookup (available everywhere)',
        },
        {
          content:
            '# dig — more verbose, ideal for diagnosis\n$ dig google.com\n\n; <<>> DiG 9.18.1 <<>> google.com\n;; ANSWER SECTION:\ngoogle.com. 299 IN A 142.250.74.46\n\n;; Query time: 12 msec\n;; SERVER: 8.8.8.8#53\n\n# Short answer\n$ dig +short google.com\n142.250.74.46',
          label: 'dig (Linux/macOS)',
          labelByEnv: {
            windows: 'Windows alternatives',
          },
          contentByEnv: {
            windows:
              '# nslookup works on every OS\nPS> nslookup google.com\n\n# Resolution via PowerShell\nPS> Resolve-DnsName google.com\n\nName                           Type TTL  Section IPAddress\n----                           ---- ---  ------- ---------\ngoogle.com                     A    299  Answer  142.250.74.46',
          },
        },
        {
          content:
            '`nslookup` is available on Linux, macOS and Windows. `dig` is available on Linux and macOS (and via Chocolatey on Windows). For Windows, `Resolve-DnsName` is the native PowerShell alternative.',
          contentByEnv: {
            windows:
              '`nslookup` is available natively on Windows. `Resolve-DnsName` is the more modern native PowerShell tool. `dig` is not included by default but can be installed via Chocolatey.',
          },
        },
        {
          content:
            'The fastest public DNS servers: `8.8.8.8` (Google), `1.1.1.1` (Cloudflare), `9.9.9.9` (Quad9 — privacy-focused). Use `dig @1.1.1.1 google.com` to test a specific DNS server.',
        },
      ],
      exercise: {
        instruction: 'Resolve the domain name `google.com` with `nslookup google.com`.',
        instructionByEnv: {
          windows: 'Resolve the domain name `google.com` with `nslookup google.com` or `Resolve-DnsName google.com`.',
        },
        hint: 'Type: nslookup google.com',
        hintByEnv: {
          windows: 'Type: nslookup google.com (or Resolve-DnsName google.com)',
        },
        successMessage: 'Perfect! You can now query DNS from the terminal.',
      },
    },
    ssh: {
      description: 'Connect to remote servers and manage your SSH keys',
      blocks: [
        {
          content:
            'SSH (Secure Shell) is the standard protocol for connecting to remote servers over an encrypted link. It is a fundamental skill for any developer who deploys applications.',
        },
        {
          content:
            '# Basic connection\n$ ssh user@serveur.example.com\n\n# Connection on a non-standard port\n$ ssh -p 2222 user@serveur.example.com\n\n# Connection with a specific key\n$ ssh -i ~/.ssh/ma-cle user@serveur.example.com',
          contentByEnv: {
            windows:
              '# Basic connection\nPS> ssh user@serveur.example.com\n\n# Connection on a non-standard port\nPS> ssh -p 2222 user@serveur.example.com\n\n# Connection with a specific key\nPS> ssh -i $env:USERPROFILE\\.ssh\\ma-cle user@serveur.example.com',
          },
          label: 'SSH connection',
        },
        {
          content:
            '# Generate an ED25519 key pair (recommended)\n# At each prompt, pressing Enter accepts the suggested value\n$ ssh-keygen -t ed25519 -C "mon@email.com"\nGenerating public/private ed25519 key pair.\nEnter file in which to save the key (/home/user/.ssh/id_ed25519):\nEnter passphrase for "/home/user/.ssh/id_ed25519" (empty for no passphrase):\nEnter same passphrase again:\nYour identification has been saved in /home/user/.ssh/id_ed25519\nYour public key has been saved in /home/user/.ssh/id_ed25519.pub\n…\n\n# Copy the public key to a server\n$ ssh-copy-id user@serveur.example.com',
          contentByEnv: {
            windows:
              '# Generate an ED25519 key pair (recommended)\n# At each prompt, pressing Enter accepts the suggested value\nPS> ssh-keygen -t ed25519 -C "mon@email.com"\nGenerating public/private ed25519 key pair.\n…\n\n# ssh-copy-id does not exist on Windows: send the public key with ssh\nPS> Get-Content $env:USERPROFILE\\.ssh\\id_ed25519.pub | ssh user@serveur.example.com "cat >> ~/.ssh/authorized_keys"',
          },
          label: 'Generate SSH keys',
        },
        {
          content:
            'SSH uses a key pair: a **private key** (never to be shared) and a **public key** (to be placed on the servers). Authentication happens without a password — far more secure.',
          contentByEnv: {
            windows:
              'OpenSSH is built into Windows 10+ (version 1803): `ssh` and `ssh-keygen` work in PowerShell and CMD, and the keys are stored in `%USERPROFILE%\\.ssh\\`. However, `ssh-copy-id` is not provided on Windows. To place your public key on a server: `Get-Content $env:USERPROFILE\\.ssh\\id_ed25519.pub | ssh user@serveur "cat >> ~/.ssh/authorized_keys"`.',
          },
        },
        {
          content:
            'Prefer `ed25519` to `rsa` for new keys: shorter, faster, more secure. Always add a passphrase to your private key — it is your last line of defence if the key is stolen.',
        },
      ],
      exercise: {
        instruction: 'Generate an ED25519 SSH key pair with `ssh-keygen -t ed25519`.',
        instructionByEnv: {
          windows:
            'Generate an ED25519 SSH key pair with `ssh-keygen -t ed25519` — OpenSSH is native on Windows 10+, the command is identical (PowerShell or CMD).',
        },
        hint: 'Type: ssh-keygen -t ed25519',
        hintByEnv: {
          windows: 'Type: ssh-keygen -t ed25519 (works natively via OpenSSH on Windows 10+)',
        },
        successMessage: 'Well done! You have just generated your first SSH key pair.',
      },
    },
    scp: {
      description: 'Transfer files between machines securely',
      blocks: [
        {
          content:
            '`scp` (Secure Copy Protocol) copies files between machines using the SSH protocol. It is the simplest way to transfer files to a remote server without a graphical interface.',
        },
        {
          content:
            '# Copy a local file to a server\n$ scp fichier.txt user@serveur:/home/user/\n\n# Copy from a server to the local machine\n$ scp user@serveur:/home/user/fichier.txt ./\n\n# Copy a whole directory (-r)\n$ scp -r mon-projet/ user@serveur:/var/www/',
          label: 'scp syntax (Linux/macOS/Windows)',
        },
        {
          content:
            '# Copy over a non-standard port\n$ scp -P 2222 fichier.txt user@serveur:/home/user/\n\n# Copy with compression (-C)\n$ scp -C gros-fichier.tar user@serveur:/backup/\n\n# Display the progress (-v verbose)\n$ scp -v fichier.txt user@serveur:/home/user/',
          label: 'Useful options',
        },
        {
          content:
            'Note: lowercase `-p` for `ssh` (port), uppercase `-P` for `scp` (port). This asymmetry is historical.',
          contentByEnv: {
            windows:
              'On Windows 10+, `scp` is available natively. For recurring or complex transfers, `rsync` (via WSL or Git Bash) offers more options: resuming after an interruption, differential synchronisation.',
          },
        },
        {
          content:
            'For recurring transfers or large volumes, prefer `rsync`: `rsync -avz mon-projet/ user@serveur:/var/www/`. It transfers only the modified files and supports resuming.',
        },
      ],
      exercise: {
        instruction: 'Copy a file to a remote server with `scp fichier.txt user@serveur.example.com:/home/user/`.',
        instructionByEnv: {
          windows:
            'Copy a file to a remote server with `scp fichier.txt user@serveur.example.com:/home/user/` — `scp` is native on Windows 10+, the command is identical.',
        },
        hint: 'Type: scp fichier.txt user@serveur.example.com:/home/user/',
        hintByEnv: {
          windows:
            'Type: scp fichier.txt user@serveur.example.com:/home/user/ (identical on Windows 10+ via native OpenSSH)',
        },
        successMessage: 'Excellent! You can now transfer files securely.',
      },
    },
  },
};
