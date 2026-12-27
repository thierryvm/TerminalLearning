/**
 * « Retour »: one single way back for every page. It returns to the page the
 * reader was just on, one step, where they had scrolled. On the first page of a
 * tab there is nothing before: it opens the page just above instead.
 */
import type { MouseEvent } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';

import { useLocale } from '../i18n/locale';
import { localizePath } from '../i18n/paths';
import { parentPage, startTrailHere, stepsBack } from '../lib/visitTrail';
import { Button } from './ui/button';

const LABEL = { fr: 'Retour', en: 'Back' } as const;

const LOOK = {
  /** Above the title of an app page. On a phone the bar at the top of the app has it. */
  page: { link: 'max-lg:hidden mb-4 -ml-2', label: undefined },
  /** The phone bar of the app. */
  bar: { link: 'shrink-0', label: undefined },
  /** The bar of a lesson: an arrow alone on a phone, where the title needs the room. */
  lesson: { link: 'shrink-0 max-lg:min-w-11', label: 'max-lg:sr-only' },
  /** The top of a public page. */
  nav: { link: 'shrink-0', label: undefined },
} as const;

export function BackLink({ look }: { look: keyof typeof LOOK }) {
  const locale = useLocale();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { link, label } = LOOK[look];

  const goBack = (event: MouseEvent<HTMLAnchorElement>) => {
    // Ctrl, Shift or the middle button: the reader wants another tab, the link does it.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const steps = stepsBack();
    if (steps === 0) {
      startTrailHere();
      return;
    }
    event.preventDefault();
    navigate(-steps);
  };

  return (
    // `replace`: the page above takes this one's place, or its own « Retour » would come back here.
    <Button asChild variant="nav-link" size="tl-nav-inline" className={link}>
      <Link to={localizePath(parentPage(pathname), locale)} replace onClick={goBack}>
        <ArrowLeft aria-hidden="true" />
        <span className={label}>{LABEL[locale]}</span>
      </Link>
    </Button>
  );
}
