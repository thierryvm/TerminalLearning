import { APP_COPY } from '@/app/i18n/app';
import { useLocale } from '@/app/i18n/locale';

export function PageLoader() {
  const label = APP_COPY[useLocale()].loading;
  return (
    <div
      className="min-h-dvh bg-[var(--github-bg)] flex items-center justify-center"
      role="status"
      aria-label={label}
    >
      <div className="w-8 h-8 border-2 border-emerald-500/30 border-t-emerald-400 rounded-full animate-spin" />
    </div>
  );
}
