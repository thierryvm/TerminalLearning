import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Outlet, useLocation, useNavigationType } from 'react-router';
import { BackLink } from './BackLink';
import { BrandLogo } from './BrandLogo';
import { Sidebar, MenuButton } from './Sidebar';
import { lazyWithRetry } from '../lib/lazyWithRetry';
import { useLocale } from '../i18n/locale';
import { frenchPath } from '../i18n/paths';
import { APP_COPY } from '../i18n/app';
import { useLessonWorkOwner } from '../hooks/useLessonWorkOwner';
import { useEnvironment } from '../context/EnvironmentContext';
import { ENV_GLOW } from './landing/envGlow';
import { useMenuNews } from '../../lib/hooks/useMenuNews';
import { useRoomAboveKeyboard } from '../hooks/useRoomAboveKeyboard';
import { PageLoader } from './PageLoader';
import { MachineRunContext, type MachineRun } from './machine/machineRun';
import type { LayoutChrome } from './layoutChrome';

const MachineHost = lazyWithRetry(() => import('./machine/MachineHost').then(({ MachineHost }) => ({ default: MachineHost })));

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const t = APP_COPY[useLocale()].sidebar;
  const main = useMainScrollRestoration();
  const { pathname } = useLocation();
  // The dashboard is where every page comes back to: it has no « Retour » of its own.
  const isDashboard = /^\/app\/?$/.test(frenchPath(pathname));
  const news = useMenuNews();
  // The Linux machine stays from its first visit on: see MachineHost.
  const onMachine = /^\/app\/machine\/?$/.test(frenchPath(pathname));
  const [machineSeen, setMachineSeen] = useState(onMachine);
  if (onMachine && !machineSeen) setMachineSeen(true);
  const [machineRunning, setMachineRunning] = useState(false);
  const machine = useMemo<MachineRun>(() => ({
    running: machineRunning,
    // Its frame leaves the page in the same render: see CloseMachineFirst.
    close: () => {
      setMachineSeen(false);
      setMachineRunning(false);
    },
  }), [machineRunning]);
  useRoomAboveKeyboard();
  useLessonWorkOwner();
  const { selectedEnv, lendEnvironment } = useEnvironment();
  // The machine opens its lessons in their Linux version: the learner's own system comes back after them.
  const inLesson = /^\/app\/learn\//.test(frenchPath(pathname));
  useEffect(() => {
    if (!inLesson) return lendEnvironment(null);
    return () => lendEnvironment(null); // Also when the lesson leads out of the app.
  }, [inLesson, lendEnvironment]);
  // A page with its own top bar (the lesson) takes the menu button into it on a phone.
  const [ownTopBar, setOwnTopBar] = useState(false);
  const chrome = useMemo<LayoutChrome>(() => ({ openMenu: () => setSidebarOpen(true), news, setOwnTopBar }), [news]);

  return (
    // The colour of the chosen system lights every page of the app (titles, cards).
    <div
      className="tl-page tl-shell h-dvh flex overflow-hidden bg-[var(--github-bg)]"
      style={{ '--env-glow': ENV_GLOW[selectedEnv] } as CSSProperties}
    >
      {/* Keyboard users jump past the menu and its 12 modules straight to the page. */}
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-emerald-500 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-[var(--github-bg)] focus:outline-none focus:ring-2 focus:ring-emerald-300"
      >
        {t.skipToContent}
      </a>
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} news={news} machineRunning={machineRunning} />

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
        <div className={`${ownTopBar ? 'hidden' : 'lg:hidden'} shrink-0 h-14 border-b border-[var(--github-border-primary)] bg-[var(--github-border-secondary)] flex items-center gap-3 px-3`}>
          <MenuButton onClick={() => setSidebarOpen(true)} news={news} />
          {!isDashboard && <BackLink look="bar" />}
          <span className={`flex min-w-0 items-center gap-2.5 text-sm text-[var(--github-text-primary)] font-mono ${isDashboard ? '' : 'ml-auto'}`}>
            <BrandLogo />
            <span className="truncate">Terminal Learning</span>
          </span>
        </div>

        {/* `relative`: an absolutely placed child (the `sr-only` texts of a long page) is placed
            in the scrolling main, not in the page, or it stretches the page itself and a white
            band shows below the app (seen on the exam page, 20/12/2026). */}
        <main ref={main} id="contenu" tabIndex={-1} className="relative flex-1 overflow-y-auto min-h-0 focus:outline-none">
          <MachineRunContext value={machine}>
            <Outlet context={chrome} />
          </MachineRunContext>
          {machineSeen && (
            <Suspense fallback={onMachine ? <PageLoader /> : null}>
              <MachineHost visible={onMachine} onRun={setMachineRunning} />
            </Suspense>
          )}
        </main>
      </div>
    </div>
  );
}

// Kept outside the component: the layout goes away on a public page (/privacy)
// or in the other language, and « Retour » must still find the old position.
const scrollPositions = new Map<string, number>();

/**
 * The app scrolls inside <main>, not the window, so the root ScrollRestoration
 * does not see it. Same rule here: a new page opens at the top, Back/Forward
 * gives the old position back. Positions are kept per history entry.
 */
function useMainScrollRestoration() {
  const main = useRef<HTMLElement>(null);
  const location = useLocation();
  const navigationType = useNavigationType();

  // Remember where the reader is, while they scroll. The key switches in the
  // layout effect below, before the browser clamps the old page's position
  // to the new page's height (that clamp fires a scroll event too).
  const currentKey = useRef(location.key);
  useEffect(() => {
    const el = main.current;
    if (!el) return;
    const onScroll = () => scrollPositions.set(currentKey.current, el.scrollTop);
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  useLayoutEffect(() => {
    currentKey.current = location.key;
    const el = main.current;
    if (!el || location.hash) return; // a page with an #anchor scrolls to it itself
    const target = navigationType === 'POP' ? (scrollPositions.get(location.key) ?? 0) : 0;
    el.scrollTop = target;
    if (target === 0) return;
    // Lazy pages arrive a moment later: retry until the page is tall enough (1 s at most).
    let frames = 0;
    let id = 0;
    const retry = () => {
      el.scrollTop = target;
      if (el.scrollTop < target - 1 && frames++ < 60) id = requestAnimationFrame(retry);
    };
    id = requestAnimationFrame(retry);
    return () => cancelAnimationFrame(id);
    // Only on a change of page: not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key]);
  return main;
}
