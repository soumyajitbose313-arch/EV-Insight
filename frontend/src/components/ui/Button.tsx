import { motion, useSpring } from 'motion/react';
import { useState, type ComponentProps, type PointerEvent, type ReactNode } from 'react';
import { Link } from 'react-router';

import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { DISTANCE, SPRING } from '@/styles/motion';

export type ButtonVariant = 'solid' | 'outline' | 'invert' | 'outline-invert';

const variants: Record<ButtonVariant, string> = {
  solid: 'btn btn-solid',
  outline: 'btn btn-outline',
  invert: 'btn btn-invert',
  'outline-invert': 'btn btn-outline-invert',
};

/** Leans toward the mouse pointer. Not for touch or reduced motion. */
function Magnet({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();
  const x = useSpring(0, SPRING);
  const y = useSpring(0, SPRING);

  const lean = (event: PointerEvent<HTMLElement>) => {
    if (reduced || event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    const offset = (position: number, start: number, size: number) =>
      Math.max(-1, Math.min(1, ((position - start) / size) * 2 - 1)) * DISTANCE.magnet;
    x.set(offset(event.clientX, box.left, box.width));
    y.set(offset(event.clientY, box.top, box.height));
  };
  const rest = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.span
      className="inline-flex max-w-full"
      style={{ x, y }}
      onPointerMove={lean}
      onPointerLeave={rest}
      onPointerCancel={rest}
    >
      {children}
    </motion.span>
  );
}

type Ripple = { id: number; x: number; y: number };

function useRipples() {
  const [ripples, setRipples] = useState<Ripple[]>([]);

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const ripple = {
      id: event.timeStamp,
      x: event.clientX - box.left,
      y: event.clientY - box.top,
    };
    // Keeps the last few only, as no animation ends under reduced motion.
    setRipples((current) => [...current.slice(-2), ripple]);
  };

  const marks = ripples.map(({ id, x, y }) => (
    <span
      key={id}
      aria-hidden="true"
      className="ripple"
      style={{ left: x, top: y }}
      onAnimationEnd={() => setRipples((current) => current.filter((item) => item.id !== id))}
    />
  ));

  return { onPointerDown, marks };
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, 'onPointerDown'> & {
  variant?: ButtonVariant;
};

export function ButtonLink({
  variant = 'solid',
  className = '',
  children,
  ...props
}: ButtonLinkProps) {
  const { onPointerDown, marks } = useRipples();

  return (
    <Magnet>
      <Link
        {...props}
        className={`${variants[variant]} ${className}`}
        onPointerDown={onPointerDown}
      >
        {children}
        {marks}
      </Link>
    </Magnet>
  );
}

type ButtonProps = Omit<ComponentProps<'button'>, 'onPointerDown'> & { variant?: ButtonVariant };

export function Button({
  variant = 'solid',
  type = 'button',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const { onPointerDown, marks } = useRipples();

  return (
    <Magnet>
      <button
        {...props}
        type={type}
        className={`${variants[variant]} ${className}`}
        onPointerDown={onPointerDown}
      >
        {children}
        {marks}
      </button>
    </Magnet>
  );
}
