/**
 * The night tasks of the Atelier Verdier where each system keeps them: the lesson
 * just before teaches to look there. They say the same thing as `planning.txt`.
 * Nothing on Windows: an ordinary account cannot open `System32\Tasks`, so the
 * planning is the only source.
 */
import type { DirectoryNode, TerminalEnv } from './commands/types';
import { withNode } from './commands/gitTree';
import { file, systemDir } from './lessonSetup';
import { launchdPlist } from './offensiveSetup';

interface NightTask { name: string; hour: number; minute: number; script: string }

function taskFiles(env: TerminalEnv, tasks: NightTask[]): Record<string, string> {
  if (env === 'linux') {
    return {
      'etc/crontab': [
        '# /etc/crontab: system-wide crontab',
        'SHELL=/bin/sh',
        ...tasks.map((t) => `${t.minute} ${t.hour}\t* * *\troot\t${t.script}`),
      ].join('\n'),
    };
  }
  if (env === 'windows') return {};
  return Object.fromEntries(tasks.map((t) => [`Library/LaunchDaemons/example.atelier.${t.name}.plist`, launchdPlist(`example.atelier.${t.name}`, t.script, [
    '  <key>StartCalendarInterval</key>', '  <dict>',
    '    <key>Hour</key>', `    <integer>${t.hour}</integer>`,
    '    <key>Minute</key>', `    <integer>${t.minute}</integer>`,
    '  </dict>',
  ])]));
}

export function withNightTasks(start: DirectoryNode, env: TerminalEnv, tasks: NightTask[], owner: string, group: string): DirectoryNode {
  let root = start;
  for (const [path, text] of Object.entries(taskFiles(env, tasks))) {
    const at = path.split('/');
    root = systemDir(root, at.slice(0, -1), owner, group);
    root = withNode(root, at, { ...file(text, '-rw-r--r--'), owner, group });
  }
  return root;
}
