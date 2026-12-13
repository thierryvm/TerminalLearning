/**
 * Loaded by scripts/prerender.mjs through Vite's SSR loader, so React,
 * react-router and the pages resolve to the same copies as in the app.
 */
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import type { ComponentType, ReactNode } from 'react';
import { Story } from '../src/app/components/Story';
import { Changelog } from '../src/app/components/Changelog';
import { PrivacyPolicy } from '../src/app/components/PrivacyPolicy';
import { EnglishLandingContent } from '../src/app/components/EnglishLanding';
import { PAGE_SEO, commandPageSeo, type PageSeo } from '../src/app/data/pageSeo';
import { allCommands } from '../src/app/components/reference/CommandDetails';
import { CommandIndexContent, CommandPageContent } from '../src/app/components/reference/CommandPage';

const PAGES: Record<string, { seo: PageSeo; Component: ComponentType }> = {
  story: { seo: PAGE_SEO.story, Component: Story },
  changelog: { seo: PAGE_SEO.changelog, Component: Changelog },
  privacy: { seo: PAGE_SEO.privacy, Component: PrivacyPolicy },
};

function render(path: string, node: ReactNode): string {
  return renderToString(<MemoryRouter initialEntries={[path]}>{node}</MemoryRouter>);
}

export function renderPages(): Array<{ seo: PageSeo; body: string; sitemap?: boolean; alternates?: boolean }> {
  const pages = Object.values(PAGES).map(({ seo, Component }) => ({
    seo,
    body: render(seo.path, <Component />),
  }));
  pages.push({ seo: PAGE_SEO.en, body: render('/en', <EnglishLandingContent />), alternates: true });
  pages.push({ seo: PAGE_SEO.reference, body: render(PAGE_SEO.reference.path, <CommandIndexContent />) });
  // One page per command, shown for Linux (the default environment).
  const commands = allCommands.map((cmd) => {
    const seo = commandPageSeo(cmd);
    return { seo, body: render(seo.path, <CommandPageContent cmd={cmd} selectedEnv="linux" />), sitemap: true };
  });
  return [...pages, ...commands];
}
