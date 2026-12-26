/**
 * A server exam runs on Linux. A learner who studies on Windows or macOS was
 * sent back to lessons that taught other commands than the ones to type.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ExamTaskHelp } from '../app/components/paths/ExamTaskHelp';
import { EnvironmentProvider, useEnvironment } from '../app/context/EnvironmentContext';

const Env = () => <p>{useEnvironment().selectedEnv}</p>;
const help = { review: ['permissions/chmod'], hint: { fr: 'indice', en: 'hint' } };

describe('lessons to review from a Linux exam', () => {
  afterEach(() => {
    window.history.replaceState(null, '', '/');
    localStorage.removeItem('tl-environment');
  });

  it('links to the Linux version of the lesson', () => {
    render(<ExamTaskHelp help={help} level={1} locale="fr" lessonEnv="linux" />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/app/learn/permissions/chmod?env=linux');
  });

  it('leaves the link alone when the exam runs on the learner’s own system', () => {
    render(<ExamTaskHelp help={help} level={1} locale="fr" />);
    expect(screen.getByRole('link').getAttribute('href')).toBe('/app/learn/permissions/chmod');
  });

  it('shows that system in the new tab without changing the saved choice', () => {
    localStorage.setItem('tl-environment', 'windows');
    window.history.replaceState(null, '', '/app/learn/permissions/chmod?env=linux');
    render(<EnvironmentProvider><Env /></EnvironmentProvider>);
    expect(screen.getByText('linux')).toBeTruthy();
    expect(localStorage.getItem('tl-environment')).toBe('windows');
  });

  it('ignores a system that does not exist', () => {
    localStorage.setItem('tl-environment', 'macos');
    window.history.replaceState(null, '', '/?env=plan9');
    render(<EnvironmentProvider><Env /></EnvironmentProvider>);
    expect(screen.getByText('macos')).toBeTruthy();
  });
});
