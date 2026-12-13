/**
 * Loaded by scripts/prerender.mjs through Vite's SSR loader, so React,
 * react-router and the pages resolve to the same copies as in the app.
 */
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import type { ComponentType } from 'react';
import { Story } from '../src/app/components/Story';
import { Changelog } from '../src/app/components/Changelog';
import { PrivacyPolicy } from '../src/app/components/PrivacyPolicy';
import { PAGE_SEO, type PageSeo } from '../src/app/data/pageSeo';

const PAGES: Record<string, { seo: PageSeo; Component: ComponentType }> = {
  story: { seo: PAGE_SEO.story, Component: Story },
  changelog: { seo: PAGE_SEO.changelog, Component: Changelog },
  privacy: { seo: PAGE_SEO.privacy, Component: PrivacyPolicy },
};

export function renderPages(): Array<{ seo: PageSeo; body: string }> {
  return Object.values(PAGES).map(({ seo, Component }) => ({
    seo,
    body: renderToString(
      <MemoryRouter initialEntries={[seo.path]}>
        <Component />
      </MemoryRouter>,
    ),
  }));
}
