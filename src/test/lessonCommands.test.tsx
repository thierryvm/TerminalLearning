import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LessonCommands } from '../app/components/lesson/LessonCommands';
import { CommandLessons } from '../app/components/reference/CommandLessons';
import { allCommands, commandSlug } from '../app/components/reference/CommandDetails';
import { curriculum, getLessonById } from '../app/data/curriculum';
import { exerciseTexts } from '../app/data/exerciseSteps';
import { commandsOfLesson, LESSON_COMMANDS } from '../app/data/lessonCommands';
import { LocaleProvider } from '../app/i18n/locale';

/** Commands no lesson teaches yet: a new command joins a lesson, or this list on purpose. */
const WITHOUT_LESSON = [
  'clear_cls', 'strings', 'xxd', 'xargs', 'date', 'open', 'pbcopy_pbpaste',
  'printenv', 'git_cherry_pick',
];

const ENVS = ['linux', 'macos', 'windows'] as const;
const refs = ENVS.flatMap((env) => Object.keys(LESSON_COMMANDS).flatMap((key) => {
  const [moduleId, lessonId] = key.split('/');
  return commandsOfLesson(moduleId, lessonId, env).map((cmd) => ({ env, key: `${env} ${key}`, moduleId, lessonId, cmd }));
}));

/** What the learner of a system reads: theory and exercise, without a word of the two others. */
const shownOn = (moduleId: string, lessonId: string, env: (typeof ENVS)[number]): string => {
  const lesson = getLessonById(moduleId, lessonId)!;
  return [...lesson.blocks.map((b) => b.contentByEnv?.[env] ?? b.content), ...(lesson.exercise ? exerciseTexts(lesson.exercise, env) : [])].join('\n');
};

describe('lessons and command pages point at each other', () => {
  it('names only real lessons and real commands, by the name of the catalogue', () => {
    for (const { env, key, moduleId, lessonId, cmd } of refs) {
      expect(getLessonById(moduleId, lessonId), key).toBeDefined();
      const entry = allCommands.find((c) => c.id === cmd.id);
      expect(entry, cmd.id).toBeDefined();
      expect(cmd.path).toBe(`/app/reference/${commandSlug(entry!)}`);
      const names = (text: string) => text.split(/ \/ | et |^$/).filter(Boolean);
      // The name of the page, or the word its variant for this system uses.
      const catalogue = cmd.id === 'pipes' ? ['|'] : names(entry!.name);
      const variants = cmd.id === 'run_script' ? cmd.label : JSON.stringify([entry!.variants.filter((v) => v.environment === env), entry!.examples]);
      for (const name of names(cmd.label)) expect(catalogue.includes(name) || variants.includes(name), `${env} ${cmd.id}: ${name}`).toBe(true);
    }
  });

  it('each lesson really uses the commands it links to, on the system chosen', () => {
    const missing: string[] = [];
    for (const { env, key, moduleId, lessonId, cmd } of refs) {
      const text = shownOn(moduleId, lessonId, env);
      // A lesson runs its own script, not the « script.sh » of the catalogue.
      const names = cmd.id === 'run_script' ? ['chmod +x', './', '.\\'] : cmd.label.split(' / ');
      if (!names.some((name) => text.includes(name))) missing.push(`${key}: ${cmd.label}`);
    }
    expect(missing).toEqual([]);
  });

  it('every command has a lesson, or is known to have none', () => {
    const taught = new Set(refs.map((r) => r.cmd.id));
    expect(allCommands.filter((c) => !taught.has(c.id)).map((c) => c.id).sort()).toEqual([...WITHOUT_LESSON].sort());
  });

  it('a mission never names its commands', () => {
    const missions = curriculum.flatMap((m) => m.lessons.filter((l) => l.id.startsWith('mission')).map((l) => `${m.id}/${l.id}`));
    expect(missions.length).toBeGreaterThan(0);
    expect(missions.filter((key) => key in LESSON_COMMANDS)).toEqual([]);
  });

  it('never sends a learner to the command of another system', () => {
    const names = (env: (typeof ENVS)[number]) => commandsOfLesson('depannage', 'fiche-du-poste', env).map((c) => c.label);
    expect(names('linux')).toEqual(['uptime', 'free', 'uname']);
    expect(names('macos')).toEqual(['uptime', 'sysctl']);
    expect(names('windows')).toEqual(['Get-Uptime', 'Get-ComputerInfo']);
  });

  it('links in the language of the page', () => {
    render(
      <MemoryRouter>
        <LessonCommands moduleId="git" lessonId="git-add-commit" env="linux" />
        <LocaleProvider locale="en">
          <LessonCommands moduleId="variables" lessonId="cron" env="macos" />
          <CommandLessons commandId="git_add" />
        </LocaleProvider>
        <CommandLessons commandId="crontab" />
      </MemoryRouter>,
    );
    const hrefs = screen.getAllByRole('link').map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual([
      '/app/reference/git-add', '/app/reference/git-commit', '/en/app/reference/crontab',
      '/en/app/learn/git/git-add-commit', '/app/learn/variables/cron',
    ]);
  });
});
