/**
 * A command of another system: « commande introuvable » alone leaves a learner
 * who read it somewhere (or heard it from an assistant) without a clue. Real
 * case, 25/12/2026: `free -h` then `cat /proc/meminfo` typed on macOS.
 * The commands terminalEngine.ts already explains (UNIX_ONLY, apt, ss, ip…) are not here.
 * An equivalent is given only when this terminal runs it.
 * src/test/otherSystemCommands.test.ts replays on each system what the lessons show on the two others.
 */
import type { TerminalEnv } from './terminalEngine';

type Home = 'Linux' | 'macOS' | 'Linux et macOS' | 'Windows';
/** `mostly`: Homebrew also runs on Linux, hardly anyone meets it there. */
type Entry = { home: Home; mostly?: true } & Partial<Record<TerminalEnv, string>>;

export const ELSEWHERE: ReadonlyMap<string, Entry> = new Map<string, Entry>([
  ['free', { home: 'Linux', macos: 'sysctl -n hw.memsize' }],
  ['hostnamectl', { home: 'Linux', macos: 'sw_vers', windows: 'Get-ComputerInfo OsName' }],
  ['lsb_release', { home: 'Linux', macos: 'sw_vers', windows: 'Get-ComputerInfo OsName' }],
  ['nproc', { home: 'Linux', macos: 'sysctl -n hw.ncpu', windows: 'Get-ComputerInfo CsNumberOfLogicalProcessors' }],
  ['resolvectl', { home: 'Linux', macos: 'scutil --dns', windows: 'ipconfig /all' }],
  ['service', { home: 'Linux', macos: 'sudo launchctl list' }],
  ['pidof', { home: 'Linux', macos: 'pgrep node', windows: 'Get-Process node' }],
  ['getent', { home: 'Linux', windows: 'Get-LocalUser' }],
  ['useradd', { home: 'Linux', windows: 'New-LocalUser lea -NoPassword' }],
  ['userdel', { home: 'Linux', windows: 'Remove-LocalUser lea' }],
  ['groupadd', { home: 'Linux', windows: 'New-LocalGroup compta' }],
  ['addgroup', { home: 'Linux', windows: 'New-LocalGroup compta' }],
  ['gpasswd', { home: 'Linux', windows: 'Add-LocalGroupMember compta lea' }],
  ['sha256sum', { home: 'Linux et macOS', windows: 'Get-FileHash Documents\\notes.txt' }],
  ['nginx', { home: 'Linux' }],
  ['sw_vers', { home: 'macOS', linux: 'hostnamectl', windows: 'Get-ComputerInfo OsName' }],
  ['sysctl', { home: 'Linux et macOS', windows: 'Get-ComputerInfo CsTotalPhysicalMemory' }],
  ['scutil', { home: 'macOS', linux: 'resolvectl status', windows: 'ipconfig /all' }],
  ['launchctl', { home: 'macOS', windows: 'Get-Service' }],
  ['brew', { home: 'macOS', mostly: true, linux: 'sudo apt install tree', windows: 'winget list' }],
  ['sysadminctl', { home: 'macOS', linux: 'sudo adduser lea', windows: 'New-LocalUser lea -NoPassword' }],
  ['dseditgroup', { home: 'macOS', linux: 'sudo usermod -aG compta lea', windows: 'Add-LocalGroupMember compta lea' }],
  ['dscl', { home: 'macOS', linux: 'getent passwd lea', windows: 'Get-LocalUser' }],
  ['pbcopy', { home: 'macOS' }],
  ['pbpaste', { home: 'macOS' }],
  ['shasum', { home: 'Linux et macOS', windows: 'Get-FileHash Documents\\notes.txt' }],
  ['which', { home: 'Linux et macOS' }],
  ['id', { home: 'Linux et macOS', windows: 'whoami /groups' }],
  ['passwd', { home: 'Linux et macOS' }],
  ['killall', { home: 'Linux et macOS', windows: 'Stop-Process -Name node' }],
  ['pkill', { home: 'Linux et macOS', windows: 'Stop-Process -Name node' }],
  ['pgrep', { home: 'Linux et macOS', windows: 'Get-Process node' }],
  ['xargs', { home: 'Linux et macOS' }],
  ['dig', { home: 'Linux et macOS', windows: 'nslookup example.com' }],
  ['tr', { home: 'Linux et macOS', windows: "(Get-Content Documents\\notes.txt) -replace 'a', 'b'" }],
  ['ln', { home: 'Linux et macOS' }],
  ['read', { home: 'Linux et macOS' }],
  ['unset', { home: 'Linux et macOS' }],
  ['bg', { home: 'Linux et macOS', windows: 'Start-Job { Start-Sleep 100 }' }],
  ['fg', { home: 'Linux et macOS', windows: 'Receive-Job -Id 1 -Wait' }],
  ['dscacheutil', { home: 'macOS' }],
  ['icacls', { home: 'Windows', linux: 'ls -l', macos: 'ls -l' }],
  ['takeown', { home: 'Windows', linux: 'sudo chown', macos: 'sudo chown' }],
  ['tasklist', { home: 'Windows', linux: 'ps aux', macos: 'ps aux' }],
  ['ipconfig', { home: 'Windows', linux: 'ip a' }],
  ['edit', { home: 'Windows', linux: 'nano', macos: 'nano' }],
  ['notepad', { home: 'Windows', linux: 'nano', macos: 'nano' }],
  ['query', { home: 'Windows', linux: 'who', macos: 'who' }],
  ['curl.exe', { home: 'Windows', linux: 'curl', macos: 'curl' }],
]);

const SYSTEM: Record<TerminalEnv, string> = { linux: 'Linux', macos: 'macOS', windows: 'Windows' };

/** Files only Linux has, read by commands found in many tutorials. */
const LINUX_FILES = /(?:\/proc\/\w|\/etc\/(?:os|lsb)-release)/;

/** What to add under a bare « commande introuvable », or under a file of Linux that is not there. */
export function elsewhereNote(lines: readonly { text: string }[], env: TerminalEnv): string | null {
  if (lines.length !== 1) return null;
  const { text } = lines[0];
  if (env !== 'linux' && LINUX_FILES.test(text) && /No such file|Cannot find path/i.test(text)) return `Ce fichier n'existe que sous Linux. Votre terminal est réglé sur ${SYSTEM[env]}.`;
  const name = /^(\S+): commande introuvable\./.exec(text)?.[1];
  const entry = name === undefined ? undefined : ELSEWHERE.get(name.toLowerCase());
  if (!entry || entry.home.includes(SYSTEM[env])) return null;
  const instead = entry[env];
  return `${name} ${entry.mostly ? "s'utilise surtout sous" : "n'existe que sous"} ${entry.home}.${instead ? ` L'équivalent sous ${SYSTEM[env]} : ${instead}` : ''}`;
}
