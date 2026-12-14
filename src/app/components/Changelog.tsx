import changelogContent from '~/CHANGELOG.md?raw';
import { MarkdownPage } from './MarkdownPage';
import { PAGE_SEO } from '../data/pageSeo';

export function Changelog() {
  return (
    <MarkdownPage
      content={changelogContent}
      title="Changelog"
      subtitle="Les évolutions majeures du projet — défis, décisions, impact mesurable."
      seo={PAGE_SEO.changelog}
      recentSections={20}
    />
  );
}
