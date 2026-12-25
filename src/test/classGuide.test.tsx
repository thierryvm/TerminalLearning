/**
 * The teachers' guide (/guide-enseignant): same page in both languages, served
 * prerendered, and never quoting a button that no longer exists on screen.
 */
import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ClassGuideContent } from '../app/components/ClassGuide';
import { CareerPathContent } from '../app/components/paths/CareerPathPage';
import { CAREER_PATHS, findCareerPath } from '../app/data/careerPaths';
import { AUTH_COPY } from '../app/i18n/auth';
import { ACCOUNT_COPY } from '../app/i18n/account';
import { ADMIN_COPY } from '../app/i18n/admin';
import { APP_COPY } from '../app/i18n/app';
import { ASSIGNMENTS_COPY } from '../app/i18n/assignments';
import { localizeCareerPath } from '../app/i18n/careerPaths';
import { CLASS_GUIDE_COPY, classGuideSeo } from '../app/i18n/classGuide';
import { CLASS_GUIDE_LINK, CLASS_GUIDE_PATH } from '../app/i18n/classGuideLink';
import { LocaleProvider, type Locale } from '../app/i18n/locale';
import { LTI_COPY, LTI_COURSE_COPY, LTI_PROFILE_COPY } from '../app/i18n/lti';
import { CLASS_GUIDE_MOODLE } from '../app/i18n/classGuideMoodle';
import { hasEnglish, localizePath } from '../app/i18n/paths';
import { SCHOOLS_COPY } from '../app/i18n/schools';
import { TEACHER_COPY } from '../app/i18n/teacher';
import { TEACHER_GUIDE_COPY } from '../app/i18n/teacherGuide';
import { auditPairs, frenchLeftovers, pairsOf, skeleton, wordsOf } from './i18n/toolkit';

const LOCALES: Locale[] = ['fr', 'en'];
const PATH = findCareerPath('enseignants-etudiants')!;

function renderIn(locale: Locale, node = <ClassGuideContent />, path = CLASS_GUIDE_PATH) {
  return render(
    <MemoryRouter initialEntries={[localizePath(path, locale)]}>
      <LocaleProvider locale={locale}>{node}</LocaleProvider>
    </MemoryRouter>,
  );
}

describe("teachers' guide", () => {
  it('is the same page in French and English, fully translated', () => {
    const fr = renderIn('fr');
    const frSkeleton = skeleton(fr.container);
    fr.unmount();
    const en = renderIn('en');
    expect(skeleton(en.container)).toBe(frSkeleton);
    expect(frenchLeftovers(wordsOf(en.container), ['française'])).toEqual([]);
    expect(auditPairs(pairsOf(CLASS_GUIDE_COPY.fr, CLASS_GUIDE_COPY.en))).toEqual([]);
  });

  it.each(LOCALES)('quotes only words that are on screen (%s)', (locale) => {
    const copy = JSON.stringify(CLASS_GUIDE_COPY[locale]);
    const quoted = [...copy.matchAll(locale === 'fr' ? /«\s([^»]+)\s»/g : /“([^”]+)”/g)].map((m) => m[1]);
    const guide = TEACHER_GUIDE_COPY[locale];
    const teacher = TEACHER_COPY[locale];
    const devoirs = ASSIGNMENTS_COPY[locale];
    const school = SCHOOLS_COPY[locale].staff;
    const onScreen = [
      ACCOUNT_COPY[locale].teaching.iAmTeacher, ACCOUNT_COPY[locale].teaching.teacherSpace, teacher.classes.heading, teacher.classes.create, guide.stepActions[0],
      devoirs.heading, devoirs.give, devoirs.myHeading, localizeCareerPath(PATH, locale).title, teacher.classPage.stalled,
      teacher.evaluation.column, teacher.classPage.exportCsv, APP_COPY[locale].dashboard.freeAccess.offAction, APP_COPY[locale].sidebar.help,
      APP_COPY[locale].sidebar.institution, school.copyMessage, school.remove, school.assign,
      ADMIN_COPY[locale].institution.approve, ADMIN_COPY[locale].institution.decline,
      AUTH_COPY[locale].login.forgotPassword, LTI_COPY[locale].link, LTI_PROFILE_COPY[locale].heading, LTI_PROFILE_COPY[locale].unlink,
      // Said by the class table as « dont 3 vérifiées par le serveur ».
      locale === 'fr' ? 'Vérifiée par le serveur' : 'Verified by the server',
    ];
    expect([...new Set(quoted)].sort()).toEqual([...new Set(onScreen)].sort());
    expect(teacher.classPage.verified(1)).toContain(locale === 'fr' ? 'vérifiée par le serveur' : 'verified by the server');
  });

  it.each(LOCALES)('quotes Moodle messages exactly as the site shows them (%s)', (locale) => {
    const oidc = readFileSync('src/lib/lti/oidc.ts', 'utf-8');
    const shown = [
      ...Object.values(LTI_COPY[locale].errors),
      ...Object.values(LTI_COURSE_COPY[locale].errors),
      ...Object.values(LTI_COURSE_COPY[locale]).filter((v): v is string => typeof v === 'string'),
    ];
    const items = CLASS_GUIDE_MOODLE[locale].problems.items;
    expect(items.length).toBeGreaterThan(0);
    for (const { message } of items) {
      expect(shown.some((s) => s.startsWith(message)) || oidc.includes(message), message).toBe(true);
    }
    renderIn(locale);
    for (const { message } of items) expect(screen.getByText(message, { exact: false })).toBeInTheDocument();
  });

  it('has its own address in each language, served prerendered and in the sitemap', () => {
    expect(hasEnglish(CLASS_GUIDE_PATH)).toBe(true);
    const vercel = JSON.parse(readFileSync('vercel.json', 'utf-8')) as { rewrites: { source: string; destination: string }[] };
    const catchAll = vercel.rewrites.findIndex((r) => r.destination === '/app-shell.html');
    const sitemap = readFileSync('scripts/generate-sitemap.mjs', 'utf-8');
    for (const locale of LOCALES) {
      const { path } = classGuideSeo(locale);
      const i = vercel.rewrites.findIndex((r) => r.source === path && r.destination === `${path}/index.html`);
      expect(i).toBeGreaterThanOrEqual(0);
      expect(i).toBeLessThan(catchAll);
      expect(sitemap).toContain(`path: '${path}',`);
    }
  });
});

describe('the path for people starting computing studies', () => {
  it.each(LOCALES)('says what to do, when and why, opens the first lesson and sends teachers to their guide (%s)', (locale) => {
    renderIn(locale, <CareerPathContent path={PATH} />, `/parcours/${PATH.slug}`);
    const { title, brief } = localizeCareerPath(PATH, locale);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(title);
    for (const text of Object.values(brief)) expect(screen.getByText(text)).toBeInTheDocument();
    const first = screen.getByRole('link', { name: locale === 'fr' ? 'Commencer la première leçon' : 'Start the first lesson' });
    expect(first.getAttribute('href')).toBe(localizePath('/app/learn/navigation/orientation', locale));
    expect(screen.getByRole('link', { name: CLASS_GUIDE_LINK[locale] }).getAttribute('href')).toBe(localizePath(CLASS_GUIDE_PATH, locale));
  });

  it.each(CAREER_PATHS.map((p) => p.slug))('%s says what to do, when and why, and only the student path talks to teachers', (slug) => {
    for (const locale of LOCALES) {
      const path = CAREER_PATHS.find((p) => p.slug === slug)!;
      const { unmount } = renderIn(locale, <CareerPathContent path={path} />, `/parcours/${slug}`);
      for (const text of Object.values(localizeCareerPath(path, locale).brief)) expect(screen.getByText(text)).toBeInTheDocument();
      expect(screen.queryAllByRole('link', { name: CLASS_GUIDE_LINK[locale] })).toHaveLength(slug === PATH.slug ? 1 : 0);
      unmount();
    }
  });

  it('keeps its slug: assignments, followed paths and exam results are stored under it', () => {
    expect(CAREER_PATHS.map((p) => p.slug)).toContain('enseignants-etudiants');
  });
});
