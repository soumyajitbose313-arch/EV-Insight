import type { ComponentPropsWithoutRef, PointerEvent } from 'react';

type GlassCardProps = ComponentPropsWithoutRef<'div'> & {
  /** Thicker backing for a card laid over a picture. */
  strong?: boolean;
};

/**
 * Glass surface: nearly clear at rest, tinted with the accent on hover or focus.
 * An accent spotlight follows a mouse pointer; touch never turns it on.
 */
export function GlassCard({ strong = false, className = '', children, ...props }: GlassCardProps) {
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    // Written straight to the element: no re-render on every pointer move.
    event.currentTarget.style.setProperty('--spot-x', `${event.clientX - box.left}px`);
    event.currentTarget.style.setProperty('--spot-y', `${event.clientY - box.top}px`);
    event.currentTarget.dataset.spotlight = 'on';
  };
  const rest = (event: PointerEvent<HTMLDivElement>) => {
    delete event.currentTarget.dataset.spotlight;
  };

  return (
    <div
      {...props}
      className={`glass ${strong ? 'glass-strong' : ''} ${className}`}
      onPointerMove={follow}
      onPointerLeave={rest}
    >
      {children}
    </div>
  );
}
