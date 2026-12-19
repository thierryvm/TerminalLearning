import { useState } from 'react';
import { Outlet } from 'react-router';
import { Sidebar, MenuButton } from './Sidebar';
import { useLocale } from '../i18n/locale';
import { APP_COPY } from '../i18n/app';

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const t = APP_COPY[useLocale()].sidebar;

  return (
    <div className="h-dvh flex overflow-hidden bg-[var(--github-bg)]">
      {/* Keyboard users jump past the menu and its 11 modules straight to the page. */}
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-emerald-500 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--github-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-300"
      >
        {t.skipToContent}
      </a>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* THI-152 brick 7/9: the top padding (--inset-top, theme.css: the
          safe-area inset, plus a clearance below iOS 26's edge blur in the
          installed app) and pl/pr env(safe-area-inset-*) on the flex-1
          wrapper shift both the mobile top bar AND the main area below
          the iOS status bar in PWA standalone mode (Add-to-Home-Screen).
          Without this, `apple-mobile-web-app-status-bar-style:
          black-translucent` (set in index.html) lets wifi/battery/signal
          icons overlay the top-bar content. On non-standalone Safari and
          on desktop, env(safe-area-inset-*) resolves to 0 → no shift.
          Landscape iPhone: pl/pr handle the notch on the rotated side. */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden pt-[var(--inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]">
        {/* Mobile top bar */}
        <div className="lg:hidden shrink-0 h-14 border-b border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] flex items-center gap-3 px-3">
          <MenuButton onClick={() => setSidebarOpen(true)} />
          <span className="text-sm text-[var(--github-text-primary)] font-mono">Terminal Learning</span>
        </div>

        <main id="contenu" tabIndex={-1} className="flex-1 overflow-y-auto min-h-0 focus:outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
