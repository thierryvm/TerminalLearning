import type { EnvId } from './curriculum';

/**
 * Which commands of the Reference (ids of commandCatalogue.ts) each lesson
 * teaches. One list, read both ways: a lesson links to the full pages of its
 * commands, and the page of a command links to the lessons that practise it.
 * Missions are left out: naming the commands would give the answer away.
 * src/test/lessonCommands.test.tsx checks that each lesson really uses them.
 */
export const LESSON_COMMANDS: Readonly<Record<string, readonly string[]>> = {
  'navigation/pwd': ['pwd'],
  'navigation/ls': ['ls'],
  'navigation/ls-la': ['ls'],
  'navigation/command-anatomy': ['man'],
  'navigation/cd': ['cd'],
  'fichiers/mkdir': ['mkdir'],
  'fichiers/touch': ['touch'],
  'fichiers/cp': ['cp'],
  'fichiers/mv': ['mv'],
  'fichiers/rm': ['rm'],
  'fichiers/arborescence': ['mkdir', 'rmdir'],
  'fichiers/espace-disque': ['df', 'du'],
  'fichiers/tar': ['tar'],
  'fichiers/zip': ['zip_unzip'],
  'fichiers/find': ['find'],
  'lecture/cat': ['cat'],
  'lecture/less': ['less_more'],
  'lecture/head-tail': ['head_tail'],
  'lecture/grep': ['grep'],
  'lecture/wc': ['wc'],
  'lecture/sort': ['sort'],
  'lecture/uniq': ['uniq'],
  'lecture/cut': ['cut'],
  'lecture/diff': ['diff'],
  'permissions/chmod': ['chmod'],
  'permissions/chown': ['chown'],
  'permissions/sudo': ['sudo', 'whoami'],
  'permissions/security-permissions': ['umask', 'getacl'],
  'processus/ps': ['ps'],
  'processus/kill': ['kill'],
  'processus/top': ['top_htop'],
  'processus/background': ['jobs', 'bg', 'fg'],
  'redirection/redirection-sortie': ['redirect_output', 'echo'],
  'redirection/pipes': ['pipes'],
  'redirection/stderr': ['redirect_stderr', 'redirect_stderr_stdout'],
  'redirection/tee': ['tee'],
  'verifier/effacer-large': ['rm', 'ls'],
  'verifier/ecraser': ['redirect_output', 'cp'],
  'verifier/commande-a-coller': ['pipes', 'grep'],
  'variables/env-vars': ['export', 'env'],
  'variables/shell-config': ['source'],
  'variables/shell-history': ['history'],
  'variables/scripts': ['run_script'],
  'variables/cron': ['crontab'],
  'donnees/remplacer': ['sed', 'tr'],
  'donnees/colonnes': ['awk', 'import_csv'],
  'donnees/calculer': ['awk', 'import_csv'],
  'donnees/python': ['python'],
  'personnaliser/raccourcis': ['alias'],
  'reseau/ping': ['ping'],
  'reseau/curl': ['curl'],
  'reseau/wget': ['wget'],
  'reseau/dns': ['dns'],
  'reseau/ssh': ['ssh'],
  'reseau/scp': ['scp'],
  'depannage/fiche-du-poste': ['uptime', 'free', 'uname', 'getcomputerinfo'],
  'depannage/panne-reseau': ['ping', 'dns', 'ip'],
  'depannage/services': ['systemctl'],
  'administrer/paquets': ['apt', 'brew', 'winget', 'tree'],
  'administrer/comptes': ['adduser', 'passwd', 'id'],
  'administrer/groupes': ['usermod', 'chown', 'chmod'],
  'administrer/editeur-nano': ['nano'],
  'administrer/editeur-vim': ['vim'],
  'git/git-init': ['git_init'],
  'git/git-config': ['git_config'],
  'git/git-add-commit': ['git_add', 'git_commit'],
  'git/git-status-log': ['git_status', 'git_log'],
  'git/git-diff-gitignore': ['git_diff', 'gitignore'],
  'git/git-branch': ['git_branch'],
  'git/git-merge': ['git_merge'],
  'git/git-history': ['git_log'],
  'github-collaboration/git-remote': ['git_remote'],
  'github-collaboration/git-push-pull': ['git_push', 'git_pull'],
  'github-collaboration/git-fetch-clone': ['git_fetch', 'git_clone'],
  'github-collaboration/cloner-projet': ['git_clone', 'git_log'],
  'github-collaboration/envoi-refuse': ['git_push', 'git_fetch', 'git_pull'],
  'github-collaboration/merge-strategies': ['git_rebase'],
  'securite-offensive/reconnaissance': ['uname', 'id'],
  'securite-offensive/encoder-hacher-chiffrer': ['base64', 'sha256sum'],
  'journaux/lire-un-journal': ['journalctl'],
  'journaux/connexions': ['who', 'last'],
  'securite-reseau/adresses-reseau': ['ip'],
  'securite-reseau/ports-exposes': ['ss', 'lsof'],
  'securite-reseau/empreinte-serveur': ['ssh_keyscan'],
  'securite-reseau/pare-feu': ['ufw'],
  'securite-reseau/pc-pirate': ['nmcli'],
};

/** Names that are not simply the id. The catalogue itself stays out of the lesson's code. */
const LABELS: Readonly<Record<string, string>> = {
  less_more: 'less / more',
  head_tail: 'head / tail',
  top_htop: 'top / htop',
  zip_unzip: 'zip / unzip',
  redirect_output: '> / >>',
  redirect_stderr: '2>',
  redirect_stderr_stdout: '2>&1',
  pipes: '|',
  getacl: 'Get-Acl',
  run_script: './script.sh',
  dns: 'nslookup / dig',
  gitignore: '.gitignore',
  lsof: 'lsof -i',
  ssh_keyscan: 'ssh-keyscan',
  import_csv: 'Import-Csv / Export-Csv',
  getcomputerinfo: 'Get-ComputerInfo',
};

/**
 * What the page of a command is called on a system that has another word for it,
 * or null when that system has nothing of the kind: a Mac learner is not sent to
 * `free`, nor to `Get-ComputerInfo` (seen by @thierry, 25/12/2026).
 * `unix` stands for Linux and macOS.
 */
const ELSEWHERE: Readonly<Record<string, Partial<Record<EnvId | 'unix', string | null>>>> = {
  pwd: { windows: 'Get-Location' },
  ls: { windows: 'Get-ChildItem' },
  man: { windows: 'Get-Help' },
  touch: { windows: 'New-Item' },
  cp: { windows: 'Copy-Item' },
  mv: { windows: 'Move-Item' },
  rm: { windows: 'Remove-Item' },
  rmdir: { windows: null },
  tree: { windows: null },
  find: { windows: 'Get-ChildItem -Recurse' },
  df: { windows: 'Get-PSDrive' },
  du: { windows: 'Measure-Object' },
  zip_unzip: { windows: 'Compress-Archive / Expand-Archive' },
  cat: { windows: 'Get-Content' },
  less_more: { windows: null },
  head_tail: { windows: '-TotalCount / -Tail' },
  grep: { windows: 'Select-String' },
  wc: { windows: 'Measure-Object' },
  sort: { windows: 'Sort-Object' },
  uniq: { windows: 'Group-Object' },
  cut: { windows: 'Split' },
  diff: { windows: 'Compare-Object' },
  sed: { windows: '-replace' },
  awk: { windows: null },
  import_csv: { unix: null },
  chmod: { windows: 'icacls' },
  chown: { windows: 'icacls' },
  sudo: { windows: 'RunAs' },
  umask: { windows: null },
  getacl: { unix: null },
  ps: { windows: 'Get-Process' },
  kill: { windows: 'Stop-Process' },
  top_htop: { windows: null },
  jobs: { windows: 'Get-Job' },
  bg: { windows: 'Start-Job' },
  fg: { windows: 'Receive-Job' },
  tee: { windows: 'Tee-Object' },
  echo: { windows: 'Write-Output' },
  run_script: { windows: '.\\script.ps1' },
  export: { windows: '$env:' },
  env: { windows: 'Get-ChildItem Env:' },
  source: { windows: '. $PROFILE' },
  crontab: { windows: 'Get-ScheduledTask' },
  python: { unix: 'python3' },
  alias: { windows: 'Set-Alias' },
  wget: { windows: 'Invoke-WebRequest' },
  uptime: { windows: 'Get-Uptime' },
  free: { macos: 'sysctl', windows: null },
  uname: { macos: null, windows: null },
  getcomputerinfo: { unix: null },
  systemctl: { linux: 'systemctl', macos: 'launchctl', windows: 'Get-Service' },
  apt: { macos: null, windows: null },
  brew: { linux: null, windows: null },
  winget: { unix: null },
  adduser: { macos: 'sysadminctl', windows: 'New-LocalUser' },
  passwd: { macos: null, windows: 'Disable-LocalUser' },
  id: { windows: 'whoami /groups' },
  usermod: { macos: 'dseditgroup', windows: 'Add-LocalGroupMember' },
  nano: { windows: 'edit' },
  base64: { windows: null },
  sha256sum: { macos: null, windows: null },
  journalctl: { macos: null, windows: 'Get-WinEvent' },
  who: { windows: 'query user' },
  last: { windows: 'Get-WinEvent' },
  ip: { macos: 'ifconfig', windows: 'ipconfig' },
  ss: { macos: null, windows: 'Get-NetTCPConnection' },
  lsof: { linux: null, windows: null },
  ufw: { macos: null, windows: 'New-NetFirewallRule' },
  nmcli: { macos: 'networksetup', windows: 'Disable-NetAdapter' },
};

export interface CommandRef {
  id: string;
  label: string;
  /** French address of its page. */
  path: string;
}

/** Lessons that do without one of their commands on Windows. */
const NOT_ON_WINDOWS: Readonly<Record<string, readonly string[]>> = {
  'administrer/comptes': ['id'],
  // Two pages, one tool there: icacls is already named by chmod.
  'administrer/groupes': ['chown'],
};

/** The name of a command on a system, null when it has none. */
function labelOn(id: string, env: EnvId): string | null {
  const there = ELSEWHERE[id] ?? {};
  if (there[env] !== undefined) return there[env];
  if (env !== 'windows' && there.unix !== undefined) return there.unix;
  return LABELS[id] ?? id.replace(/_/g, ' ');
}

export function commandsOfLesson(moduleId: string, lessonId: string, env: EnvId): CommandRef[] {
  const key = `${moduleId}/${lessonId}`;
  return (LESSON_COMMANDS[key] ?? []).flatMap((id) => {
    if (env === 'windows' && NOT_ON_WINDOWS[key]?.includes(id)) return [];
    const label = labelOn(id, env);
    return label === null ? [] : [{ id, label, path: `/app/reference/${id.replace(/_/g, '-')}` }];
  });
}

/** The lessons that practise a command, in the order of the curriculum. */
export function lessonsOfCommand(commandId: string): { moduleId: string; lessonId: string }[] {
  return Object.entries(LESSON_COMMANDS)
    .filter(([, commands]) => commands.includes(commandId))
    .map(([key]) => {
      const [moduleId, lessonId] = key.split('/');
      return { moduleId, lessonId };
    });
}
