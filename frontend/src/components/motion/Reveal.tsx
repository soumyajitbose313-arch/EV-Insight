import { motion } from 'motion/react';
import type { ReactNode } from 'react';

import { DISTANCE, DURATION, EASE } from '@/styles/motion';

type RevealProps = { children: ReactNode; className?: string; delay?: number };

/** Fades in and rises once, on entering the screen. */
export function Reveal({ children, className = '', delay = 0 }: RevealProps) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: DISTANCE.reveal }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: DURATION.reveal, ease: EASE, delay }}
    >
      {children}
    </motion.div>
  );
}
