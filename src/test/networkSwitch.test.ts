/**
 * Cutting the network, and a USB key beside the main disk. The Linux lines were
 * captured on Ubuntu 24.04 (NetworkManager 1.46, iproute2 6.1, iputils) on
 * 26 December 2026, with the card taken down in a network namespace. macOS and
 * Windows follow their documentation.
 */
import { describe, expect, it } from 'vitest';
import type { NetworkCard } from '@/app/data/commands/activity';
import type { TerminalEnv, TerminalState } from '@/app/data/commands/types';
import { createInitialState, getPrompt, processCommand } from '@/app/data/terminalEngine';
import { withNode } from '@/app/data/commands/gitTree';

const wifi: NetworkCard = { kind: 'wifi', mac: '02:fc:10:20:30:40', address: '192.168.1.20', prefix: 24, gateway: '192.168.1.1' };
const vpn: NetworkCard = { kind: 'vpn', mac: '', address: '10.8.0.6', prefix: 24 };
const start = (cards: NetworkCard[] = [wifi]): TerminalState => ({
  ...createInitialState(),
  activity: {
    boot: 0, kernel: 'x', logins: [], journal: [], events: [], cards,
    sockets: [
      { protocol: 'tcp', localAddress: '0.0.0.0', localPort: 5900, pid: 77, program: 'aide', owner: 'user' },
      { protocol: 'tcp', localAddress: '192.168.1.20', localPort: 50131, peer: { address: '198.51.100.23', port: 443 }, pid: 77, program: 'aide', owner: 'user' },
    ],
  },
});
/** What the last command prints, and how it ends. */
function run(env: TerminalEnv, commands: string[], state = start()) {
  let last = { text: '', status: 0 as number | undefined };
  for (const c of commands) {
    const r = processCommand(state, c, env);
    state = r.newState;
    last = { text: r.lines.map((l) => l.text).join('\n'), status: r.status };
  }
  return { ...last, state };
}

describe('Linux', () => {
  it('nmcli cuts all of it, silently, and says so', () => {
    expect(run('linux', ['nmcli networking'])).toMatchObject({ text: 'enabled' });
    expect(run('linux', ['nmcli networking off'])).toMatchObject({ text: '', status: 0 });
    expect(run('linux', ['nmcli n off', 'nmcli net']).text).toBe('disabled');
    expect(run('linux', ['nmcli networking off', 'nmcli device']).text).toBe([
      'DEVICE  TYPE      STATE      CONNECTION ', 'wlan0   wifi      unmanaged  --         ', 'lo      loopback  unmanaged  --         '].join('\n'));
  });
  it('nmcli refuses what it does not know', () => {
    expect(run('linux', ['nmcli foo'])).toMatchObject({ text: "Error: argument 'foo' not understood. Try passing --help instead.", status: 2 });
    expect(run('linux', ['nmcli radio wifi foo'])).toMatchObject({ text: "Error: invalid 'wifi' argument: 'foo' (use on/off).", status: 2 });
    expect(run('linux', ['nmcli dev disconnect wlan9'])).toMatchObject({ text: "Error: Device 'wlan9' not found.\nError: not all devices found.", status: 10 });
    expect(run('linux', ['nmcli dev connect'])).toMatchObject({ text: 'Error: No interface specified.', status: 2 });
  });
  it('the card loses its address and the way out, then finds them again', () => {
    expect(run('linux', ['nmcli networking off', 'ip -br a']).text).toBe('lo               UNKNOWN        127.0.0.1/8 \nwlan0            DOWN           ');
    expect(run('linux', ['nmcli networking off', 'ip route']).text).toBe('');
    expect(run('linux', ['nmcli networking off', 'nmcli networking on', 'ip route']).text).toContain('default via 192.168.1.1 dev wlan0');
    expect(run('linux', ['nmcli networking off', 'ip a']).text).toMatch(/wlan0: <BROADCAST,MULTICAST> .* state DOWN/);
  });
  it('nothing leaves the machine, but it still answers itself', () => {
    const off = 'nmcli networking off';
    expect(run('linux', [off, 'ping -c1 1.1.1.1'])).toMatchObject({ text: 'ping: connect: Network is unreachable', status: 2 });
    expect(run('linux', [off, 'ping -c 1 example.com']).text).toBe('ping: example.com: Temporary failure in name resolution');
    expect(run('linux', [off, 'curl https://example.com'])).toMatchObject({ text: 'curl: (6) Could not resolve host: example.com', status: 6 });
    expect(run('linux', [off, 'curl http://1.1.1.1'])).toMatchObject({ text: "curl: (7) Failed to connect to 1.1.1.1 port 80 after 0 ms: Couldn't connect to server", status: 7 });
    expect(run('linux', [off, 'ping -c1 127.0.0.1']).text).toContain('0% packet loss');
  });
  it('ssh and its family stop too', () => {
    const off = 'nmcli networking off';
    expect(run('linux', [off, 'ssh user@serveur.example.com'])).toMatchObject({ text: 'ssh: Could not resolve hostname serveur.example.com: Temporary failure in name resolution', status: 255 });
    expect(run('linux', [off, 'scp Documents/notes.txt user@203.0.113.5:/tmp'])).toMatchObject({ text: 'ssh: connect to host 203.0.113.5 port 22: Network is unreachable\nscp: Connection closed', status: 255 });
    expect(run('linux', [off, 'ssh-keyscan -t ed25519 github.com'])).toMatchObject({ text: 'getaddrinfo github.com: Temporary failure in name resolution', status: 1 });
    expect(run('linux', [off, 'ssh-keyscan -t ed25519 203.0.113.5'])).toMatchObject({ text: "connect (`203.0.113.5'): Network is unreachable", status: 1 });
    expect(run('linux', [off, 'ssh-copy-id user@203.0.113.5']).text).toContain('ERROR: ssh: connect to host 203.0.113.5 port 22: Network is unreachable');
    expect(run('linux', [off, 'nmcli networking on', 'scp Documents/notes.txt user@203.0.113.5:/tmp']).text).toContain('100%');
  });
  it('git keeps working here, and says why it cannot reach the server', () => {
    const off = 'nmcli networking off';
    const url = 'https://github.com/lea/site.git';
    expect(run('linux', [off, `git clone ${url}`])).toMatchObject({ text: `Cloning into 'site'...\nfatal: unable to access '${url}/': Could not resolve host: github.com`, status: 128 });
    expect(run('linux', [off, `git clone ${url}`, 'ls site']).text).toContain('No such file');
    const repo = [`git clone ${url}`, 'cd site', off];
    expect(run('linux', [...repo, 'git push'])).toMatchObject({ text: `fatal: unable to access '${url}/': Could not resolve host: github.com`, status: 128 });
    expect(run('linux', [...repo, 'git fetch']).status).toBe(128);
    expect(run('linux', [...repo, 'git pull']).status).toBe(1);
    expect(run('linux', [...repo, 'git status']).text).toContain('On branch main');
    expect(run('linux', [...repo, 'git remote set-url origin git@github.com:lea/site.git', 'git fetch']).text.split('\n').slice(0, 2)).toEqual(['ssh: Could not resolve hostname github.com: Temporary failure in name resolution', 'fatal: Could not read from remote repository.']);
  });
  it('nothing gets installed', () => {
    const off = 'nmcli networking off';
    expect(run('linux', [off, 'sudo apt install -y sl'])).toMatchObject({ text: expect.stringMatching(/Err:1 .* sl amd64 5\.02-1\n {2}Temporary failure resolving 'archive\.ubuntu\.com'\nE: Failed to fetch http:\/\/archive\.ubuntu\.com\/ubuntu\/pool\/universe\/s\/sl\/sl_5\.02-1_amd64\.deb {2}Temporary/), status: 100 });
    expect(run('linux', [off, 'sudo apt install -y sl', 'sl']).text).not.toMatch(/====/);
    expect(run('linux', [off, 'sudo apt update'])).toMatchObject({ text: expect.stringContaining('W: Some index files failed to download.'), status: 0 });
    expect(run('macos', ['networksetup -setairportpower en0 off', 'brew install jq']).text).toBe('Le réseau est coupé : rien ne peut être téléchargé.');
    expect(run('windows', ['Disable-NetAdapter Wi-Fi', 'winget install jq']).text).toBe('Le réseau est coupé : rien ne peut être téléchargé.');
  });
  it('the connections stay listed for a while, as on a real one', () => {
    expect(run('linux', ['nmcli networking off', 'ss -tnp']).text).toContain('198.51.100.23:443');
  });
  it('ip link set needs root, and the right name', () => {
    expect(run('linux', ['ip link set wlan0 down'])).toMatchObject({ text: 'RTNETLINK answers: Operation not permitted', status: 2 });
    expect(run('linux', ['ip link set wlan9 down'])).toMatchObject({ text: 'Cannot find device "wlan9"', status: 1 });
    expect(run('linux', ['sudo ip link set wlan0 down', 'ip -br link']).text).toContain('wlan0            DOWN           02:fc:10:20:30:40 <BROADCAST,MULTICAST> ');
  });
  it('ip link takes the name of a card, and short words', () => {
    // Captured in a network namespace: `ip link show nope`, `ip l s … down`.
    expect(run('linux', ['ip link show nope'])).toMatchObject({ text: 'Device "nope" does not exist.', status: 1 });
    expect(run('linux', ['ip -br link show dev wlan0']).text).toMatch(/^wlan0 .*$/);
    expect(run('linux', ['ip link show wlan0']).text.split('\n')).toHaveLength(2);
    expect(run('linux', ['sudo ip l s wlan0 down', 'ip route']).text).toBe('');
  });
  it('the Wi-Fi switch does not cut a cable, and a VPN falls with its card', () => {
    const cable: NetworkCard = { ...wifi, kind: 'wired' };
    expect(run('linux', ['nmcli radio wifi off', 'ping -c1 1.1.1.1'], start([cable])).text).toContain('0% packet loss');
    expect(run('linux', ['nmcli radio wifi off', 'ip -br a'], start([wifi, vpn])).text).not.toContain('tun0');
  });
  it('works on the terminal of any lesson', () => {
    expect(run('linux', ['nmcli networking off', 'ping -c1 1.1.1.1'], createInitialState()).text).toContain('unreachable');
    expect(run('macos', ['networksetup -setairportpower en0 off', 'networksetup -getairportpower en0'], createInitialState()).text).toBe('Wi-Fi Power (en0): Off');
    expect(run('windows', ['Disable-NetAdapter Ethernet', 'ping 1.1.1.1'], createInitialState()).text).toContain('General failure');
  });
});

describe('macOS', () => {
  it('networksetup turns the Wi-Fi off and on', () => {
    expect(run('macos', ['networksetup -listallhardwareports']).text).toContain('Hardware Port: Wi-Fi\nDevice: en0');
    expect(run('macos', ['networksetup -setairportpower en0 off'])).toMatchObject({ text: '', status: 0 });
    expect(run('macos', ['networksetup -setairportpower en0 off', 'ifconfig en0']).text).toContain('status: inactive');
    expect(run('macos', ['networksetup -setairportpower en0 off', 'networksetup -setairportpower en0 on', 'route -n get default']).text).toContain('192.168.1.1');
    expect(run('macos', ['networksetup -setairportpower en5 off']).text).toContain('en5 is not a Wi-Fi interface.');
  });
  it('sends to the right tool elsewhere', () => {
    expect(run('macos', ['nmcli device']).text).toContain('networksetup -listallhardwareports');
    expect(run('linux', ['networksetup']).text).toContain('nmcli device');
    expect(run('windows', ['networksetup']).text).toContain('Get-NetAdapter');
    expect(run('windows', ['nmcli device']).text).toContain('Get-NetAdapter');
  });
});

describe('Windows', () => {
  it('asks before it turns a card off, unless told not to', () => {
    expect(run('windows', ['Disable-NetAdapter -Name "Wi-Fi"']).text).toContain('Are you sure you want to perform this action?');
    expect(run('windows', ['Disable-NetAdapter -Name "Wi-Fi" -Confirm:$false']).text).toBe('');
    expect(run('windows', ['Disable-NetAdapter Wi-Fi', 'Get-NetAdapter']).text).toMatch(/Wi-Fi .* Disabled /);
    expect(run('windows', ['Disable-NetAdapter Wifi']).text).toContain("No MSFT_NetAdapter objects found with property 'Name' equal to 'Wifi'");
    expect(run('windows', ['Disable-NetAdapter Wi-Fi -WhatIf', 'Get-NetAdapter']).text).toMatch(/Wi-Fi .* Up /);
    expect(run('windows', ['Disable-NetAdapter -InterfaceDescription "Intel*"', 'Get-NetAdapter']).text).toMatch(/Wi-Fi .* Disabled /);
  });
  it('drops the connections, keeps the ports that wait', () => {
    const { text } = run('windows', ['Disable-NetAdapter Wi-Fi', 'netstat -ano']);
    expect(text).toContain('0.0.0.0:5900');
    expect(text).not.toContain('198.51.100.23');
    expect(run('windows', ['Disable-NetAdapter Wi-Fi', 'Enable-NetAdapter Wi-Fi', 'netstat -ano']).text).toContain('198.51.100.23');
  });
});

describe('a USB key', () => {
  const folder = { type: 'directory' as const, permissions: 'drwxr-xr-x', owner: 'user', group: 'user', children: {} };
  const plugged = { ...start(), root: withNode(start().root, ['E:'], folder) };
  it('is a drive of its own under Windows', () => {
    expect(run('windows', ['cd E:\\', 'git init'], plugged).text).toContain('E:/.git/');
    expect(run('windows', ['cd E:\\', 'git init'], plugged).text).not.toContain('C:');
    expect(run('windows', ['Get-PSDrive'], plugged).text).toMatch(/^E .*E:\\$/m);
    expect(run('windows', ['ls C:\\'], plugged).text).not.toContain('E:');
    expect(run('windows', ['Copy-Item Documents E:\\ -Recurse', 'ls E:\\Documents'], plugged).text).toMatch(/Directory: E:\\Documents[\s\S]*notes\.txt/);
    expect(run('windows', ['cat E:\\rien.txt'], plugged).text).toContain("'E:\\rien.txt'");
  });
  it('is a place to go and to come back from', () => {
    const at = (...commands: string[]) => getPrompt(run('windows', commands, plugged).state, 'windows');
    expect(at('e:')).toBe('PS E:\\>');
    expect(at('cd E:\\', 'cd ..')).toBe('PS E:\\>');
    expect(at('cd Documents', 'E:', 'C:')).toBe('PS C:\\Users\\user\\Documents>');
    expect(at('E:', 'cd ~')).toBe('PS C:\\Users\\user>');
    expect(at('cd D:\\')).toBe('PS C:\\Users\\user>');
  });
  it('has its own line in df', () => {
    const media = withNode(withNode(withNode(start().root, ['media'], folder), ['media', 'user'], folder), ['media', 'user', 'CLE-USB'], folder);
    expect(run('linux', ['df -h'], { ...start(), root: media }).text).toMatch(/29G .* \/media\/user\/CLE-USB$/m);
    expect(run('linux', ['df -h /media/user/CLE-USB'], { ...start(), root: media }).text).not.toContain('/dev/sda1');
  });
});
