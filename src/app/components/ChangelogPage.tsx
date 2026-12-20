import { MarkdownPage } from './MarkdownPage';
import { useLocale } from '../i18n/locale';
import { CHANGELOG_COPY } from '../i18n/story';
import { useAlternates } from '../i18n/useAlternates';

/**
 * The changelog page, in the language read. The entries come from the caller:
 * Changelog.tsx brings CHANGELOG.md and ChangelogEn.tsx brings CHANGELOG.en.md,
 * so a visitor downloads one language, not both.
 */
export function ChangelogPage({ content }: { content: string }) {
  const t = CHANGELOG_COPY[useLocale()];
  useAlternates('/changelog');
  return <MarkdownPage content={content} title={t.title} subtitle={t.subtitle} seo={t.seo} recentSections={20} />;
}
