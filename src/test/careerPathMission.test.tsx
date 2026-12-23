import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { CareerPathPage } from '@/app/components/paths/CareerPathPage';
import { CAREER_PATHS } from '@/app/data/careerPaths';
import { examFor } from '@/app/data/exams/examIndex';

afterEach(cleanup);

describe('the mission of a career path', () => {
  it.each(CAREER_PATHS.map((p) => [p.slug, p] as const))('%s announces it only until its level 3 exam exists', (slug, path) => {
    render(
      <MemoryRouter initialEntries={[`/parcours/${slug}`]}>
        <Routes><Route path="/parcours/:pathSlug" element={<CareerPathPage />} /></Routes>
      </MemoryRouter>,
    );
    const live = examFor(slug, 'autonome') !== undefined;
    expect(screen.queryByText(`Mission : ${path.mission.title}`) === null).toBe(live);
    expect(screen.queryByRole('heading', { name: 'Bientôt dans ce parcours' }) === null).toBe(live && path.upcoming.length === 0);
  });
});
