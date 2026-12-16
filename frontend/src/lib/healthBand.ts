/**
 * SOH colour band: a display aid chosen by the owner (see docs/DEVIATIONS.md).
 * It reads only the number the backend returned and never changes it.
 * Turned on with VITE_ENABLE_HEALTH_TONE; off by default.
 */
export const HEALTH_BAND = { goodMin: 70, moderateMin: 30 } as const;

export type HealthBand = 'good' | 'moderate' | 'low' | 'check';

export const HEALTH_BAND_LABELS: Record<HealthBand, string> = {
  good: 'Good remaining capacity',
  moderate: 'Moderate remaining capacity',
  low: 'Low remaining capacity',
  check: 'Check the measurement',
};

export const HEALTH_BAND_NOTICE =
  'The colour band is a display aid based on the SOH number only. It is not a safety inspection, certification or recommendation.';

/**
 * Above 100, negative, missing or not a finite number: "check the measurement".
 * The value itself is never clamped; callers show it as returned.
 */
export function healthBandFor(soh: unknown): HealthBand {
  if (typeof soh !== 'number' || !Number.isFinite(soh) || soh < 0 || soh > 100) return 'check';
  if (soh >= HEALTH_BAND.goodMin) return 'good';
  if (soh >= HEALTH_BAND.moderateMin) return 'moderate';
  return 'low';
}
