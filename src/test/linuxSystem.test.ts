import { describe, expect, it } from 'vitest';
import { createInitialState, processCommand, type TerminalEnv, type TerminalState } from '@/app/data/terminalEngine';
import { shellDialog } from '@/app/data/shellDialog';
import type { Turn } from '@/app/data/keygenDialog';
import { configError } from '@/app/data/commands/nginxConfig';
import { sizeText } from '@/app/data/commands/aptPlan';

/** Expected texts captured on Ubuntu 24.04 on 23 December 2026 (apt 2.8.3, adduser 3.137, shadow 4.13, nginx 1.24.0, tree 2.1.1). */
function run(commands: string[], env: TerminalEnv = 'linux', from = createInitialState(env)): { state: TerminalState; last: string; status: number } {
  let state: TerminalState = { ...from, sudoAuthenticated: true };
  let [last, status] = ['', 0];
  for (const c of commands) {
    const r = processCommand(state, c, env);
    state = r.newState;
    last = r.lines.map((l) => l.text).join('\n');
    status = state.lastStatus ?? 0;
  }
  return { state, last, status };
}
const last = (...commands: string[]) => run(commands).last;

describe('apt', () => {
  it('rounds sizes the way apt does', () => {
    expect([9358, 47360, 110592, 1881000, 526000 + 46434, 113e6].map(sizeText)).toEqual(['9358 B', '47.4 kB', '111 kB', '1881 kB', '572 kB', '113 MB']);
  });
  it('names the package of a missing program, then installs it', () => {
    expect(last('tree')).toBe("Command 'tree' not found, but can be installed with:\nsudo apt install tree");
    const installed = last('sudo apt install tree');
    expect(installed).toContain('The following NEW packages will be installed:\n  tree\n0 upgraded, 1 newly installed, 0 to remove');
    expect(installed).toContain('Need to get 47.4 kB of archives.\nAfter this operation, 111 kB of additional disk space will be used.');
    expect(installed).not.toContain('Do you want to continue');
    expect(last('sudo apt install tree', 'cd projets', 'tree')).toBe('.\n├── README.md\n└── script.sh\n\n1 directory, 2 files');
  });
  it('brings what a package needs, and says when nobody needs it any more', () => {
    expect(last('sudo apt install -y cowsay')).toContain('The following additional packages will be installed:\n  libtext-charwidth-perl\nSuggested packages:\n  filters cowsay-off');
    expect(last('sudo apt install -y cowsay', 'sudo apt remove cowsay')).toContain("no longer required:\n  libtext-charwidth-perl\nUse 'sudo apt autoremove' to remove them.");
    expect(last('sudo apt install -y cowsay', 'sudo apt remove -y cowsay', 'sudo apt autoremove -y', 'apt list --installed libtext*')).toBe('Listing... Done');
  });
  it('knows the updates only after apt update', () => {
    expect(last('sudo apt upgrade')).toContain('0 upgraded, 0 newly installed');
    expect(last('sudo apt update')).toMatch(/4 packages can be upgraded\. Run 'apt list --upgradable' to see them\.$/);
    expect(last('sudo apt update', 'sudo apt upgrade -y')).toContain('4 upgraded, 0 newly installed, 0 to remove and 0 not upgraded.');
    expect(last('sudo apt update', 'sudo apt upgrade -y', 'sudo apt update')).toMatch(/All packages are up to date\.$/);
  });
  it('refuses without root, and names an unknown package', () => {
    expect(run(['apt install tree'])).toMatchObject({ status: 100, last: expect.stringContaining('are you root?') });
    expect(run(['apt update']).last).toContain('E: Unable to lock directory /var/lib/apt/lists/');
    expect(last('sudo apt install rienderien')).toContain('E: Unable to locate package rienderien');
    expect(last('sudo apt remove tree')).toContain("Package 'tree' is not installed, so not removed");
  });
  it('keeps the settings on remove, not on purge', () => {
    expect(last('sudo apt install -y nginx', 'sudo apt remove -y nginx', 'ls /etc/nginx')).toBe('nginx.conf');
    expect(run(['sudo apt install -y nginx', 'sudo apt purge -y nginx nginx-common', 'ls /etc/nginx']).status).toBe(2);
  });
  it('asks before it brings more than what was named', () => {
    const state = { ...createInitialState('linux'), sudoAuthenticated: true };
    expect(shellDialog(state, 'sudo apt install tree', 'linux')).toBeNull();
    const turn = shellDialog(state, 'sudo apt install cowsay', 'linux');
    expect(turn?.ask?.text).toBe('Do you want to continue? [Y/n] ');
    const no = turn!.ask!.reply('n');
    expect(no.done?.lines.map((l) => l.text)).toEqual(['Abort.']);
    expect(no).toMatchObject({ typed: 'sudo apt install cowsay --assume-no' });
    const yes = turn!.ask!.reply('');
    expect(yes.done?.newState.packages?.installed.cowsay).toBeDefined();
    expect(yes.done?.newState.commandHistory).toEqual(['sudo apt install cowsay']);
  });
});

describe('accounts', () => {
  it('adduser makes the account, its group and its home', () => {
    expect(last('sudo adduser lea', 'id lea')).toBe('uid=1001(lea) gid=1001(lea) groups=1001(lea),100(users)');
    expect(last('sudo adduser lea', 'getent passwd lea')).toBe('lea:x:1001:1001:,,,:/home/lea:/bin/bash');
    expect(last('sudo adduser lea', 'ls -l /home')).toContain('drwxr-x--- 2 lea lea');
    expect(run(['sudo adduser lea', 'sudo adduser lea'])).toMatchObject({ last: "fatal: The user `lea' already exists.", status: 11 });
    expect(run(['adduser lea']).last).toBe('fatal: Only root may add a user or group to the system.');
  });
  it('useradd alone gives no home and /bin/sh; -m and -s do', () => {
    expect(last('sudo useradd paul', 'getent passwd paul')).toBe('paul:x:1001:1001::/home/paul:/bin/sh');
    expect(last('sudo useradd paul', 'ls /home/paul')).toContain('No such file or directory');
    expect(last('sudo useradd -m -s /bin/bash nora', 'sudo ls -A /home/nora')).toContain('.bashrc');
  });
  it('-aG adds a group, -G alone replaces them all', () => {
    const base = ['sudo adduser lea', 'sudo groupadd compta'];
    expect(last(...base, 'sudo usermod -aG compta lea', 'groups lea')).toBe('lea : lea users compta');
    expect(last(...base, 'sudo usermod -G compta lea', 'groups lea')).toBe('lea : lea compta');
    expect(run([...base, 'sudo usermod -aG rien lea'])).toMatchObject({ last: "usermod: group 'rien' does not exist", status: 6 });
  });
  it('locks, unlocks and removes', () => {
    expect(last('sudo adduser lea', 'sudo usermod -L lea', 'sudo passwd -S lea')).toMatch(/^lea L \d{4}-\d\d-\d\d 0 99999 7 -1$/);
    expect(last('sudo adduser lea', 'sudo passwd -l lea', 'sudo passwd -u lea', 'sudo passwd -S lea')).toMatch(/^lea P /);
    expect(last('sudo adduser lea', 'sudo userdel lea', 'sudo ls /home')).toBe('lea  user');
    expect(last('sudo adduser lea', 'sudo deluser --remove-home lea', 'ls /home')).toBe('user');
  });
  it('a shared folder opens to the members of its group alone', () => {
    const base = ['sudo adduser lea', 'sudo adduser paul', 'sudo groupadd compta', 'sudo usermod -aG compta lea', 'sudo mkdir -p /srv/compta', 'sudo chgrp compta /srv/compta', 'sudo chmod 770 /srv/compta'];
    expect(run([...base, 'sudo -u lea touch /srv/compta/a']).status).toBe(0);
    expect(last(...base, 'sudo -u paul ls /srv/compta')).toBe("ls: cannot open directory '/srv/compta': Permission denied");
    expect(last(...base, 'cd /srv/compta')).toBe('bash: cd: /srv/compta: Permission denied');
    expect(last(...base, 'sudo -u lea whoami')).toBe('lea');
    expect(last(...base, 'sudo -u lea whoami', 'whoami')).toBe('user');
  });
  it('adduser asks for a password twice, then for the name', () => {
    const state = { ...createInitialState('linux'), sudoAuthenticated: true };
    let turn: Turn | null = shellDialog(state, 'sudo adduser lea', 'linux');
    const asked: string[] = [];
    for (const answer of ['abc', 'abd', 'y', 'abc', 'abc', 'Lea Martin', '', '', '', '', '']) { asked.push(turn!.ask!.text); turn = turn!.ask!.reply(answer); }
    expect(asked.slice(0, 6)).toEqual(['New password: ', 'Retype new password: ', 'Try again? [y/N] ', 'New password: ', 'Retype new password: ', '        Full Name []: ']);
    expect(turn?.done?.newState.passwords?.lea).toEqual({ set: true, locked: false });
    expect(turn).toMatchObject({ typed: "sudo adduser --gecos 'Lea Martin,,,' lea" });
    expect(JSON.stringify(turn?.done)).not.toContain('abc');
  });
});

describe('nginx settings', () => {
  const conf = 'user www-data;\nevents {\n    worker_connections 768;\n}\nhttp {\n    server {\n        listen 80;\n        root /var/www/html;\n    }\n}';
  const error = (text: string) => configError(text, (n) => n === 'www-data')?.message;
  it.each([
    ['right', conf, undefined],
    ['no semicolon', conf.replace('listen 80;', 'listen 80'), 'invalid parameter "root" in /etc/nginx/nginx.conf:8'],
    ['unknown word', conf.replace('listen', 'lisen'), 'unknown directive "lisen" in /etc/nginx/nginx.conf:7'],
    ['one } too few', conf.slice(0, -2), 'unexpected end of file, expecting "}" in /etc/nginx/nginx.conf:9'],
    ['one } too many', `${conf}\n}`, 'unexpected "}" in /etc/nginx/nginx.conf:11'],
    ['port with a letter', conf.replace('80;', '80a;'), 'host not found in "80a" of the "listen" directive in /etc/nginx/nginx.conf:7'],
    ['port too big', conf.replace('80;', '99999;'), 'invalid port in "99999" of the "listen" directive in /etc/nginx/nginx.conf:7'],
    ['last line open', conf.replace('html;', 'html'), 'unexpected "}" in /etc/nginx/nginx.conf:9'],
    ['no value', conf.replace(' 80;', ';'), 'invalid number of arguments in "listen" directive in /etc/nginx/nginx.conf:7'],
    ['empty', '', 'no "events" section in configuration'],
    ['unknown account', conf.replace('www-data', 'www-dta'), 'getpwnam("www-dta") failed in /etc/nginx/nginx.conf:1'],
  ])('%s', (_, text, expected) => expect(error(text)).toBe(expected));
  it('keeps the service from starting, and the journal says why', () => {
    const broken = ['sudo apt install -y nginx', "sudo sed -i 's/events {/evnts {/' /etc/nginx/nginx.conf", 'sudo systemctl restart nginx'];
    expect(last(...broken, 'systemctl is-active nginx')).toBe('failed');
    expect(last(...broken, 'sudo journalctl -u nginx')).toContain('unknown directive "evnts"');
    expect(last(...broken, "sudo sed -i 's/evnts/events/' /etc/nginx/nginx.conf", 'sudo systemctl start nginx', 'systemctl is-active nginx')).toBe('active');
  });
});

describe('the same work on macOS and Windows', () => {
  it('brew refuses root and installs without it', () => {
    expect(run(['sudo brew install tree'], 'macos').last).toContain('Running Homebrew as root');
    expect(run(['brew install tree', 'cd projets', 'tree'], 'macos').last).toContain('README.md');
  });
  it('macOS accounts', () => {
    expect(run(['sudo sysadminctl -addUser lea -password -', 'sudo dseditgroup -o create compta', 'sudo dseditgroup -o edit -a lea -t user compta', 'groups lea'], 'macos').last).toBe('staff compta');
    expect(run(['sudo sysadminctl -addUser lea -password -', 'sudo sysadminctl -deleteUser lea', 'ls /Users'], 'macos').last).toBe('user');
  });
  it('Windows accounts, as objects too', () => {
    const base = ['New-LocalUser lea -NoPassword', 'New-LocalGroup compta', 'Add-LocalGroupMember compta lea'];
    expect(run([...base, 'Get-LocalGroupMember compta'], 'windows').last).toContain('TERMINAL-LAB\\lea');
    expect(run([...base, 'Get-LocalUser lea | Disable-LocalUser', '(Get-LocalUser lea).Enabled'], 'windows').last).toBe('False');
    expect(run([...base, 'Remove-LocalUser lea', 'Get-LocalGroupMember compta'], 'windows').last).toBe('');
  });
  it('winget by name, moniker or identifier', () => {
    expect(run(['winget install vlc', 'winget list vlc'], 'windows').last).toContain('VideoLAN.VLC');
    expect(run(['winget install Git.Git'], 'windows').last).toContain('already installed');
  });
});
