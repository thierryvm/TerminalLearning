import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, it, expect, vi } from 'vitest';
import { Landing } from '../app/components/Landing';
import { EnvironmentProvider } from '../app/context/EnvironmentContext';
import { ProgressProvider } from '../app/context/ProgressContext';
import { CAREER_PATHS } from '../app/data/careerPaths';
import { FOR_TEACHERS } from '../app/data/landingContent';
import { getCareerPaths, getLandingContent } from '../app/i18n/landing';

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ── Mocks ────────────────────────────────────────────────────────────────────

// Auth context — default to logged out
vi.mock('../app/context/AuthContext', () => ({
  useAuth: () => ({ user: null, session: null, loading: false, initialized: true, signOut: vi.fn() }),
}));

// TerminalPreview uses useNavigate — keep the mock minimal
vi.mock('../app/components/landing/TerminalPreview', () => ({
  TerminalPreview: () => <section data-testid="terminal-preview" />,
}));

function renderLanding() {
  return render(
    <MemoryRouter>
      <EnvironmentProvider>
        <ProgressProvider>
          <Landing />
        </ProgressProvider>
      </EnvironmentProvider>
    </MemoryRouter>,
  );
}

// ── TerminalPreview presence ──────────────────────────────────────────────────

describe('Landing — terminal preview', () => {
  it('renders the animated terminal preview in the hero', () => {
    renderLanding();
    expect(screen.getByTestId('terminal-preview')).toBeInTheDocument();
  });
});

// ── Hero structure regression ─────────────────────────────────────────────────

describe('Landing — hero section', () => {
  it('renders the main heading', () => {
    renderLanding();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/maîtrise le terminal/i);
  });

  it('has exactly one primary CTA (Commencer l\'apprentissage)', () => {
    renderLanding();
    // aria-label set explicitly on the primary CTA link
    const primaryCTA = screen.getByRole('link', {
      name: /commencer l'apprentissage gratuitement/i,
    });
    expect(primaryCTA).toBeInTheDocument();
  });

  it('hero section is centered (text-center class present)', () => {
    const { container } = renderLanding();
    // The hero <section> must keep text-center for the original design
    const heroSection = container.querySelector('section.text-center');
    expect(heroSection).not.toBeNull();
  });
});

// ── Trust badges ─────────────────────────────────────────────────────────────

describe('Landing — trust badges', () => {
  it('renders the trust badges in French on the French page', () => {
    renderLanding();
    expect(screen.getByText('Sécurité notée A+')).toBeInTheDocument();
    expect(screen.getByText('100 % open source')).toBeInTheDocument();
    expect(screen.getByText('Gratuit pour toujours')).toBeInTheDocument();
    expect(screen.getByText('Données protégées (RGPD)')).toBeInTheDocument();
  });
});

// ── Career paths ─────────────────────────────────────────────────────────────

describe('Landing — career paths', () => {
  it('offers the career paths right under the promise, next to the primary CTA', () => {
    renderLanding();
    expect(screen.getByRole('link', { name: 'Choisir un parcours métier' })).toHaveAttribute('href', '/parcours');
  });

  it('lists every career path with a link to its page', () => {
    renderLanding();
    for (const path of CAREER_PATHS) {
      const link = screen.getByRole('link', { name: new RegExp(`^${escapeRegExp(path.title)}`) });
      expect(link).toHaveAttribute('href', `/parcours/${path.slug}`);
      expect(link).toHaveTextContent(path.audience);
    }
  });

  it('says who each path is for in English on the English page', () => {
    for (const path of getCareerPaths('en')) {
      const french = CAREER_PATHS.find((p) => p.slug === path.slug);
      expect(path.audience, path.slug).not.toBe(french?.audience);
    }
  });
});

// ── Teachers block ───────────────────────────────────────────────────────────

describe('Landing — teachers block', () => {
  it('ticks only what a class can use today', () => {
    expect(FOR_TEACHERS.filter((item) => !item.soon).map((item) => item.title)).toEqual([
      "Dès aujourd'hui, sans rien demander",
      'Un espace enseignant, sur demande',
      'Un espace établissement',
    ]);
    // The English list keeps the flag: a "coming soon" item must not get a tick there either.
    expect(getLandingContent('en').FOR_TEACHERS.map((item) => item.soon)).toEqual(FOR_TEACHERS.map((item) => item.soon));
  });
});

// ── Module grid ───────────────────────────────────────────────────────────────

describe('Landing — module grid', () => {
  it('renders all 20 module cards with unique labels', () => {
    renderLanding();
    // Each card has an aria-label "Accéder au module X : description"
    const moduleCards = screen.getAllByRole('link', { name: /accéder au module/i });
    expect(moduleCards).toHaveLength(20);
    const labels = moduleCards.map((card: HTMLElement) => card.getAttribute('aria-label'));
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('each module card has the correct href to its first lesson', () => {
    renderLanding();
    const moduleCards = screen.getAllByRole('link', { name: /accéder au module/i });
    // All hrefs must match /app/learn/:moduleId/:lessonId
    const hrefPattern = /^\/app\/learn\/[a-z0-9-]+\/[a-z0-9-]+$/;
    moduleCards.forEach((card: HTMLElement) => {
      const href = card.getAttribute('href');
      expect(href).toMatch(hrefPattern);
    });
    // All hrefs unique
    const hrefs = moduleCards.map((card: HTMLElement) => card.getAttribute('href'));
    expect(new Set(hrefs).size).toBe(hrefs.length);
  });

  it('each module card shows lesson count', () => {
    renderLanding();
    const lessonLabels = screen.getAllByText(/leçons disponibles/i);
    expect(lessonLabels.length).toBeGreaterThanOrEqual(6);
  });
});

// ── Footer ────────────────────────────────────────────────────────────────────

describe('Landing — footer', () => {
  it('renders GitHub link in footer', () => {
    renderLanding();
    // Exact match avoids collision with About section links containing "GitHub" in their text
    const githubLink = screen.getByRole('link', { name: 'GitHub' });
    expect(githubLink).toHaveAttribute('href', 'https://github.com/thierryvm/TerminalLearning');
  });
});

// ── Followed career path ─────────────────────────────────────────────────────

describe('Landing — career path link', () => {
  it('invites to choose a path, or shows the followed one with a way to see the others', async () => {
    const { setCareerPath } = await import('../app/lib/careerPathChoice');
    const { act } = await import('@testing-library/react');
    act(() => setCareerPath(null));
    const { unmount } = renderLanding();
    expect(screen.getByRole('link', { name: /Choisis ton parcours/ }).getAttribute('href')).toBe('/parcours');
    unmount();
    act(() => setCareerPath('developpeur'));
    renderLanding();
    expect(screen.queryByRole('link', { name: /Choisis ton parcours/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Développeur·se web et applications' }).getAttribute('href')).toBe('/parcours/developpeur');
    expect(screen.getByRole('link', { name: 'voir les autres parcours' }).getAttribute('href')).toBe('/parcours');
    act(() => setCareerPath(null));
  });
});

// ── Lights of the key sections ───────────────────────────────────────────────

describe('Landing — lights of the Modules and Career paths sections', () => {
  it('carries the colour of the chosen system on the whole page, and follows the selector', async () => {
    const { fireEvent } = await import('@testing-library/react');
    const { ENV_GLOW } = await import('../app/components/landing/envGlow');
    const { container } = renderLanding();
    const page = container.querySelector<HTMLElement>('.tl-page')!;
    for (const [label, env] of [['macOS', 'macos'], ['Windows', 'windows'], ['Linux', 'linux']] as const) {
      fireEvent.click(screen.getByRole('button', { name: label }));
      expect(page.style.getPropertyValue('--env-glow')).toBe(ENV_GLOW[env]);
    }
  });

  it('lights Modules, Career paths and Support with their titles, and no other', () => {
    const { container } = renderLanding();
    const lit = Array.from(container.querySelectorAll('section.tl-lit'));
    expect(lit).toHaveLength(3);
    expect(lit[0].querySelector('.tl-modules')).not.toBeNull();
    expect(lit[1].id).toBe('parcours');
    expect(lit[2].id).toBe('soutenir');
    for (const section of lit) {
      // The light is decoration, hidden from assistive tech.
      expect(section.querySelector('.tl-lit-glow')?.getAttribute('aria-hidden')).toBe('true');
      expect(section.querySelector('h2')?.className).toContain('tl-display-lit');
    }
    expect(container.querySelectorAll('h2.tl-display-lit')).toHaveLength(3);
  });

  it('gives every module card its own colour', async () => {
    const { getLandingContent: content } = await import('../app/i18n/landing');
    const { container } = renderLanding();
    const cards = Array.from(container.querySelectorAll<HTMLElement>('section:not(#soutenir) .tl-module:not(.bd-door)'));
    const modules = content('fr').MODULE_PREVIEWS;
    expect(cards).toHaveLength(modules.length);
    cards.forEach((card, i) => expect(card.style.getPropertyValue('--tl-accent')).toBe(modules[i].color));
  });

  it('numbers the stops of the career route without adding them to the link names', async () => {
    const { setCareerPath } = await import('../app/lib/careerPathChoice');
    const { act } = await import('@testing-library/react');
    act(() => setCareerPath('data'));
    const { container } = renderLanding();
    const stops = Array.from(container.querySelectorAll<HTMLElement>('#parcours .tl-stop'));
    expect(stops).toHaveLength(CAREER_PATHS.length);
    const paths = getCareerPaths('fr');
    stops.forEach((stop, i) => {
      // The number is decoration: the link is still named by its title and its audience alone.
      expect(screen.getByRole('link', { name: new RegExp(`^${escapeRegExp(paths[i].title)}\\s*${escapeRegExp(paths[i].audience)}$`) })).toBe(stop);
      const node = stop.querySelector('.tl-stop-node')!;
      expect(node.textContent).toBe(String(i + 1).padStart(2, '0'));
      expect(node.getAttribute('aria-hidden')).toBe('true');
      // Only the path the visitor follows stays lit.
      expect(stop.dataset.followed).toBe(CAREER_PATHS[i].slug === 'data' ? 'true' : undefined);
    });
    act(() => setCareerPath(null));
  });
});

// ── Reduced motion: the lights stay, nothing moves ───────────────────────────

describe('Landing — lights under reduced motion', () => {
  it('declares every animation of the lit sections inside a no-preference block', async () => {
    const { readFileSync } = await import('node:fs');
    const { resolve } = await import('node:path');
    const css = readFileSync(resolve(__dirname, '../styles/theme.css'), 'utf-8');
    // The global reduced-motion rule shortens durations but keeps delays: a delayed entrance
    // with fill "both" would leave the stops hidden, then pop them in. So these animations
    // must not exist at all for a visitor who asked for no motion.
    const guarded = Array.from(css.matchAll(/@media \(prefers-reduced-motion: no-preference\) \{([\s\S]*?)\n  \}\n/g))
      .map((m) => m[1])
      .join('\n');
    for (const name of ['tl-beam', 'tl-rail-draw', 'tl-stop-pop']) {
      const uses = Array.from(css.matchAll(new RegExp(`animation:[^;]*\\b${name}\\b`, 'g')));
      const guardedUses = Array.from(guarded.matchAll(new RegExp(`animation:[^;]*\\b${name}\\b`, 'g')));
      expect(uses.length, name).toBeGreaterThan(0);
      expect(guardedUses.length, name).toBe(uses.length);
    }
  });
});
