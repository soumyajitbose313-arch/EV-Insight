import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { useEffect, useRef } from 'react';

import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { EASE } from '@/styles/motion';

/** Counts from zero once, on entering the screen. Screen readers get the value. */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduced = usePrefersReducedMotion();
  const count = useMotionValue(0);
  const text = useTransform(count, (current) => Math.round(current));

  useEffect(() => {
    if (reduced) {
      count.set(value);
      return;
    }
    if (!inView) return;
    const controls = animate(count, value, { duration: 1.2, ease: EASE });
    return () => controls.stop();
  }, [count, inView, reduced, value]);

  return (
    <>
      <span className="sr-only">{value}</span>
      <motion.span ref={ref} aria-hidden="true">
        {text}
      </motion.span>
    </>
  );
}

type ScrubbedNumberProps = {
  value: number;
  progress: MotionValue<number>;
  /** The part of the progress over which it counts. */
  range: readonly [number, number];
};

/** The same number, driven by scroll progress instead of time. */
export function ScrubbedNumber({ value, progress, range }: ScrubbedNumberProps) {
  const [start, end] = range;
  const text = useTransform(progress, (current) =>
    Math.round(value * Math.max(0, Math.min(1, (current - start) / (end - start)))),
  );

  return (
    <>
      <span className="sr-only">{value}</span>
      <motion.span aria-hidden="true">{text}</motion.span>
    </>
  );
}
