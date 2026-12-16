import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router';

import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { DISTANCE, DURATION, EASE } from '@/styles/motion';

/**
 * Fades each new page in under a passing accent bar. Purely decorative: it has a
 * fixed length and says nothing about loading.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname, key } = useLocation();
  const reduced = usePrefersReducedMotion();
  // React Router gives the first page of a visit this key.
  const firstPage = key === 'default';
  const transition = { duration: DURATION.page, ease: EASE };

  return (
    <>
      {firstPage || reduced ? null : (
        <motion.div
          key={`bar-${pathname}`}
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 top-0 z-50 h-1 bg-accent"
          initial={{ x: '-100%' }}
          animate={{ x: '100%' }}
          transition={transition}
        />
      )}
      <motion.div
        key={pathname}
        initial={firstPage ? false : { opacity: 0, y: DISTANCE.page }}
        animate={{ opacity: 1, y: 0 }}
        transition={transition}
      >
        {children}
      </motion.div>
    </>
  );
}
