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
  'lecture/cat': ['cat', 'less_more'],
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
  'variables/env-vars': ['export', 'env'],
  'variables/shell-config': ['source'],
  'variables/shell-history': ['history'],
  'variables/scripts': ['run_script'],
  'variables/cron': ['crontab'],
  'donnees/remplacer': ['sed'],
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
  'github-collaboration/merge-strategies': ['git_rebase'],
  'securite-offensive/reconnaissance': ['uname', 'id'],
  'securite-offensive/encoder-hacher-chiffrer': ['base64', 'sha256sum'],
  'journaux/lire-un-journal': ['journalctl'],
  'journaux/connexions': ['who', 'last'],
  'securite-reseau/adresses-reseau': ['ip'],
  'securite-reseau/ports-exposes': ['ss', 'lsof'],
  'securite-reseau/empreinte-serveur': ['ssh_keyscan'],
  'securite-reseau/pare-feu': ['ufw'],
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
  systemctl: 'systemctl / Get-Service',
};

export interface CommandRef {
  id: string;
  label: string;
  /** French address of its page. */
  path: string;
}

export function commandsOfLesson(moduleId: string, lessonId: string): CommandRef[] {
  return (LESSON_COMMANDS[`${moduleId}/${lessonId}`] ?? []).map((id) => ({
    id,
    label: LABELS[id] ?? id.replace(/_/g, ' '),
    path: `/app/reference/${id.replace(/_/g, '-')}`,
  }));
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
