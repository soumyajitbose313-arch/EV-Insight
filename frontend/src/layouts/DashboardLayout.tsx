import { motion } from 'motion/react';
import { useCallback, useState, type ReactNode } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router';

import { Logo } from '@/components/brand/Logo';
import { Drawer, MenuButton } from '@/components/layout/Drawer';
import { ThemeSwitcher } from '@/components/layout/ThemeSwitcher';
import { Icon } from '@/components/ui/Icon';
import { AuthNotice } from '@/features/auth/AuthNotice';
import { useAuth } from '@/features/auth/AuthProvider';
import { ProfileMenu } from '@/features/auth/ProfileMenu';
import { useLogout } from '@/features/auth/useLogout';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { isCurrent } from '@/layouts/navigation';
import { DASHBOARD_ROUTE, DURATION, EASE } from '@/styles/motion';

const ITEMS = [
  {
    to: '/quick-assessment',
    label: 'Quick Assessment',
    icon: <path d="M13 3 5 14h6l-1 7 8-11h-6Z" />,
  },
  {
    to: '/advanced-analysis',
    label: 'Advanced Analysis',
    icon: <path d="M4 19V9M10 19V5M16 19v-7M22 19H2" />,
  },
  {
    to: '/dashboard/results',
    label: 'Results',
    icon: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M8 8h8M8 12h8M8 16h5" />
      </>
    ),
  },
  {
    to: '/dashboard/guide',
    label: 'Guide',
    icon: (
      <path d="M12 6c-2-1.5-4.5-2-8-2v14c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2V4c-3.5 0-6 .5-8 2v14" />
    ),
  },
  {
    to: '/dashboard/profile',
    label: 'Profile',
    icon: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
  },
] as const;

const itemClass =
  'nav-item relative isolate flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left font-bold transition-colors';

/** The pages and Logout, in the sidebar and in the drawer. */
function DashboardNav({ id, onNavigate }: { id: string; onNavigate?: () => void }) {
  const { pathname } = useLocation();
  const endSession = useLogout();

  const logout = () => {
    onNavigate?.();
    void endSession();
  };

  return (
    <nav aria-label="Dashboard">
      <ul className="space-y-1">
        {ITEMS.map((item) => {
          const active = isCurrent(item.to, pathname);
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={`${itemClass} ${active ? 'text-text' : 'text-muted hover:text-text'}`}
              >
                {active ? (
                  <motion.span
                    layoutId={`${id}-indicator`}
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 rounded-xl border-l-4 border-accent bg-accent-soft"
                    transition={{ duration: DURATION.panel, ease: EASE }}
                  />
                ) : null}
                <Icon className="nav-icon size-5 text-accent-strong">{item.icon}</Icon>
                {item.label}
              </Link>
            </li>
          );
        })}
        <li className="border-t border-border pt-1">
          <button
            type="button"
            className={`${itemClass} text-muted hover:text-text`}
            onClick={logout}
          >
            <Icon className="nav-icon size-5 text-accent-strong">
              <path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10" />
            </Icon>
            Logout
          </button>
        </li>
      </ul>
    </nav>
  );
}

function RouteTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const reduced = usePrefersReducedMotion();
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, x: reduced ? 0 : DASHBOARD_ROUTE.distance }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: DASHBOARD_ROUTE.duration, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Shell for the dashboard and the assessment pages. From 1024 px a fixed sidebar;
 * below it, a drawer behind the menu button. All four themes apply here.
 */
export function DashboardLayout() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { pathname } = useLocation();
  const { notice } = useAuth();

  return (
    <div className="min-h-svh bg-bg text-text">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-surface-raised focus:p-3 focus:font-bold"
      >
        Skip to main content
      </a>

      <aside className="texture edge-glow fixed inset-y-0 left-0 z-30 hidden w-68 flex-col gap-8 border-r px-4 pt-5 pb-6 lg:flex">
        <div className="px-2">
          <Logo size="sm" />
        </div>
        <DashboardNav id="sidebar" />
        <p className="mt-auto px-2 text-xs text-muted">
          Estimates only. Not a safety inspection or a certification.
        </p>
      </aside>

      <div className="flex min-h-svh flex-col lg:pl-68">
        <header className="sticky top-0 z-20 border-b border-border bg-surface/90 pt-[env(safe-area-inset-top)] backdrop-blur-lg">
          <div className="shell flex min-h-(--header-height) flex-wrap items-center gap-x-3 gap-y-2 py-2">
            <div className="lg:hidden">
              <MenuButton open={open} onOpen={() => setOpen(true)} />
            </div>
            <div className="mr-auto lg:hidden">
              <Logo size="sm" />
            </div>
            <div className="lg:ml-auto">
              <ThemeSwitcher />
            </div>
            <ProfileMenu />
          </div>
        </header>

        <Drawer open={open} onClose={close} label="Dashboard menu" side="left">
          <Logo size="sm" onClick={close} />
          <DashboardNav id="drawer" onNavigate={close} />
        </Drawer>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 overflow-x-clip pb-[env(safe-area-inset-bottom)]"
        >
          {/* The dashboard page shows this itself; a ?next= destination needs it here. */}
          {notice && pathname !== '/dashboard' ? (
            <div className="shell pt-6">
              <AuthNotice />
            </div>
          ) : null}
          <RouteTransition>
            <Outlet />
          </RouteTransition>
        </main>
      </div>
      <ScrollRestoration getKey={({ key, pathname }) => (key === 'default' ? pathname : key)} />
    </div>
  );
}
