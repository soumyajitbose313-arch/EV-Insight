import { animate, motion, useInView, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useRef } from 'react';

import { formatValue, isNumber } from '@/features/results/format';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { EASE } from '@/styles/motion';

const decimalsOf = (value: number) => Math.min(6, (String(value).split('.')[1] ?? '').length);

/**
 * A returned figure that counts up once. It always ends on the exact value
 * from the response, never a rounded one. Screen readers get the value only.
 */
export function ResultNumber({ value }: { value: unknown }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = usePrefersReducedMotion();
  const target = isNumber(value) ? value : 0;
  const count = useMotionValue(reduced ? target : 0);
  const text = useTransform(count, (current) =>
    current === target ? formatValue(target) : current.toFixed(decimalsOf(target)),
  );

  useEffect(() => {
    if (reduced) {
      count.set(target);
      return;
    }
    if (!inView) return;
    const controls = animate(count, target, { duration: 1.1, ease: EASE });
    return () => controls.stop();
  }, [count, inView, reduced, target]);

  if (!isNumber(value)) return <span className="text-muted">Not returned</span>;

  return (
    <>
      <span className="sr-only">{formatValue(value)}</span>
      <motion.span ref={ref} aria-hidden="true">
        {text}
      </motion.span>
    </>
  );
}
