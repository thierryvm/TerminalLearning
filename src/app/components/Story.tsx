import storyContent from '~/STORY.md?raw';
import { MarkdownPage } from './MarkdownPage';
import { PAGE_SEO } from '../data/pageSeo';

export function Story() {
  return (
    <MarkdownPage
      content={storyContent}
      title="Notre histoire"
      subtitle="Journal ouvert de la collaboration — choix techniques, débats, idées validées et écartées."
      seo={PAGE_SEO.story}
    />
  );
}
