/**
 * The terminal tips shown in the Instagram reels, and the lesson behind each
 * one: the /reels page links them. Commands are the same in every language;
 * the words live in i18n/reels.ts. src/test/reelTips.test.tsx checks that each
 * lesson exists and teaches the command.
 */
export type ReelTipId =
  | 'sudo' | 'alias' | 'cd'
  | 'disk' | 'grep' | 'find' | 'mkdir' | 'rename' | 'backup' | 'ask'
  | 'append' | 'replace' | 'diff' | 'total'
  | 'restore' | 'stash' | 'undo' | 'secret'
  | 'script' | 'background' | 'errors'
  | 'count' | 'kill' | 'follow';

export type ReelGroupId = 'type' | 'files' | 'text' | 'git' | 'run' | 'server';

export interface ReelTip {
  id: ReelTipId;
  /** What the reel types, as in a real bash. */
  command: string;
  moduleId: string;
  lessonId: string;
}

export const REEL_GROUPS: readonly { id: ReelGroupId; tips: readonly ReelTip[] }[] = [
  {
    id: 'type',
    tips: [
      { id: 'sudo', command: '↑  Ctrl + A  sudo', moduleId: 'permissions', lessonId: 'sudo' },
      { id: 'alias', command: "alias gl='git log --oneline --graph'", moduleId: 'personnaliser', lessonId: 'raccourcis' },
      { id: 'cd', command: 'cd -', moduleId: 'navigation', lessonId: 'cd' },
    ],
  },
  {
    id: 'files',
    tips: [
      { id: 'disk', command: 'du -sh * | sort -h', moduleId: 'fichiers', lessonId: 'espace-disque' },
      { id: 'grep', command: 'grep -rn "important" .', moduleId: 'lecture', lessonId: 'grep' },
      { id: 'find', command: 'find . -name "facture*"', moduleId: 'fichiers', lessonId: 'find' },
      { id: 'mkdir', command: 'mkdir -p photos/2027/janvier', moduleId: 'fichiers', lessonId: 'mkdir' },
      { id: 'rename', command: 'for f in IMG_*.jpg; do echo mv "$f" "noel-$f"; done', moduleId: 'scripts', lessonId: 'renommer' },
      { id: 'backup', command: 'tar -czf docs.tar.gz Documents', moduleId: 'fichiers', lessonId: 'tar' },
      { id: 'ask', command: 'rm -i *.jpg', moduleId: 'fichiers', lessonId: 'rm' },
    ],
  },
  {
    id: 'text',
    tips: [
      { id: 'append', command: 'echo "lait" >> courses.txt', moduleId: 'redirection', lessonId: 'redirection-sortie' },
      { id: 'replace', command: "sed 's/2026/2027/g' *.html", moduleId: 'donnees', lessonId: 'remplacer' },
      { id: 'diff', command: 'diff avant.conf apres.conf', moduleId: 'lecture', lessonId: 'diff' },
      { id: 'total', command: "awk -F, '{t += $2} END {print t}' budget.csv", moduleId: 'donnees', lessonId: 'calculer' },
    ],
  },
  {
    id: 'git',
    tips: [
      { id: 'restore', command: 'git restore index.html', moduleId: 'git', lessonId: 'git-undo' },
      { id: 'stash', command: 'git stash', moduleId: 'git', lessonId: 'git-stash' },
      { id: 'undo', command: 'git reset --soft HEAD~1', moduleId: 'git', lessonId: 'git-undo' },
      { id: 'secret', command: "echo '.env' >> .gitignore", moduleId: 'git', lessonId: 'git-diff-gitignore' },
    ],
  },
  {
    id: 'run',
    tips: [
      { id: 'script', command: 'chmod +x sauve.sh && ./sauve.sh', moduleId: 'variables', lessonId: 'scripts' },
      { id: 'background', command: 'sleep 300 &', moduleId: 'processus', lessonId: 'background' },
      { id: 'errors', command: 'find / -name hosts 2>/dev/null', moduleId: 'redirection', lessonId: 'stderr' },
    ],
  },
  {
    id: 'server',
    tips: [
      { id: 'count', command: 'sort ips.txt | uniq -c | sort -rn', moduleId: 'lecture', lessonId: 'uniq' },
      { id: 'kill', command: 'kill 3107', moduleId: 'processus', lessonId: 'kill' },
      { id: 'follow', command: 'tail -f serveur.log', moduleId: 'lecture', lessonId: 'head-tail' },
    ],
  },
];

/**
 * `?from=reels` opens the terminal of that one lesson, even while its module is
 * locked: someone who comes to try a tip can type it at once. The rest
 * of the site stays on the guided path. A lesson finished this way counts like
 * any other, so its module then opens.
 */
export const reelTipPath = ({ moduleId, lessonId }: Pick<ReelTip, 'moduleId' | 'lessonId'>) =>
  `/app/learn/${moduleId}/${lessonId}?from=reels`;

export function opensFromReel(moduleId: string, lessonId: string, search: string): boolean {
  return new URLSearchParams(search).get('from') === 'reels'
    && REEL_GROUPS.some((g) => g.tips.some((tip) => tip.moduleId === moduleId && tip.lessonId === lessonId));
}

/** Any other page carries `?from=reels` only for the counter of sign-ups (lib/signUpSource.ts): drops it there. */
export function withoutReelMark(path: string): string {
  const [page, search = ''] = path.split('?');
  const [, moduleId = '', lessonId = ''] = page.match(/^\/app\/learn\/([^/]+)\/([^/]+)/) ?? [];
  return search === 'from=reels' && !opensFromReel(moduleId, lessonId, search) ? page : path;
}

/** The first lesson where a command is typed. */
export const FIRST_COMMAND = { moduleId: 'navigation', lessonId: 'pwd' } as const;
