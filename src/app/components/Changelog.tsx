import changelogContent from '~/CHANGELOG.md?raw';
import { ChangelogPage } from './ChangelogPage';

/** /changelog: the French entries (CHANGELOG.md). */
export function Changelog() {
  return <ChangelogPage content={changelogContent} />;
}
