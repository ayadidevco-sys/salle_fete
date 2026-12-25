import { useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Bank,
  Buildings,
  CalendarBlank,
  FileText,
  Gear,
  MagnifyingGlass,
  Plus,
  Receipt,
  SignOut,
  SquaresFour,
  Users,
  X,
} from '@phosphor-icons/react';
import { useAuth } from '@/features/auth/AuthContext';
import { LanguageSwitcher, useToast } from '@/components/ui';
import { CommandSearchModal } from './CommandSearchModal';

export interface AppShellProps {
  children: ReactNode;
}

interface NavItemConfig {
  to: string;
  labelKey: string;
  icon: typeof SquaresFour;
}

export function AppShell({ children }: AppShellProps) {
  const { t } = useTranslation(['common', 'auth']);
  const queryClient = useQueryClient();
  const { profile, appRole, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navGroups: Array<{ groupKey: string; items: NavItemConfig[] }> = [
    {
      groupKey: 'nav.operations',
      items: [
        { to: '/dashboard', labelKey: 'nav.dashboard', icon: SquaresFour },
        { to: '/calendar', labelKey: 'nav.calendar', icon: CalendarBlank },
        { to: '/bookings', labelKey: 'nav.bookings', icon: FileText },
        { to: '/clients', labelKey: 'nav.clients', icon: Users },
      ],
    },
    {
      groupKey: 'nav.finances',
      items: [
        { to: '/payments', labelKey: 'nav.payments', icon: Bank },
        { to: '/expenses', labelKey: 'nav.expenses', icon: Receipt },
      ],
    },
    {
      groupKey: 'nav.configuration',
      items: [
        { to: '/halls', labelKey: 'nav.halls', icon: Buildings },
        { to: '/settings', labelKey: 'nav.settings', icon: Gear },
      ],
    },
  ];

  const allItems = navGroups.flatMap((g) => g.items);
  const activeItem = allItems.find((item) => location.pathname.startsWith(item.to));
  const pageTitle = activeItem ? t(activeItem.labelKey) : t('common:app.name');

  const initials = (profile?.full_name ?? 'DF')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

  const handleSignOut = async () => {
    await signOut();
    await queryClient.cancelQueries();
    queryClient.clear();
    showToast(t('auth:shell.signedOut'), 'info');
    navigate('/login', { replace: true });
  };

  const canCreateBooking = appRole === 'admin' || appRole === 'reception';

  return (
    <div className="min-h-screen flex bg-canvas text-on-canvas">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          aria-hidden="true"
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-30 bg-text-primary/45 lg:hidden"
        />
      )}

      {/* Persistent Obsidian Stone Sidebar (248px, flips start/end in RTL automatically) */}
      <aside
        className={[
          'fixed inset-y-0 start-0 z-40 w-[248px] bg-sidebar text-on-sidebar border-e border-border-default',
          'flex flex-col justify-between shrink-0 transition-transform duration-200 ease-out motion-reduce:transition-none',
          'lg:static lg:translate-x-0 lg:min-h-screen',
          mobileNavOpen ? 'translate-x-0' : 'max-lg:-translate-x-full max-lg:rtl:translate-x-full',
        ].join(' ')}
      >
        <div className="flex flex-col">
          {/* Venue Brand Monogram */}
          <div className="px-lg py-lg border-b border-text-secondary flex items-center justify-between gap-sm">
            <div className="flex items-center gap-md min-w-0">
              <div className="w-10 h-10 rounded-sm bg-accent-gold text-on-accent-gold flex items-center justify-center shrink-0">
                <span className="font-display text-base font-bold tracking-tight">PF</span>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-on-sidebar leading-tight truncate">
                  {t('common:app.name')}
                </p>
                <p className="text-xs text-border-default truncate">{t('common:app.subtitle')}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              aria-label={t('auth:shell.closeMenu')}
              className="lg:hidden min-h-9 min-w-9 inline-flex items-center justify-center rounded-sm text-border-default hover:bg-text-secondary"
            >
              <X size={18} weight="regular" aria-hidden="true" />
            </button>
          </div>

          {/* Grouped Navigation */}
          <nav aria-label={t('common:app.name')} className="px-sm py-lg flex flex-col gap-lg">
            {navGroups.map((group) => (
              <div key={group.groupKey} className="flex flex-col gap-xs">
                <span className="px-md text-[11px] font-semibold text-border-default uppercase tracking-wider">
                  {t(group.groupKey)}
                </span>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileNavOpen(false)}
                      className={({ isActive }) =>
                        [
                          'relative flex items-center gap-md px-md py-sm min-h-[40px] rounded-sm',
                          'transition-colors duration-150 ease-out motion-reduce:transition-none',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                          isActive
                            ? 'bg-surface text-text-primary font-semibold'
                            : 'text-border-default hover:bg-text-secondary hover:text-on-sidebar text-sm',
                        ].join(' ')
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="absolute start-0 top-xs bottom-xs w-1 rounded-full bg-accent-gold"
                            />
                          )}
                          <Icon
                            size={20}
                            weight={isActive ? 'fill' : 'regular'}
                            aria-hidden="true"
                            className={isActive ? 'text-accent-gold shrink-0' : 'shrink-0'}
                          />
                          <span className="text-sm truncate">{t(item.labelKey)}</span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Staff Profile Card */}
        <div className="p-md border-t border-text-secondary">
          <div className="flex items-center justify-between gap-sm p-sm rounded-sm bg-text-secondary">
            <div className="flex items-center gap-sm min-w-0">
              <div className="w-9 h-9 rounded-full bg-accent-gold text-on-accent-gold flex items-center justify-center shrink-0">
                <span className="text-xs font-semibold">{initials}</span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-on-sidebar truncate">
                  {profile?.full_name ?? 'Staff'}
                </p>
                {appRole && (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded-sm bg-sidebar text-accent-gold-border text-[11px] font-semibold">
                    {t(`common:roles.${appRole}`)}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              aria-label={t('common:nav.logout')}
              className="inline-flex items-center justify-center w-10 h-10 rounded-sm text-border-default hover:bg-sidebar hover:text-on-sidebar cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold transition-colors duration-150 ease-out motion-reduce:transition-none shrink-0"
            >
              <SignOut size={20} weight="regular" aria-hidden="true" className="rtl:scale-x-[-1]" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Sticky Top Header Bar (60px) */}
        <header className="sticky top-0 z-20 min-h-[60px] bg-surface border-b border-border-subtle px-md lg:px-lg py-sm flex flex-wrap items-center justify-between gap-md no-print">
          <div className="flex items-center gap-sm min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={t('auth:shell.openMenu')}
              className="lg:hidden min-h-10 min-w-10 inline-flex items-center justify-center rounded-sm border border-border-default text-text-primary hover:bg-muted"
            >
              <SquaresFour size={20} weight="regular" aria-hidden="true" />
            </button>
            <h1 className="text-[20px] sm:text-[22px] font-semibold text-text-primary truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-sm">
            {/* Global Cmd+K Command Search Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t('auth:shell.searchAriaLabel')}
              className="relative hidden md:flex items-center w-64 min-h-10 ps-9 pe-3 py-xs rounded-sm bg-canvas text-text-muted border border-border-default hover:bg-muted text-sm cursor-pointer text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
            >
              <span
                aria-hidden="true"
                className="absolute start-3 text-text-muted pointer-events-none flex items-center"
              >
                <MagnifyingGlass size={16} weight="regular" />
              </span>
              <span className="truncate">{t('auth:shell.searchPlaceholder')}</span>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t('auth:shell.searchAriaLabel')}
              className="md:hidden min-h-10 min-w-10 inline-flex items-center justify-center rounded-sm border border-border-default bg-canvas text-text-secondary hover:bg-muted cursor-pointer"
            >
              <MagnifyingGlass size={18} weight="regular" aria-hidden="true" />
            </button>

            {/* FR | العربية Switcher Pill */}
            <LanguageSwitcher />

            {canCreateBooking && (
              <button
                type="button"
                onClick={() => navigate('/bookings?action=new')}
                className="inline-flex items-center justify-center gap-sm px-md py-xs min-h-10 rounded-sm bg-accent-gold text-on-accent-gold hover:bg-accent-gold-hover cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2 transition-colors duration-150 ease-out motion-reduce:transition-none whitespace-nowrap text-xs font-semibold"
              >
                <Plus size={16} weight="regular" aria-hidden="true" />
                <span className="hidden sm:inline">{t('common:nav.bookings')}</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-md lg:p-xl max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      <CommandSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
