import { render, screen, fireEvent, within } from '@testing-library/react';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { Showreel, SCENES } from '../app/components/landing/Showreel';
import { MODULE_PREVIEWS } from '../app/data/landingContent';
import { CAREER_PATHS } from '../app/data/careerPaths';
import { APP_COPY } from '../app/i18n/app';
import { LANDING_COPY } from '../app/i18n/landing';
import { TEACHER_GUIDE_COPY } from '../app/i18n/teacherGuide';

const originalMatchMedia = window.matchMedia;

function withReducedMotion() {
  window.matchMedia = ((query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as typeof window.matchMedia;
}

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

// React listens for whichever name the browser supports; jsdom has no CSS animations,
// so fire both spellings (only one reaches the handler).
function endTimeline() {
  const el = screen.getByTestId('showreel-timeline');
  fireEvent.animationEnd(el);
  if (el.isConnected) fireEvent(el, new Event('webkitAnimationEnd', { bubbles: true }));
}

const tabOf = (id: string) => screen.getAllByRole('tab')[SCENES.findIndex((sc) => sc.id === id)];
const panel = () => screen.getByRole('tabpanel');
const selectedTab = () => screen.getAllByRole('tab').find((t) => t.getAttribute('aria-selected') === 'true');

describe('Showreel — tabs', () => {
  it('shows one tab per scene, the first one selected and labelling the panel', () => {
    render(<Showreel />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs).toHaveLength(SCENES.length);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(panel()).toHaveAttribute('aria-labelledby', tabs[0].id);
    // Only the selected tab is in the Tab order (roving tabindex).
    expect(tabs.filter((t) => t.tabIndex === 0)).toHaveLength(1);
  });

  it('gives screen readers the scene title and caption, and hides the illustration', () => {
    render(<Showreel />);
    expect(within(panel()).getByText(`${SCENES[0].title}. ${SCENES[0].caption}`)).toHaveClass('sr-only');
    expect(panel().querySelector('.sr-scene')).toHaveAttribute('aria-hidden', 'true');
  });

  it('selects a scene on click', () => {
    render(<Showreel />);
    fireEvent.click(tabOf('tuteur'));
    expect(selectedTab()?.id).toBe('showreel-tab-tuteur');
    expect(within(panel()).getByText(/Permission denied/)).toBeInTheDocument();
  });

  it('moves with the arrow keys, Home and End, wrapping around', () => {
    render(<Showreel />);
    const tabs = screen.getAllByRole('tab');
    fireEvent.keyDown(tabs[0], { key: 'ArrowLeft' });
    expect(selectedTab()?.id).toBe(`showreel-tab-${SCENES[SCENES.length - 1].id}`);
    expect(document.activeElement).toBe(selectedTab());
    fireEvent.keyDown(selectedTab()!, { key: 'ArrowRight' });
    expect(selectedTab()?.id).toBe(`showreel-tab-${SCENES[0].id}`);
    fireEvent.keyDown(selectedTab()!, { key: 'End' });
    expect(selectedTab()?.id).toBe(`showreel-tab-${SCENES[SCENES.length - 1].id}`);
    fireEvent.keyDown(selectedTab()!, { key: 'Home' });
    expect(selectedTab()?.id).toBe(`showreel-tab-${SCENES[0].id}`);
  });
});

describe('Showreel — autoplay', () => {
  it('advances to the next scene when the active timeline ends, and loops', () => {
    render(<Showreel />);
    for (let i = 1; i <= SCENES.length; i++) {
      endTimeline();
      expect(selectedTab()?.id).toBe(`showreel-tab-${SCENES[i % SCENES.length].id}`);
    }
  });

  it('has a pause button that freezes the stage and stops the timeline (WCAG 2.2.2)', () => {
    render(<Showreel />);
    const pause = screen.getByRole('button', { name: 'Mettre en pause la présentation animée' });
    expect(panel()).toHaveAttribute('data-paused', 'false');
    fireEvent.click(pause);
    expect(panel()).toHaveAttribute('data-paused', 'true');
    // The timeline stays where it was, so resuming does not give the scene extra time.
    expect(screen.getByTestId('showreel-timeline').style.animationPlayState).toBe('paused');
    fireEvent.click(screen.getByRole('button', { name: 'Relancer la présentation animée' }));
    expect(panel()).toHaveAttribute('data-paused', 'false');
    expect(screen.getByTestId('showreel-timeline').style.animationPlayState).toBe('running');
  });

  it('is not held by a tap on a touch screen', () => {
    render(<Showreel />);
    fireEvent.pointerEnter(panel(), { pointerType: 'touch' });
    expect(screen.getByTestId('showreel-timeline').style.animationPlayState).toBe('running');
  });

  it('holds the tour, without freezing the scene, while the stage is hovered', () => {
    render(<Showreel />);
    fireEvent.pointerEnter(panel(), { pointerType: 'mouse' });
    expect(screen.getByTestId('showreel-timeline').style.animationPlayState).toBe('paused');
    expect(panel()).toHaveAttribute('data-paused', 'false');
    fireEvent.pointerLeave(panel());
    expect(screen.getByTestId('showreel-timeline').style.animationPlayState).toBe('running');
  });

  it('never moves with reduced motion: no timeline, no pause button, final frames shown', () => {
    withReducedMotion();
    render(<Showreel />);
    expect(screen.queryByTestId('showreel-timeline')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /présentation animée/ })).not.toBeInTheDocument();
    expect(panel()).toHaveAttribute('data-paused', 'false');
    // Tabs still work.
    fireEvent.click(tabOf('classe'));
    expect(selectedTab()?.id).toBe('showreel-tab-classe');
  });
});

describe('Showreel — content stays true', () => {
  // The answers themselves are replayed in the engine by terminalSequences.test.ts.
  it('shows one listing per system in the systems scene', () => {
    render(<Showreel />);
    const text = panel().textContent ?? '';
    // Linux and macOS: the capital letters are part of the names.
    expect(text.match(/Documents {2}Downloads/g)).toHaveLength(2);
    expect(text).toContain('Documents  Downloads  projets');
    expect(text).toContain('Desktop  Documents  Downloads  Library');
    expect(text).toContain('user@terminal-lab:~$ ls');
    expect(text).toContain('user@terminal-lab ~ % ls');
    expect(text).toContain('Get-ChildItem -Name');
  });

  it.each(['fr', 'en'] as const)('uses the words of the exercise panel and of the class page (%s)', (locale) => {
    const { exercise, classroom } = LANDING_COPY[locale].reel;
    expect(exercise.title).toBe(APP_COPY[locale].lesson.exercise);
    expect(exercise.done).toBe(APP_COPY[locale].lesson.exerciseDone);
    const card = TEACHER_GUIDE_COPY[locale];
    const plain = (s: string) => s.replace(/’/g, "'");
    expect([classroom.code, classroom.copied]).toEqual(
      [card.cardCode, card.cardCopied].map(plain),
    );
    expect(card.cardStudents(24)).toBe(`24 ${classroom.enrolled}`);
  });

  it('counts modules from the landing data, not a hard-coded number', () => {
    render(<Showreel />);
    fireEvent.click(tabOf('progression'));
    expect(within(panel()).getByText(new RegExp(`/ ${MODULE_PREVIEWS.length} modules`))).toBeInTheDocument();
    for (const mod of MODULE_PREVIEWS) expect(within(panel()).getByText(mod.title)).toBeInTheDocument();
  });

  it('shows an invitation code in the format the database generates (6 bytes, hex)', () => {
    render(<Showreel />);
    fireEvent.click(tabOf('classe'));
    expect(within(panel()).getByText(/^[0-9a-f]{12}$/)).toBeInTheDocument();
  });

  it('shows a real career path, its modules in order, and announces the mission as upcoming', () => {
    render(<Showreel />);
    fireEvent.click(tabOf('parcours'));
    const path = CAREER_PATHS.find((p) => p.slug === 'cybersecurite')!;
    const scene = panel();
    for (const p of CAREER_PATHS) expect(within(scene).getAllByText(new RegExp(p.title.replace(/[()]/g, '\\$&'))).length).toBeGreaterThan(0);
    const steps = [...scene.querySelectorAll('ol li')].map((li) => li.textContent ?? '');
    expect(steps).toHaveLength(path.steps.length);
    path.steps.forEach((step, i) => {
      const title = MODULE_PREVIEWS.find((m) => m.id === step.moduleId)!.title;
      expect(steps[i]).toContain(title);
    });
    expect(within(scene).getByText('en préparation')).toBeInTheDocument();
  });
});
