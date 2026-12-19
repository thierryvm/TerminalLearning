import { Link, useLocation } from 'react-router';
import { Button } from '../components/ui/button';
import { otherLanguage } from './paths';

const LABEL = {
  fr: { label: 'FR', aria: 'FR — version française' },
  en: { label: 'EN', aria: 'EN — English version' },
} as const;

/**
 * Link to the same page in the other language. Renders nothing on a page
 * that has no translation yet, so it never leads to a half-translated page.
 */
export function LanguageSwitch() {
  // The query travels with the page: an invitation link keeps its code.
  const { pathname, search } = useLocation();
  const other = otherLanguage(pathname);
  if (!other) return null;
  const { label, aria } = LABEL[other.locale];
  return (
    <Button asChild variant="nav-link" size="link-inline" className="text-sm font-mono min-h-11 min-w-11 justify-center">
      <Link to={{ pathname: other.to, search }} hrefLang={other.locale} lang={other.locale} aria-label={aria}>
        {label}
      </Link>
    </Button>
  );
}
