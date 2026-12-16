import { createContext, useContext, type ReactNode } from 'react';

import { Icon } from '@/components/ui/Icon';
import { env } from '@/lib/env';
import {
  HEALTH_BAND_LABELS,
  HEALTH_BAND_NOTICE,
  healthBandFor,
  type HealthBand,
} from '@/lib/healthBand';

/** VITE_ENABLE_HEALTH_TONE controls every part of the band. Tests pass their own value. */
const HealthToneContext = createContext<boolean>(env.VITE_ENABLE_HEALTH_TONE);

export function HealthToneProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  return <HealthToneContext.Provider value={enabled}>{children}</HealthToneContext.Provider>;
}

export const useHealthTone = () => useContext(HealthToneContext);

/** The band for a returned SOH, or null when the band is switched off. */
export function useHealthBand(soh: unknown): HealthBand | null {
  const enabled = useHealthTone();
  return enabled ? healthBandFor(soh) : null;
}

/** Sets --tone for the element: the band colour, or the neutral accent when off. */
export const toneAttributes = (band: HealthBand | null) => ({
  'data-health': band ?? 'neutral',
});

const icons: Record<HealthBand, ReactNode> = {
  good: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12.5 2.5 2.5 5.5-6" />
    </>
  ),
  moderate: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12h8" />
    </>
  ),
  low: (
    <>
      <path d="M12 3 2.5 20h19Z" />
      <path d="M12 10v4M12 17v.1" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.4v.3M12 16.5v.1" />
    </>
  ),
};

export function BandIcon({ band, className = 'size-4' }: { band: HealthBand; className?: string }) {
  return <Icon className={className}>{icons[band]}</Icon>;
}

/** Icon and words together: the band is never shown by colour alone. */
export function HealthChip({ band, className = '' }: { band: HealthBand; className?: string }) {
  return (
    <span
      {...toneAttributes(band)}
      className={`tone-in inline-flex items-center gap-1.5 rounded-full border border-tone bg-tone-soft px-2.5 py-1 text-xs font-bold text-tone ${className}`}
    >
      <BandIcon band={band} />
      {HEALTH_BAND_LABELS[band]}
    </span>
  );
}

/** Shown under every coloured result. */
export function HealthBandNotice() {
  return <p className="text-sm text-muted">{HEALTH_BAND_NOTICE}</p>;
}
