import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { NavLink, useNavigate, useMatch } from 'react-router';
import { useFocusTrap } from '../../lib/hooks/useFocusTrap';
import { useUserRole } from '../../lib/hooks/useUserRole';
import { NO_NEWS, type MenuNews } from '../../lib/hooks/useMenuNews';
import {
  LayoutDashboard, BookOpen, Settings,
  ChevronDown, ChevronRight, CheckCircle2, Circle, X, Menu, Home, Lock, School, Server, ShieldCheck, ShieldUser, LifeBuoy, Inbox, MessageSquareText,
} from 'lucide-react';
import { MACHINE_READY } from '@/lib/machine/ready';
import { BrandLogo } from './BrandLogo';
import { useOutageAccess } from './machine/useOutageAccess';
import { UserMenu, type UserMenuSecondaryItem } from './auth/UserMenu';
import { useAuth } from '../context/AuthContext';
import { SupportTicketModal } from './support/SupportTicketModal';
import { curriculumOutline as curriculum } from '../data/curriculumOutline';
import { useProgress } from '../context/ProgressContext';
import { useEnvironment, ENV_META, type SelectedEnvironment } from '../context/EnvironmentContext';
import { MODULE_ICONS } from '../data/moduleIcons';
import { Button, buttonVariants } from './ui/button';
import { cn } from './ui/utils';
import { SidebarRowButton } from './ui/sidebar-row-button';
import { EnvPill } from './ui/env-pill';
import { EnvIcon } from './EnvIcon';
import { useLocale } from '../i18n/locale';
import { LOCKED_MODULE_COPY, modulesBefore } from '../i18n/lockedModules';
import { APP_COPY } from '../i18n/app';
import { lessonTitle, moduleTitle } from '../i18n/curriculum';
import { useLocalizePath } from '../i18n/useAppLanguage';
import { LanguageSwitch } from '../i18n/LanguageSwitch';
import { ENV_GLOW } from './landing/envGlow';

type Lit = CSSProperties & { '--env-glow'?: string; '--tl-accent'?: string };

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  news?: MenuNews;
  /** A Linux machine waits on its page (MachineHost). */
  machineRunning?: boolean;
}

// État d'expansion effectif d'un module : un override utilisateur explicite prime,
// sinon le module est ouvert seulement s'il est le module actif. Source unique
// partagée par toggleModule et le rendu (évite toute divergence si la règle évolue).
function isModuleExpanded(
  overrides: Record<string, boolean>,
  id: string,
  activeModuleId: string | null,
): boolean {
  return overrides[id] ?? (id === activeModuleId);
}

/**
 * Visual section micro-label for the sidebar nav (THI-308, NN/g grouped-sections).
 *
 * `aria-hidden` is intentional (Sourcery review PR #351): the nav links below
 * are individually self-describing ("Tableau de bord", "Paramètres IA"…), so
 * the label is a purely visual scannability aid. Exposing it to assistive tech
 * would add a redundant pre-link announcement with no navigational value, and
 * promoting it to a heading would risk heading-order audit failures since the
 * sidebar <aside> is a landmark separate from the main-content heading tree.
 *
 * The base class holds the shared typography (size, tracking, mono, color,
 * horizontal padding) so it stays defined in one place; `className` carries
 * the per-usage vertical spacing (each nav cluster has its own top/bottom
 * rhythm). This keeps the abstraction complete: every nav-zone label —
 * Navigation, Compte & aide, Modules — routes through this component, so a
 * future typography tweak applies to all of them at once.
 */
function SidebarSectionLabel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p
      aria-hidden="true"
      className={`text-xs text-[var(--github-text-secondary)] uppercase tracking-widest font-mono px-3 ${className}`}
    >
      {children}
    </p>
  );
}

export function Sidebar({ isOpen, onClose, news = NO_NEWS, machineRunning = false }: SidebarProps) {
  const navigate = useNavigate();
  const locale = useLocale();
  const t = APP_COPY[locale].sidebar;
  const to = useLocalizePath();
  const lockedCopy = LOCKED_MODULE_COPY[locale];
  // The modules under the name the reader sees: a locked module lists them.
  const named = useMemo(() => curriculum.map((m) => ({ id: m.id, prerequisites: m.prerequisites, title: moduleTitle(m, locale) })), [locale]);
  const { isLessonCompleted, getModuleProgress, overallProgress, syncStatus, unlockTree } = useProgress();
  const machineLocked = useOutageAccess().noneOpen && !machineRunning;
  const isModuleEarned = (id: string) => unlockTree.find((u) => u.moduleId === id)?.earned ?? false;
  const { selectedEnv, setEnvironment } = useEnvironment();
  const { role } = useUserRole();
  const { user } = useAuth();
  const { ticketUpdates: ticketNews, openTickets } = news;
  // Support ticket modal (Sprint 2.C Étape 2) — gated by auth : the ticket RLS
  // requires auth.uid(), so an anonymous visitor never sees the trigger.
  const [supportOpen, setSupportOpen] = useState(false);
  const canSeeTeacherEntry = role === 'teacher' || role === 'super_admin';
  const canSeeInstitutionEntry = role === 'institution_admin' || role === 'super_admin';
  const canSeeAdminEntry = role === 'super_admin';

  // THI-341 — items secondaires affichés dans le menu avatar (UserMenu, bas de
  // sidebar). Le role-gating reste ICI (RBAC en un seul endroit) ; UserMenu ne fait
  // que rendre la liste fournie. « Aide & feedback » ouvre le modal support (onClick,
  // pas une route). Désencombre la nav → les modules/leçons gagnent l'espace.
  const secondaryItems: UserMenuSecondaryItem[] = [
    ...(canSeeInstitutionEntry ? [{ label: t.institution, to: to('/app/institution'), icon: <ShieldUser size={14} /> }] : []),
    ...(canSeeAdminEntry
      ? [
          { label: t.admin, to: to('/app/admin'), icon: <ShieldCheck size={14} /> },
          {
            label: t.manageTickets,
            to: to('/app/admin/signalements'),
            icon: <MessageSquareText size={14} />,
            badge: openTickets > 0 ? { count: openTickets, label: t.openTickets(openTickets) } : undefined,
          },
        ]
      : []),
    { label: t.aiSettings, to: to('/app/settings'), icon: <Settings size={14} /> },
    ...(user ? [{ label: t.help, onClick: () => setSupportOpen(true), icon: <LifeBuoy size={14} /> }] : []),
    ...(user
      ? [{
          label: t.tickets,
          to: to('/app/support'),
          icon: <Inbox size={14} />,
          badge: ticketNews > 0 ? { count: ticketNews, label: t.ticketNews(ticketNews) } : undefined,
        }]
      : []),
  ];
  // Module actif déduit de la route leçon (/app/learn/:moduleId/:lessonId) via le
  // matching natif du routeur (useMatch) plutôt qu'une regex sur pathname : reste
  // aligné sur la définition de route et ne casse pas silencieusement si la route
  // évolue (base path, emboîtement). null sur le dashboard ou toute page hors leçon.
  const learnMatch = useMatch(`${to('/app')}/learn/:moduleId/*`);
  const activeModuleId = learnMatch?.params.moduleId ?? null;

  // `expandedModules` ne stocke QUE les overrides explicites de l'utilisateur.
  // L'état effectif est dérivé au rendu : expandedModules[id] ?? (id === activeModuleId).
  // → par défaut seul le module actif est ouvert (les autres repliés), ce qui supprime
  // la sidebar interminable d'avant (tous forcés ouverts = 65 leçons d'un coup, pénible
  // sur mobile). Le module précédemment actif se replie en changeant de leçon, sauf si
  // l'utilisateur l'a explicitement ouvert. Dérivation pure = pas de setState en effet.
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({});

  const toggleModule = (id: string) => {
    setExpandedModules((prev) => ({ ...prev, [id]: !isModuleExpanded(prev, id, activeModuleId) }));
  };

  const handleLessonClick = (moduleId: string, lessonId: string) => {
    navigate(to(`/app/learn/${moduleId}/${lessonId}`));
    onClose();
  };

  // Trap focus inside the sidebar while it acts as a mobile drawer.
  // `isOpen` only flips to true on viewports < lg (the hamburger that
  // toggles it is `lg:hidden`), so this never engages on desktop where
  // the sidebar is a static, always-visible <aside>.
  const asideRef = useRef<HTMLElement>(null);
  useFocusTrap(isOpen, asideRef);

  // Escape closes the mobile drawer (no-op on lg+ where the sidebar is static).
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-[45] lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar — on mobile (≤ lg) acts as a modal drawer when isOpen.
          On desktop the sidebar is static (always visible) and is just a
          regular <aside> nav, NOT a dialog. The dialog ARIA only applies
          to the mobile drawer state, otherwise screen readers would
          announce the static desktop nav as a modal incorrectly. */}
      <aside
        ref={asideRef}
        tabIndex={-1}
        role={isOpen ? 'dialog' : undefined}
        aria-modal={isOpen ? 'true' : undefined}
        aria-label={t.navLabel}
        // THI-152 brick 9/9: pl-[max(0px,env(safe-area-inset-left))]
        // closes the landscape iPhone gap. In portrait or on desktop,
        // env() resolves to 0 → max(0, 0) = 0, no shift. In landscape
        // iPhone with the notch on the rotated side, the inset is ~44 px
        // and the sidebar content shifts inward so it does not get
        // clipped by the notch. Pattern matches the brick 7bis Landing
        // nav `max(...,env())` baseline-preservation idiom. The top
        // padding is --inset-top (theme.css), below iOS 26's edge blur.
        // Closed drawer (< lg): `invisible` takes its links out of the Tab
        // order and of screen readers; it only slid off-screen before. The
        // visibility transition keeps the slide-out animation visible.
        style={{ '--env-glow': ENV_GLOW[selectedEnv] } as Lit}
        className={`tl-side fixed lg:relative inset-y-0 left-0 z-[46] w-72 bg-[var(--github-bg)] border-r border-[var(--github-border-primary)] flex flex-col duration-300 pt-[var(--inset-top)] pb-[env(safe-area-inset-bottom)] pl-[max(0px,env(safe-area-inset-left))] focus:outline-none ${
          // Visibility is transitioned on close only (it stays visible during
          // the slide-out); on open it must flip at once, or the focus trap
          // cannot focus the first link of a still-hidden drawer.
          isOpen
            ? 'translate-x-0 visible transition-transform'
            : '-translate-x-full lg:translate-x-0 max-lg:invisible transition-[transform,visibility]'
        }`}
      >
        {/* Logo */}
        <div className="shrink-0 flex items-center justify-between px-4 py-4 border-b border-[var(--github-border-primary)]">
          <NavLink to={to('/app')} className="flex items-center gap-2.5" onClick={onClose}>
            <BrandLogo size={32} />
            <div>
              <div className="text-sm text-[var(--github-text-primary)] font-mono">Terminal</div>
              <div className="text-xs text-emerald-400 font-mono">Learning</div>
            </div>
          </NavLink>
          <div className="flex items-center gap-1">
            {/* The same page in the other language (nothing where there is none yet). */}
            <LanguageSwitch />
            <Button
              type="button"
              variant="tl-sidebar-icon"
              size="icon-lg"
              onClick={onClose}
              className="lg:hidden -mr-2 rounded-lg"
              aria-label={t.closeMenu}
            >
              <X size={18} aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="shrink-0 px-4 py-3 border-b border-[var(--github-border-primary)]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs text-[var(--github-text-secondary)]">{t.progress}</span>
            <span className="text-xs text-emerald-400 font-mono">{overallProgress}%</span>
          </div>
          <div className="h-1.5 bg-[var(--github-border-secondary)] rounded-full overflow-hidden">
            <div
              className="tl-side-bar h-full rounded-full transition-all duration-500"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>

        {/* Nav */}
        <nav className="shrink-0 p-2 border-b border-[var(--github-border-primary)] space-y-0.5">
          {/* THI-308 UX 2026 — light section labels give the nav a scannable
              rhythm (NN/g grouped-sections) without the navigation cost of a
              second menu. Matches the existing "Modules"/"Environnement"
              uppercase micro-label idiom. Non-destructive: no route changes. */}
          <SidebarSectionLabel className="pt-1 pb-0.5">{t.navigation}</SidebarSectionLabel>
          <NavLink
            to={to('/app')}
            end
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                isActive
                  ? 'tl-side-active'
                  : 'text-[var(--github-text-secondary)] hover:bg-[var(--github-border-secondary)] hover:text-[var(--github-text-primary)]'
              }`
            }
          >
            <LayoutDashboard size={16} />
            {t.dashboard}
          </NavLink>
          <NavLink
            to={to('/app/reference')}
            onClick={onClose}
            className={({ isActive }) =>
              `flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                isActive
                  ? 'tl-side-active'
                  : 'text-[var(--github-text-secondary)] hover:bg-[var(--github-border-secondary)] hover:text-[var(--github-text-primary)]'
              }`
            }
          >
            <BookOpen size={16} />
            {t.reference}
          </NavLink>
          {MACHINE_READY && (
            <NavLink
              to={to('/app/machine')}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                  isActive
                    ? 'tl-side-active'
                    : 'text-[var(--github-text-secondary)] hover:bg-[var(--github-border-secondary)] hover:text-[var(--github-text-primary)]'
                }`
              }
            >
              {machineLocked ? <Lock size={16} aria-hidden="true" /> : <Server size={16} />}
              {t.machine}
              {machineLocked && <span className="sr-only"> {t.machineLocked}</span>}
              {machineRunning && (
                <span className="ml-auto flex items-center gap-1.5 text-xs text-emerald-400">
                  <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                  {t.machineOpen}
                </span>
              )}
            </NavLink>
          )}
          {/* Feedback 15/12 : « Mes classes » caché dans le menu avatar passait
              inaperçu. Pour un enseignant, c'est une destination principale. */}
          {canSeeTeacherEntry && (
            <NavLink
              to={to('/app/teacher')}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-2.5 min-h-11 px-3 py-2 rounded-lg text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                  isActive
                    ? 'tl-side-active'
                    : 'text-[var(--github-text-secondary)] hover:bg-[var(--github-border-secondary)] hover:text-[var(--github-text-primary)]'
                }`
              }
            >
              <School size={16} />
              {t.classes}
            </NavLink>
          )}
          {/* THI-341 — TOUT le secondaire (Mes outils role-gated + Paramètres IA +
              Aide & feedback + Mes signalements) part dans le menu avatar (UserMenu,
              bas). Sidebar épurée centrée sur les modules/leçons (lisibilité apprenants).
              Role-gating ICI (RBAC, un seul endroit) via `secondaryItems`. Accès invité
              à Paramètres IA préservé dans le bloc « Mode invité » du UserMenu. */}
        </nav>

        {/* Modules */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          <SidebarSectionLabel className="py-2">{t.modules}</SidebarSectionLabel>
          {curriculum.map((mod) => {
            const Icon = MODULE_ICONS[mod.iconName] ?? BookOpen;
            const { completed, total } = getModuleProgress(mod.id);
            const isExpanded = isModuleExpanded(expandedModules, mod.id, activeModuleId);
            const unlockStatus = unlockTree.find((u) => u.moduleId === mod.id);
            const locked = unlockStatus ? !unlockStatus.unlocked : false;
            const before = locked ? modulesBefore(mod.id, named, isModuleEarned) : [];
            const missingCount = before.length;

            return (
              <div
                key={mod.id}
                className={cn('rounded-lg transition-colors', !locked && isExpanded && 'tl-side-open')}
                style={{ '--tl-accent': mod.color } as Lit}
              >
                {/* Module header */}
                <SidebarRowButton
                  type="button"
                  locked={locked}
                  // A locked module opens the preview of its first lesson, which
                  // spells out what to finish first (and offers to unlock all).
                  onClick={locked
                    ? () => handleLessonClick(mod.id, mod.lessons[0].id)
                    : () => toggleModule(mod.id)}
                  className="group"
                  title={locked && missingCount > 0 ? lockedCopy.tooltip(before) : undefined}
                >
                  {locked ? (
                    <span className="grid place-items-center size-[1.625rem] shrink-0" aria-hidden="true"><Lock size={15} className="size-[15px] text-[var(--github-text-secondary)] shrink-0" /></span>
                  ) : (
                    <span className="tl-side-icon" aria-hidden="true"><Icon size={14} className="size-[14px]" /></span>
                  )}
                  <span className="flex-1 text-left truncate">{moduleTitle(mod, locale)}</span>
                  {locked ? (
                    <>
                      <span className="text-xs text-[var(--github-text-secondary)] font-mono shrink-0">{lockedCopy.level(unlockStatus?.level ?? 1)}</span>
                      {/* Read after the visible text, never instead of it (WCAG 2.5.3). */}
                      <span className="sr-only"> {lockedCopy.detail(missingCount)}</span>
                    </>
                  ) : (
                    <>
                      <span className="text-xs text-[var(--github-text-secondary)] font-mono shrink-0">{completed}/{total}</span>
                      <span className="sr-only"> {t.lessons}</span>
                      {isExpanded ? (
                        <ChevronDown size={14} className="size-[14px] text-[var(--github-text-secondary)] shrink-0" />
                      ) : (
                        <ChevronRight size={14} className="size-[14px] text-[var(--github-text-secondary)] shrink-0" />
                      )}
                    </>
                  )}
                </SidebarRowButton>

                {/* How far the learner is in the module, in its colour. */}
                {!locked && completed > 0 && (
                  <div aria-hidden="true" className="tl-side-meter ml-[3.25rem] mr-3 -mt-1.5 mb-1.5">
                    <span style={{ width: `${Math.round((completed / total) * 100)}%` }} />
                  </div>
                )}

                {/* Locked hint */}
                {locked && missingCount > 0 && (
                  <div aria-hidden="true" className="ml-8 px-2 pb-1 text-xs text-[var(--github-text-secondary)] leading-tight">
                    {lockedCopy.hint(missingCount)}
                  </div>
                )}

                {/* Lessons — only for unlocked modules */}
                {!locked && isExpanded && (
                  <div className="tl-side-rail ml-5 pl-2.5 space-y-0.5 mt-0.5 pb-1.5 mb-1">
                    {mod.lessons.map((lesson) => {
                      const done = isLessonCompleted(mod.id, lesson.id);
                      return (
                        // A real link (open in a new tab, address on hover) that says
                        // which lesson is open: highlighted and aria-current="page".
                        <NavLink
                            key={lesson.id}
                            to={to(`/app/learn/${mod.id}/${lesson.id}`)}
                            onClick={onClose}
                            className={({ isActive }) =>
                              cn(
                                buttonVariants({ variant: 'tl-sidebar-lesson', size: 'tl-sidebar-lesson' }),
                                // Utilities, not a component class: the lesson variant sets text and hover in a later layer.
                                isActive && 'text-[var(--github-text-heading)] hover:text-[var(--github-text-heading)] bg-[color-mix(in_srgb,var(--tl-accent)_14%,var(--github-bg-tertiary))] hover:bg-[color-mix(in_srgb,var(--tl-accent)_18%,var(--github-bg-tertiary))] shadow-[inset_2px_0_0_var(--tl-accent)]',
                              )
                            }
                          >
                            {done ? (
                              <CheckCircle2 size={12} className="size-[12px] text-emerald-400 shrink-0" />
                            ) : (
                              <Circle size={12} className="size-[12px] text-[#30363d] shrink-0 group-hover:text-[var(--github-text-secondary)]" />
                            )}
                            <span className="truncate">{lessonTitle(mod.id, lesson, locale)}</span>
                          </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-[var(--github-border-primary)] px-3 py-3 space-y-2.5">
          {/* Environment switcher */}
          <div className="px-1">
            <p className="text-xs text-[var(--github-text-secondary)] uppercase tracking-widest font-mono mb-1.5 px-1">
              {t.environment}
            </p>
            <div className="tl-env-track flex gap-1 rounded-lg p-1">
              {(['linux', 'macos', 'windows'] as SelectedEnvironment[]).map((envId) => {
                const meta = ENV_META[envId];
                const active = selectedEnv === envId;
                return (
                  <EnvPill
                    key={envId}
                    type="button"
                    active={active}
                    activeClassName="tl-env-on text-[color-mix(in_srgb,var(--env-glow)_72%,white)] border-[color-mix(in_srgb,var(--env-glow)_50%,transparent)] hover:text-[color-mix(in_srgb,var(--env-glow)_72%,white)] hover:bg-[color-mix(in_srgb,var(--env-glow)_20%,var(--github-bg-tertiary))]"
                    onClick={() => setEnvironment(envId)}
                    title={`${meta.label} — ${meta.shell}`}
                  >
                    <EnvIcon envId={envId} size={11} className="size-[11px]" />
                    {meta.label}
                  </EnvPill>
                );
              })}
            </div>
          </div>

          {/* Profile card avec actions intégrées */}
          <UserMenu
            syncStatus={syncStatus}
            secondaryItems={secondaryItems}
            onNavigate={onClose}
            extraActions={
              <Button
                asChild
                variant="tl-sidebar-icon"
                size="icon-lg"
                className="hover:bg-[#21262d] rounded-md"
              >
                <NavLink
                  to={to('/')}
                  end
                  onClick={onClose}
                  aria-label={t.home}
                  title={t.home}
                >
                  <Home size={13} className="size-[13px]" aria-hidden="true" />
                </NavLink>
              </Button>
            }
          />
        </div>
      </aside>

      {supportOpen && user && (
        <SupportTicketModal userId={user.id} onClose={() => setSupportOpen(false)} />
      )}
    </>
  );
}

/** `news`: a number on the button, as the closed menu hides its own badges. */
export function MenuButton({ onClick, news = NO_NEWS }: { onClick: () => void; news?: MenuNews }) {
  const t = APP_COPY[useLocale()].sidebar;
  const { ticketUpdates, openTickets } = news;
  const words = [
    t.openMenu,
    ...(openTickets > 0 ? [t.openTickets(openTickets)] : []),
    ...(ticketUpdates > 0 ? [t.ticketNews(ticketUpdates)] : []),
  ];
  return (
    <Button
      type="button"
      variant="tl-menu-fab"
      size="icon-lg"
      onClick={onClick}
      className="relative lg:hidden shrink-0 rounded-lg"
      aria-label={words.join(', ')}
    >
      <Menu size={18} className="size-[18px]" aria-hidden="true" />
      {words.length > 1 && (
        <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-emerald-400 px-1 text-center font-mono text-xs leading-5 text-[var(--github-bg)]">
          {ticketUpdates + openTickets}
        </span>
      )}
    </Button>
  );
}
