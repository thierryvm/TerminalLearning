/**
 * "What this path validates", in French and in English: the same component,
 * the same structure, every text translated and the imposed vocabulary used.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { FOUNDATIONS, REFERENTIALS } from '../../app/data/competencies';
import { CAREER_PATHS } from '../../app/data/careerPaths';
import { BEYOND_EN, COMPETENCIES_COPY, COMPETENCIES_EN, foundationsIn, referentialIn } from '../../app/i18n/competencies';
import { CompetencyFramework } from '../../app/components/paths/CompetencyFramework';
import { findCommandBySlug } from '../../app/components/reference/CommandDetails';
import { LocaleProvider } from '../../app/i18n/locale';
import { auditPairs, pairsOf, skeleton, type Pair } from './toolkit';

afterEach(cleanup);

const ids = [...FOUNDATIONS, ...REFERENTIALS.flatMap((r) => r.competencies)].map((c) => c.id);

function competencyPairs(): Pair[] {
  const text = (list: typeof FOUNDATIONS) => Object.fromEntries(list.map((c) => [c.id, {
    statement: c.statement,
    ...(c.practice ? { practice: c.practice } : {}),
    ...(c.availableWhen ? { availableWhen: c.availableWhen } : {}),
  }]));
  return [
    ...pairsOf(text(FOUNDATIONS), text(foundationsIn('en')), 'foundations'),
    ...REFERENTIALS.flatMap((r) => {
      const en = referentialIn(r.pathSlug, 'en');
      return [
        ...pairsOf(text(r.competencies), text(en?.competencies ?? []), r.pathSlug),
        ...pairsOf(r.beyond, en?.beyond ?? [], `${r.pathSlug}.beyond`),
      ];
    }),
  ];
}

describe('competencies: every text has its translation', () => {
  it('translates every competency and every "beyond" list', () => {
    expect(Object.keys(COMPETENCIES_EN).sort()).toEqual([...ids].sort());
    for (const r of REFERENTIALS) expect(BEYOND_EN[r.pathSlug]?.length, r.pathSlug).toBe(r.beyond.length);
  });

  it('interface: same keys, no French left, imposed terms used', () => {
    expect(auditPairs(pairsOf(COMPETENCIES_COPY.fr, COMPETENCIES_COPY.en, 'COMPETENCIES_COPY'))).toEqual([]);
  });

  it('competencies: no French left, numbers and names kept, imposed terms used', () => {
    expect(auditPairs(competencyPairs(), { allow: ['pandas'] })).toEqual([]);
  });
});

describe('competencies: one component, two languages', () => {
  it.each(CAREER_PATHS.map((p) => p.slug))('renders the same structure in French and English (%s)', (slug) => {
    const draw = (locale: 'fr' | 'en') => {
      const { container } = render(
        <MemoryRouter>
          <LocaleProvider locale={locale}>
            <CompetencyFramework pathSlug={slug} locale={locale} />
          </LocaleProvider>
        </MemoryRouter>,
      );
      const out = skeleton(container);
      cleanup();
      return out;
    };
    expect(draw('en')).toBe(draw('fr'));
  });
});

describe('competencies: links to the Reference', () => {
  it.each(CAREER_PATHS.map((p) => p.slug))('point to a command page that exists, never to a catalogue id (%s)', (slug) => {
    const { container } = render(
      <MemoryRouter>
        <LocaleProvider locale="fr">
          <CompetencyFramework pathSlug={slug} locale="fr" />
        </LocaleProvider>
      </MemoryRouter>,
    );
    const hrefs = [...container.querySelectorAll('a[href^="/app/reference/"]')].map((a) => a.getAttribute('href') ?? '');
    for (const href of hrefs) {
      // zip_unzip once led crawlers to a "command not found" page (soft 404).
      expect(href, href).not.toContain('_');
      expect(findCommandBySlug(href.replace('/app/reference/', '')), href).toBeDefined();
    }
  });
});
