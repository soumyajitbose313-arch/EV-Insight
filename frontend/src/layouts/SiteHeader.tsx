import { motion } from 'motion/react';
import { Link, useLocation } from 'react-router';

import { Logo } from '@/components/brand/Logo';
import { ThemeSwitcher } from '@/components/layout/ThemeSwitcher';
import { ButtonLink } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLogout } from '@/features/auth/useLogout';
import { useScrolledPast } from '@/hooks/useScrolledPast';
import { useOverlayTheme } from '@/hooks/useTheme';
import { MobileMenu } from '@/layouts/MobileMenu';
import { PrimaryNavigation } from '@/layouts/PrimaryNavigation';

export function SiteHeader() {
  const { pathname } = useLocation();
  const solid = useScrolledPast(40);
  const overlayTheme = useOverlayTheme();
  const overHero = pathname === '/' && !solid;
  const { preview } = useAuth();
  const logout = useLogout();

  return (
    <motion.header
      // Tells Motion this element stays put while the page scrolls.
      layoutRoot
      {...(overHero ? overlayTheme : {})}
      className="sticky top-0 z-40 h-(--header-height) text-text"
    >
      <div
        aria-hidden="true"
        className={`texture edge-glow absolute! inset-0 -z-10 border-b bg-surface/95 backdrop-blur-lg transition-opacity duration-300 ${solid ? 'opacity-100' : 'opacity-0'}`}
      />
      <div className="shell flex h-full items-center gap-2 sm:gap-4">
        <div className="mr-auto">
          <Logo size="sm" />
        </div>
        <PrimaryNavigation />
        <div className="flex items-center gap-2 lg:ml-6">
          {/* From 1024 px everything is inline; below it lives in the menu. */}
          <div className="hidden items-center gap-3 lg:flex">
            <ThemeSwitcher />
            {preview ? (
              <>
                <ButtonLink to="/dashboard" className="min-h-11 px-5 py-2 text-sm">
                  Dashboard
                </ButtonLink>
                <button
                  type="button"
                  className="link inline-flex min-h-11 items-center px-1 text-sm font-bold"
                  onClick={() => void logout()}
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/sign-in"
                  className="link inline-flex min-h-11 items-center px-1 text-sm font-bold"
                >
                  Sign in
                </Link>
                <ButtonLink to="/sign-up" className="min-h-11 px-5 py-2 text-sm">
                  Sign up
                </ButtonLink>
              </>
            )}
          </div>
          <MobileMenu />
        </div>
      </div>
    </motion.header>
  );
}
