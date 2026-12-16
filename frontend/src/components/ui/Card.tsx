import { motion, useMotionValue, useSpring } from 'motion/react';
import type { PointerEvent, ReactNode } from 'react';

import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { CARD_TILT_DEGREES, DISTANCE, SPRING } from '@/styles/motion';

type CardProps = {
  children: ReactNode;
  className?: string;
  /** Rises on hover. Leave off for panels that hold text or forms. */
  lift?: boolean;
  /** Tilts toward the pointer. */
  tilt?: boolean;
};

/** A panel with an accent edge and a soft glow that follows the mouse. */
export function Card({ children, className = '', lift = false, tilt = false }: CardProps) {
  const reduced = usePrefersReducedMotion();
  const glowX = useMotionValue(0);
  const glowY = useMotionValue(0);
  const rotateX = useSpring(0, SPRING);
  const rotateY = useSpring(0, SPRING);
  const y = useSpring(0, SPRING);

  const follow = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    const pointerX = event.clientX - box.left;
    const pointerY = event.clientY - box.top;
    glowX.set(pointerX);
    glowY.set(pointerY);

    if (reduced) return;
    if (lift) y.set(-DISTANCE.lift);
    if (tilt) {
      rotateX.set((0.5 - pointerY / box.height) * 2 * CARD_TILT_DEGREES);
      rotateY.set((pointerX / box.width - 0.5) * 2 * CARD_TILT_DEGREES);
    }
  };
  const rest = () => {
    y.set(0);
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.div
      className={`card ${className}`}
      style={{ y, rotateX, rotateY, transformPerspective: 900 }}
      onPointerMove={follow}
      onPointerLeave={rest}
    >
      <motion.span aria-hidden="true" className="card-glow" style={{ x: glowX, y: glowY }} />
      {children}
    </motion.div>
  );
}
