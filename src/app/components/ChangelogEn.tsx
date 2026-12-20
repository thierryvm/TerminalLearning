import changelogContent from '~/CHANGELOG.en.md?raw';
import { ChangelogPage } from './ChangelogPage';

/** /en/changelog: the same page with the English entries (CHANGELOG.en.md). */
export function ChangelogEn() {
  return <ChangelogPage content={changelogContent} />;
}
