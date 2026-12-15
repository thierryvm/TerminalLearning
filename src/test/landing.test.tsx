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
    // aria-label set explicitly on the primary CTA button
    const primaryCTA = screen.getByRole('button', {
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
    expect(screen.getByText('Conforme RGPD')).toBeInTheDocument();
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
    expect(FOR_TEACHERS.filter((item) => !item.soon).map((item) => item.title)).toEqual(["Dès aujourd'hui, sans rien demander"]);
    // The English list keeps the flag: a "coming soon" item must not get a tick there either.
    expect(getLandingContent('en').FOR_TEACHERS.map((item) => item.soon)).toEqual(FOR_TEACHERS.map((item) => item.soon));
  });
});

// ── Module grid ───────────────────────────────────────────────────────────────

describe('Landing — module grid', () => {
  it('renders all 11 module cards with unique labels', () => {
    renderLanding();
    // Each card has an aria-label "Accéder au module X : description"
    const moduleCards = screen.getAllByRole('link', { name: /accéder au module/i });
    expect(moduleCards).toHaveLength(11);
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
