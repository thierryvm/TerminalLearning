import { describe, it, expect } from 'vitest';
import { curriculum } from '../app/data/curriculum';
import { getCommandById } from '../app/data/commandCatalogue';
import { CAREER_PATHS } from '../app/data/careerPaths';
import { FOUNDATIONS, FRAMEWORKS, REFERENTIALS, type Competency } from '../app/data/competencies';

const all: Competency[] = [...FOUNDATIONS, ...REFERENTIALS.flatMap((r) => r.competencies)];

describe('competency framework: every reference points to something real', () => {
  it('has unique ids', () => {
    const ids = all.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('links only to lessons that exist', () => {
    for (const c of all) {
      for (const ref of c.lessons) {
        const [moduleId, lessonId] = ref.split('/');
        const mod = curriculum.find((m) => m.id === moduleId);
        expect(mod?.lessons.some((l) => l.id === lessonId), `${c.id} → ${ref}`).toBe(true);
      }
    }
  });

  it('links only to commands of the Reference', () => {
    for (const c of all) for (const id of c.commands) expect(getCommandById(id), `${c.id} → ${id}`).toBeDefined();
  });

  it('cites only objectives listed for their framework, or says why the job needs it', () => {
    for (const c of all) {
      for (const o of c.objectives) expect(FRAMEWORKS[o.framework].objectives[o.id], `${c.id} → ${o.framework} ${o.id}`).toBeDefined();
      expect(c.objectives.length > 0 || Boolean(c.practice), c.id).toBe(true);
    }
    for (const fw of Object.values(FRAMEWORKS)) expect(fw.url).toMatch(/^https:\/\//);
  });

  it('never presents as assessable now a competency that no lesson teaches', () => {
    for (const c of all) if (c.lessons.length === 0) expect(c.availableWhen, c.id).toBeDefined();
  });

  it('keeps the Foundations shared and each job above them', () => {
    expect(FOUNDATIONS.every((c) => c.level === 'fondations')).toBe(true);
    for (const r of REFERENTIALS) {
      expect(r.competencies.every((c) => c.level !== 'fondations'), r.pathSlug).toBe(true);
      expect(r.competencies.some((c) => c.level === 'autonome'), r.pathSlug).toBe(true);
      expect(r.beyond.length, r.pathSlug).toBeGreaterThan(0);
    }
  });
});

describe('competency framework and career paths are connected both ways', () => {
  it('belongs to an existing path', () => {
    for (const r of REFERENTIALS) expect(CAREER_PATHS.some((p) => p.slug === r.pathSlug), r.pathSlug).toBe(true);
  });

  it('gives every career path its own framework', () => {
    expect(REFERENTIALS.map((r) => r.pathSlug).sort()).toEqual(CAREER_PATHS.map((p) => p.slug).sort());
  });

  it('turns every key lesson of a path into at least one competency', () => {
    for (const r of REFERENTIALS) {
      const path = CAREER_PATHS.find((p) => p.slug === r.pathSlug);
      const taught = new Set([...FOUNDATIONS, ...r.competencies].flatMap((c) => c.lessons));
      const keyLessons = path?.steps.flatMap((s) => s.lessons.map((l) => `${s.moduleId}/${l}`)) ?? [];
      expect(keyLessons.filter((l) => !taught.has(l)), r.pathSlug).toEqual([]);
    }
  });
});
