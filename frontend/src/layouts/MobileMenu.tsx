import { motion } from 'motion/react';
import { useCallback, useState } from 'react';
import { Link, NavLink } from 'react-router';

import { Drawer, MenuButton } from '@/components/layout/Drawer';
import { ThemeControls } from '@/components/layout/ThemeSwitcher';
import { ButtonLink } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthProvider';
import { useLogout } from '@/features/auth/useLogout';
import { useTheme } from '@/hooks/useTheme';
import { NAV_LINKS } from '@/layouts/navigation';
import { DISTANCE, DURATION, EASE, STAGGER } from '@/styles/motion';

const list = { hidden: {}, shown: { transition: { staggerChildren: STAGGER.lines } } };
const item = {
  hidden: { opacity: 0, y: DISTANCE.reveal },
  shown: { opacity: 1, y: 0, transition: { duration: DURATION.page, ease: EASE } },
};

/** Under 1024 px: the site links, sign in, sign up and the theme, in a drawer. */
export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { settings, resolvedMode, setMode, setAccent } = useTheme();
  const { preview } = useAuth();
  const logout = useLogout();

  return (
    <div className="lg:hidden">
      <MenuButton open={open} onOpen={() => setOpen(true)} />

      <Drawer open={open} onClose={close} label="Menu">
        <nav aria-label="Menu">
          <motion.ul className="space-y-5" variants={list} initial="hidden" animate="shown">
            {NAV_LINKS.map((link) => (
              <motion.li key={link.to} variants={item}>
                <NavLink
                  to={link.to}
                  end={link.to === '/'}
                  onClick={close}
                  className={({ isActive }) =>
                    `block border-l-4 py-1 pl-4 font-display text-2xl font-bold tracking-tight ${isActive ? 'border-accent' : 'border-transparent'}`
                  }
                >
                  {link.label}
                </NavLink>
              </motion.li>
            ))}
            <motion.li variants={item} className="flex flex-wrap items-center gap-4 pt-4">
              {preview ? (
                <>
                  <ButtonLink to="/dashboard" onClick={close}>
                    Dashboard
                  </ButtonLink>
                  <button
                    type="button"
                    className="link flex min-h-11 items-center font-bold"
                    onClick={() => {
                      close();
                      void logout();
                    }}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <ButtonLink to="/sign-up" onClick={close}>
                    Sign up
                  </ButtonLink>
                  <Link
                    to="/sign-in"
                    onClick={close}
                    className="link flex min-h-11 items-center font-bold"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </motion.li>
          </motion.ul>
        </nav>
        <section aria-label="Theme" className="mt-auto border-t border-border pt-5">
          <ThemeControls
            settings={settings}
            resolvedMode={resolvedMode}
            onModeChange={setMode}
            onAccentChange={setAccent}
          />
        </section>
      </Drawer>
    </div>
  );
}
