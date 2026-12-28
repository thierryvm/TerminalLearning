/**
 * Commands that a real shell has and this terminal does not play. The manuals
 * name them (`man bash`): « introuvable » would be a lie.
 */
import type { OutputLine } from './types';

const UNIX = 'bg bind builtin command declare dirs disown enable eval exec fc getopts hash let nohup popd pushd readonly set shopt sleep time times trap type typeset ulimit wait '
  // Programs found on every Ubuntu and every Mac.
  + 'bc cksum comm csplit dd dmesg expand expr fold join ln look mktemp mount nice nl od paste pr readlink realpath renice reset rev screen split stat stty sync tput tr tty umount w yes zcat zless zgrep egrep fgrep perl';
const LINUX = new Set(`${UNIX} arch b2sum chattr column factor fdisk getfacl iconv info login loginctl lsattr lsblk lscpu mesg md5sum mkfs nproc numfmt setfacl sha1sum shred shuf su tac timedatectl timeout truncate wall`.split(' '));
const MACOS = new Set(`${UNIX} arch at column defaults diskutil iconv login md5 mdfind mesg netstat say su sysctl wall xcode-select caffeinate`.split(' '));
const WINDOWS = new Set('clear-content enter-pssession get-member get-variable gm iex invoke-command invoke-expression new-variable out-gridview remove-variable set-variable start-sleep sleep'.split(' '));

export const realWord = (typed: string, system: 'linux' | 'macos' | 'windows'): OutputLine | null =>
  (system === 'windows' ? WINDOWS : system === 'macos' ? MACOS : LINUX).has(system === 'windows' ? typed.toLowerCase() : typed)
    ? { text: `« ${typed} » existe dans un vrai terminal, mais n'est pas simulé dans ce terminal d'entraînement.`, type: 'info' } : null;
