import { passwdText } from './accountFiles';
import { lookUp, systemFile, withSystemFile } from './fsEdit';
import type { DirectoryNode, FSNode, TerminalState } from './types';

/** /etc/os-release of Ubuntu 24.04, which says which Linux this is. */
export const OS_RELEASE = [
  'PRETTY_NAME="Ubuntu 24.04.5 LTS"',
  'NAME="Ubuntu"',
  'VERSION_ID="24.04"',
  'VERSION="24.04.5 LTS (Noble Numbat)"',
  'VERSION_CODENAME=noble',
  'ID=ubuntu',
  'ID_LIKE=debian',
  'HOME_URL="https://www.ubuntu.com/"',
  'SUPPORT_URL="https://help.ubuntu.com/"',
  'BUG_REPORT_URL="https://bugs.launchpad.net/ubuntu/"',
  'PRIVACY_POLICY_URL="https://www.ubuntu.com/legal/terms-and-policies/privacy-policy"',
  'UBUNTU_CODENAME=noble',
  'LOGO=ubuntu-logo',
];

const UBUNTU_HOSTS = [
  '127.0.0.1 localhost',
  '127.0.1.1 terminal-lab',
  '',
  '# The following lines are desirable for IPv6 capable hosts',
  '::1     ip6-localhost ip6-loopback',
  'fe00::0 ip6-localnet',
  'ff00::0 ip6-mcastprefix',
  'ff02::1 ip6-allnodes',
  'ff02::2 ip6-allrouters',
];

const SHELLS = ['# /etc/shells: valid login shells', '/bin/sh', '/usr/bin/sh', '/bin/bash', '/usr/bin/bash', '/bin/rbash', '/usr/bin/rbash', '/usr/bin/dash'];

const MAC_HOSTS = ['##', '# Host Database', '#', '# localhost is used to configure the loopback interface', '# when the system is booting.  Do not change this entry.', '##', '127.0.0.1\tlocalhost', '255.255.255.255\tbroadcasthost', '::1             localhost'];

/** A lesson that renames the machine: /etc/hostname and /etc/hosts follow. */
export function namedHost(state: TerminalState): TerminalState {
  const file = lookUp(state.root, ['etc', 'hostname']);
  if (file?.type !== 'file' || file.content === state.hostname) return state;
  const hosts = lookUp(state.root, ['etc', 'hosts']);
  let root = withSystemFile(state.root, ['etc', 'hostname'], state.hostname);
  if (hosts?.type === 'file') root = withSystemFile(root, ['etc', 'hosts'], hosts.content.replace(`127.0.1.1 ${file.content}`, `127.0.1.1 ${state.hostname}`));
  return { ...state, root };
}

const folder = (children: Record<string, FSNode>, permissions = 'drwxr-xr-x'): DirectoryNode =>
  ({ type: 'directory', children, permissions, owner: 'root', group: 'root' });

/**
 * The few system files a learner can look at from the start, abridged. Linux
 * also has /root, closed to every account but root. PowerShell has neither.
 */
export function baseSystem(env: 'linux' | 'macos' | 'windows', user: string): Record<string, DirectoryNode> {
  if (env === 'windows') return {};
  if (env === 'macos') return { etc: folder({ hosts: systemFile(MAC_HOSTS.join('\n')) }) };
  const shadow = passwdText(user).split('\n').map((line) => `${line.split(':')[0]}:*:19800:0:99999:7:::`);
  return {
    etc: folder({
      hostname: systemFile('terminal-lab'),
      hosts: systemFile(UBUNTU_HOSTS.join('\n')),
      'os-release': systemFile(OS_RELEASE.join('\n')),
      passwd: systemFile(passwdText(user)),
      shadow: systemFile(shadow.join('\n'), '-rw-r-----', 'shadow'),
      shells: systemFile(SHELLS.join('\n')),
    }),
    root: folder({}, 'drwx------'),
  };
}
