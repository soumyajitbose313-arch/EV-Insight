import { motion, useScroll, useTransform } from 'motion/react';
import { useRef, type ReactNode } from 'react';

import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

/** Fills its parent and drifts as the page scrolls. The parent must clip it. */
export function Parallax({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], reduced ? ['0%', '0%'] : ['-5%', '5%']);

  return (
    <div ref={ref} className="absolute inset-0">
      {/* Slightly taller than the frame, so the drift never shows an edge. */}
      <motion.div className="absolute inset-x-0 -inset-y-[6%]" style={{ y }}>
        {children}
      </motion.div>
    </div>
  );
}
