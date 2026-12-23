import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { LessonCommands } from '../app/components/lesson/LessonCommands';
import { CommandLessons } from '../app/components/reference/CommandLessons';
import { allCommands, commandSlug } from '../app/components/reference/CommandDetails';
import { curriculum, getLessonById } from '../app/data/curriculum';
import { commandsOfLesson, LESSON_COMMANDS } from '../app/data/lessonCommands';
import { LocaleProvider } from '../app/i18n/locale';

/** Commands no lesson teaches yet: a new command joins a lesson, or this list on purpose. */
const WITHOUT_LESSON = [
  'clear_cls', 'tree', 'strings', 'xxd', 'xargs', 'date', 'getcomputerinfo', 'open', 'pbcopy_pbpaste', 'brew', 'winget',
  'printenv', 'git_cherry_pick',
];

const refs = Object.keys(LESSON_COMMANDS).flatMap((key) => {
  const [moduleId, lessonId] = key.split('/');
  return commandsOfLesson(moduleId, lessonId).map((cmd) => ({ key, moduleId, lessonId, cmd }));
});

describe('lessons and command pages point at each other', () => {
  it('names only real lessons and real commands, by the name of the catalogue', () => {
    for (const { key, moduleId, lessonId, cmd } of refs) {
      expect(getLessonById(moduleId, lessonId), key).toBeDefined();
      const entry = allCommands.find((c) => c.id === cmd.id);
      expect(entry, cmd.id).toBeDefined();
      expect(cmd.path).toBe(`/app/reference/${commandSlug(entry!)}`);
      const names = (text: string) => text.split(/ \/ | et |^$/).filter(Boolean);
      const catalogue = cmd.id === 'pipes' ? ['|'] : names(entry!.name);
      for (const name of names(cmd.label)) expect(catalogue, cmd.id).toContain(name);
    }
  });

  it('each lesson really uses the commands it links to', () => {
    for (const { key, moduleId, lessonId, cmd } of refs) {
      const text = JSON.stringify(getLessonById(moduleId, lessonId));
      // A lesson runs its own script, not the « script.sh » of the catalogue.
      const names = cmd.id === 'run_script' ? ['chmod +x', './'] : cmd.label.split(' / ');
      expect(names.some((name) => text.includes(name)), `${key}: ${cmd.label}`).toBe(true);
    }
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

  it('links in the language of the page', () => {
    render(
      <MemoryRouter>
        <LessonCommands moduleId="git" lessonId="git-add-commit" />
        <LocaleProvider locale="en">
          <LessonCommands moduleId="variables" lessonId="cron" />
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
