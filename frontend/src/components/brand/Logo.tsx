import { Link } from 'react-router';

import { LogoMark } from '@/components/brand/LogoMark';
import { useMediaQuery } from '@/hooks/useMediaQuery';

import './logo.css';

/** The second line of the logo. It is set in capitals by CSS. */
export const LOGO_TAGLINE = 'Battery & range';
const LOGO_LABEL = 'EV Insight, battery and range';

// Line 1 stays at 19 px bold or more: that is "large text", which the accent
// colour needs in order to pass contrast on every surface.
const sizes = {
  sm: {
    gap: 'gap-2',
    full: 'size-9',
    compact: 'size-8',
    name: 'text-[1.1875rem] leading-6',
    tagline: 'text-[0.5625rem] leading-3',
  },
  md: {
    gap: 'gap-2.5',
    full: 'size-[2.625rem]',
    compact: 'size-9',
    name: 'text-[1.375rem] leading-7',
    tagline: 'text-[0.625rem] leading-[0.875rem]',
  },
  lg: {
    gap: 'gap-3',
    full: 'size-[3.25rem]',
    compact: 'size-11',
    name: 'text-[1.75rem] leading-[2.125rem]',
    tagline: 'text-xs leading-[1.125rem]',
  },
};

type LogoProps = {
  size?: keyof typeof sizes;
  /** Left out: full, or compact on screens under 360 px. */
  variant?: 'full' | 'compact';
  onClick?: (() => void) | undefined;
};

/** The EV Insight logo, as a link to Home. */
export function Logo({ size = 'md', variant, onClick }: LogoProps) {
  const tight = useMediaQuery('(width < 22.5rem)');
  const shown = variant ?? (tight ? 'compact' : 'full');
  const s = sizes[size];

  return (
    <Link
      to="/"
      onClick={onClick}
      aria-label={LOGO_LABEL}
      className={`logo inline-flex min-h-11 w-fit items-center ${s.gap} rounded-lg font-display whitespace-nowrap`}
    >
      <LogoMark className={`shrink-0 ${s[shown]}`} />
      <span aria-hidden="true" className="flex flex-col">
        <span className={`font-extrabold tracking-tight ${s.name}`}>
          <span className="text-text">EV</span> <span className="text-accent">INSIGHT</span>
        </span>
        {shown === 'full' ? (
          <span className={`logo-tagline font-semibold tracking-[0.2em] uppercase ${s.tagline}`}>
            {LOGO_TAGLINE}
          </span>
        ) : null}
      </span>
    </Link>
  );
}
