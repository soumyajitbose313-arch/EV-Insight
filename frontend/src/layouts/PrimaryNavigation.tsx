import { motion } from 'motion/react';
import { useState } from 'react';
import { NavLink, useLocation } from 'react-router';

import { isCurrent, NAV_LINKS } from '@/layouts/navigation';
import { DURATION, EASE } from '@/styles/motion';

/** One underline slides to the link being pointed at, then back to the current page. */
export function PrimaryNavigation() {
  const { pathname } = useLocation();
  const [pointedAt, setPointedAt] = useState<string | null>(null);
  const underlined = pointedAt ?? NAV_LINKS.find((link) => isCurrent(link.to, pathname))?.to;

  return (
    <nav aria-label="Primary" className="hidden lg:block">
      <ul className="flex gap-8" onPointerLeave={() => setPointedAt(null)}>
        {NAV_LINKS.map((link) => (
          <li key={link.to} className="relative">
            <NavLink
              to={link.to}
              end={link.to === '/'}
              className={({ isActive }) =>
                `flex min-h-11 items-center text-sm font-bold transition-colors ${isActive ? 'text-text' : 'text-muted hover:text-text'}`
              }
              onPointerEnter={() => setPointedAt(link.to)}
              onFocus={() => setPointedAt(link.to)}
              onBlur={() => setPointedAt(null)}
            >
              {link.label}
            </NavLink>
            {underlined === link.to ? (
              <motion.span
                layoutId="nav-underline"
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-accent"
                transition={{ duration: DURATION.panel, ease: EASE }}
              />
            ) : null}
          </li>
        ))}
      </ul>
    </nav>
  );
}
