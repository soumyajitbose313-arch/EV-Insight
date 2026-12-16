import { motion } from 'motion/react';
import type { ReactNode } from 'react';

import { DISTANCE, DURATION, EASE, STAGGER } from '@/styles/motion';

const group = { hidden: {}, shown: { transition: { staggerChildren: STAGGER.panels } } };
const member = {
  hidden: { opacity: 0, y: DISTANCE.reveal },
  shown: { opacity: 1, y: 0, transition: { duration: DURATION.page, ease: EASE } },
};

/** Panels that appear one after another, 80 ms apart. Reduced motion keeps the fade only. */
export function StaggerGroup({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div className={className} variants={group} initial="hidden" animate="shown">
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div className={className} variants={member}>
      {children}
    </motion.div>
  );
}
