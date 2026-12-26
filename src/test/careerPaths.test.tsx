/**
 * Parcours par métier (13 December 2026): a path only points at modules and
 * lessons of the curriculum, never copies them. If a lesson is renamed or
 * removed, this test fails instead of a dead link going live.
 */
import { outagesAfter } from '@/lib/machine/outageLessons';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router';

const escape = (text: string) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
import { curriculum } from '../app/data/curriculum';
import { CAREER_PATHS, findCareerPath } from '../app/data/careerPaths';
import { careerPathPageSeo } from '../app/data/pageSeo';
import { CareerPathIndex, CareerPathPage } from '../app/components/paths/CareerPathPage';

vi.mock('../app/components/NotFound', () => ({ NotFound: () => <p>introuvable</p> }));

describe('career path data', () => {
  it('has unique, URL-safe slugs', () => {
    const slugs = CAREER_PATHS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/);
  });

  it('points only at modules and lessons that exist', () => {
    const missing: string[] = [];
    for (const path of CAREER_PATHS) {
      for (const step of path.steps) {
        const mod = curriculum.find((m) => m.id === step.moduleId);
        if (!mod) {
          missing.push(`${path.slug}: module ${step.moduleId}`);
          continue;
        }
        for (const id of step.lessons) {
          if (!mod.lessons.some((l) => l.id === id)) missing.push(`${path.slug}: ${mod.id}/${id}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  it('lists each module once, with at least one key lesson and a reason', () => {
    for (const path of CAREER_PATHS) {
      const ids = path.steps.map((s) => s.moduleId);
      expect(new Set(ids).size, path.slug).toBe(ids.length);
      for (const step of path.steps) {
        expect(step.lessons.length, `${path.slug}/${step.moduleId}`).toBeGreaterThan(0);
        expect(new Set(step.lessons).size, `${path.slug}/${step.moduleId}`).toBe(step.lessons.length);
        expect(step.why.trim(), `${path.slug}/${step.moduleId}`).not.toBe('');
      }
    }
  });

  it('follows the curriculum order, so no step comes before its prerequisites', () => {
    const order = curriculum.map((m) => m.id);
    for (const path of CAREER_PATHS) {
      const positions = path.steps.map((s) => order.indexOf(s.moduleId));
      expect(positions, path.slug).toEqual([...positions].sort((a, b) => a - b));
    }
  });

  it('sends learners only to https resources outside the site', () => {
    for (const path of CAREER_PATHS) {
      expect(path.next.length, path.slug).toBeGreaterThan(0);
      for (const res of path.next) {
        const url = new URL(res.url);
        expect(url.protocol, res.url).toBe('https:');
        expect(url.hostname, res.url).not.toContain('terminallearning');
      }
    }
  });

  it('gives each path its own page path and title', () => {
    const seos = CAREER_PATHS.map(careerPathPageSeo);
    expect(new Set(seos.map((s) => s.path)).size).toBe(CAREER_PATHS.length);
    expect(new Set(seos.map((s) => s.title)).size).toBe(CAREER_PATHS.length);
    for (const seo of seos) expect(seo.description.length).toBeLessThanOrEqual(320);
  });
});

function open(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/parcours" element={<CareerPathIndex />} />
        <Route path="/parcours/:pathSlug" element={<CareerPathPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('career path pages', () => {
  it('the index links to every path', () => {
    open('/parcours');
    expect(screen.getByRole('heading', { level: 1, name: 'Parcours par métier' })).toBeInTheDocument();
    for (const path of CAREER_PATHS) {
      expect(screen.getByRole('link', { name: escape(path.title) }).getAttribute('href')).toBe(`/parcours/${path.slug}`);
    }
  });

  it('a path links straight to the theory lessons, opens external resources safely, and leads back', () => {
    open('/parcours/admin-systeme-devops');
    const path = findCareerPath('admin-systeme-devops')!;
    expect(screen.getByRole('heading', { level: 1, name: path.title })).toBeInTheDocument();
    const steps = screen.getAllByRole('list')[0];
    // The competency framework below links to the same lessons: look in the steps only.
    expect(within(steps).getByRole('link', { name: /SSH — Connexion distante sécurisée/ }).getAttribute('href')).toBe('/app/learn/reseau/ssh');
    expect(within(steps).getAllByRole('listitem').filter((li) => li.parentElement === steps)).toHaveLength(path.steps.length + 2);
    // The outages come right after the module that ends their theory, not at the bottom of the page.
    const outage = (name: RegExp) => within(steps).getByRole('link', { name }).getAttribute('href');
    expect(outage(/Le site ne démarre plus/)).toBe('/app/machine#panne-config');
    expect(path.steps.flatMap((s) => outagesAfter(path.steps, s.moduleId).map((id) => [s.moduleId, id]))).toEqual([
      ['administrer', 'config'], ['journaux', 'rights'], ['journaux', 'disk'],
    ]);
    for (const res of path.next) {
      const link = screen.getByRole('link', { name: escape(res.label) });
      expect(link.getAttribute('href')).toBe(res.url);
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    }
    expect(screen.getByRole('link', { name: /Tous les parcours/ }).getAttribute('href')).toBe('/parcours');
    expect(document.title).toContain(path.title);
  });

  it('answers an unknown path with the not-found page', () => {
    open('/parcours/astronaute');
    expect(screen.getByText('introuvable')).toBeInTheDocument();
  });
});

describe('ai-help careers stays in step with the paths', () => {
  it('lists one section per career path', async () => {
    const { processCommand, createInitialState } = await import('../app/data/terminalEngine');
    const lines = processCommand(createInitialState(), 'ai-help careers').lines.map((l) => l.text);
    // Section headers are the upper-case lines ending with " :" (║  HEADER :   ║).
    const headers = lines.filter((t) => /║ {2}[A-ZÀ-Ý][^a-z→]* :\s*║$/.test(t));
    expect(headers).toHaveLength(CAREER_PATHS.length);
  });
});
