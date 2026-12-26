import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { setReturnTo } from '@/lib/auth/returnToStorage';
import { frenchPath } from '../../i18n/paths';
import { rememberReturnLanguage } from '../../i18n/returnLanguage';
import { LogOut, LogIn, User, CircleUser, ChevronUp, Settings } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { hasPlainKey } from '@/lib/ai/keyManager';
import { OFFERED_PROVIDERS } from '@/lib/ai/providers/meta';
import { useFocusTrap } from '../../../lib/hooks/useFocusTrap';
import { Button } from '../ui/button';
import { UserAvatar } from './UserAvatar';
import { useLocale } from '../../i18n/locale';
import { APP_COPY } from '../../i18n/app';
import { accountName } from '@/lib/accountName';
import { useLocalizePath } from '../../i18n/useAppLanguage';

/**
 * Secondary nav item shown inside the avatar dropdown (THI-341).
 * The CALLER builds the list (already role-gated) — UserMenu never decides
 * permissions itself, it only renders. Keeps the RBAC logic in one place
 * (Sidebar / useUserRole) and the menu component "dumb" (security).
 */
export interface UserMenuSecondaryItem {
  label: string;
  icon: ReactNode;
  /** Internal route (rendered as <Link>). */
  to?: string;
  /** Action instead of a link (e.g. open the support modal). */
  onClick?: () => void;
  /** Something new behind this item: the number drawn, and what it means in words. */
  badge?: { count: number; label: string };
}

interface UserMenuProps {
  syncStatus: 'local' | 'synced' | 'syncing' | 'error';
  /**
   * card    — sidebar : trigger (avatar+nom+sync) → dropdown VERS LE HAUT
   * compact — header/navbar : avatar rond → dropdown vers le bas
   */
  variant?: 'card' | 'compact';
  /** Actions supplémentaires (ex. Home) affichées à droite du trigger card. */
  extraActions?: ReactNode;
  /** Liens secondaires (déjà role-gated par l'appelant) dans le dropdown. */
  secondaryItems?: UserMenuSecondaryItem[];
  /** A page was chosen: the drawer that holds this menu on a phone closes. */
  onNavigate?: () => void;
}

const SYNC_CONFIG: Record<UserMenuProps['syncStatus'], { label: 'local' | 'syncing' | 'synced' | 'syncError'; dot: string; text: string }> = {
  local:   { label: 'local',          dot: 'bg-[var(--github-text-secondary)]', text: 'text-[var(--github-text-secondary)]' },
  syncing: { label: 'syncing',        dot: 'bg-yellow-400 animate-pulse',       text: 'text-yellow-400' },
  synced:  { label: 'synced',         dot: 'bg-emerald-400',                    text: 'text-emerald-400' },
  error:   { label: 'syncError',      dot: 'bg-[var(--github-red)]',            text: 'text-[var(--github-red)]' },
};

// UserAvatar extracted to ./UserAvatar.tsx (THI-42 PR #1) so ProfilePage can
// reuse the same OAuth avatar rendering with identical sizing semantics.

export function UserMenu({ syncStatus, variant = 'card', extraActions, secondaryItems = [], onNavigate }: UserMenuProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const locale = useLocale();
  const t = APP_COPY[locale].userMenu;
  const to = useLocalizePath();
  const location = useLocation();
  // Same round trip as RequireAuth: the sign-in window opens on the home page,
  // then AuthCallback brings the learner back to the page they were on
  // (it used to drop them on the home page, out of the app, with no window open).
  const signIn = () => {
    setReturnTo(frenchPath(location.pathname) + location.search);
    rememberReturnLanguage(locale);
    navigate(`${to('/')}?login=open`);
  };
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  // Second step of the sign-out, shown only when it would erase an AI key.
  const [confirmingErase, setConfirmingErase] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const signOutRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const warningId = useId();

  // Both variants are now dropdown menus → trap focus + dismiss for both.
  useFocusTrap(open, popoverRef);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onPointer = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  useEffect(() => {
    if (confirmingErase) cancelRef.current?.focus();
    else if (returnFocus.current) signOutRef.current?.focus();
    returnFocus.current = false;
  }, [confirmingErase]);

  const cancelErase = () => {
    returnFocus.current = true;
    setConfirmingErase(false);
  };

  const toggle = () => {
    setConfirmingErase(false);
    setOpen((o) => !o);
  };

  const leave = () => {
    setOpen(false);
    onNavigate?.();
  };

  const handleSignOut = async () => {
    if (!confirmingErase && hasPlainKey()) {
      setConfirmingErase(true);
      return;
    }
    setOpen(false);
    setSigningOut(true);
    try {
      await signOut();
      navigate(to('/'), { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  // ── État invité — uniquement affiché en mode card (sidebar) ──────────────────
  if (!user) {
    return (
      <div className="px-3 py-2.5 rounded-lg bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)]">
        <div className="flex items-center gap-2.5 mb-2">
          <span className="w-8 h-8 rounded-full bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] flex items-center justify-center shrink-0">
            <User size={14} className="text-[var(--github-text-secondary)]" aria-hidden="true" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-xs text-[var(--github-text-primary)] font-medium">{t.guest}</p>
            <p className="text-xs text-[var(--github-text-secondary)] font-mono">{t.guestDetail}</p>
          </div>
          {extraActions && <div className="flex items-center gap-1 shrink-0">{extraActions}</div>}
        </div>
        {/* THI-341 — accès invité à Paramètres IA (config clé IA BYOK,
            anonymous-friendly) : le menu avatar n'existe pas pour un invité, donc
            on expose le lien ici pour ne pas perdre l'accès en épurant la sidebar. */}
        {/* One row: the sign-in takes the width, AI settings shrinks to its icon.
            A stacked pair of full buttons ate the room of the module list in the
            mobile drawer (audit 19/12/2026). */}
        <div className="flex gap-1.5">
          <Button
            variant="emerald-soft"
            size="link-inline"
            onClick={signIn}
            className="flex-1 gap-2 min-h-11 px-2 py-1.5 rounded-md text-xs font-mono hover:border-emerald-500/40"
          >
            <LogIn size={12} aria-hidden="true" />
            {t.signIn}
          </Button>
          <Link
            to={to('/app/settings')}
            onClick={onNavigate}
            aria-label={t.aiSettings}
            title={t.aiSettings}
            className="flex items-center justify-center shrink-0 size-11 rounded-md bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 hover:text-emerald-300 border border-emerald-500/20 hover:border-emerald-500/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60"
          >
            <Settings size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) ??
    (user.user_metadata?.picture as string | undefined);
  // `||` (not `??`) so an empty string ('' from a metadata-less / email-less
  // account) also falls through to the next candidate instead of sticking (code-reviewer).
  const displayName =
    accountName(user) ||
    user.email?.split('@')[0]?.trim() ||
    t.fallbackName;

  const syncStyle = SYNC_CONFIG[syncStatus];
  const sync = { ...syncStyle, label: t[syncStyle.label] };
  // The closed menu sums what its items announce, and says each of them in words.
  const badges = secondaryItems.flatMap((item) => (item.badge ? [item.badge] : []));
  const news = badges.length > 0
    ? { count: badges.reduce((sum, b) => sum + b.count, 0), label: badges.map((b) => b.label).join(', ') }
    : undefined;
  const initials = (displayName[0] ?? 'U').toUpperCase();

  // ── Items du dropdown (partagés card + compact) ───────────────────────────────
  // secondaryItems d'abord (déjà role-gated par l'appelant), puis Mon profil +
  // Se déconnecter. Langage couleur : liens = neutre→emerald au survol,
  // Se déconnecter = rouge (cohérent avec l'existant).
  const itemClass =
    'flex items-center w-full justify-start min-h-11 gap-2.5 px-4 py-3 text-sm text-[var(--github-text-primary)] font-mono hover:bg-emerald-500/10 hover:text-emerald-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 focus-visible:ring-inset';

  const menuItems = (
    <div className="py-1" role="none">
      {secondaryItems.map((item) =>
        item.to ? (
          <Link key={item.label} to={item.to} role="menuitem" onClick={leave} className={itemClass}>
            <span className="shrink-0 text-[var(--github-text-secondary)]" aria-hidden="true">{item.icon}</span>
            {item.label}
            {item.badge && (
              <>
                <span aria-hidden="true" className="ml-auto min-w-5 rounded-full bg-emerald-500/20 px-1.5 text-center text-xs text-emerald-300">
                  {item.badge.count}
                </span>
                <span className="sr-only">, {item.badge.label}</span>
              </>
            )}
          </Link>
        ) : (
          <button
            key={item.label}
            type="button"
            role="menuitem"
            onClick={() => { setOpen(false); item.onClick?.(); }}
            className={itemClass}
          >
            <span className="shrink-0 text-[var(--github-text-secondary)]" aria-hidden="true">{item.icon}</span>
            {item.label}
          </button>
        ),
      )}
      {secondaryItems.length > 0 && (
        <div className="my-1 border-t border-[var(--github-border-primary)]" role="separator" />
      )}
      <Link
        to={to('/app/profile')}
        role="menuitem"
        onClick={leave}
        className={itemClass}
      >
        <CircleUser size={14} aria-hidden="true" className="shrink-0" />
        {t.profile}
      </Link>
      {confirmingErase ? (
        <div role="group" aria-label={t.signOut} className="px-4 py-3">
          <div id={warningId} className="space-y-1.5 text-xs text-[var(--github-text-primary)]">
            <p>{t.eraseWarning}</p>
            {hasPlainKey(OFFERED_PROVIDERS) && <p>{t.eraseKeepHint}</p>}
          </div>
          {/* Cancel comes last: the sidebar menu opens upwards, so it lands where
              "Sign out" was and a double-click cannot confirm the erasure. */}
          <div className="mt-2 flex flex-col gap-1.5">
            <Button
              variant="ghost"
              size="link-inline"
              role="menuitem"
              onClick={(e) => { if (e.detail <= 1) void handleSignOut(); }}
              aria-describedby={warningId}
              className="w-full min-h-11 gap-2.5 whitespace-normal px-3 text-sm text-[var(--github-red)] font-mono hover:bg-[var(--github-red)]/10 hover:text-[var(--github-red)] focus-visible:ring-emerald-500/60 focus-visible:ring-2"
            >
              <LogOut size={14} aria-hidden="true" className="shrink-0" />
              {t.eraseConfirm}
            </Button>
            <Button
              ref={cancelRef}
              variant="ghost-gh"
              size="link-inline"
              role="menuitem"
              onClick={cancelErase}
              aria-describedby={warningId}
              className="w-full min-h-11 px-3 text-sm font-mono"
            >
              {t.eraseCancel}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          ref={signOutRef}
          variant="ghost"
          size="link-inline"
          role="menuitem"
          onClick={handleSignOut}
          disabled={signingOut}
          className="w-full justify-start gap-2.5 px-4 py-3 text-sm text-[var(--github-red)] font-mono hover:bg-[var(--github-red)]/10 hover:text-[var(--github-red)] rounded-none transition-colors focus-visible:ring-emerald-500/60 focus-visible:ring-2 focus-visible:ring-inset"
        >
          <LogOut size={14} aria-hidden="true" className="shrink-0" />
          {signingOut ? t.signingOut : t.signOut}
        </Button>
      )}
    </div>
  );

  const dropdownHeader = (
    <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--github-border-primary)]">
      <UserAvatar avatarUrl={avatarUrl} initials={initials} size="md" />
      <div className="min-w-0">
        <p className="text-sm text-[var(--github-text-primary)] font-medium truncate">{displayName}</p>
        <p className="text-xs text-[var(--github-text-secondary)] truncate">{user.email}</p>
        <span className={`inline-flex items-center gap-1 mt-0.5 text-xs font-mono ${sync.text}`}>
          <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${sync.dot}`} />
          {sync.label}
        </span>
      </div>
    </div>
  );

  // ── Variant compact — navbar / header (dropdown vers le bas) ──────────────────
  if (variant === 'compact') {
    return (
      <div ref={menuRef} className="relative">
        <Button
          type="button"
          variant="ghost"
          size="link-inline"
          onClick={toggle}
          aria-label={t.account(displayName, sync.label)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="relative rounded-full ring-2 ring-transparent hover:ring-emerald-500/50 hover:bg-transparent focus-visible:ring-emerald-500 focus-visible:ring-2 focus-visible:ring-offset-0 transition-all"
        >
          <UserAvatar avatarUrl={avatarUrl} initials={initials} size="sm" />
          <span
            aria-hidden="true"
            className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--github-bg)] ${sync.dot}`}
          />
        </Button>

        {open && (
          <div
            ref={popoverRef}
          tabIndex={-1}
            role="menu"
            aria-orientation="vertical"
            aria-label={t.menu(displayName)}
            className="absolute right-0 top-full mt-2 z-50 w-60 bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] rounded-xl shadow-2xl overflow-y-auto max-h-[calc(100dvh-200px)]"
          >
            {dropdownHeader}
            {menuItems}
          </div>
        )}
      </div>
    );
  }

  // ── Variant card — sidebar (trigger row + dropdown VERS LE HAUT) ──────────────
  return (
    <div ref={menuRef} className="relative">
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="link-inline"
          onClick={toggle}
          aria-label={news ? `${t.accountMenu(displayName, sync.label)}, ${news.label}` : t.accountMenu(displayName, sync.label)}
          aria-expanded={open}
          aria-haspopup="menu"
          className="flex-1 flex items-center justify-start gap-2.5 px-3 py-2.5 min-h-11 rounded-lg bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] hover:border-emerald-500/40 hover:bg-[var(--github-border-secondary)] transition-colors focus-visible:ring-emerald-500/60 focus-visible:ring-2 focus-visible:ring-offset-0"
        >
          <span className="relative shrink-0">
            <UserAvatar avatarUrl={avatarUrl} initials={initials} size="sm" />
            <span
              aria-hidden="true"
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[var(--github-bg-tertiary)] ${sync.dot}`}
            />
          </span>
          <span className="flex-1 min-w-0 text-left">
            <span className="block text-xs text-[var(--github-text-primary)] font-medium truncate">{displayName}</span>
            <span className={`block text-xs font-mono truncate ${sync.text}`}>{sync.label}</span>
          </span>
          {news && (
            <span aria-hidden="true" className="min-w-5 shrink-0 rounded-full bg-emerald-500/20 px-1.5 text-center text-xs font-mono text-emerald-300">
              {news.count}
            </span>
          )}
          <ChevronUp
            size={14}
            aria-hidden="true"
            className={`size-[14px] shrink-0 text-[var(--github-text-secondary)] transition-transform ${open ? '' : 'rotate-180'}`}
          />
        </Button>
        {extraActions && <div className="flex items-center gap-1 shrink-0">{extraActions}</div>}
      </div>

      {open && (
        <div
          ref={popoverRef}
          tabIndex={-1}
          role="menu"
          aria-orientation="vertical"
          aria-label={t.menu(displayName)}
          className="absolute bottom-full left-0 right-0 mb-2 z-50 bg-[var(--github-border-secondary)] border border-[var(--github-border-primary)] rounded-xl shadow-2xl overflow-y-auto max-h-[calc(100dvh-200px)]"
        >
          {dropdownHeader}
          {menuItems}
        </div>
      )}
    </div>
  );
}
