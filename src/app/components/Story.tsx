import storyFr from '~/STORY.md?raw';
import storyEn from '~/STORY.en.md?raw';
import { MarkdownPage } from './MarkdownPage';
import { ComicStoryLink } from './comic/ComicDoors';
import { useLocale } from '../i18n/locale';
import { STORY_COPY } from '../i18n/story';
import { useAlternates } from '../i18n/useAlternates';

const CONTENT = { fr: storyFr, en: storyEn } as const;

export function Story() {
  const locale = useLocale();
  const t = STORY_COPY[locale];
  useAlternates('/story');
  return <MarkdownPage content={CONTENT[locale]} title={t.title} subtitle={t.subtitle} seo={t.seo} top={<ComicStoryLink />} />;
}
