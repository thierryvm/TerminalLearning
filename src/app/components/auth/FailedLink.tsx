import { useState } from 'react';
import { Link } from 'react-router';
import { AUTH_COPY } from '../../i18n/auth';
import { useLocale } from '../../i18n/locale';
import { localizePath } from '../../i18n/paths';
import { Button } from '../ui/button';
import { AuthPage } from './AuthPage';
import { SUBMIT_CLASS, TEXT_LINK_CLASS } from './fieldStyles';
import { LoginModal } from './LoginModal';

/** The link received by email did not let the visitor in: why, and what to do. */
export function FailedLink() {
  const locale = useLocale();
  const { reset: t, guard } = AUTH_COPY[locale];
  const [asking, setAsking] = useState<'reset' | 'login' | null>(null);

  return (
    <AuthPage title={t.failedTitle}>
      <p className="text-sm text-[var(--github-text-primary)]">{t.failedIntro}</p>
      <ul className="mt-2 mb-5 list-disc pl-5 space-y-1 text-sm text-[var(--github-text-secondary)]">
        <li>{t.failedExpired}</li>
        <li>{t.failedBrowser}</li>
      </ul>
      <div className="space-y-2">
        <Button type="button" variant="emerald" size="tl-install-cta" className={SUBMIT_CLASS} onClick={() => setAsking('reset')}>
          {t.askAgain}
        </Button>
        <Button type="button" variant="ghost-gh" size="tl-install-cta" className="min-h-11 font-mono" onClick={() => setAsking('login')}>
          {guard.signIn}
        </Button>
        <Button asChild variant="link" size="link-inline" className={`min-h-11 w-full text-xs font-mono ${TEXT_LINK_CLASS}`}>
          <Link to={localizePath('/', locale)}>{guard.backHome}</Link>
        </Button>
      </div>
      {asking && <LoginModal open onClose={() => setAsking(null)} initialMode={asking} />}
    </AuthPage>
  );
}
