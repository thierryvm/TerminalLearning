import type { SimService } from './services';
import { linuxService } from './systemctl';
import type { TerminalState } from './types';

/**
 * The packages this terminal knows, with the sizes, versions and descriptions
 * of Ubuntu 24.04's archive on 23 December 2026 (`apt-cache show`). A few are
 * enough: apt says so when a lesson's machine is asked for another one.
 */
export interface Package {
  version: string;
  /** The version already on the machine when an update waits for it. */
  older?: string;
  arch?: 'all';
  /** `noble/main`, `noble-updates/main`… as `Get:` prints it. */
  from: string;
  /** Bytes to download, then kilobytes on the disk. */
  size: number;
  disk: number;
  section: string;
  about: string;
  needs?: string[];
  suggests?: string[];
  /** A package that belongs to another architecture-dependent family prints `:amd64`. */
  library?: boolean;
  homepage?: string;
  /** Settings it leaves in /etc: `remove` keeps them, `purge` does not. */
  settings?: { path: string[]; content: string }[];
  service?: string;
  /** What it adds to the commands of the shell, when that is not its own name. */
  programs?: string[];
}

const NGINX_CONF = [
  'user www-data;', 'worker_processes auto;', 'pid /run/nginx.pid;', '', 'events {', '    worker_connections 768;', '}', '',
  'http {', '    include /etc/nginx/mime.types;', '    access_log /var/log/nginx/access.log;', '    include /etc/nginx/sites-enabled/*;', '}',
].join('\n');

const MAIN = 'noble/main';
const FIXED = 'noble-updates/main';
const EXTRA = 'noble/universe';

export const PACKAGES: Readonly<Record<string, Package>> = {
  cowsay: { version: '3.03+dfsg2-8', arch: 'all', from: EXTRA, size: 18572, disk: 91, section: 'universe/games', about: 'configurable talking cow', needs: ['libtext-charwidth-perl'], suggests: ['filters', 'cowsay-off'] },
  cron: { version: '3.0pl1-184ubuntu2', from: MAIN, size: 85350, disk: 230, section: 'admin', about: 'process scheduling daemon', service: 'cron', programs: ['cron', 'crontab'] },
  curl: { version: '8.5.0-2ubuntu10.17', older: '8.5.0-2ubuntu10.16', from: FIXED, size: 226490, disk: 524, section: 'web', about: 'command line tool for transferring data with URL syntax', needs: ['libcurl4t64'], homepage: 'https://curl.se/' },
  git: { version: '1:2.43.0-1ubuntu7.5', from: FIXED, size: 3686538, disk: 21708, section: 'vcs', about: 'fast, scalable, distributed revision control system', homepage: 'https://git-scm.com/' },
  htop: { version: '3.3.0-4build1', from: MAIN, size: 170528, disk: 424, section: 'utils', about: 'interactive processes viewer', needs: ['libnl-3-200', 'libnl-genl-3-200'], suggests: ['lm-sensors', 'lsof', 'strace'], homepage: 'https://htop.dev/' },
  jq: { version: '1.7.1-3ubuntu0.24.04.4', from: FIXED, size: 65786, disk: 113, section: 'utils', about: 'lightweight and flexible command-line JSON processor', needs: ['libjq1', 'libonig5'], homepage: 'https://jqlang.github.io/jq' },
  'libcurl4t64': { version: '8.5.0-2ubuntu10.17', older: '8.5.0-2ubuntu10.16', from: FIXED, size: 344790, disk: 928, section: 'libs', about: 'easy-to-use client-side URL transfer library (OpenSSL flavour)', library: true },
  libjq1: { version: '1.7.1-3ubuntu0.24.04.4', from: FIXED, size: 144432, disk: 371, section: 'utils', about: 'lightweight and flexible command-line JSON processor - shared library', library: true },
  libncurses6: { version: '6.4+20240113-1ubuntu2.2', from: FIXED, size: 111902, disk: 336, section: 'libs', about: 'shared libraries for terminal handling', library: true },
  'libnl-3-200': { version: '3.7.0-0.3build1.1', from: FIXED, size: 55706, disk: 172, section: 'libs', about: 'library for dealing with netlink sockets', library: true },
  'libnl-genl-3-200': { version: '3.7.0-0.3build1.1', from: FIXED, size: 12232, disk: 53, section: 'libs', about: 'library for dealing with netlink sockets - generic netlink', library: true, needs: ['libnl-3-200'] },
  libonig5: { version: '6.9.9-1build1', from: MAIN, size: 172336, disk: 629, section: 'libs', about: 'regular expressions library', library: true },
  libssl3t64: { version: '3.0.13-0ubuntu3.18', older: '3.0.13-0ubuntu3.17', from: FIXED, size: 1944668, disk: 6615, section: 'libs', about: 'Secure Sockets Layer toolkit - shared libraries', library: true },
  'libtext-charwidth-perl': { version: '0.04-11build3', from: MAIN, size: 9358, disk: 41, section: 'perl', about: 'get display widths of characters on the terminal', library: true },
  nano: { version: '7.2-2ubuntu0.2', from: FIXED, size: 281996, disk: 836, section: 'editors', about: 'small, friendly text editor inspired by Pico', homepage: 'https://www.nano-editor.org/' },
  'manpages-fr': { version: '4.21.0-2', arch: 'all', from: EXTRA, size: 1914776, disk: 2600, section: 'universe/doc', about: 'French man pages', suggests: ['man-browser', 'manpages'], homepage: 'https://manpages-l10n-team.pages.debian.net/manpages-l10n/', programs: [] },
  ncdu: { version: '1.19-0.1', from: EXTRA, size: 50722, disk: 114, section: 'universe/admin', about: 'ncurses disk usage viewer', homepage: 'https://dev.yorhel.nl/ncdu/' },
  nginx: { version: '1.24.0-2ubuntu7.23', from: FIXED, size: 525702, disk: 1324, section: 'web', about: 'small, powerful, scalable web/proxy server', needs: ['nginx-common'], suggests: ['fcgiwrap', 'nginx-doc'], service: 'nginx', homepage: 'https://nginx.org' },
  'nginx-common': { version: '1.24.0-2ubuntu7.23', arch: 'all', from: FIXED, size: 46434, disk: 242, section: 'httpd', about: 'small, powerful, scalable web/proxy server - common files', settings: [{ path: ['etc', 'nginx', 'nginx.conf'], content: NGINX_CONF }], programs: [] },
  'openssh-server': { version: '1:9.6p1-3ubuntu13.20', from: FIXED, size: 511546, disk: 2101, section: 'net', about: 'secure shell (SSH) server, for secure access from remote machines', service: 'ssh', programs: ['sshd'] },
  openssl: { version: '3.0.13-0ubuntu3.18', older: '3.0.13-0ubuntu3.17', from: FIXED, size: 1002200, disk: 1885, section: 'utils', about: 'Secure Sockets Layer toolkit - cryptographic utility', needs: ['libssl3t64'], homepage: 'https://www.openssl.org/' },
  rsync: { version: '3.2.8-0ubuntu0.24.04.2', from: FIXED, size: 482088, disk: 888, section: 'net', about: 'fast, versatile, remote (and local) file-copying tool' },
  sl: { version: '5.02-1', from: EXTRA, size: 12708, disk: 59, section: 'universe/games', about: "Correct you if you type `sl' by mistake", needs: ['libncurses6'], homepage: 'https://github.com/mtoyoda/sl' },
  tree: { version: '2.1.1-2ubuntu3.24.04.2', from: 'noble-updates/universe', size: 47360, disk: 108, section: 'universe/utils', about: 'displays an indented directory tree, in color', homepage: 'http://oldmanprogrammer.net/source.php?dir=projects/tree' },
  ufw: { version: '0.36.2-6', arch: 'all', from: MAIN, size: 169082, disk: 849, section: 'admin', about: 'program for managing a Netfilter firewall' },
  unzip: { version: '6.0-28ubuntu4.1', from: FIXED, size: 174454, disk: 375, section: 'utils', about: 'De-archiver for .zip files' },
  vim: { version: '2:9.1.0016-1ubuntu7.22', from: FIXED, size: 1881280, disk: 4137, section: 'editors', about: 'Vi IMproved - enhanced vi editor', homepage: 'https://www.vim.org/', programs: ['vim', 'vi'] },
  zip: { version: '3.0-13ubuntu0.3', from: FIXED, size: 175912, disk: 536, section: 'utils', about: 'Archiver for .zip files' },
};
export const packageOf = (name: string): Package | undefined => (Object.prototype.hasOwnProperty.call(PACKAGES, name) ? PACKAGES[name] : undefined);

/** What is on the machine. `auto`: brought by another package. `left`: removed, its settings are still in /etc. */
export interface Installed { version: string; auto?: boolean; left?: boolean }
export interface PackageState {
  installed: Record<string, Installed>;
  /** `apt update` ran: the machine knows which updates wait for it. */
  fresh?: boolean;
}

const BASE = ['cron', 'curl', 'git', 'htop', 'libcurl4t64', 'libncurses6', 'libnl-3-200', 'libnl-genl-3-200', 'libssl3t64', 'nano', 'openssh-server', 'openssl', 'rsync', 'ufw', 'unzip', 'vim', 'zip'];
const DEFAULT: PackageState = {
  installed: Object.fromEntries(BASE.map((name) => [name, { version: PACKAGES[name].older ?? PACKAGES[name].version, ...(PACKAGES[name].library ? { auto: true } : {}) }])),
};
export const packagesOf = (state: TerminalState): PackageState => state.packages ?? DEFAULT;
export const isInstalled = (state: TerminalState, name: string): boolean => {
  const found = packagesOf(state).installed[name];
  return Boolean(found && !found.left);
};
/** A usual machine with some packages more (or, given `without`, some fewer). */
export const withPackages = (more: string[], without: string[] = []): PackageState => ({
  installed: Object.fromEntries([
    ...Object.entries(DEFAULT.installed).filter(([name]) => !without.includes(name)),
    ...more.map((name): [string, Installed] => [name, { version: PACKAGES[name].version }]),
  ]),
});

/** The service a package brings: Ubuntu starts it at once and at every start of the machine. */
export const serviceFor = (name: string): SimService | undefined => {
  const service = packageOf(name)?.service;
  return service ? linuxService(service) : undefined;
};
