import { useId, type CSSProperties } from 'react';

// Drawn by hand over the source picture, so the coordinates are its pixels.
// The battery is tilted: its parts are drawn upright and placed with TILT.
const TILT = 'translate(496 603) rotate(25.6)';
const UNTILT = 'rotate(-25.6) translate(-496 -603)';

const BOLT = 'M570 443 510 560 588 590 428 730 480 607 420 580Z';
const RISE = 'M565 535 660 470 738 562 925 380';
const HEAD = 'M996 332 957 477 852 368Z';
/** Top to bottom. They fill from the bottom one up. */
const BARS = [-110, -2, 99, 203];

export function LogoMark({ className = '' }: { className?: string }) {
  const id = useId();
  const paint = `url(#${id}-paint)`;
  const tilted = `url(#${id}-tilted)`;
  const stops = (
    <>
      <stop offset="0" style={{ stopColor: 'var(--accent)' }} />
      <stop offset="1" style={{ stopColor: 'var(--accent-strong)' }} />
    </>
  );
  const axis = { gradientUnits: 'userSpaceOnUse', x1: 200, y1: 900, x2: 980, y2: 340 } as const;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={`logo-mark ${className}`}
      viewBox="170 175 834 834"
      fill="none"
    >
      <defs>
        <linearGradient id={`${id}-paint`} {...axis}>
          {stops}
        </linearGradient>
        {/* The same gradient, for parts inside the tilted group. */}
        <linearGradient id={`${id}-tilted`} {...axis} gradientTransform={UNTILT}>
          {stops}
        </linearGradient>
        {/* Keeps a clear gap between the bars and the bolt and arrow. */}
        <mask id={`${id}-gap`} maskUnits="userSpaceOnUse" x="0" y="0" width="1054" height="1152">
          <rect width="1054" height="1152" fill="#fff" />
          <path d={BOLT} fill="#000" stroke="#000" strokeWidth="94" strokeLinejoin="round" />
          <path d={RISE} stroke="#000" strokeWidth="94" strokeLinejoin="round" />
        </mask>
      </defs>

      <g transform={TILT}>
        <path
          d="M188-80V276A55 55 0 0 1 133 331H-133A55 55 0 0 1-188 276V-276A55 55 0 0 1-133-331H133A55 55 0 0 1 188-276V-205"
          stroke={tilted}
          strokeWidth="38"
        />
        <path d="M-85-346V-378A24 24 0 0 1-61-402H61A24 24 0 0 1 85-378V-346Z" fill={tilted} />
      </g>

      <g mask={`url(#${id}-gap)`}>
        <g transform={TILT}>
          {BARS.map((y, index) => (
            <rect
              key={y}
              className="logo-bar"
              style={{ '--logo-bar': BARS.length - 1 - index } as CSSProperties}
              x="-150"
              y={y}
              width="293"
              height="76"
              rx="14"
              fill={tilted}
            />
          ))}
        </g>
      </g>

      <path d={RISE} stroke={paint} strokeWidth="50" strokeLinejoin="miter" />
      <path d={HEAD} fill={paint} stroke={paint} strokeWidth="6" strokeLinejoin="round" />
      <g className="logo-bolt">
        <path d={BOLT} stroke={paint} strokeWidth="48" strokeLinejoin="round" />
        <path d={BOLT} style={{ fill: 'color-mix(in srgb, var(--accent-strong) 12%, #fff)' }} />
      </g>
      <path d="M239 315V435M179 375H299M666 883H788" stroke={paint} strokeWidth="32" />
    </svg>
  );
}
