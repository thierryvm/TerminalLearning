/**
 * The terminal tips shown in the Instagram reels, and the lesson behind each
 * one: the /reels page links them. Commands are the same in every language;
 * the words live in i18n/reels.ts. src/test/reelTips.test.tsx checks that each
 * lesson exists and teaches the command.
 */
export type ReelTipId =
  | 'sudo' | 'alias' | 'cd'
  | 'grep' | 'disk' | 'rename' | 'replace' | 'backup'
  | 'restore' | 'stash'
  | 'count' | 'kill';

export type ReelGroupId = 'type' | 'files' | 'git' | 'server';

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
      { id: 'rename', command: 'for f in IMG_*.jpg; do echo mv "$f" "noel-$f"; done', moduleId: 'scripts', lessonId: 'renommer' },
      { id: 'replace', command: "sed 's/2026/2027/g' *.html", moduleId: 'donnees', lessonId: 'remplacer' },
      { id: 'backup', command: 'tar -czf docs.tar.gz Documents', moduleId: 'fichiers', lessonId: 'tar' },
    ],
  },
  {
    id: 'git',
    tips: [
      { id: 'restore', command: 'git restore index.html', moduleId: 'git', lessonId: 'git-undo' },
      { id: 'stash', command: 'git stash', moduleId: 'git', lessonId: 'git-stash' },
    ],
  },
  {
    id: 'server',
    tips: [
      { id: 'count', command: 'sort ips.txt | uniq -c | sort -rn', moduleId: 'lecture', lessonId: 'uniq' },
      { id: 'kill', command: 'kill 3107', moduleId: 'processus', lessonId: 'kill' },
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

/** The first lesson where a command is typed. */
export const FIRST_COMMAND = { moduleId: 'navigation', lessonId: 'pwd' } as const;
